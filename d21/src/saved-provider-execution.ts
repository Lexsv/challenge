import { outputLimitReason } from "./completion-diagnostic.ts";
import { executionCapture, capturedEvidence, type ExecutionEvidence } from "./execution-evidence.ts";
import { isCredentialProvider } from "./active-providers.ts";
import { billingUsage, providerCost } from './token-billing.ts';
import type { Attempt, Settings } from './models';
import { parseOpenAIResponses, parseOpenAIChatCompletions } from './manager-llm-adapter';
import { parameterPayload } from './api-parameters';

/** Use the local saved-key proxy without ever exposing the key to the browser. */
export async function executeWithSavedProvider(provider: string, settings: Settings, instructions: string, input: string, schema?: object): Promise<Omit<Attempt, 'id'>> {
  const started = performance.now();
  const capture = executionCapture();
  if (!isCredentialProvider(provider)) return {status:'failed',text:'',error:'Saved credentials are unavailable for this provider.',ms:0};
  try {
    const params = settings.parameters ? parameterPayload(settings.parameters) : {};
    if (['model','store','instructions','input','messages','text','response_format','tools','tool_choice','max_completion_tokens','reasoning'].some(name => Object.hasOwn(params,name))) throw new Error('Parameter conflicts with managed request fields.');
    const {max_output_tokens,reasoning_effort,...parameters} = params;
    if (reasoning_effort !== undefined && settings.reasoning) throw new Error('Conflicting reasoning settings.');
    const body = provider === 'openai'
      ? {model:settings.model, instructions, input, parameters, ...(reasoning_effort !== undefined || settings.reasoning ? {reasoning:{effort:reasoning_effort ?? settings.reasoning}} : {}), max_output_tokens:max_output_tokens ?? settings.maxTokens, ...(schema ? {text:{format:{type:'json_schema',name:'lab_output',strict:true,schema}}} : {})}
      : {model:settings.model, messages:[{role:'system',content:instructions},{role:'user',content:input}],parameters:{...parameters,...(reasoning_effort !== undefined ? {reasoning_effort} : {})},max_completion_tokens:max_output_tokens ?? settings.maxTokens,...(schema ? {response_format:{type:'json_schema',json_schema:{name:'lab_output',strict:true,schema}}} : {})};
    capture.request({boundary:"local saved-key proxy; provider dispatch not confirmed",method:"POST",endpoint:`/api/credentials/${provider}/request`,provider,model:settings.model,body});
    const response = await fetch(`/api/credentials/${provider}/request`, {method:'POST',headers:{'Content-Type':'application/json','X-Experiment-Capture':'1'},body:JSON.stringify(body)});
    capture.response({boundary:"local proxy",status:response.status,representation:"body-not-captured"});
    const data: any = await response.json();
    const {executionEvidence: _captured, ...proxyBody} = data ?? {};
    capture.response({boundary:"local proxy",status:response.status,representation:"json",body:data && typeof data === "object" && !Array.isArray(data) ? proxyBody : data});
    const evidence = {...capture.evidence, ...(data?.executionEvidence ? capturedEvidence(data.executionEvidence) as ExecutionEvidence : {})};
    if (!response.ok) return {evidence,status:'failed',text:'',error:`Saved provider request failed (${response.status}).`,ms:performance.now()-started};
    const result = data as {model?:string;service_tier?:unknown;status?:string; choices?:{finish_reason?:string}[]; usage?:{input_tokens?:number;output_tokens?:number;prompt_tokens?:number;completion_tokens?:number}};
    const billing = {evidence,usage:billingUsage(provider, result.usage, result.service_tier), cost:providerCost(provider, result.usage),
      actualModel:typeof result.model === 'string' ? result.model : undefined};
    const text = (provider === 'openai' ? parseOpenAIResponses(data) : parseOpenAIChatCompletions(data)).text ?? '';
    if (result.status === 'incomplete' || result.choices?.some(choice => choice.finish_reason === 'length')) return {...billing,status:'incomplete',text,...(outputLimitReason(data) ? {incompleteReason:'max_output_tokens' as const} : {}),error:'The provider response was incomplete.',ms:performance.now()-started};
    if (!text.trim()) return {...billing,status:'failed',text:'',error:'The provider returned no response text.',ms:performance.now()-started};
    return {...billing,status:'succeeded',text,ms:performance.now()-started};
  } catch { return {evidence:capture.evidence,status:'failed',text:'',error:'Saved provider request could not complete. Check settings and retry.',ms:performance.now()-started}; }
}

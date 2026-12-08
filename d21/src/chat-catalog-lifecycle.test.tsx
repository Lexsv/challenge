import {it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {SessionChat} from './week2-agent-tool-lab';
import {createProviderRegistry} from './provider-registry';
import {createManagerConversation} from './manager-agent';
import {createBuiltInToolRegistry} from './tool-runtime';
import {ollamaModel} from './ollama-protocol';

// Run the component's registry-dependent effects with controlled restored state.
// Other UI effects are excluded so no session data or real transport is touched.
const harness=vi.hoisted(()=>({selection:{provider:'ollama',model:''},effects:[] as {run:()=>void|(()=>void),deps:unknown[]}[]}));
vi.mock('react',async importOriginal=>{
 const react=await importOriginal<typeof import('react')>();
 return {...react,useEffect:(run:()=>void|(()=>void),deps:unknown[]=[])=>{harness.effects.push({run,deps});},
  useState:(initial:unknown)=>react.useState(initial&&typeof initial==='object'&&'provider' in initial&&'model' in initial?harness.selection:initial)};
});
for(const offline of [false,true])for(const selected of ['', 'missing:restored'])it(`Chat activation preserves ${selected||'empty'} selection without discovery; offline=${offline}`,async()=>{
 const model=ollamaModel('fixture:chat',{capabilities:['completion'],model_info:{'general.architecture':'fixture','fixture.context_length':8192}});
 const data=new Map<string,string>();const cache={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
 const discover=vi.fn(async()=>[model]);const options={catalogStorage:()=>cache,ollamaDiscover:discover};
 await createProviderRegistry(undefined,{},options).startDiscovery(['ollama']);
 const registry=createProviderRegistry(undefined,{},options);
 if(offline)discover.mockRejectedValue(new Error('offline'));
 await registry.startDiscovery(['ollama']);
 const startupCalls=discover.mock.calls.length,status=registry.catalogStatus('ollama');
 harness.selection={provider:'ollama',model:selected};
 for(const active of [true,false,true]){
  harness.effects=[];
  const html=renderToStaticMarkup(<SessionChat initialConversation={createManagerConversation()} active={active} title="Fixture" toolRegistry={createBuiltInToolRegistry()} registry={registry} openAIModel="" onOpenAIModelChange={()=>{}} openAIKey="" openCodeKeys={{'opencode-console':''}}/>);
  if(selected)expect(html).toContain(selected);
  const cleanups=harness.effects.filter(effect=>effect.deps.includes(registry)).map(effect=>effect.run());
  await new Promise(resolve=>setTimeout(resolve,0));
  for(const cleanup of cleanups)cleanup?.();
  expect(discover).toHaveBeenCalledTimes(startupCalls);
  expect(registry.catalogStatus('ollama')).toEqual(status);
  expect(registry.get('ollama')!.catalog()).toEqual([model.id]);
 }
 discover.mockResolvedValue([model]);await registry.get('ollama')!.discover!();
 expect(discover).toHaveBeenCalledTimes(startupCalls+1);
 expect(registry.catalogStatus('ollama').state).toBe('available');
});

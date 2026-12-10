"""Build the offline Day 29 report from the owner's private snapshot."""
import json
import statistics
from html import escape
from pathlib import Path

folder = Path(__file__).resolve().parents[1] / 'docs/day29'
data = json.loads((folder / 'day29-results.json').read_text())
configs, questions, runs = data['aggregates'], data['questions'], data['results']
pairs = {(r['configuration'], r['question']): r for r in runs}
assert len(runs) == len(pairs) == 80
assert len(data['warmups']) == 8
assert len({r['configuration'] for r in data['warmups']}) == 8
for c in configs:
    batch = [pairs[c['id'], q['id']] for q in questions]
    assert sum(bool(r['correct']) for r in batch) == c['correct']
    for status in ['success', 'incomplete', 'timeout', 'failed']:
        assert sum(r['status'] == status for r in batch) == c[status]
    for key in ['latencyMs', 'firstVisibleMs', 'loadedModelBytes', 'generationTokensPerSecond']:
        values = [r[key] for r in batch if r[key] is not None]
        assert len(values) == c[key]['n'] and statistics.median(values) == c[key]['median']

def fmt(value, divisor=1):
    return 'N/A' if value is None else f'{value / divisor:.2f}'

def safe(value):
    return escape(str(value)).replace("\n", "&#10;")

models = {m['name']: m for m in data['models']}

def config_label(config):
    family = config['model'].split(':')[0].capitalize()
    size = config['model'].split(':')[1].split('-')[0].upper()
    quant = models[config['model']]['details']['quantization_level']
    return f"{family} {size} · {quant} · {config['context']:,} · {config['template']}"

names = {c['id']: config_label(c) for c in configs}
assert len(set(names.values())) == len(configs)

def table(headers, rows):
    return '<div class="tablewrap"><table><thead><tr>' + ''.join('<th scope="col">'+safe(x)+'</th>' for x in headers) + '</tr></thead><tbody>' + ''.join('<tr>'+''.join(f'<td data-label="{safe(header)}">{safe(value)}</td>' for header, value in zip(headers, row))+'</tr>' for row in rows)+'</tbody></table></div>'

# Inline the canonical dashboard shell so each published report also works offline.
template = (folder.parent / 'day28/day28-llm-benchmark.html').read_text()
head, body = template.split('<nav>', 1)
nav, body = body.split('</nav>', 1)
presentation = body.rsplit('<script>', 1)[1]
sections = ['Overview', 'Comparison', 'Charts', 'Questions', 'Warm-ups', 'Models', 'Method & Limitations']
title = 'Local LLM Optimization Benchmark'
head = head[:head.index('<title>')] + '<title>' + title + head[head.index('</title>'):]
# Only styles specific to the additional Day 29 data and drill-down controls.
detail_styles = """
.grid{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:850px){.grid{grid-template-columns:minmax(0,1fr)}}
.panel .tablewrap{margin-bottom:0}
.tablewrap{max-width:100%}
.tablewrap td,.tablewrap th{padding:7px 5px;text-align:center}
.tablewrap td:first-child,.tablewrap th:first-child{text-align:left;padding-inline:9px;min-width:12ch}
.analysis td:first-child{width:42%;min-width:19ch;text-wrap:pretty}
.analysis td:not(:first-child){white-space:nowrap}
.analysis th{line-height:1.2}
.analysis-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,42rem),1fr));gap:18px;margin:20px 0}
.analysis-grid>*{min-width:0}
.barrow{grid-template-columns:minmax(12ch,45%) minmax(0,1fr) auto}
@media(max-width:520px){.analysis{padding:12px}.tablewrap td,.tablewrap th{padding-inline:4px}.analysis td:first-child{min-width:14ch}}
td[data-label="Digest"]{overflow-wrap:anywhere}
@media(max-width:600px){
 .tablewrap table:not(.matrix){display:block}
 .tablewrap table:not(.matrix) thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 .tablewrap table:not(.matrix) tbody{display:grid;gap:8px}
 .tablewrap table:not(.matrix) tbody tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px}
 .tablewrap table:not(.matrix) td{padding:6px;white-space:normal}
 .tablewrap table:not(.matrix) td:first-child{grid-column:1/-1;background:#e5edef;width:auto;min-width:0;font-weight:600}
 .tablewrap table:not(.matrix) td:not(:first-child)::before{content:attr(data-label);display:block;color:#4c6470;font-size:.85em}
 td[data-label="Digest"]{grid-column:1/-1}
}
.caption{color:#4c6470;font-size:15px}.track{display:flex}
.legend{display:flex;gap:6px;flex-wrap:wrap}.legend span{padding:4px 9px}
.matrix{min-width:74rem;table-layout:fixed}.matrix th:first-child{width:18rem}.matrix td.heat{padding:0}.matrix thead th{text-align:center}
.matrix button{display:block;width:100%;padding:10px 0;border:0;border-radius:0;background:transparent;font:inherit}
.matrix button:hover{background:#0001}.matrix button:focus-visible,.matrix button[data-selected]{outline:3px solid #25659a;outline-offset:-3px}
.correct{background:#addacc}.incorrect{background:#f1b9bf}.partial{background:#f6e2ab}
.timeout{background:#f7bd8f}.unavailable{background:#dce1e4}.error{background:#dfc8ef}
dialog{color:inherit;width:min(760px,96vw);max-height:88vh}dialog::backdrop{background:#162e3b80}
dialog form{float:right}dialog h3{margin:18px 0 4px;font-size:16px}
dialog pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
"""
links = ''.join(f'<a href="#s{i}">{safe(label)}</a>' for i, label in enumerate(sections, 1))
parts = [head.replace('</style>', detail_styles + '</style>'), '<nav>',
         nav.split('<a ', 1)[0].replace('DAY 28', 'DAY 29'), links,
         nav[nav.index('<button'):], '</nav>']

def section(i, content):
    heading = title if i == 0 else sections[i]
    parts.append(f'<section id="s{i+1}"><div class="eyebrow">DAY 29 / {i+1:02}</div><h2>{safe(heading)}</h2>{content}</section>')

totals = [sum(c[k] for c in configs) for k in ['correct','success','incomplete','timeout','failed']]
assert totals == [27,35,41,4,0]
kpis = [(len(runs), 'Measured requests'), (len(configs), 'Configurations'), (totals[0], 'Correct answers'), (totals[1], 'Completed responses')]
overview = '<p class="sub">Eight configurations across ten control questions. Eight warm-ups are excluded.</p><div class="kpis">' + ''.join(
    f'<div class="kpi"><strong>{value}</strong><span>{label}</span></div>' for value, label in kpis) + '</div>'
section(0,overview+'<div class="grid"><article class="panel"><h3>Measured outcomes</h3>'+table(['Measured outcome','Requests','Share of 80'],[(n,v,f'{100*v/80:g}%') for n,v in zip(['Correct','Complete','Incomplete / output limit','Timeout','Error'],totals)])+'''<p>Correctness and transport completion are independent measures.</p></article><article class="panel"><h3>Provisional choice · Qwen3 4B Q8_0</h3><p>qwen3:4b-q8_0 with 4,096 context and the Basic prompt tied the 8B and 14B models at 5/10 correct. It completed 6/10 with zero timeouts. Median total latency was 20.52 s, first visible answer 16.46 s, generation 17.86 tok/s and loaded allocation 5.05 GB.</p><h3>Method</h3><p>Apple M4 Mac mini · 16 GiB unified memory · Ollama 0.40.21. Sequential independent conversations used temperature 0, seed 42, Thinking ON, 1,024 output tokens and a 120 s deadline. No retries, tools or retrieval.</p></article></div>''')
def effective_context(config):
    sizes = {r.get('effectiveLoadedContextTokens') for r in runs if r['configuration'] == config['id']}
    return ' / '.join(str(n) for n in sorted(sizes - {None})) or 'N/A'

def analysis_panel(title, headers, columns, note):
    rows = [[names[c['id']], *columns(c)] for c in configs]
    return '<article class="panel analysis"><h3>'+title+'</h3><p class="caption">'+note+'</p>'+table(['Model configuration', *headers], rows)+'</article>'

panels = [
    analysis_panel('Model configurations', ['Parameters','Quant.','Context','Prompt'],
        lambda c: [models[c['model']]['details']['parameter_size'], models[c['model']]['details']['quantization_level'], c['context'], c['template']], 'Requested context in tokens.'),
    analysis_panel('Answer quality', ['Correct','Incorrect','Accuracy'],
        lambda c: [c['correct'], len(questions)-c['correct'], f"{c['accuracyPercent']:g}%"], 'All ten measured answers per configuration, including incomplete and unanswered cases.'),
    analysis_panel('Execution results', ['Complete','Limit','Timeout','Error','Unanswered'],
        lambda c: [c[k] for k in ('success','incomplete','timeout','failed','unanswered')], 'Limit = output budget exhausted. Unanswered overlaps the terminal outcomes.'),
    analysis_panel('Response latency', ['Visible mean','Visible median','Visible n','Total mean','Total median'],
        lambda c: [fmt(c['firstVisibleMs'][stat],1000) for stat in ('mean','median')] + [c['firstVisibleMs']['n']] + [fmt(c['latencyMs'][stat],1000) for stat in ('mean','median')], 'Seconds. Visible includes only first visible answers. Total includes all ten requests.'),
    analysis_panel('Generation performance', ['Mean','Median'],
        lambda c: [fmt(c['generationTokensPerSecond'][stat]) for stat in ('mean','median')], 'Tokens per second from native generation counters.'),
    analysis_panel('Memory and model size', ['Disk (GB)','Loaded (GB)','Effective context'],
        lambda c: [fmt(models[c['model']]['size'],1e9),fmt(c['loadedModelBytes']['median'],1e9),effective_context(c)], 'Decimal GB. Loaded is median Ollama allocation. Effective context is in tokens.'),
]
comparison = ['<div class="analysis-grid">'+''.join(panels)+'</div>']
comparison_names = {'quantization':'Quantization','size':'Model size','precisionVsSize':'Precision versus model size','context':'Context window','prompt':'Prompt strategy'}
comparison.append('<h3>Analytical comparisons</h3><p>Changes from base to variant. Latency, throughput and allocation compare medians.</p><div class="analysis-grid">')
for group, items in data['comparisons'].items():
    comparison.append('<article class="panel analysis"><h3>'+comparison_names[group]+'</h3>'+table(['Base → variant','Accuracy (pp)','Visible (s)','Speed (tok/s)','Loaded (GB)'], [
        [names[x['base']]+' → '+names[x['variant']],x['accuracyPercentagePoints'],fmt(x['medianVisibleMs'],1000),fmt(x['medianTokensPerSecond']),fmt(x['medianModelAllocationBytes'],1e9)] for x in items])+'</article>')
section(1, ''.join(comparison) + '</div>')

charts=[]
def chart(title, series, maximum=None, stacked=False):
    rows=[]
    values=[[fn(c) for _,fn,_ in series] for c in configs]
    scale=maximum or max(max(row) for row in values)
    for c, row in zip(configs,values):
        labels=' · '.join(f'{label} {v:.2f}'.rstrip('0').rstrip('.') for (label,_,_),v in zip(series,row))
        bars = [f'<i style="width:{100*v/scale}%;background:{color}"></i>' for (_,_,color),v in zip(series,row)]
        if stacked:
            rows.append(f'<div class="barrow"><span>{safe(names[c["id"]])}</span><div class="track">{"".join(bars)}</div><b>{sum(row):g}</b></div><p class="caption">{labels}</p>')
        else:
            for (label,_,_), bar, value in zip(series, bars, row):
                rows.append(f'<div class="barrow"><span>{safe(names[c["id"]])} · {label}</span><div class="track">{bar}</div><b>{fmt(value)}</b></div>')
    charts.append('<article class="panel"><h3>'+title+'</h3>'+''.join(rows)+'</article>')
chart('Quality · requests / 10',[('Correct',lambda c:c['correct'],'#127c74'),('Complete',lambda c:c['success'],'#405bae')],10)
chart('Terminal status · requests / 10',[(k,lambda c,k=k:c[k],color) for k,color in zip(['success','incomplete','timeout','failed'],['#127c74','#dd9c26','#705396','#a22'])],10,True)
chart('Median latency · seconds',[('Visible',lambda c:c['firstVisibleMs']['median']/1000,'#127c74'),('Total',lambda c:c['latencyMs']['median']/1000,'#405bae')])
for title,key,divisor in [('Generation · median tok/s','generationTokensPerSecond',1),('Loaded allocation · median GB','loadedModelBytes',1e9)]:
    chart(title,[('Median',lambda c:c[key]['median']/divisor,'#127c74')])
chart('Output limit · % of 10',[('Share',lambda c:c['outputTruncationRatePercent'],'#b87e19')],100)
section(2,'<div class="grid">'+''.join(charts)+'</div><p>Compare the 4B quantizations, the 4B, 8B and 14B models, and the higher-precision 4B against the 8B model. The 4B context and prompt variants isolate those settings. Visible latency includes only requests with visible answer text. Total latency includes timeouts and incomplete responses.</p>')
rows=[]; dialogs=[]
for c in configs:
    cells=[]
    name = safe(names[c['id']])
    for q in questions:
        r=pairs[c['id'],q['id']]
        key=c['id']+'-'+q['id']
        case_label = f"{name} · {safe(q['id'])}"
        cls={'success':'correct' if r['correct'] else 'incorrect','incomplete':'partial','timeout':'timeout','failed':'error'}.get(r['status'],'unavailable')
        label={'correct':'Correct','incorrect':'Incorrect','partial':'Incomplete','timeout':'Timeout','error':'Error','unavailable':'N/A'}[cls]
        cells.append(f'<td class="heat {cls}"><button aria-haspopup="dialog" data-open="{key}" aria-label="{case_label}: {label}">{label}</button></td>')
        fields=[('Correctness','Correct' if r['correct'] else 'Incorrect'),('Execution status',r['status']),('Question',q['question']),('Expected answer',q['expectedAnswer']),('Rubric','\n'.join(q['criteria'])),('Actual answer',r['answer'] or '(empty answer)'),('Grading note',r.get('gradingNote') or 'No grading note recorded'),('Request settings',json.dumps({k:v for k,v in r['payload'].items() if k!='messages'},indent=2)),('First visible / total (s)',fmt(r['firstVisibleMs'],1000)+' / '+fmt(r['latencyMs'],1000)),('Load / prompt evaluation / generation / provider total (s)',' / '.join(fmt(r.get(k),1e9) for k in ['loadingNs','promptEvaluationNs','generationNs','providerTotalNs'])),('Input / output tokens',' / '.join(str(r[k]) if r.get(k) is not None else 'N/A' for k in ['inputTokens','outputTokens'])),('Native finish reason',(r.get('native') or {}).get('done_reason') or 'N/A')]
        dialogs.append(f'<dialog class="panel" id="{key}" aria-labelledby="title-{key}"><form method="dialog"><button>Close</button></form><h2 id="title-{key}">{case_label} · {label}</h2>'+''.join('<h3>'+name+'</h3><pre>'+safe(val)+'</pre>' for name,val in fields)+'</dialog>')
    rows.append('<tr><th scope="row">'+name+'</th>'+''.join(cells)+'</tr>')
section(3,'<p>Correct and Incorrect indicate completed answers. Incomplete indicates an output limit. Timeout indicates the deadline. Select a result to inspect its answer and grading.</p><div class="legend"><span class="correct">Correct</span><span class="incorrect">Incorrect</span><span class="partial">Incomplete</span><span class="timeout">Timeout</span><span class="unavailable">N/A</span></div><div class="tablewrap"><table class="matrix"><thead><tr><th scope="col">Model configuration</th>'+''.join('<th scope="col">'+safe(q['id'])+'</th>' for q in questions)+'</tr></thead><tbody>'+''.join(rows)+'</tbody></table></div>'+''.join(dialogs))
section(4,table(['Configuration','Client latency (s)','Native load (s)'],[(names[r['configuration']],fmt(r['latencyMs'],1000),fmt(r['loadingNs'],1e9)) for r in data['warmups']]))
section(5,table(['Parameters','Quantization','Disk (GB)','Advertised context','Digest'],[(m['name'],m['details']['parameter_size'],m['details']['quantization_level'],fmt(m['size'],1e9),m['details']['context_length'],m['digest']) for m in models.values()]))
section(6,'''<p>At 4,096 tokens with the Basic prompt, the 4B Q8_0 model gained 30 percentage points over its 4-bit counterpart. The structured prompt gained 20 points, while the task-specific prompt and context changes produced no accuracy gain. The 14B model tied the 4B Q8_0 model on accuracy but timed out four times and used 9.66 GB of loaded allocation.</p><p>Loaded allocation measures the model, not host RAM. Host RAM usage, pressure, RSS, swap, input truncation and reasoning token counts were unavailable. Generation throughput includes native evaluation tokens, including reasoning where present. Thinking consuming the output budget is a hypothesis. Timeouts do not establish an out-of-memory condition. Base weight equivalence for the installed Q4/Q8 variants was unverified. Ten questions support descriptive comparisons only.</p>''')
parts.append("""<script>document.querySelectorAll('[data-open]').forEach(button=>button.addEventListener('click',()=>{document.querySelector('[data-selected]')?.removeAttribute('data-selected');button.setAttribute('data-selected','true');document.getElementById(button.dataset.open).showModal()}));</script>""")
parts.append('<script>' + presentation)
html='\n'.join(parts)
assert data['environment']['endpoint'] not in html
(folder/'local-llm-benchmark.html').write_text(html)

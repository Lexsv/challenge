import { it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChunkingSettings } from './knowledge-base-chunks';
import { defaults } from './knowledge-base-data';
import { confirmRegeneration } from './knowledge-base-workspace';
import type { ChunkBatch } from './knowledge-chunk-config';
const noop=()=>{};
it('labels generation according to the selected document and strategy batch',()=>{
 const base={strategy:'Fixed Size' as const,changeStrategy:noop,value:defaults['Fixed Size'],change:noop,generate:noop,canGenerate:true};
 expect(renderToStaticMarkup(<ChunkingSettings {...base} hasExisting={false}/>)).toContain('>Generate</button>');
 expect(renderToStaticMarkup(<ChunkingSettings {...base} hasExisting/>)).toContain('>Regenerate</button>');
});
it('shows stored batch settings separately from editable generation settings',()=>{
 const batch={file_name:'sample.txt',strategy:'Fixed Size',settings:{size:300,overlap:20,maxInput:1000000,separators:''}} as ChunkBatch;
 const html=renderToStaticMarkup(<ChunkingSettings strategy="Fixed Size" changeStrategy={noop} value={defaults['Fixed Size']} change={noop} generate={noop} canGenerate storedBatch={batch}/>);
 expect(html).toContain('Stored batch settings');
 expect(html).toContain('Chunk size: 300 characters');
 expect(html).toContain('Overlap: 20 characters');
 expect(html).toContain('Settings for future generation');
 expect(html).toContain('value="500"');
});
it('keeps missing-only generation accessible inside chunking settings',()=>{
 const html=renderToStaticMarkup(<ChunkingSettings strategy="Fixed Size" changeStrategy={noop} value={defaults['Fixed Size']} change={noop} generate={noop} canGenerate missingAction={<button>Generate missing chunks</button>}/>);
 expect(html).toContain('Generate missing chunks');
});
it('requires confirmation only for an existing batch and respects cancellation',()=>{
 const confirm=vi.fn().mockReturnValue(false);
 expect(confirmRegeneration('Fixed Size',false,confirm)).toBe(true);
 expect(confirm).not.toHaveBeenCalled();
 expect(confirmRegeneration('Structure-based',true,confirm)).toBe(false);
 expect(confirm).toHaveBeenCalledWith(expect.stringContaining('approval'));
});

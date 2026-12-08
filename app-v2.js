import { Wllama, LoggerWithoutDebug } from './wllama.js';

const baseUrl='https://huggingface.co/QuantFactory/SmolLM2-135M-Instruct-GGUF/resolve/476854d00ede130660aba430d15f9347ad2e7d0e/SmolLM2-135M-Instruct.Q8_0.gguf';
const wasmUrl=new URL('wllama.wasm',import.meta.url).href;
const adapterUrl=new URL('round2.gguf',import.meta.url).href;
const $=id=>document.getElementById(id);
const system='Extract data from the provided document only. Return one JSON object matching the schema with no extra text. Copy exact values and preserve JSON types.';
const types={vendor:'string',total:'number',quantity:'integer'};
const sample={doc:'Invoice INV-4873 | Vendor: Fern Office | Quantity: 18 | Total: USD 263.72\n\nInvoice INV-4872 | Vendor: Slate Paper | Quantity: 7 | Total: USD 341.46\n\nInvoice INV-4882 | Vendor: Pine Components | Quantity: 22 | Total: USD 137.94',id:'INV-4872',answer:{vendor:'Slate Paper',total:341.46,quantity:7}};
function loadExample() {
  $('doc').value=sample.doc;
  $('invoice').value=sample.id;
  for(const c of document.querySelectorAll('[name=field]')) c.checked=true;
  showExpected();
}
function showExpected(){
  const show=$('doc').value===sample.doc && $('invoice').value.trim()===sample.id;
  $('expected').hidden=!show;
  if(show) $('expected').textContent='Sample answer for the selected fields: '+JSON.stringify(Object.fromEntries(selectedFields().map(k=>[k,sample.answer[k]])));
}
function selectedFields(){ return [...document.querySelectorAll('[name=field]:checked')].map(c=>c.value); }
$('example').addEventListener('click',loadExample);
$('form').addEventListener('input',showExpected);
loadExample();
function buildPrompt(doc,id,fields){
  const schema={type:'object',properties:Object.fromEntries(fields.map(k=>[k,{type:types[k]}])),required:fields,additionalProperties:false};
  const safe=s=>s.replaceAll('<|','< |');
  return '<|im_start|>system\n'+system+'<|im_end|>\n<|im_start|>user\nDocument:\n'+safe(doc)+'\n\nQuestion: Find invoice '+safe(id)+'; return only '+fields.join(', ')+'.\nJSON schema: '+JSON.stringify(schema)+'<|im_end|>\n<|im_start|>assistant\n';
}
function isSchema(raw, fields) {
  try {
    const data=JSON.parse(raw);
    if(data===null||Array.isArray(data)||typeof data!=='object'||Object.keys(data).length!==fields.length)return false;
    return fields.every(k=>types[k]==='integer'?Number.isInteger(data[k]):typeof data[k]===types[k]&&(types[k]!=='number'||Number.isFinite(data[k])));
  } catch {return false;}
}
let baseDownload;
function getBaseBlob(){
  if(!baseDownload){
    baseDownload=(async ()=>{
      const response=await fetch(baseUrl,{signal:AbortSignal.timeout(180000)});
      if(!response.ok)throw Error('Base model download failed ('+response.status+').');
      if(!response.body)return response.blob();
      const reader=response.body.getReader();
      const total=Number(response.headers.get('content-length'));
      let loaded=0;
      const chunks=[];
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        chunks.push(value);
        loaded+=value.byteLength;
        $('status').textContent=total?'Downloading base weights… '+Math.min(100,Math.floor(loaded/total*100))+'%':'Downloading base weights… '+Math.round(loaded/1e6)+' MB';
      }
      return new Blob(chunks,{type:'application/octet-stream'});
    })().catch(e=>{baseDownload=undefined;throw e;});
  }
  return baseDownload;
}
async function infer(mode,prompt,fields){
  const label=mode==='base'?'Base model':'Round 2';
  const model=new Wllama({default:wasmUrl},{suppressNativeLog:true, logger:LoggerWithoutDebug});
  try{
    $('status').textContent='Loading '+label+'…';
    let lora=[];
    if(mode==='tuned'){
      const response=await fetch(adapterUrl,{signal:AbortSignal.timeout(90000)});
      if(!response.ok)throw Error('The Round 2 adapter could not be downloaded ('+response.status+').');
      lora=[{blob:await response.blob(),scale:1}];
    }
    const blob=await getBaseBlob();
    $('status').textContent='Initializing '+label+'…';
    await model.loadModel([blob],{n_ctx:2304,n_threads:1,n_gpu_layers:0,lora_adapters:lora});
    $('status').textContent=label+' is generating…';
    const start=performance.now();
    const answer=await model.createCompletion({prompt,temperature:0,max_tokens:64,stop:['<|im_end|>']});
    const raw=answer.choices[0].text.trim();
    $(mode+'-out').textContent=raw||'(Empty output)';
    $(mode+'-meta').textContent=(isSchema(raw,fields)?'Matches JSON schema':'Does not match JSON schema')+' · '+((performance.now()-start)/1000).toFixed(1)+' s generation';
  }finally{
    await model.exit().catch(()=>{});
  }
}
$('form').addEventListener('submit',async e=>{
  e.preventDefault();
  const doc=$('doc').value.trim(), id=$('invoice').value.trim(), fields=selectedFields();
  if(!fields.length||!doc||!id){$('status').textContent='Enter invoice text and ID, and select at least one field.';return;}
  if(!/^[A-Za-z0-9_-]{1,40}$/.test(id)){$('status').textContent='Use letters, digits, hyphens, or underscores for the invoice ID.';return;}
  const controls=[...$('form').elements];
  controls.forEach(c=>c.disabled=true);
  for(const m of ['base','tuned']){$(m+'-out').textContent='Waiting…';$(m+'-meta').textContent='Not run yet';}
  const errors=[];
  try{
    const prompt=buildPrompt(doc,id,fields);
    for(const mode of ['base','tuned']) {
      try{await infer(mode,prompt,fields);}
      catch(err){errors.push(mode);$(mode+'-meta').textContent='Run failed';$(mode+'-out').textContent=err.message||String(err);}
    }
    $('status').textContent=errors.length?'Could not finish '+errors.join(' and ')+'. See the details below.':'Both live runs complete.';
  }finally{controls.forEach(c=>c.disabled=false);}
});

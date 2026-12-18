'use strict';
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]);
const sourceHash=()=>createHash('sha256').update(fs.readFileSync(path.join(root,'content.js'))).digest('hex');
const originalSourceHash=sourceHash();
const input=fs.readFileSync(path.join(root,'tests/automatic-content.test.cjs'),'utf8');
const cutoff=input.indexOf("for(const mode of ['native','local','toolbar'])test(");
assert(cutoff>0);
const p=path.join(root,'tests/.independent-focus-guard-harness.cjs');
const mod=new Module(p,module);mod.filename=p;mod.paths=Module._nodeModulePaths(path.dirname(p));
mod._compile(input.slice(0,cutoff)+'\nmodule.exports={browser};',p);
async function run(kind){
  const h=await mod.exports.browser('toolbar');const layout=h.enableScrollLayout();
  assert.equal((await h.arm()).ok,true);await h.advance(120000);
  h.m.now=130000;h.finish();await h.advance(240000);
  h.m.now=250000;h.finish();
  assert.equal(h.m.clicks,2);
  const el=(tag,attrs,parent)=>({...h.foreignControl,tagName:tag,attrs,parentElement:parent});
  if(kind==='unknown active role')h.document.activeElement=el('DIV',{role:'unknown-widget',tabindex:'0'},layout.main);
  if(kind==='application ancestor')h.document.activeElement=el('SPAN',{tabindex:'0'},el('DIV',{role:'application'},layout.main));
  if(kind==='expanded reply More'){
    const more=h.toolbarRows.at(-1).at(-1);more.attrs['aria-expanded']='true';h.document.activeElement=more;
  }
  if(kind==='nested visible document dialog'){
    const article=el('ARTICLE',{'data-message-author-role':'assistant'},layout.main);
    const dialog=el('DIV',{role:'dialog','aria-modal':'true'},article);
    const previous=h.document.querySelectorAll;
    h.document.querySelectorAll=q=>q.includes('[role="dialog"]')?[...previous(q),dialog]:previous(q);
    h.document.activeElement=layout.main;
  }
  await h.advance(360000);const state=await h.get();
  return {kind,sends:state.sentCount,state:state.t.kind,paused:state.t.paused,keys:h.local.nex040History.keys.length,blocked_as_required:state.sentCount===2};
}
(async()=>{
  const results=[];for(const kind of ['unknown active role','application ancestor','expanded reply More','nested visible document dialog'])results.push(await run(kind));
  assert.equal(sourceHash(),originalSourceHash,'Source changed during independent probe');
  console.log(JSON.stringify({root,content_sha256:originalSourceHash,results},null,2));
  if(process.argv.includes('--require-guards'))assert(results.every(r=>r.blocked_as_required),'Active widget/menu/dialog guards must hold');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});

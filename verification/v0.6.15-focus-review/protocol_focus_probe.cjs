// Independent integrated regression probe. Loads the actual content/background
// scripts through the unchanged repository harness; no runtime source is patched.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]);
const fixture=path.join(root,'tests/automatic-content.test.cjs');
const testText=fs.readFileSync(fixture,'utf8');
const boundary="for(const mode of ['native','local','toolbar'])test(";
const at=testText.indexOf(boundary);
assert(at>0,'Known harness boundary must be present');
const modulePath=path.join(root,'tests/.independent-focus-harness.cjs');
const loaded=new Module(modulePath,module);
loaded.filename=modulePath;
loaded.paths=Module._nodeModulePaths(path.dirname(modulePath));
loaded._compile(testText.slice(0,at)+'\nmodule.exports={browser};\n',modulePath);
const {browser}=loaded.exports;

async function twoSends(){
  const h=await browser('toolbar');
  const layout=h.enableScrollLayout();
  assert.equal((await h.arm()).ok,true);
  await h.advance(120000);
  assert.equal(h.m.clicks,1);
  h.m.now=130000;h.finish();
  await h.advance(240000);
  assert.equal(h.m.clicks,2);
  h.m.now=250000;h.finish();
  return {h,layout};
}

async function passiveRecovery(){
  const {h,layout}=await twoSends();
  h.m.now=260000;h.dialog(true);
  await h.advance(360000);
  const dialog=await h.get();
  h.m.now=360001;h.visibility(false);
  h.dialog(false);
  await h.advance(480001);
  const hidden=await h.get();
  h.m.now=480002;
  layout.main.attrs.tabindex='-1';
  h.document.activeElement=layout.main;
  h.visibility(true);
  await h.advance(495002);
  const first=await h.get();
  await h.advance(720002);
  const final=await h.get();
  return {scenario:'two sends then dialog, hidden tab, passive main focus',
    source_event_limits:'Browser DOM/clock/transport are simulated; actual extension scripts run unchanged.',
    before:{sends:2},dialog:{kind:dialog.t.kind,paused:dialog.t.paused},
    hidden:{kind:hidden.t.kind,paused:hidden.t.paused},
    after_restore:{sends:first.sentCount,kind:first.t.kind,next_due:first.t.nextDue},
    after_additional_checks:{sends:final.sentCount,kind:final.t.kind,paused:final.t.paused,uncertain:final.uncertain,keys:h.local.nex040History.keys.length,next_due:final.t.nextDue},
    recovered:first.sentCount===3};
}

async function focusOutRecovery(){
  const {h}=await twoSends();
  h.document.activeElement=h.foreignControl;
  await h.advance(360000);
  const held=await h.get();
  h.m.now=360001;
  const hasListener=typeof h.events.focusout==='function';
  h.document.activeElement=h.document.body;
  h.events.focusout?.({type:'focusout',target:h.foreignControl,relatedTarget:null,isTrusted:true});
  await h.advance(375001);
  const after=await h.get();
  return {scenario:'competing control blurs to page body without new focusin',
    held:{kind:held.t.kind,sends:held.sentCount,next_due:held.t.nextDue},
    focusout_listener:hasListener,after:{kind:after.t.kind,sends:after.sentCount,next_due:after.t.nextDue},
    recovered:after.sentCount===3};
}

async function documentLauncherRecovery(){
  const {h,layout}=await twoSends();
  // Structural fixture for a saved-file reference in an assistant response.
  // No transcript, real file ID or document body is read by this fixture.
  const message={...h.foreignControl,tagName:'ARTICLE',attrs:{'data-message-author-role':'assistant'},parentElement:layout.main};
  const launcher={...h.foreignControl,tagName:'A',attrs:{href:'https://chatgpt.com/library?file_id=fixture',tabindex:'0'},parentElement:message};
  h.m.now=260000;h.document.activeElement=launcher;h.dialog(true);
  await h.advance(360000);
  h.m.now=360001;h.dialog(false);
  h.document.activeElement=launcher;
  h.events.focusin?.({type:'focusin',target:launcher,isTrusted:true});
  await h.advance(375001);
  const state=await h.get();
  return {scenario:'closed document preview restores focus to an assistant saved-file link',
    after:{kind:state.t.kind,sends:state.sentCount,paused:state.t.paused,next_due:state.t.nextDue,keys:h.local.nex040History.keys.length},
    recovered:state.sentCount===3};
}

(async()=>{
  const results=[await passiveRecovery(),await focusOutRecovery(),await documentLauncherRecovery()];
  const receipt={root,content_sha256:createHash('sha256').update(fs.readFileSync(path.join(root,'content.js'))).digest('hex'),results};
  console.log(JSON.stringify(receipt,null,2));
  if(process.argv.includes('--expect-recovered'))assert(results.every(r=>r.recovered),'Every restored passive-focus scenario must recover');
  if(process.argv.includes('--expect-stalled'))assert(results.every(r=>!r.recovered),'Baseline must reproduce both failures');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});

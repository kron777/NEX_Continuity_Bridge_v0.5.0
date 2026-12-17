'use strict';
const $=id=>document.getElementById(id), C=NexBridgeCore;
const say=text=>$('feedback').textContent=text;
const cfg=()=>C.config({task:$('task').value,mode:$('intent').value,delta:$('delta').value,autoFill:$('autoFill').checked});
const active=async()=> (await chrome.tabs.query({active:true,currentWindow:true}))[0];
async function call(type,data={}){
  const r=await chrome.runtime.sendMessage({type,...data});
  if(!r?.ok)throw Error(r?.error||'Bridge unavailable. Check the tab and try again.');
  return r;
}
let initialized=false,busy=false,loading=false,last=null;
function preview(){
  try{$('prompt').value=C.prompt(cfg());$('copy').disabled=false;}
  catch{$('prompt').value='';$('copy').disabled=true;}
}
async function refresh(){
  if(loading||busy)return;
  loading=true;
  try{
    const [tab,r]=await Promise.all([active(),call('get')]);
    if(busy)return;
    last=r;
    const t=r.t, watching=t&&!t.paused;
    const here=t?.id===tab?.id&&t?.path===C.targetPath(tab?.url);
    if(!initialized){
      $('task').value=r.cfg.task;$('intent').value=r.cfg.mode;$('delta').value=r.cfg.delta;$('autoFill').checked=r.cfg.autoFill;
      initialized=true;preview();
    }
    for(const id of ['task','intent','delta','autoFill'])$(id).disabled=!!watching||r.uncertain;
    $('arm').disabled=!!watching||r.uncertain||!C.targetPath(tab?.url)||!!tab?.incognito||tab?.status!=='complete';
    $('stop').disabled=!t;
    $('pick').disabled=$('arm').disabled;
    $('resolve').hidden=!r.uncertain;
    $('newChat').hidden=!(here&&t?.paused&&t.kind==='length'&&!r.uncertain);
    const elapsed=t?Math.max(0,Math.floor((Date.now()-t.last)/1000)):0;
    $('mode').textContent=r.uncertain?'CHECK DRAFT':!t&&tab?.status==='loading'?'LOADING':!t?'NOT ARMED':t.paused?'PAUSED':here&&t.reminders?'WATCHING · REMINDERS ONLY':here&&t.rowMode?'WATCHING · REPLY TOOLBAR':here&&t.local?'WATCHING · LOCAL MODE':here&&t.kind==='identity'?'WATCHING · WAITING FOR ID':here?'WATCHING THIS CHAT':'WATCHING ANOTHER TAB';
    $('mode').dataset.hold=String(Number(!!t?.paused||r.uncertain));
    $('status').textContent=r.uncertain?'Check the composer before continuing':t?C.labels[t.kind]:tab?.status==='loading'?'Wait for the tab to finish loading':C.targetPath(tab?.url)?'Arm to watch the next reply':'Open a saved ChatGPT conversation';
    $('progress').value=watching?Math.min(120,elapsed):0;
    $('detail').textContent=watching?(elapsed>135?'Check overdue · inspect tab':('Next check in '+Math.max(0,120-elapsed)+' s'))+' · '+t.checks+' checks':'One conversation only';
    $('count').textContent=r.count+' drafts total';
    $('log').replaceChildren(...r.history.map(([at,txt])=>{const li=document.createElement('li');li.textContent=new Date(at).toLocaleString()+' · '+txt;return li;}));
  }catch(e){say(e.message);$('arm').disabled=true;}
  finally{loading=false;}
}
function action(id,fn){
  $(id).onclick=async()=>{
    if(busy)return;busy=true;$(id).disabled=true;say('');
    try{await fn();}catch(e){say(e.message);}
    finally{busy=false;$(id).disabled=false;await refresh();}
  };
}
for(const id of ['task','intent','delta','autoFill'])$(id).oninput=()=>{say('');preview();};
async function editorAction(type){
  const tab=await active(),path=C.targetPath(tab?.url);
  if(!path||tab.incognito)throw Error('Open a saved chat in a regular tab.');
  let r;
  try{r=await chrome.tabs.sendMessage(tab.id,{type,path},{frameId:0});}
  catch{throw Error('Refresh the chat tab after updating the extension.');}
  if(!r?.ok)throw Error('Stop monitoring and close extra panels before selecting an input.');
  return r;
}
action('pick',async()=>{await editorAction('pick');window.close();});
action('inspect',async()=>{
  const r=await editorAction('inspect');
  say('Inputs '+(r.inputs===2?'2+':r.inputs)+' · '+(C.reasons[r.reason]||'Check the page')+' · Toolbars '+r.rows+' · Turn ID '+(r.turn?'found':'unavailable')+' · Feedback pairs '+r.pairs+(r.local?(r.observed?' · Generation seen':' · Waiting for manual Send'):''));
});
action('arm',async()=>{
  const tab=await active();
  const request={type:'arm',tabId:tab.id,path:C.targetPath(tab.url),cfg:cfg()};
  // Keep the popup open for a bounded load check. No monitor, draft or
  // reservation exists during this wait. Only one request at a time.
  for(let n=0;n<=15;n++){
    const result=await chrome.runtime.sendMessage(request);
    if(result?.ok){
      if(result.rowMode)return say('Toolbar detected. Send with Enter and keep this tab visible. Review the next draft before sending.');
      if(result.local)return say('Local mode. Send a message yourself and keep this tab visible. A new feedback pair is required.');
      if(result.reminders)return say('No reply ID or usable feedback pair. Send manually with Enter and stay on this tab. A detected generation ending can prompt review only.');
      if(result.waiting)return say('Monitoring only. Leave the chat visible. The first identified reply sets the starting point without filling a draft.');
      break;
    }
    if(!result?.retry||n===15)throw Error(result?.error||'Could not connect to this chat.');
    say('Waiting for the chat to load. Checking for '+(15-n)+' s. Keep this popup open.');
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  say('Armed. The current reply is the starting point. Review the next draft before sending.');
});
action('stop',async()=>{await call('stop');say('Stopped. Your composer was left alone.');});
action('resolve',async()=>{
  if(confirm('Have you checked the draft in the monitored chat? This stops monitoring and keeps the previous turn blocked.')){
    await call('resolve');say('Reviewed. Re-arm for future replies.');
  }
});
action('copy',async()=>{await navigator.clipboard.writeText(C.prompt(cfg()));say('Copied. Review before sending.');});
action('newChat',async()=>{
  if(!confirm('Save your checkpoint first. Open a blank tab and copy a G-0 review prompt? No history or files will be transferred.'))return;
  const tab=await active(),r=await call('get');
  if(!r.t?.paused||r.t.kind!=='length'||r.t.id!==tab.id||r.t.path!==C.targetPath(tab.url)||r.uncertain||!last)throw Error('Check the original tab first.');
  await navigator.clipboard.writeText(C.prompt({task:'G-0'}));
  await call('stop');await chrome.tabs.create({url:'https://chatgpt.com/'});
});
refresh();setInterval(refresh,1000);

'use strict';
const $=id=>document.getElementById(id), C=NexBridgeCore;
const say=text=>$('feedback').textContent=text;
const cfg=()=>C.config({task:$('task').value,mode:$('intent').value,delta:$('delta').value,autoFill:$('autoSend').checked||$('autoFill').checked,autoSend:$('autoSend').checked});
const active=async()=> (await chrome.tabs.query({active:true,currentWindow:true}))[0];
async function call(type,data={}){
  const r=await chrome.runtime.sendMessage({type,...data});
  if(!r?.ok)throw Error(r?.error||'Bridge unavailable. Check the tab and try again.');
  return r;
}
let initialized=false,busy=false,loading=false,last=null,armAttempt=0;
function preview(){
  const automatic=$('autoSend').checked;
  if(automatic)$('autoFill').checked=true;
  $('autoFill').disabled=automatic||!!(last?.t&&!last.t.paused)||!!last?.uncertain;
  for(const id of ['intent','delta']){
    $(id).disabled=automatic||!!(last?.t&&!last.t.paused)||!!last?.uncertain;
    $(id).title=automatic?'Applies to the manual JSON prompt':'';
  }
  $('arm').textContent=automatic?'Start automatic continuation':'Arm this chat';
  $('promptTitle').textContent=automatic?'Automatic continuation prompt':'Phase 0 prompt';
  $('copy').textContent=automatic?'Copy prompt':'Copy JSON';
  $('modeHelp').textContent=automatic?'Checks every 120 seconds. A due continuation resumes when the chat is ready; replies never overlap.':$('autoFill').checked?'Checks every 120 seconds. Prepares one draft per new reply; you press Send.':'Checks every 120 seconds. Notifies you after a new reply; you prepare and send the prompt.';
  $('modeNote').textContent=automatic?'Keep this chat visible and focused, with the computer and browser on. Automatic mode sends the continuation shown above. Navigation, errors or an uncertain send pause the monitor.':'Keep this chat visible and focused. Review the work before you press Send. Stop if progress stalls or a hold applies.';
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
    const inFlight=watching&&['pending','sending'].includes(t.kind);
    const uncertain=r.uncertain&&!inFlight;
    const here=t?.id===tab?.id&&t?.path===C.targetPath(tab?.url);
    if(!initialized){
      $('task').value=r.cfg.task;$('intent').value=r.cfg.mode;$('delta').value=r.cfg.delta;$('autoFill').checked=r.cfg.autoFill;$('autoSend').checked=r.cfg.autoSend===true;
      initialized=true;preview();
    }
    for(const id of ['task','intent','delta','autoFill','autoSend'])$(id).disabled=!!watching||r.uncertain;
    if($('autoSend').checked)for(const id of ['autoFill','intent','delta'])$(id).disabled=true;
    $('arm').disabled=!!watching||r.uncertain||!C.targetPath(tab?.url)||!!tab?.incognito||tab?.status!=='complete';
    $('stop').disabled=false;
    $('pick').disabled=$('arm').disabled;
    $('returnToChat').hidden=!watching;
    $('popupNote').hidden=!(watching&&t.cfg.autoSend);
    $('resolve').hidden=!uncertain;
    $('newChat').hidden=!(here&&t?.paused&&t.kind==='length'&&!r.uncertain);
    const elapsed=t?Math.max(0,Math.floor((Date.now()-t.last)/1000)):0;
    const remaining=t?Math.max(0,Math.ceil((C.dueAt(t)-Date.now())/1000)):120;
    const due=watching&&t.cfg.autoSend&&C.dueAt(t)<=Date.now();
    const watchLabel=t?.cfg?.autoSend?'AUTO':'WATCHING';
    $('mode').textContent=uncertain?'CHECK LAST ACTION':!t&&tab?.status==='loading'?'LOADING':!t?'NOT ARMED':t.paused?'PAUSED':here&&t.reminders?'WATCHING · REMINDERS ONLY':here&&t.rowMode?watchLabel+' · REPLY TOOLBAR':here&&t.local?watchLabel+' · LOCAL MODE':here&&t.kind==='identity'?watchLabel+' · WAITING FOR ID':here?watchLabel+' THIS CHAT':watchLabel+' ANOTHER TAB';
    $('mode').dataset.hold=String(Number(!!t?.paused||uncertain));
    const stateLabel=t?.kind==='baseline'&&t.kickoff?'First continuation pending · no manual message needed':['draft','reconnecting','tracking'].includes(t?.kind)&&t.reason?C.reasons[t.reason]:t?C.statusLabel(t.kind,t.reason):null;
    $('status').textContent=uncertain?(stateLabel||'Check the conversation and composer before continuing'):t?stateLabel:tab?.status==='loading'?'Wait for the tab to finish loading':C.targetPath(tab?.url)?($('autoSend').checked?'Start when the latest reply is finished':'Arm to watch the next reply'):'Open a saved ChatGPT conversation';
    $('resolve').textContent=t?.cfg?.autoSend?'Review uncertain send':'Review uncertain draft';
    $('progress').value=watching?(t.cfg.autoSend?Math.max(0,120-remaining):Math.min(120,elapsed)):0;
    $('detail').textContent=watching?(due?'Continuation due · resumes when ready':elapsed>135?'Check overdue · inspect tab':('Next check in '+remaining+' s'))+' · '+t.checks+' checks':'One conversation only';
    $('count').textContent=(r.sentCount||0)+' sent · '+(r.count||0)+' prepared';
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
for(const id of ['task','intent','delta','autoFill','autoSend'])$(id).oninput=()=>{say('');preview();};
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
$('returnToChat').onclick=()=>window.close();
function focusDetail(summary){
  if(!summary||typeof summary!=='object')return '';
  // Keep this diagnostic structural: never echo labels, values, URLs or any
  // unrecognised page string, even from an older or incompatible content script.
  const kinds=new Map([
    ['page','page'],['composer','chat input'],['reply-toolbar','reply action'],
    ['conversation','conversation surface'],['document-link','saved document link'],
    ['returned-control','returned preview or link control'],
    ['inactive','inactive page surface'],['other','other interactive control']
  ]);
  const label=kinds.get(summary.kind);
  if(!label)return '';
  const tags=new Set(['A','BUTTON','DIV','MAIN','SECTION','ARTICLE','P','SPAN','FORM',
    'INPUT','TEXTAREA','SELECT','SUMMARY','DIALOG','IFRAME','OTHER']);
  const roles=new Set(['button','link','textbox','searchbox','combobox','listbox','menu',
    'menuitem','option','dialog','alertdialog','main','region','group','tab','tablist',
    'checkbox','radio','switch','slider','spinbutton','tree','treeitem','grid','gridcell','toolbar','other']);
  const scopes=new Map([['page','page'],['composer','chat input'],
    ['conversation','main conversation'],['dialog','dialog'],['outside','outside conversation'],['unknown','unknown location']]);
  const details=[tags.has(summary.tag)?summary.tag:null,roles.has(summary.role)?summary.role:null,
    scopes.get(summary.scope)].filter(Boolean);
  return ' · Focused item: '+label+(details.length?' ('+details.join('; ')+')':'');
}
action('inspect',async()=>{
  const r=await editorAction('inspect');
  const automatic=last?.t?.cfg?.autoSend===true;
  const focusNote=r.visible===false?'Tab hidden':r.focused===false?'Page focus held by another surface (including this popup)':r.activeControl===true?'Another control has focus':r.focused===true?'Page focused':'Focus status unavailable; refresh after updating';
  const localNote=!r.local?'':r.initialPending===true?' · First automatic continuation pending':r.observed?' · Generation seen':automatic?' · Waiting for verified reply completion':' · Waiting for manual Send';
  const trackingNote=automatic&&C.reasons[r.trackingReason]?' · '+C.reasons[r.trackingReason]:'';
  const toolbarNotes={'no-baseline':'Not tracking a toolbar yet',missing:'Latest toolbar missing',
    'unknown-action':'Unrecognised or conflicting reply action',match:'Reply action family matches',
    ungrouped:'Reply controls lack a matching group','anchor-changed':'Copy, Share or More could not be matched'};
  const toolbar=r.toolbar,latest=toolbar?.latest;
  const toolbarNote=!latest?'':' · Actions '+(toolbar.baseline?.count??'?')+' → '+latest.count+
    ' ('+latest.actions.filter(action=>['copy','positive','negative','feedback','audio','share','more','optional','unlabelled','unknown','conflict','ambiguous'].includes(action)).join('/')+')'+
    ' · '+(toolbarNotes[toolbar.comparison]||'Check reply controls');
  const versionNote=r.version===C.VERSION?'':' · Popup '+C.VERSION+'; refresh this chat to match page code';
  say('Page code '+(r.version||'older version; refresh this tab')+versionNote+' · Inputs '+(r.inputs===2?'2+':r.inputs)+' · '+(C.reasons[r.reason]||'Check the page')+' · '+focusNote+focusDetail(r.focusSummary)+' · Toolbars '+r.rows+' · Turn ID '+(r.turn?'found':'unavailable')+' · Feedback pairs '+r.pairs+localNote+trackingNote+toolbarNote);
});
action('arm',async()=>{
  const attempt=++armAttempt;
  const tab=await active();
  if(attempt!==armAttempt)return;
  const request={type:'arm',tabId:tab.id,path:C.targetPath(tab.url),cfg:cfg()};
  // Keep the popup open for a bounded load check. No monitor, draft or
  // reservation exists during this wait. Only one request at a time.
  for(let n=0;n<=15;n++){
    if(attempt!==armAttempt)return;
    const result=await chrome.runtime.sendMessage(request);
    if(attempt!==armAttempt){if(result?.ok)await call('stop');return;}
    if(result?.ok){
      if(request.cfg.autoSend){
        say('Automatic continuation started. Returning to the chat; the monitor keeps running.');
        window.close();return;
      }
      if(!request.cfg.autoFill)return say('Reminders armed. Send a message yourself and keep this tab visible. A new completed reply prompts a reminder; nothing is sent automatically.');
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
$('stop').onclick=async()=>{
  ++armAttempt;
  say('Stopping…');
  try{await call('stop');say('Stopped. Existing drafts and sent messages stay in the conversation.');}
  catch(e){say(e.message);}
  finally{await refresh();}
};
action('resolve',async()=>{
  if(confirm('Have you checked the monitored conversation and composer? This stops monitoring and keeps the previous reply blocked from another automatic attempt.')){
    await call('resolve');say('Reviewed. Re-arm for future replies.');
  }
});
action('copy',async()=>{const options=cfg();await navigator.clipboard.writeText(C.prompt(options));say(options.autoSend?'Continuation prompt copied.':'Copied. Review before sending.');});
action('newChat',async()=>{
  if(!confirm('Save your checkpoint first. Open a blank tab and copy a G-0 review prompt? No history or files will be transferred.'))return;
  const tab=await active(),r=await call('get');
  if(!r.t?.paused||r.t.kind!=='length'||r.t.id!==tab.id||r.t.path!==C.targetPath(tab.url)||r.uncertain||!last)throw Error('Check the original tab first.');
  await navigator.clipboard.writeText(C.prompt({task:'G-0',autoSend:false}));
  await call('stop');await chrome.tabs.create({url:'https://chatgpt.com/'});
});
refresh();setInterval(refresh,1000);

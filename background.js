importScripts('core.js');
const C = NexBridgeCore;
const S='nex060Tab', L='nex040History';
let chain=Promise.resolve();
const pageChecks=new Map(),PAGE_REPLY_MS=2000;
function serial(fn) {
  const p=chain.then(fn);
  chain=p.catch(()=>{});
  return p;
}
async function load(){
  const [s,l]=await Promise.all([chrome.storage.session.get(S),chrome.storage.local.get(L)]);
  return {t:s[S]||null,h:l[L]||{cfg:C.config({autoSend:true}),keys:[],events:[],pending:null,count:0,sentCount:0}};
}
async function save(t,h){
  // The durable reservation goes first. A stopped worker can lose permission, never gain an extra attempt.
  await chrome.storage.local.set({[L]:h});
  await chrome.storage.session.set({[S]:t});
}
function log(h,msg){h.events.unshift([Date.now(),msg]);h.events.length=Math.min(h.events.length,60);}
function timing(t,now=Date.now()){
  const nextDue=C.dueAt(t);
  // An overdue hold may be woken by a guarded page transition. Its timer
  // fallback still waits 120 seconds rather than repeatedly polling at zero.
  return {nextDue,delay:nextDue>now?nextDue-now:C.POLL_MS};
}
async function badge(t,txt){
  try{
    await chrome.action.setBadgeBackgroundColor({tabId:t.id,color:t.paused?'#aa5823':'#146954'});
    await chrome.action.setBadgeText({tabId:t.id,text:txt});
  }catch{}
}
async function notify(t){
  try{await chrome.notifications.create('nex040-'+t.id,{type:'basic',iconUrl:chrome.runtime.getURL('icon.png'),
      title:'NEX · '+t.cfg.task,message:C.statusLabel(t.kind,t.reason)});}catch{}
}
async function end(t,h,kind,reason=null){
  t.paused=true;t.kind=kind;t.reason=C.reasonCode(reason);
  log(h,C.statusLabel(kind,t.reason));await save(t,h);await badge(t,'HOLD');await notify(t);
  return {armed:false};
}
function loadingSnapshot(t){
  return {id:t.id,path:t.path,arm:t.arm,doc:t.doc,epoch:t.loadingEpoch};
}
function sameLoadingSession(t,s){
  return !!t&&!t.paused&&t.id===s.id&&t.path===s.path&&t.arm===s.arm&&
    t.doc===s.doc&&t.loadingEpoch===s.epoch;
}
function missingCommittedUrlWhileLoading(tab,path){
  // Tab.url is optional metadata. Its absence while loading is not evidence
  // of another route. Wait for completion and the original document proof;
  // any known committed or pending destination must still match exactly.
  return tab.status==='loading'&&(tab.url===undefined||tab.url==='')&&
    (tab.pendingUrl===undefined||tab.pendingUrl===''||C.targetPath(tab.pendingUrl)===path);
}
async function markLoading(t,h,newEvent=false){
  if(t.loading&&!newEvent)return;
  if(!t.loading)t.beforeLoading={kind:t.kind,reason:t.reason||null};
  const first=!t.loading;
  t.loading=true;t.loadingEpoch=(t.loadingEpoch||0)+1;
  t.kind='loading';t.reason='tab-loading';
  if(first)log(h,C.statusLabel(t.kind,t.reason));
  await save(t,h);await badge(t,'WAIT');
}
function pageReply(id,message){
  // Content replies synchronously. A lost page must not hold the serial
  // state queue (and Stop) while Chrome waits for an unavailable listener.
  return new Promise(resolve=>{
    let finished=false;
    const finish=value=>{if(finished)return;finished=true;clearTimeout(timeout);resolve(value);};
    const timeout=setTimeout(()=>finish(null),PAGE_REPLY_MS);
    Promise.resolve().then(()=>chrome.tabs.sendMessage(id,message,{frameId:0})).then(finish,()=>finish(null));
  });
}
function identityReason(reply,t){
  if(!reply||typeof reply!=='object')return 'page-unreachable';
  if(reply.version!==C.VERSION)return 'page-code-mismatch';
  if(reply.path!==t.path)return 'route-changed';
  if(reply.doc!==t.doc)return 'document-replaced';
  if(reply.arm!==t.arm||reply.armed!==true)return 'monitor-disarmed';
  return reply.ok===true?null:'page-unreachable';
}
function verifySameDocument(t){
  const s=loadingSnapshot(t),key=[s.id,s.arm,s.doc,s.epoch].join(':');
  if(pageChecks.has(key))return;
  const check=(async()=>{
    const reply=await pageReply(s.id,{type:'identity',path:s.path,arm:s.arm,doc:s.doc});
    const wake=await serial(async()=>{
      const {t,h}=await load();
      if(!sameLoadingSession(t,s)||!t.loading)return null;
      let tab;
      try{tab=await chrome.tabs.get(t.id);}catch{await end(t,h,'changed','page-unreachable');return null;}
      if(C.targetPath(tab.url)!==t.path&&!missingCommittedUrlWhileLoading(tab,t.path)){await end(t,h,'changed','route-changed');return null;}
      if(h.pending||t.pending){await end(t,h,'changed','loading-during-send');return null;}
      // Another loading event may follow this response. Wait for complete
      // and a new proof, without adopting another document or resetting state.
      if(tab.status!=='complete')return null;
      const reason=identityReason(reply,t);
      if(reason){await end(t,h,'changed',reason);return null;}
      t.loading=false;
      t.kind=t.beforeLoading?.kind||'waiting';t.reason=C.reasonCode(t.beforeLoading?.reason);
      delete t.beforeLoading;
      log(h,'Same document verified · monitoring continues');
      await save(t,h);await badge(t,t.cfg.autoSend?'AUTO':'2m');
      return {type:'resume-check',path:t.path,arm:t.arm,doc:t.doc,nextDue:C.dueAt(t)};
    });
    if(!wake)return;
    const resumed=await pageReply(s.id,wake);
    if(resumed?.ok!==true)await serial(async()=>{
      const {t,h}=await load();
      if(sameLoadingSession(t,s))await end(t,h,'changed',h.pending||t.pending?'loading-during-send':'page-unreachable');
    });
  })().catch(()=>serial(async()=>{
    const {t,h}=await load();
    if(sameLoadingSession(t,s))await end(t,h,'changed','page-unreachable');
  })).finally(()=>pageChecks.delete(key));
  pageChecks.set(key,check);
  check.catch(()=>{});
}
async function handle(m,s){
  if(s.id!==chrome.runtime.id)return {ok:false,armed:false};
  const {t,h}=await load();
  const ui=!s.tab && s.url===chrome.runtime.getURL('popup.html');
  if(ui){
    if(m.type==='get')return {ok:true,t,history:h.events,cfg:C.config(h.cfg),count:h.count,sentCount:h.sentCount||0,uncertain:!!h.pending};
    if(m.type==='stop'){
      if(t){log(h,'Stopped · existing drafts kept');await save(null,h);await badge(t,'');
        try{await chrome.tabs.sendMessage(t.id,{type:'disarm',arm:t.arm});}catch{}}
      return {ok:true};
    }
    if(m.type==='resolve' && h.pending && (!t||t.paused||Date.now()-h.pending.at>15000)){
      h.pending=null;log(h,'Manually reviewed · no repeat');await save(null,h);if(t)await badge(t,'');
      return {ok:true};
    }
    if(m.type!=='arm'||h.pending||t&&!t.paused)return {ok:false,error:'Stop or review the current monitor first.'};
    const cfg=C.config(m.cfg);
    const tab=await chrome.tabs.get(m.tabId);
    const path=C.targetPath(tab.url);
    if(!path||path!==m.path||!tab.active||tab.incognito||tab.status!=='complete')throw Error('Select a loaded, regular ChatGPT conversation.');
    const arm=crypto.randomUUID();
    let base;
    try{base=await chrome.tabs.sendMessage(tab.id,{type:'baseline',path,arm,autoSend:cfg.autoSend},{frameId:0});}
    catch{throw Error('Refresh the chat tab once to connect v'+C.VERSION+'.');}
    if(base?.version!==C.VERSION)return {ok:false,error:'Refresh this ChatGPT tab to load page code v'+C.VERSION+', then start again. The popup and page code do not match.'};
    const waiting=base?.waiting===true&&base?.key===null&&typeof base?.doc==='string'&&!!base.doc;
    if(!base?.ok||(!waiting&&!C.validKey(base.key))){
      const reason=base?.reason||'no-turn';
      const hints={
        'no-turn':'No completed reply could be confirmed. Keep its toolbar in view and use Check input.',
        'typing':'Recent input detected. Leave the chat input untouched for 12 seconds.',
        'draft-present':'A draft or attachment is present. Save it or clear it before starting.',
        'control-focus':'Another control has focus. Click a blank area of the conversation, then reopen this popup and start again.',
        'editor-ambiguous':'Multiple chat inputs. Close the right-hand panel, then arm again.',
        'editor-missing':'Input not recognised. Use Pick input and click inside the main typing area.',
        'editor-lost':'Selected input changed. Use Pick input again.',
        'composer-missing':'The main chat input has no recognised composer container. Use Check input to inspect the page controls.',
        'composer-busy':'The composer or a tool is busy. Wait until it finishes.',
        'editor-disabled':'The input is locked. Check access before arming.',
        'toolbar-unmatched':'Could not match the latest reply controls. Use Check input to inspect the detected actions.',
        'dialog':'Close the dialog before arming.',
        'changed':'Return to the selected conversation.',
        'length':'Conversation full. Save your checkpoint.',
        'limit':'Usage limit. Wait for access.',
        'error':'Check the warning in ChatGPT before arming.'
      };
      const knownReason=typeof reason==='string'&&Object.hasOwn(hints,reason)?reason:C.reasonCode(reason);
      return {ok:false,reason:knownReason,retry:['no-turn','editor-missing','typing'].includes(knownReason),
        error:knownReason&&Object.hasOwn(hints,knownReason)?hints[knownReason]:'Chat controls unavailable. Check the main conversation.'};
    }
    if(cfg.autoSend&&(waiting||base.reminders))return {ok:false,error:'Automatic continuation needs a recognised finished reply. Wait for completion, bring its toolbar into view, leave the input empty for 12 seconds, then start again. Reminders-only cannot send.'};
    const check=await chrome.tabs.get(tab.id);
    if(!check.active||C.targetPath(check.url)!==path||check.status!=='complete')throw Error('Tab changed. Select the conversation again.');
    const now=Date.now();
    const next={id:tab.id,path,arm,cfg,kickoff:cfg.autoSend,reminders:waiting&&!!base.reminders,rowMode:!!base.rowMode,local:!!base.local,baseline:base.key,doc:base.doc,kind:waiting?'identity':'baseline',last:now,nextDue:now+C.POLL_MS,paused:false,checks:0};
    if(t)await badge(t,'');
    h.cfg=cfg;log(h,(cfg.autoSend?'Automatic continuation':'Draft monitor')+' · '+cfg.task+' · 120 s');
    await save(next,h);
    try{
      const res=await chrome.tabs.sendMessage(tab.id,{type:'watch',path,arm,doc:next.doc,autoSend:cfg.autoSend,nextDue:next.nextDue},{frameId:0});
      if(!res?.ok)throw Error();
    }catch{await end(next,h,'changed','page-unreachable');throw Error('Tab unavailable. Re-arm in the intended conversation.');}
    await badge(next,waiting?'WAIT':'2m');return {ok:true,waiting,reminders:next.reminders,rowMode:!!base.rowMode,local:!!base.local};
  }
  if(!t||t.paused||s.frameId!==0||s.tab?.id!==t.id||m.arm!==t.arm||m.doc!==t.doc)return {armed:false};
  if(C.targetPath(s.url)!==t.path||m.path!==t.path)return end(t,h,'changed','route-changed');
  if(m.type==='authorize-send'){
    if(!t.cfg.autoSend||!t.pending||t.pending!==m.token||h.pending?.token!==m.token||h.pending.attempted)return {armed:false,allowed:false};
    const tab=await chrome.tabs.get(t.id);
    if(C.targetPath(tab.url)!==t.path)return end(t,h,'changed','route-changed');
    if(!tab.active)return end(t,h,'changed','tab-inactive');
    if(tab.status!=='complete'||t.loading)return end(t,h,'changed','loading-during-send');
    // Record the single send permission before any page click. An uncertain outcome cannot replay it.
    h.pending.attempted=true;t.kind='sending';log(h,C.labels.sending);
    await save(t,h);await badge(t,'SEND');return {armed:true,allowed:true};
  }
  if(m.type==='result'){
    if(!t.pending||h.pending?.token!==m.token||m.token!==t.pending)return {armed:false};
    const allowed=t.cfg.autoSend?['sent','send-blocked','send-unconfirmed','blocked','failed']:['filled','blocked','failed'];
    t.kind=allowed.includes(m.status)?m.status:'failed';
    if(t.kind==='sent'&&!h.pending.attempted)t.kind='send-unconfirmed';
    if(t.kind==='filled'||t.kind==='sent')h.count++;
    if(t.kind==='sent')h.sentCount=(h.sentCount||0)+1;
    if(!['failed','send-unconfirmed'].includes(t.kind)){h.pending=null;t.pending=null;}
    if(!['filled','sent'].includes(t.kind))return end(t,h,t.kind,m.reason);
    t.reason=null;
    log(h,C.labels[t.kind]);await save(t,h);await badge(t,t.kind==='sent'?'AUTO':'DRAFT');
    if(t.kind==='filled')await notify(t);
    return {armed:true};
  }
  if(m.type!=='sample')return {armed:false};
  const sampleReply=result=>({...result,...timing(t)});
  let tab;
  try{tab=await chrome.tabs.get(t.id);}catch{return sampleReply(await end(t,h,'changed','page-unreachable'));}
  if(C.targetPath(tab.url)!==t.path&&!missingCommittedUrlWhileLoading(tab,t.path))return sampleReply(await end(t,h,'changed','route-changed'));
  // Terminal page reports and unresolved reservations cannot become a
  // recoverable loading state, even when the browser also reports loading.
  if(['changed','length','limit','error','stopped'].includes(m.kind))return sampleReply(await end(t,h,m.kind,m.reason));
  if(h.pending||t.pending)return sampleReply(await end(t,h,'missed',tab.status!=='complete'||t.loading?'loading-during-send':null));
  if(tab.status!=='complete'||t.loading){
    await markLoading(t,h);
    if(tab.status==='complete')verifySameDocument(t);
    m.kind='loading';m.reason='tab-loading';
  }
  if(t.reminders&&m.kind==='ready')m.kind='identity';
  if(!tab.active&&['ready','reminder'].includes(m.kind)){m.kind='hidden';m.reason='hidden';}
  const now=Date.now(),decision=C.judge(t,m,h,now);
  if(decision.pause)return sampleReply(await end(t,h,decision.kind,m.reason));
  if(decision.skip)return sampleReply({armed:true});
  const gap=now-t.last;
  // Materialise the legacy deadline before updating last. Only automatic
  // temporary holds keep an overdue opportunity available for a safe wake.
  t.nextDue=t.cfg.autoSend&&decision.temporary?C.dueAt(t):now+C.POLL_MS;
  t.kind=decision.kind;t.reason=C.reasonCode(m.reason);t.last=now;t.checks++;t.gap=gap;
  const detail=['reconnecting','tracking'].includes(t.kind)&&t.reason?' · '+C.reasons[t.reason]:'';
  log(h,'+'+(gap/1000).toFixed(1)+' s · '+C.labels[t.kind]+detail);
  let fill;
  if(decision.anchor){t.baseline=m.key;t.reminders=false;}
  if(decision.reserve){
    t.kickoff=false;
    h.keys.unshift(m.key);
    // No automatic eviction of consumed keys. Stop before approaching local storage limits.
    if(h.keys.length>50000){h.keys.shift();return sampleReply(await end(t,h,'error'));}
    if(t.cfg.autoFill){
      t.pending=crypto.randomUUID();
      h.pending={token:t.pending,at:now,attempted:false};
      fill={key:m.key,token:t.pending,prompt:C.prompt(t.cfg),path:t.path,arm:t.arm,autoSend:t.cfg.autoSend};
    }
  }
  await save(t,h);
  await badge(t,['identity','reconnecting','tracking'].includes(t.kind)?'WAIT':t.kind==='review'?'NEXT':fill?'…':'2m');
  if(t.kind==='review'||t.kind==='reminder')await notify(t);
  return sampleReply({armed:true,fill});
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
  serial(()=>handle(m,s)).then(reply,e=>reply({ok:false,armed:false,error:String(e.message||e)}));return true;
});
chrome.tabs.onRemoved.addListener(id=>serial(async()=>{
  const {t,h}=await load();if(t?.id===id){log(h,'Chat closed · stopped');await save(null,h);}
}));
chrome.tabs.onUpdated.addListener((id,change)=>{
  if(!change.url&&!['loading','complete'].includes(change.status))return;
  serial(async()=>{
    const {t,h}=await load();
    if(t?.id!==id||t.paused)return;
    if(change.url&&C.targetPath(change.url)!==t.path)return end(t,h,'changed','route-changed');
    if(!['loading','complete'].includes(change.status))return;
    if(change.status==='complete'&&!t.loading)return;
    let tab;
    try{tab=await chrome.tabs.get(id);}catch{return end(t,h,'changed','page-unreachable');}
    if(C.targetPath(tab.url)!==t.path&&!missingCommittedUrlWhileLoading(tab,t.path))return end(t,h,'changed','route-changed');
    if(h.pending||t.pending)return end(t,h,'changed','loading-during-send');
    await markLoading(t,h,change.status==='loading');
    if(tab.status==='complete')verifySameDocument(t);
  }).catch(()=>{});
});

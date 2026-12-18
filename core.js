/* Pure, testable monitor decisions. No page actions or network requests. */
(function (root) {
  'use strict';
  const VERSION = '0.6.13';
  const POLL_MS = 120000;
  const labels = {
    reminder:'Generation control cleared · review manually. No draft',
    sendFirst:'Waiting for your next message',awaitBusy:'No generation signal yet',awaitRow:'Waiting for a new matching reply toolbar',
    multiple: 'Two inputs visible · close the extra panel', missing: 'Waiting for the chat input', identity: 'Waiting for a turn ID · drafts locked',
    baseline: "Waiting for a new reply", running: "Reply in progress", draft: "Draft, attachment or typing detected",
    dialog: "Dialog open", unknown: "Cannot verify this page", limit: "Usage limit · wait for access",
    length: "Conversation full · save a checkpoint", error: "Service warning · check this chat",
    changed: "Conversation connection changed", loading: "Tab loading · verifying the same conversation",
    hidden: "Chat tab is hidden · return to this tab", stopped: "Stop requested",
    unfocused: "Chat has no focus · close this popup and click the conversation",
    'control-focus': "Another control has focus · click a blank area of the conversation",
    reconnecting: "Reconnecting to the finished reply",
    tracking: "Waiting for verified reply completion",
    repeat: "Already checked this reply", ready: "New reply · check progress", pending: "Waiting for draft confirmation",
    filled: "Draft ready · check progress before sending", blocked: "Editor changed · review manually",
    failed: "Draft unconfirmed · check the composer", missed: "No confirmation · check the composer",
    review: "New reply · review and copy the prompt", waiting: "Waiting for a completed reply",
    sending: "Send authorised · final checks",
    sent: "Continuation sent · response started",
    'send-blocked': "Send blocked · inspect the composer",
    'send-unconfirmed': "Send unconfirmed · paused to prevent a duplicate"
  };
  const reasons = Object.freeze({
    'editor-picked':'Selected chat input',
    'editor-lost':'Selected input changed. Stop the monitor and pick again.',
    'editor-id':'Composer found by known identifier',
    'editor-label':'Composer found by accessible label',
    'editor-composer':'Composer found in composer container',
    'editor-form':'Composer found by form controls',
    'editor-missing':'No recognized visible editable composer',
    'editor-ambiguous':'Multiple candidate editors; idle not confirmed',
    'editor-disabled':'Composer disabled or read-only',
    'composer-missing':'Composer container unavailable',
    'composer-busy':'Composer marked busy',
    'generation-control':'Generation control visible',
    'dialog-open':'Dialog visible',
    'draft-present':'Draft, attachment or active send control',
    'interface-warning':'Explicit interface warning',
    'route-changed':'Conversation changed',
    'tab-loading':'Waiting for loading to finish; the current cycle is retained',
    'document-replaced':'Page was replaced; restart monitoring after the reply finishes',
    'page-unreachable':'The existing page connection could not be verified',
    'monitor-disarmed':'The original page monitor is no longer armed',
    'page-code-mismatch':'Page code changed; refresh the chat after updating',
    'page-unloaded':'The page reported unloading; restart monitoring in the intended chat',
    'tab-inactive':'The selected chat was not active at the send check',
    'loading-during-send':'Loading interrupted a reserved send; review the chat and composer',
    'hidden':'Chat tab hidden', 'unfocused':'Chat has no keyboard focus',
    'control-focus':'Another control has focus', 'typing':'Recent input', 'alert':'Warning visible',
    'initial-binding':'Rechecking the first completed reply',
    'manual-send-pending':'Your message is awaiting a verified reply',
    'generation-not-observed':'No generation signal has been observed',
    'anchor-lost':'Earlier reply controls changed',
    'editor-remounted':'Chat input was replaced',
    'toolbar-unmatched':'Latest reply controls do not match',
    'toolbar-settling':'Reply controls are still settling',
    'tracking-lost':'Reply tracking is unavailable',
    'prepared-draft-changed':'Prepared continuation changed',
    'composer-changed':'Composer container changed before Send',
    'reply-binding-changed':'Reserved reply controls changed before Send',
    'send-control-missing':'Send button is unavailable',
    'send-control-disabled':'Send button is disabled',
    'send-control-ambiguous':'More than one enabled Send button',
    'send-permission-unavailable':'One-use send permission unavailable',
    'cycle-anchor-unavailable':'Cannot track the next reply from these controls',
    'stop':'Stop requested', 'inspection-error':'Interface inspection failed'
  });
  function reasonCode(value) { return typeof value === 'string' && Object.prototype.hasOwnProperty.call(reasons,value) ? value : null; }
  function statusLabel(kind,reason){
    const code=reasonCode(reason);
    return labels[kind]+(['changed','loading','missed','send-blocked','send-unconfirmed'].includes(kind)&&code?' · '+reasons[code]:'');
  }
  function targetPath(url) {
    try {
      const u = new URL(url);
      if (u.origin !== 'https://chatgpt.com') return null;
      // Do not arm a home page or a new, uncommitted conversation.
      return /^\/(?:g\/[A-Za-z0-9_-]+\/)?c\/[A-Za-z0-9-]+\/?$/.test(u.pathname) ? u.pathname.replace(/\/$/, '') : null;
    } catch (_) { return null; }
  }
  function alertKind(text) {
    // Only passed visible interface alerts by the content script. Never conversation text.
    const s = String(text || '').slice(0, 512).replace(/\s+/g, ' ');
    if (/\b(?:rate limit(?:ed)?|usage limit|message limit|usage cap|too many requests|limit resets?|reached your (?:usage|message|model) limit|model limit reached)\b/i.test(s)) return 'limit';
    if (/\b(?:this conversation is too long|conversation is too long|maximum (?:chat|conversation) length|maximum length for this conversation|reached the maximum length|reached the limit for this conversation)\b/i.test(s)) return 'length';
    if (/\b(?:connection interrupted|network error|something went wrong|stopped thinking|error generating (?:a|the) response|unable to connect|failed to load conversation)\b/i.test(s)) return 'error';
    return null;
  }
  function config(raw={}) {
    const task = String(raw.task || 'G-0').trim().toUpperCase();
    if(!/^[A-Z][A-Z0-9]{0,15}(?:-[A-Z0-9]{1,24}){1,5}$/.test(task)) throw Error('Use a task ID such as E-04 or G-0.');
    const autoSend=raw.autoSend===true;
    return {task, delta:['✓','✗','?'].includes(raw.delta)?raw.delta:'?', mode:raw.mode==='▶'?'▶':'🔍', autoFill:autoSend||raw.autoFill!==false, autoSend};
  }
  function prompt(raw) {
    const {task,delta,mode,autoSend}=config(raw);
    // Keep preview, copy and sending on one checkpoint-relative instruction.
    if(autoSend)return "Continue NEX Phase 0 from the verified checkpoint and my latest instructions. I give standing approval for NEX and extension changes: implement, test, fix, install, integrate, commit, push, merge, deploy and publish to existing project destinations at their current visibility. Do not request approval again for this scope. Resolve routine blockers; finish and verify useful work. If one task is blocked, advance other eligible unowned work. Do not duplicate work or take another owner's assignment. Respect explicit STOPs, protected reviews and specific holds; Gate 0 remains pending until its evidence and decision are recorded. Save changed results, next action, owner and resume evidence; retain unchanged checkpoints. If nothing can proceed, state only the exact blocker, owner and revisit trigger; do not repeat unchanged preflights. Assess this prompt each cycle and refine it when evidence warrants; otherwise retain it. Prompt refinement earns no NEX scientific credit. Explain simply.";
    return JSON.stringify({NEX:{P:0,G:0,[mode]:1,'#':task,'Δ':delta,'→':'🔧→🧪→✓','↩':'JSON',
      '①':'📊→🔎','②':{'📊⇒🧭':'?','🎯':'?','📍':'?','💡':['?'],'🔀':[{'①':'?','＋':'?','−':'?'},{'②':'?','＋':'?','−':'?'}],
      '⭐':'?','⭐⇒❓':'?','⏭️':['1→?','2→?','3→?'],'🧪⇒✓':'?'},G0:'→100%'}});
  }
  const validKey = k=>typeof k==='string' && /^[a-f0-9]{64}$/.test(k);
  // A visibility/focus check is not a completed continuation opportunity.
  // Keep the due time separate from the most recent diagnostic sample.
  const dueAt = t=>Number.isFinite(t.nextDue)?t.nextDue:t.last+POLL_MS;
  function judge(t,m,ledger,now) {
    const hold=reason=>({kind:reason,pause:true});
    if(t.paused) return hold(t.kind);
    if(['changed','length','limit','error','stopped'].includes(m.kind))return hold(m.kind);
    if(t.pending)return hold('missed');
    if(now<t.last)return hold('error');
    if(now<dueAt(t))return {skip:true};
    if(m.kind!=='ready')return {kind:['draft','running','loading','hidden','unfocused','control-focus','dialog','multiple','missing','identity','waiting','reminder','sendFirst','awaitBusy','awaitRow','reconnecting','tracking'].includes(m.kind)?m.kind:'unknown',temporary:true};
    if(!validKey(m.key)||m.done!==true)return {kind:'waiting',temporary:true};
    if(!validKey(t.baseline))return {kind:'baseline',anchor:true};
    if(ledger.keys.includes(m.key)||(m.key===t.baseline&&!(t.cfg.autoSend&&t.kickoff)))return {kind:'repeat'};
    return {kind:t.cfg.autoFill?'pending':'review',reserve:true};
  }
  const api={VERSION,POLL_MS,labels,reasons,reasonCode,statusLabel,targetPath,alertKind,config,prompt,validKey,dueAt,judge};
  root.NexBridgeCore=api;
  if(typeof module==='object' && module.exports)module.exports=api;
})(globalThis);

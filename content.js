(() => {
  'use strict';
  if (globalThis.__nexBridgeV062) return;
  globalThis.__nexBridgeV062 = true;
  const core = globalThis.NexBridgeCore;
  let armed = false;
  let armedPath = null;
  let probing = false;
  let composing = false, quietUntil = 0, stopped=false, ownInsertion=null;
  let timer, arm=null, staged=null, autoMode=false, kickoffMarker=null;
  const doc=crypto.randomUUID();
  for(const event of ['keydown','paste','beforeinput','drop','pointerdown'])document.addEventListener(event,e=>{
    if(!e.isTrusted)return;
    // execCommand may emit a trusted beforeinput synchronously for our insertion.
    // Only that matching event is ours; real typing and all other trusted input still pause sending.
    if(e.type==='beforeinput'&&ownInsertion&&e.inputType==='insertText'&&
       (e.target===ownInsertion.editor||ownInsertion.editor.contains(e.target))&&e.data===ownInsertion.prompt)return;
    if(e.type==='pointerdown'&&picking){acceptPick(e);return;}
    if(e.type==='keydown'&&e.key==='Escape'&&picking){picking=null;hintText('Selection cancelled.');return;}
    if(e.type==='pointerdown'&&isGenerationTarget(e.target)&&armed){stopped=true;interrupt('stopped');}
    if(e.type==='keydown'&&e.key==='Escape'&&armed){stopped=true;interrupt('stopped');}
    beginCycle(e);
    quietUntil=Date.now()+12000;
  },true);
  document.addEventListener('compositionstart', () => { composing = true; }, true);
  document.addEventListener('compositionend', () => { composing = false; }, true);
  const messageScope = 'article,[data-message-author-role],[data-testid^="conversation-turn-"]';
  const modalScope = '[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
  const composerLandmark = '[data-type="unified-composer"],[data-testid="composer"],[data-testid="composer-container"],[data-testid="composer-form"],[data-testid="composer-background"],[data-testid="composer-root"],#composer,#composer-container,#thread-bottom';
  const composerScope = `form,${composerLandmark},[data-testid="chat-input"],[data-testid="composer-input"]`;
  const editable = 'textarea,[contenteditable="true" i],[contenteditable=""],[contenteditable="plaintext-only" i]';
  const generationSelector = 'button[data-testid="stop-button"],button[data-testid="composer-stop-button"],button[data-testid="stop-generating-button"],button[aria-label="Stop generating" i],button[aria-label="Stop generating response" i],button[aria-label="Stop streaming" i],button[aria-label="Stop response" i],button[aria-label="Stop responding" i],button[title="Stop generating" i]';
  const genericStopSelector = 'button[aria-label="Stop" i]';
  const stopSelector = generationSelector+','+genericStopSelector;
  const sendSelector = 'button[data-testid="send-button"],button[data-testid="composer-send-button"],button[aria-label="Send prompt" i],button[aria-label="Send message" i],button[aria-label="Send" i]';
  const voiceSelector = 'button[data-testid="voice-mode-button"],button[data-testid="composer-voice-button"],button[aria-label="Start voice mode" i],button[aria-label="Use voice mode" i],button[aria-label="Voice mode" i],button[title="Start voice mode" i],button[title="Use voice mode" i]';
  const visible = el => {
    if (!el || el.getClientRects().length === 0 || el.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  };
  const outsideMessage = el => !el.closest(messageScope);
  const visibleAll = (root, selectors) => [...root.querySelectorAll(selectors)].filter(visible);
  const controls = (root, selectors) => visibleAll(root, selectors).filter(outsideMessage);
  const one = selectors => controls(document, selectors)[0] || null;
  const composerRegion=editor=>editor?.closest('form')||editor?.closest(composerLandmark)||editor?.closest(composerScope)||null;
  function generationControls(){
    const found=controls(document,generationSelector);
    const editors=findEditor().found;
    const region=editors.length===1?composerRegion(editors[0]):null;
    // Read Aloud also exposes a button named Stop. Only the selected composer
    // gives that generic label generation meaning.
    if(region)found.push(...controls(region,genericStopSelector));
    return [...new Set(found)];
  }
  const generationControl=()=>generationControls()[0]||null;
  function isGenerationTarget(target){
    const button=target?.closest?.(stopSelector);
    return !!button&&generationControls().includes(button);
  }
  const candidate = el => visible(el) && outsideMessage(el) && !el.closest(modalScope) &&
    el.matches(editable) && (el.tagName === 'TEXTAREA' || el.isContentEditable);
  const unique = items => [...new Set(items)].filter(candidate);
  function candidatesUnder(anchors) {
    return unique(anchors.flatMap(el => [el, ...el.querySelectorAll(editable)]));
  }
  let picked=null, picking=null, hint=null, hintTimer=null;
  // A local, short-lived hint, never part of the composer.
  function hintText(message,ms=4500){
    hint?.remove();clearTimeout(hintTimer);
    hint=document.createElement('div');
    hint.setAttribute('role','status');
    hint.style.cssText='position:fixed;top:16px;left:50%;transform:translateX(-50%);max-width:85vw;pointer-events:none;z-index:2147483647;border-radius:12px;background:#123534;color:white;font:600 14px system-ui;padding:12px 20px;box-shadow:0 2px 14px #0006';
    hint.textContent=message;document.body.appendChild(hint);
    hintTimer=setTimeout(()=>{hint?.remove();hint=null;picking=null;},ms);
  }
  function selectable(el){
    return !!el && el.isConnected && candidate(el) && el.ownerDocument===document &&
      !el.closest('aside,nav,[role="complementary"],[role="search"],[role="navigation"],[data-testid*="sidebar"],[data-testid*="canvas"],fieldset[disabled]') &&
      !el.matches('[disabled],[readonly],[aria-disabled="true"],[role="searchbox"]') &&
      !/search|rename|title|password|email/i.test(['placeholder','aria-label','name'].map(a=>el.getAttribute(a)||'').join(' ')) &&
      el.getBoundingClientRect().bottom>=window.innerHeight*0.55;
  }
  function acceptPick(e){
    if(!picking||!e.isTrusted||e.button!==0)return;
    const expected=picking;picking=null;
    const el=e.composedPath().find(x=>x?.matches?.(editable));
    const list=visibleAll(document,editable).filter(candidate);
    if(expected.path!==route()||Date.now()>expected.until||document.visibilityState!=='visible'||armed||
       list.length!==1||list[0]!==el||!selectable(el)||one(modalScope)){
      hintText('No selection. Close extra panels and pick the main typing area.');return;
    }
    picked={el,path:expected.path};
    hintText('Input selected. Open the N icon and choose Arm this chat.');
  }
  function findEditor() {
    if (picked) {
      const keep=picked.path===route() && picked.el.isConnected && selectable(picked.el) && document.querySelectorAll(editable).length!==0;
      return {found:keep?[picked.el]:[],reason:keep?'editor-picked':'editor-lost'};
    }
    // Prefer established identifiers, including wrappers that contain the actual editor.
    let found = candidatesUnder([...document.querySelectorAll('#prompt-textarea,[name="prompt-textarea"],[data-testid="prompt-textarea"],[data-testid="composer-input"],[data-testid="chat-input"],#chat-input')]);
    if (found.length) return {found, reason: 'editor-id'};
    // Newer composers may expose an accessible label/placeholder instead of the old id.
    const labels = [...document.querySelectorAll(editable)].filter(candidate).filter(el => {
      const names = ['aria-label','aria-placeholder','placeholder','data-placeholder','data-lexical-placeholder'].map(key => el.getAttribute(key) || '');
      const hint = el.querySelector('[data-placeholder]');
      if (hint) names.push(hint.getAttribute('data-placeholder') || '');
      return names.some(name => /^(?:work with chatgpt|ask chatgpt|message chatgpt|message|ask anything|type a message|enter your prompt)(?:[.!…]+)?$/i.test(name.trim()));
    });
    found = unique(labels);
    if (found.length) return {found, reason: 'editor-label'};
    // Accept an editor in an explicit composer landmark, not arbitrary page textboxes.
    found = candidatesUnder([...document.querySelectorAll(composerLandmark)]);
    if (found.length) return {found, reason: 'editor-composer'};
    // Last conservative fallback: a form containing a recognized send/voice control.
    const forms = [...document.querySelectorAll('form')].filter(form => outsideMessage(form) &&
      controls(form, `${sendSelector},${voiceSelector},${stopSelector}`).length > 0);
    found = candidatesUnder(forms);
    return {found, reason: 'editor-form'};
  }
  const editorText=editor=>String(editor?.tagName==='TEXTAREA'?editor.value:editor?.innerText||editor?.textContent||'');
  const normalize=s=>String(s||'').replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/\r\n/g,'\n').replace(/\n$/,'');
  const attachmentSelector='[data-testid*="attachment" i],[data-testid*="file-preview" i],[data-testid*="upload-progress" i],[data-testid*="remove-file" i],button[aria-label*="Remove file" i],button[aria-label*="Remove attachment" i],button[aria-label*="Cancel upload" i]';
  function attachmentPresent(editor){
    const region=composerRegion(editor)||editor?.parentElement;
    return !!region&&(controls(region,attachmentSelector).length>0||
      !!region.querySelector('input[type=file]')?.files?.length||!!editor.querySelector('img,video,audio'));
  }
  function activeControlKind(editor){
    const active=document.activeElement;
    if(!active||active===document.body||active===document.documentElement)return 'page';
    if(active===editor||editor?.contains?.(active))return 'composer';
    // A reply action may retain focus long after a click. Its passive focus is
    // not an unfinished edit. Recent interaction is still held by quietUntil.
    if(rows(editor).some(row=>row.buttons.some(button=>button===active||button.contains?.(active))))return 'reply-toolbar';
    return 'other';
  }
  const editorFocusAllowed=editor=>activeControlKind(editor)!=='other';
  function inspectUI(includeEditor = false, expectedDraft = null) {
    // Only inspect controls and bounded explicit interface alerts; never enumerate chat messages.
    const result = (kind, reason) => ({kind, reason});
    const alerts = controls(document, '[role="alert"],[role="alertdialog"],[data-testid="toast"],[data-testid="error-message"]');
    const kinds = new Set(alerts.map(el => core.alertKind((el.textContent || '').slice(0,512))));
    for (const kind of ['limit', 'length', 'error']) if (kinds.has(kind)) return result(kind, 'interface-warning');
    if (stopped) return result('stopped','stop');
    if (alerts.some(el=>(el.textContent||'').trim())) return result('error','alert');
    if (generationControl()) return result('running', 'generation-control');
    if (one(modalScope)) return result('dialog', 'dialog-open');
    if(one('[data-testid*="tool-progress"],[data-testid="composer-tool-running"],[data-testid="canvas-panel"],[data-testid="canvas-container"],[data-testid="login-button"],[data-testid="challenge"]')) return result('unknown','composer-busy');
    if(visibleAll(document,editable).filter(candidate).length>1)return result('unknown','editor-ambiguous');

    const match = findEditor();
    if (!match.found.length) return result('unknown', match.reason==='editor-lost'?'editor-lost':'editor-missing');
    if (match.found.length !== 1) return result('unknown', 'editor-ambiguous');
    const editor = match.found[0];
    if(Date.now()<quietUntil)return result('draft','typing');
    if (editor.matches('[disabled],[readonly],[aria-disabled="true"]') || editor.closest('fieldset[disabled]')) return result('unknown', 'editor-disabled');
    const region = editor.closest('form') || editor.closest(composerLandmark) || editor.closest(composerScope) || editor.parentElement;
    if (!region) return result('unknown', 'composer-missing');
    if (region.matches('[aria-busy="true"]') || controls(region, '[aria-busy="true"]').length) return result('unknown', 'composer-busy');
    // Only an empty/nonempty Boolean is used; never retain or transmit the draft.
    // Empty rich-text paragraphs can render as a newline in innerText. Actual
    // textContent establishes presence; preserve intentional spaces and newlines.
    const draftContent=String(editor.tagName==='TEXTAREA'?editor.value:editor.textContent||'');
    const hasDraft = Boolean(draftContent.replace(/[\u200B-\u200D\uFEFF]/g, ''));
    const ownDraft = typeof expectedDraft==='string' && hasDraft && normalize(editorText(editor))===normalize(expectedDraft);
    const attachment = attachmentPresent(editor);
    const send = controls(region, sendSelector).some(el => !el.disabled && el.getAttribute('aria-disabled') !== 'true');
    if ((hasDraft&&!ownDraft) || attachment || (send&&!ownDraft) || composing || editor.querySelector('img,video,audio,[contenteditable=false]') || region.querySelector('input[type=file]')?.files?.length) return result('draft', 'draft-present');
    if(!editorFocusAllowed(editor))return result('control-focus','control-focus');
    return includeEditor ? {kind:'ready', reason:match.reason, editor} : result('ready', match.reason);
  }
  function prepareDraft(request) {
    // This is a plain-text draft action only. No keyboard shortcuts, clicks,
    // form submission, request interception, or clipboard read.
    if (!armed || request.path !== armedPath || core.targetPath(location.href) !== armedPath ||
        typeof request.prompt !== 'string' || !request.prompt.trim() || request.prompt.length > 1000 ||
        document.visibilityState !== 'visible' || !document.hasFocus() || !sameTurn(request)) return 'blocked';
    const current = inspectUI(true);
    if (current.kind !== 'ready' || !current.editor) return 'blocked';
    const editor = current.editor;
    // Competing controls remain protected; a passive reply action may release focus.
    if(!editorFocusAllowed(editor))return 'blocked';
    editor.focus({preventScroll:true});
    // Focus handlers can change the DOM. Check the exact editor again before insertion.
    const fresh = inspectUI(true);
    if (fresh.kind !== 'ready' || fresh.editor !== editor || core.targetPath(location.href) !== request.path || !sameTurn(request) || !document.hasFocus()) return 'blocked';
    const before = new InputEvent('beforeinput', {bubbles:true, cancelable:true, inputType:'insertText', data:request.prompt});
    if (editor.tagName === 'TEXTAREA') {
      if (!editor.dispatchEvent(before) || inspectUI(true).editor !== editor || core.targetPath(location.href) !== request.path || !sameTurn(request) || !document.hasFocus()) return 'blocked';
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')?.set;
      if (!setter) return 'failed';
      setter.call(editor, request.prompt);
      editor.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:request.prompt}));
    } else {
      const selection = window.getSelection();
      if (!selection || !editor.isContentEditable) return 'failed';
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.removeAllRanges(); selection.addRange(range);
      // Chromium's editing command inserts text. Sending uses a separate verified path below.
      ownInsertion={editor,prompt:request.prompt};
      try{if(!document.execCommand('insertText',false,request.prompt))return 'failed';}
      finally{ownInsertion=null;}
    }
    return normalize(editorText(editor)) === normalize(request.prompt) ? 'filled' : 'failed';
  }
  // Observe only visible UI state. A timer is a deadline, never evidence that a send worked.
  function watchState(read, milliseconds){
    let observer,timeout,settled=false,finish;
    const promise=new Promise(resolve=>{finish=value=>{
      if(settled)return;settled=true;observer?.disconnect();clearTimeout(timeout);resolve(value);
    };});
    const check=()=>{try{const value=read();if(value!==null)finish(value);}catch{finish(null);}};
    observer=new MutationObserver(check);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true});
    timeout=setTimeout(()=>finish(null),milliseconds);check();
    return {promise,check,finish};
  }
  function preparedState(request){
    if(!autoMode||!armed||stopped||arm!==request.arm||route()!==request.path||
       document.visibilityState!=='visible'||!document.hasFocus()||!sameTurn(request))return null;
    const ui=inspectUI(true,request.prompt),editor=ui.editor;
    if(ui.kind!=='ready'||!editor||normalize(editorText(editor))!==normalize(request.prompt))return null;
    if(!editorFocusAllowed(editor))return null;
    const region=editor.closest('form')||editor.closest(composerLandmark)||editor.closest(composerScope);
    if(!region)return null;
    const sends=controls(region,sendSelector).filter(el=>!el.disabled&&el.getAttribute('aria-disabled')!=='true');
    return {editor,send:sends.length===1?sends[0]:null};
  }
  async function sendPrepared(request){
    // Allow React to enable Send after inserting our exact prompt, while preserving all guards.
    const ready=watchState(()=>{
      const state=preparedState(request);
      return !state?'blocked':state.send?state:null;
    },2500);
    const state=await ready.promise;
    if(!state||state==='blocked')return 'send-blocked';
    let permission;
    try{permission=await chrome.runtime.sendMessage({type:'authorize-send',path:route(),arm,doc,token:request.token});}
    catch{return 'send-blocked';}
    if(!permission?.allowed)return 'send-blocked';
    const fresh=preparedState(request);
    if(!fresh||fresh.editor!==state.editor||fresh.send!==state.send)return 'send-blocked';
    // Programmatic sending deliberately starts the same local observation used for a human Send.
    // Untrusted page events alone cannot create a cycle.
    if(local&&!startCycle(fresh.editor))return 'send-blocked';
    kickoffMarker=null;
    let sawGeneration=false;
    const receipt=watchState(()=>{
      if(!armed||stopped||arm!==request.arm||route()!==request.path)return 'send-unconfirmed';
      const editors=findEditor().found;
      if(!fresh.editor.isConnected||editors.length!==1||editors[0]!==fresh.editor||visibleAll(document,editable).filter(candidate).length!==1)return 'send-unconfirmed';
      if(controls(document,'[role="alert"],[role="alertdialog"],[data-testid="toast"],[data-testid="error-message"]').some(el=>el.textContent?.trim()))return 'send-unconfirmed';
      if(generationControl())sawGeneration=true;
      if(sawGeneration&&!editorText(fresh.editor).trim())return 'sent';
      return null;
    },15000);
    try{fresh.send.click();receipt.check();}
    catch{receipt.finish('send-unconfirmed');}
    return await receipt.promise||'send-unconfirmed';
  }
  // Only structural markers on the last turn. No turn text, HTML, transcript or credentials.
  function marker(){
    // Use the latest turn container only. Do not fall back to an earlier
    // assistant if the newest container is empty, loading or incomplete.
    const panels=visibleAll(document,'main,[role="main"]').filter(el=>!el.parentElement?.closest('main,[role="main"]'));
    if(panels.length>1)return null;
    const root=panels[0]||document;
    const turns=visibleAll(root,'article[data-turn-id],section[data-turn-id],[data-testid^="conversation-turn-"],section[data-turn],article[data-turn]');
    const last=turns.at(-1);
    const box=last||root;
    const candidates=visibleAll(box,(last||panels.length)?'[data-message-author-role]':'main [data-message-author-role],[role="main"] [data-message-author-role],[data-message-author-role][data-message-id]');
    const node=candidates.at(-1)||(last?.matches('[data-message-author-role]')?last:null);
    if(!last&&!node)return null;
    if(node&&!node.isConnected)return null;
    const role=node?.getAttribute('data-message-author-role')||last?.getAttribute('data-turn');
    if(!['assistant','user'].includes(role))return null;
    const turnID=last?.getAttribute('data-turn-id');
    const mid=node?.getAttribute('data-message-id')||last?.getAttribute('data-message-id');
    // Prefer the stable container when its child can change during a run. Never use turn indexes.
    const id=turnID||mid;
    if(!/^[A-Za-z0-9_-]{6,150}$/.test(id||'')||/^(?:conversation-turn-)?[0-9]+$/.test(id))return null;
    const region=last||node.closest('article,[data-testid^="conversation-turn-"]')||node;
    const complete=role==='assistant' &&
      !region.matches('[aria-busy="true"],[data-is-streaming="true"]') &&
      !region.querySelector('[aria-busy="true"],.result-streaming,[data-is-streaming="true"],[data-testid*="error"]') &&
      !!region.querySelector('button[data-testid="copy-turn-action-button"],button[data-testid="good-response-turn-action-button"],button[data-testid="bad-response-turn-action-button"]');
    return {id,complete};
  }
  // No stable page ID: bind a local key to a trusted send, visible generation
  // and one newly appended feedback pair. Never read the reply body.
  let reminders=false,local=false, cycle=null, observer=null;
  const good='button[data-testid="good-response-turn-action-button"],button[aria-label="Good response" i],button[aria-label="Thumbs up" i],[role="button"][aria-label="Good response" i],[role="button"][aria-label="Thumbs up" i],button[title="Good response" i],button[aria-label="Good answer" i],button[data-testid="thumbs-up-button"]';
  const bad='button[data-testid="bad-response-turn-action-button"],button[aria-label="Bad response" i],button[aria-label="Thumbs down" i],[role="button"][aria-label="Bad response" i],[role="button"][aria-label="Thumbs down" i],button[title="Bad response" i],button[aria-label="Bad answer" i],button[data-testid="thumbs-down-button"]';
  function pairs(all=false){
    const roots=visibleAll(document,'main,[role="main"]').filter(x=>!x.parentElement?.closest('main,[role="main"]'));
    if(roots.length>1)return [];
    const root=roots[0]||document;
    const list=visibleAll(root,good).filter(x=>!x.closest('aside,nav,[role="complementary"],[role="dialog"],[data-testid*="canvas"],[data-message-author-role="user"]'));
    if(all)return list;
    const valid=[];
    for(const b of list){
      let p=b.parentElement,ok=false;
      for(let i=0;p&&p!==root&&i<7;i++,p=p.parentElement){
        if(visibleAll(p,good).length!==1)break;
        if(visibleAll(p,bad).length===1){ok=true;break;}
      }
      if(ok)valid.push(b);
    }
    return valid;
  }
  // Identify repeated rows of response controls by icon geometry, independent
  // of translated labels, IDs, and the text of the response.
  const icons='button,[role="button"]';
  const exclude='header,nav,aside,form,footer,[role="dialog"],[role="navigation"],[role="complementary"],[data-testid*="canvas"],[data-message-author-role="user"],pre,code,[contenteditable="true"]';
  function iconShape(b){
    const svg=b.querySelector('svg');
    if(!svg)return '';
    return [...svg.querySelectorAll('use,path,polygon,polyline')].map(s=>
      s.getAttribute('href')||s.getAttribute('xlink:href')||s.getAttribute('d')||s.getAttribute('points')||''
    ).join('|').slice(0,4096);
  }
  function rows(editor){
    if(!editor)return [];
    const box=editor.getBoundingClientRect();
    const result=[],groups=new Map();
    for(const b of visibleAll(document,icons)){
      if(b.closest(exclude))continue;
      const r=b.getBoundingClientRect();
      if(!(r.width>=12&&r.width<=56&&r.height>=12&&r.height<=56&&r.bottom<=box.top&&r.left>=box.left-85&&r.right<=box.right+85))continue;
      // Keep a mutable middle SVG control in the row count even when its Stop
      // state uses only a rect/circle rather than paths. Stable edge shapes are
      // still required below to identify the reply toolbar.
      if(!b.querySelector('svg'))continue;
      const shape=iconShape(b);
      const y=r.top+r.height/2;
      let group=groups.get(Math.round(y));
      if(!group){group=[];groups.set(Math.round(y),group);}
      group.push({b,r,shape});
    }
    for(const g of groups.values()){
      g.sort((a,b)=>a.r.left-b.r.left);
      if(g.length<4||g.length>8||Math.abs(g[0].r.left-box.left)>85)continue;
      if(g.some((x,i)=>i&&(x.r.left-g[i-1].r.right>22||x.r.left<g[i-1].r.right-3)))continue;
      // The middle action includes Read Aloud, whose play/stop icon changes.
      // Keep both edges and the count stable without making that transient icon
      // part of reply identity. Four-button rows retain their full signature.
      const stable=g.length>=5?[...g.slice(0,2),...g.slice(-2)]:g;
      const shapes=stable.map(x=>x.shape);
      if(shapes.some(shape=>!shape)||new Set(shapes).size<3)continue;
      result.push({node:g[0].b,buttons:g.map(x=>x.b),signature:JSON.stringify([g.length,shapes]),y:g[0].r.bottom});
    }
    return result.sort((a,b)=>a.y-b.y);
  }
  let rowMode=false,template=null;
  function rowEnd(){
    const current=rows(cycle.editor).filter(x=>x.signature===template.signature);
    const appended=current.filter(x=>!cycle.existing.has(x.node));
    const last=current.at(-1);
    if(appended.length!==1||last!==appended[0]||!last||last.y<1)return null;
    if(!cycle.anchor.isConnected||
       !(cycle.anchor.compareDocumentPosition(last.node)&4))return null;
    if(last.node.closest('[aria-busy="true"],[data-is-streaming="true"]'))return null;
    return last.node;
  }
  function resetCycle(){observer?.disconnect();observer=null;cycle=null;}
  function observeBusy(){
    if(!cycle)return;
    if(!armed||armedPath!==route()||document.visibilityState!=='visible'||one(modalScope)||visibleAll(document,'[role="alert"],[data-testid="error-message"]').some(x=>x.textContent?.trim()))return resetCycle();
    if(generationControl()){
      if(cycle.id||(!cycle.busy&&Date.now()>cycle.deadline))return resetCycle();
      cycle.busy=true;cycle.idleAt=0;
    }else if(rowMode&&cycle.busy&&!cycle.idleAt){
      cycle.idleAt=Date.now();
    }
  }
  function startCycle(editor){
    resetCycle();
    // A trusted manual send may contain only an image/file. This records its
    // generation cycle; automatic drafting still refuses all attachments.
    if((!editorText(editor).trim()&&!attachmentPresent(editor))||generationControl())return false;
    const before=pairs();
    if(!rowMode&&!reminders&&!before.length)return false;
    const prior=rowMode?rows(editor).filter(x=>x.signature===template.signature):[];
    if(rowMode&&(!prior.length||prior.at(-1).y<1))return false;
    cycle={before,existing:new Set(pairs(true)),editor,deadline:Date.now()+15000,busy:false,id:null};
    if(rowMode){
      cycle.anchor=prior.at(-1).node;
      cycle.existing=new Set(document.querySelectorAll(icons));
    }
    observer=new MutationObserver(observeBusy);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label','data-testid','hidden','aria-busy']});
    observeBusy();
    return true;
  }
  function beginCycle(e){
    if(!armed||(!local&&!reminders)||!e.isTrusted||!['click','keydown'].includes(e.type))return;
    if(isGenerationTarget(e.target)){resetCycle();return;}
    const key=e.type==='keydown';
    if(key&&(e.key!=='Enter'||e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing||composing))return;
    const send=!key&&e.target?.closest?.(sendSelector);
    if(!key&&!send)return;
    const editors=findEditor().found,editor=editors[0];
    if(!editor||editors.length!==1||visibleAll(document,editable).filter(candidate).length!==1)return;
    if(key?!(editor===e.target||editor.contains(e.target)):!editor.closest(composerScope)?.contains(send))return;
    kickoffMarker=null;startCycle(editor);
  }
  document.addEventListener('click',beginCycle,true);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')resetCycle();});
  function activeMarker(){
    if(!local)return marker();
    if(kickoffMarker){
      if(!autoMode||generationControl()||findEditor().found[0]!==kickoffMarker.editor)return null;
      const end=rowMode?rows(kickoffMarker.editor).filter(x=>x.signature===template.signature).at(-1)?.node:pairs().at(-1);
      if(end!==kickoffMarker.end||!end?.isConnected)return null;
      return {id:kickoffMarker.id,complete:true};
    }
    observeBusy();
    if(!cycle?.busy||generationControl()||findEditor().found[0]!==cycle.editor)return null;
    if(rowMode){
      if(!cycle.idleAt||Date.now()-cycle.idleAt<3000)return null;
      const end=rowEnd();
      if(!end)return null;
      if(!cycle.id){cycle.end=end;cycle.id=crypto.randomUUID();}
      return end===cycle.end?{id:cycle.id,complete:true}:null;
    }
    const now=pairs(),old=cycle.before;
    if(now.length!==old.length+1||old.some((x,i)=>x!==now[i]))return null;
    const end=now.at(-1);
    if(cycle.existing.has(end)||end.closest('[aria-busy="true"],[data-is-streaming="true"]'))return null;
    if(!cycle.id){cycle.end=end;cycle.id=crypto.randomUUID();observer.disconnect();}
    return end===cycle.end?{id:cycle.id,complete:true}:null;
  }
  async function fingerprint(path,id){
    const bits=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(path+'\n'+id));
    return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function sameTurn(request){
    const m=activeMarker();
    return armed&&arm===request.arm&&m?.complete&&m.id===request.id&&!stopped;
  }
  const route=()=>core.targetPath(location.href);
  function disarm(){resetCycle();rowMode=false;template=null;reminders=false;local=false;autoMode=false;kickoffMarker=null;clearTimeout(timer);armed=false;arm=null;staged=null;}
  function interrupt(kind){
    if(!armed)return;
    const msg={type:'sample',arm,doc,path:route(),kind};
    disarm();chrome.runtime.sendMessage(msg).catch(()=>{});
  }
  window.addEventListener('pagehide',()=>interrupt('changed'));
  function schedule(ms=core.POLL_MS){
    clearTimeout(timer);timer=setTimeout(probe,ms);
  }
  async function probe(){
    if(!armed||probing)return;
    probing=true;
    const ticket=arm;
    let delay=core.POLL_MS;
    try{
      const path=route();
      if(path!==armedPath)return interrupt('changed');
      let {kind,reason}=inspectUI();
      if(reason==='editor-ambiguous')kind='multiple';
      if(reason==='editor-missing'||reason==='editor-lost')kind='missing';
      if(['ready','control-focus'].includes(kind)){
        if(document.visibilityState!=='visible'){kind='hidden';reason='hidden';}
        else if(!document.hasFocus()){kind='unfocused';reason='unfocused';}
      }
      if(reminders&&kind==='ready'){
        observeBusy();
        if(cycle?.busy&&findEditor().found[0]===cycle.editor){
          kind='reminder';resetCycle();
        }
      }
      const turn=kind==='ready'&&!reminders?activeMarker():null;
      if(kind==='ready'&&!turn)kind=rowMode?(!cycle?'sendFirst':!cycle.busy?'awaitBusy':'awaitRow'):local?'waiting':'identity';
      const key=turn?.complete?await fingerprint(path,turn.id):null;
      if(!armed||ticket!==arm)return;
      const r=await chrome.runtime.sendMessage({type:'sample',path,arm,doc,kind,reason,key,done:!!turn?.complete});
      if(ticket!==arm)return;
      if(!r?.armed)return disarm();
      if(r.delay)delay=r.delay;
      if(r.fill&&key&&key===r.fill.key&&r.fill.arm===arm){
        let status='failed';
        try{
          const request={...r.fill,id:turn.id};
          status=prepareDraft(request);
          if(status==='filled'&&r.fill.autoSend)status=await sendPrepared(request);
        }catch{status=r.fill.autoSend?'send-unconfirmed':'failed';}
        const result=await chrome.runtime.sendMessage({type:'result',path:route(),arm:ticket,doc,token:r.fill.token,status});
        if(ticket===arm&&!result?.armed)disarm();
      }
    }catch{if(ticket===arm)interrupt('error');}
    finally{probing=false;if(armed&&ticket===arm)schedule(delay);}
  }
  chrome.runtime.onMessage.addListener((m,s,reply)=>{
    if(s.id!==chrome.runtime.id||s.tab)return;
    if(m.type==='inspect'||m.type==='pick'){
      if(!m.path||m.path!==route()||document.visibilityState!=='visible'){reply({ok:false});return;}
      if(m.type==='pick'){
        if(armed||one(modalScope)){reply({ok:false});return;}
        picked=null;picking={path:m.path,until:Date.now()+30000};
        hintText('Click inside the main chat input within 30 seconds. Esc cancels.',30000);
        reply({ok:true});return;
      }
      const ui=inspectUI();
      reply({ok:true,version:core.VERSION,visible:document.visibilityState==='visible',focused:document.hasFocus(),activeControl:activeControlKind(findEditor().found[0])==='other',inputs:Math.min(2,visibleAll(document,editable).filter(candidate).length),
        reason:core.reasonCode(ui.reason),rows:rows(findEditor().found[0]).filter(r=>r.y>0).length,rowMode,turn:!!marker(),pairs:pairs().length,local,observed:!!cycle?.busy});return;
    }
    if(m.type==='disarm'&&arm===m.arm){picked=null;disarm();reply({ok:true});return;}
    if(m.type==='baseline'){
      disarm();stopped=false;picking=null;
      const fail=reason=>reply({ok:false,reason,version:core.VERSION});
      if(m.path!==route()||document.visibilityState!=='visible'){fail('changed');return;}
      const ui=inspectUI();
      if(ui.kind==='running'&&picked&&!findEditor().found.length){fail('editor-lost');return;}
      if(ui.kind==='running'&&visibleAll(document,editable).filter(candidate).length>1){fail('editor-ambiguous');return;}
      if(['error','limit','length','dialog','unknown'].includes(ui.kind)){
        fail(ui.kind==='unknown'?ui.reason:ui.kind);return;
      }
      if(['draft','control-focus'].includes(ui.kind)){fail(ui.reason);return;}
      const turn=marker();
      if(!turn){
        const row=ui.kind==='ready'&&!pairs().length?rows(findEditor().found[0]).at(-1):null;
        if(ui.kind==='ready'&&(pairs().length||row?.y>0)&&typeof MutationObserver==='function'){
          rowMode=!!row;template=row;
          local=true;staged=m.arm;
          if(m.autoSend===true)kickoffMarker={id:'baseline-'+m.arm,editor:findEditor().found[0],end:rowMode?row.node:pairs().at(-1)};
          fingerprint(m.path,'baseline-'+m.arm).then(key=>reply({ok:staged===m.arm&&route()===m.path&&(rowMode?rows(findEditor().found[0]).at(-1)?.node===row.node:!!pairs().length),doc,key,local:true,rowMode,version:core.VERSION}),()=>reply({ok:false,version:core.VERSION}));
          return true;
        }
        // Permit observation only. A missing turn NEVER grants a draft.
        if(!['ready','running'].includes(ui.kind)){fail('no-turn');return;}
        reminders=typeof MutationObserver==="function";staged=m.arm;reply({ok:true,waiting:true,reminders,doc,key:null,version:core.VERSION});return;
      }
      staged=m.arm;
      fingerprint(m.path,turn.id).then(key=>reply({ok:staged===m.arm&&route()===m.path&&marker()?.id===turn.id,doc,key,version:core.VERSION}),()=>reply({ok:false,version:core.VERSION}));
      return true;
    }
    if(m.type==='watch'&&m.doc===doc&&m.arm===staged&&m.path===route()&&!probing){
      armed=true;armedPath=m.path;arm=m.arm;autoMode=m.autoSend===true;staged=null;schedule();
      if(autoMode)hintText('Automatic continuation started · checks every 120 seconds');
      reply({ok:true});return;
    }
    reply({ok:false});
  });
})();

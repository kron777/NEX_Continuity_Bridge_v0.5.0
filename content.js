(() => {
  'use strict';
  if (globalThis.__nexBridgeV0616) return;
  globalThis.__nexBridgeV0616 = true;
  const core = globalThis.NexBridgeCore;
  let armed = false;
  let armedPath = null;
  let probing = false;
  let composing = false, quietUntil = 0, stopped=false, ownInsertion=null;
  let timer, arm=null, staged=null, autoMode=false, kickoffMarker=null;
  let nextDue=0,recoveryTimer=null,recoveryAt=0,recoveryRequested=false;
  let initialPending=null,initialCandidate=null,sendBarrier=false,trackingReason=null;
  let focusReturn=null,focusWake=null;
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
    rememberFocusOpener(e);
    beginCycle(e);
    quietUntil=Date.now()+12000;
    requestRecovery();
  },true);
  document.addEventListener('compositionstart', () => { composing = true; }, true);
  document.addEventListener('compositionend', () => { composing = false; requestRecovery(); }, true);
  document.addEventListener('input', () => requestRecovery(), true);
  const messageScope = 'article,[data-message-author-role],[data-testid^="conversation-turn-"]';
  const modalScope = '[role="dialog"],[role="alertdialog"],[aria-modal="true"],dialog[open]';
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
  const alertSelector='[role="alert"],[role="alertdialog"],[data-testid="toast"],[data-testid="error-message"]';
  const alertExcluded=`${messageScope},section[data-turn-id],section[data-turn],${editable},input,select,script,style,template`;
  function interfaceWarnings(){
    // Alert containers may wrap messages or the composer. Read only interface
    // text nodes, pruning those private subtrees before any text/child access.
    // A genuine warning beside the editor or message remains eligible.
    const texts=[];
    let uncertain=false,remaining=256;
    const hiddenBranch=el=>{
      for(let node=el;node;node=node.parentElement){
        if(--remaining<0)throw Error('Alert inspection bound');
        if(node.matches('[hidden],[inert],[aria-hidden="true"]'))return true;
        const style=getComputedStyle(node);
        if(style.display==='none'||style.contentVisibility==='hidden')return true;
      }
      return false;
    };
    try{
      const alerts=document.querySelectorAll(alertSelector);
      let eligible=0;
      for(const root of alerts){
        if(root.closest(alertExcluded)||hiddenBranch(root))continue;
        if(++eligible>32)throw Error('Alert count bound');
        let text='',stack=[root];
        while(stack.length){
          if(--remaining<0)throw Error('Alert inspection bound');
          const node=stack.pop();
          if(node.nodeType===1){
            if(node.closest(alertExcluded)||node.matches('[hidden],[inert],[aria-hidden="true"]'))continue;
            const style=getComputedStyle(node);
            if(style.display==='none'||style.contentVisibility==='hidden')continue;
            if(node.shadowRoot)throw Error('Alert shadow content unavailable');
            const children=node.childNodes;
            if(!children||children.length>remaining)throw Error('Alert children unavailable');
            for(let i=children.length-1;i>=0;i--)stack.push(children[i]);
          }else if(node.nodeType===3){
            const parent=node.parentElement;
            if(!parent)throw Error('Alert text parent unavailable');
            const style=getComputedStyle(parent);
            // Visibility can be restored on a child of a hidden parent, while
            // display:contents has no own box despite visible text children.
            if(style.visibility==='hidden'||style.visibility==='collapse'||
               (!parent.getClientRects().length&&style.display!=='contents'))continue;
            const value=node.nodeValue;
            if(typeof value!=='string'||text.length+value.length>512)throw Error('Alert text bound');
            text+=value;
          }else if(node.nodeType!==8)throw Error('Alert node unavailable');
        }
        if(text.trim())texts.push(text);
      }
    }catch{uncertain=true;}
    return {texts,uncertain,present:uncertain||texts.length>0};
  }
  // An actual overlay remains a UI barrier even when a document component
  // renders it inside an assistant article rather than in a body portal.
  const activeDialog=()=>visibleAll(document,modalScope)[0]||null;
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
       list.length!==1||list[0]!==el||!selectable(el)||activeDialog()){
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
  function enabledSendControls(editor){
    const region=composerRegion(editor);
    return region?controls(region,sendSelector).filter(el=>!el.disabled&&el.getAttribute('aria-disabled')!=='true'):[];
  }
  const focusWidgets='input,textarea,select,summary,iframe,object,embed,audio[controls],video[controls],[contenteditable],[role="textbox"],[role="searchbox"],[role="combobox"],[role="listbox"],[role="option"],[role="checkbox"],[role="radio"],[role="radiogroup"],[role="switch"],[role="slider"],[role="spinbutton"],[role="tab"],[role="tablist"],[role="tree"],[role="treeitem"],[role="treegrid"],[role="grid"],[role="gridcell"]';
  const focusExcluded='header,aside,nav,[role="navigation"],[role="complementary"],[role="search"],[data-testid*="sidebar"],[data-testid*="canvas"],dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"],[popover],[role="menu"],[role="menubar"],[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[aria-expanded="true"]';
  function focusMain(editor){
    const mains=visibleAll(document,'main,[role="main"]').filter(el=>!el.parentElement?.closest('main,[role="main"]'));
    return mains.length===1&&editor?.isConnected&&mains[0].contains(editor)?mains[0]:null;
  }
  function passiveFocusScope(node,editor,main=focusMain(editor)){
    if(!main||!node?.isConnected||!main.contains(node))return false;
    // Unknown/custom application roles may hide keyboard editing semantics.
    // A passive surface must be positively noninteractive along its ancestry.
    for(let el=node;el&&el!==main.parentElement;el=el.parentElement){
      const role=el.getAttribute?.('role');
      if(role&&!['main','region','group','article','document','paragraph','none','presentation','log','feed','list','listitem','heading','status','note','figure','img','caption'].includes(role)&&
         !(el===node&&['button','link'].includes(role)))return false;
    }
    return visible(node)&&
      !node.shadowRoot&&!node.isContentEditable&&!node.closest(focusWidgets+','+focusExcluded)&&
      (!node.closest('form')||node.closest('form')===composerRegion(editor));
  }
  function documentLink(node){
    if(node?.tagName!=='A')return false;
    try{
      const target=new URL(node.getAttribute('href'),location.href);
      if(target.origin!==new URL(location.href).origin)return false;
      return (target.pathname==='/library'&&!!target.searchParams.get('file_id'))||
        /^\/space\/page_[a-z0-9]+\/?$/i.test(target.pathname)||
        /^\/api\/library\/files\/[a-z0-9_-]+\/download\/?$/i.test(target.pathname);
    }catch{return false;}
  }
  function validFocusReturn(editor){
    const ticket=focusReturn;
    if(!ticket||ticket.arm!==arm||ticket.path!==route()||ticket.editor!==editor||
       ticket.main!==focusMain(editor)||!passiveFocusScope(ticket.opener,editor,ticket.main))return false;
    return ticket.dialogSeen||ticket.hiddenSeen;
  }
  function rememberFocusOpener(event){
    if(!armed||!autoMode||!['pointerdown','keydown'].includes(event.type))return;
    // Closing a preview may be a trusted click inside it. Preserve the original
    // opener through that interaction; an unrelated page interaction replaces it.
    if(activeDialog()||event.target?.closest?.(modalScope))return;
    focusReturn=null;
    if(event.type==='pointerdown'?event.button!==0:
       !['Enter',' '].includes(event.key)||event.repeat||event.isComposing)return;
    const editor=findEditor().found[0],main=focusMain(editor);
    const opener=event.target?.closest?.('button,a,[role="button"],[role="link"]');
    if(!opener||opener.closest('form')||!passiveFocusScope(opener,editor,main))return;
    focusReturn={opener,editor,main,arm,path:route(),dialogSeen:false,hiddenSeen:false};
  }
  function activeControlKind(editor){
    const active=document.activeElement;
    if(!active||active===document.body||active===document.documentElement)return 'page';
    if(active===editor||editor?.contains?.(active))return 'composer';
    if(active.shadowRoot||active.isContentEditable||active.closest?.(focusWidgets+','+focusExcluded))return 'other';
    // A reply action may retain focus long after a click. Its passive focus is
    // not an unfinished edit. Recent interaction is still held by quietUntil.
    if(rows(editor).some(row=>row.buttons.some(button=>button===active||button.contains?.(active))))return 'reply-toolbar';
    // Only an observed preview/page-return may release an otherwise interactive
    // opener. Merely focusing an arbitrary button never earns this exception.
    if(active===focusReturn?.opener&&validFocusReturn(editor))return 'returned-control';
    const control=active.closest?.('button,a,[role="button"],[role="link"],[aria-haspopup],[aria-expanded]');
    if(control)return control===active&&documentLink(active)&&passiveFocusScope(active,editor)?'document-link':'other';
    // Focus restoration can leave a plain tabindex surface selected. No field,
    // link or button is activated; the final insertion still rechecks the editor.
    if(!active.isConnected||!visible(active))return 'inactive';
    if(['MAIN','DIV','SECTION','ARTICLE','P','SPAN','FORM'].includes(active.tagName)&&
       passiveFocusScope(active,editor))return 'conversation';
    return 'other';
  }
  const editorFocusAllowed=editor=>activeControlKind(editor)!=='other';
  function focusSummary(editor){
    const active=document.activeElement,main=focusMain(editor);
    const tags=new Set(['A','BUTTON','DIV','MAIN','SECTION','ARTICLE','P','SPAN','FORM','INPUT','TEXTAREA','SELECT','SUMMARY','DIALOG','IFRAME']);
    const roles=new Set(['button','link','textbox','searchbox','combobox','listbox','menu','menuitem','option','dialog','alertdialog','main','region','group','tab','tablist','checkbox','radio','switch','slider','spinbutton','tree','treeitem','grid','gridcell','toolbar']);
    const role=active?.getAttribute?.('role');
    const scope=!active||active===document.body||active===document.documentElement?'page':
      active===editor||editor?.contains?.(active)?'composer':active.closest?.(modalScope)?'dialog':
      main?.contains?.(active)?'conversation':'outside';
    return {kind:activeControlKind(editor),tag:tags.has(active?.tagName)?active.tagName:'OTHER',
      role:role?(roles.has(role)?role:'other'):null,scope};
  }
  function inspectUI(includeEditor = false, expectedDraft = null) {
    // Only inspect controls and bounded explicit interface alerts; never enumerate chat messages.
    const result = (kind, reason) => ({kind, reason});
    const alerts=interfaceWarnings();
    const kinds=new Set(alerts.texts.map(core.alertKind));
    for (const kind of ['limit', 'length', 'error']) if (kinds.has(kind)) return result(kind, 'interface-warning');
    if (stopped) return result('stopped','stop');
    if(alerts.uncertain)return result('unknown','inspection-error');
    if(alerts.present)return result('error','alert');
    if (generationControl()) return result('running', 'generation-control');
    if (activeDialog()) return result('dialog', 'dialog-open');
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
    // Freeze the verified reply before our insertion can expand the composer.
    // Only this request may use the binding; it never creates a new reply key.
    if(request.autoSend){
      request.binding=freezePreparedTurn(request,editor);
      if(!request.binding)return 'blocked';
    }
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
    const blocked=reason=>({blocked:reason});
    if(!autoMode||!armed||stopped||arm!==request.arm)return blocked('stop');
    if(route()!==request.path)return blocked('route-changed');
    if(document.visibilityState!=='visible')return blocked('hidden');
    if(!document.hasFocus())return blocked('unfocused');
    const ui=inspectUI(true,request.prompt),editor=ui.editor;
    if(ui.kind!=='ready'||!editor)return blocked(ui.reason||'inspection-error');
    if(editor!==request.binding?.editor)return blocked('editor-remounted');
    if(normalize(editorText(editor))!==normalize(request.prompt))return blocked('prepared-draft-changed');
    const region=composerRegion(editor);
    if(!region||region!==request.binding.region)return blocked('composer-changed');
    if(!preparedTurnStillValid(request))return blocked('reply-binding-changed');
    const all=controls(region,sendSelector);
    const sends=all.filter(el=>el.isConnected&&!el.disabled&&el.getAttribute('aria-disabled')!=='true');
    const sendReason=sends.length>1?'send-control-ambiguous':all.length?'send-control-disabled':'send-control-missing';
    return {editor,region,send:sends.length===1?sends[0]:null,sendReason};
  }
  async function sendPrepared(request){
    const blocked=reason=>{request.sendReason=core.reasonCode(reason)||'inspection-error';return 'send-blocked';};
    let waitingReason='send-control-missing';
    // Allow React to enable Send after inserting our exact prompt, while preserving all guards.
    const ready=watchState(()=>{
      const state=preparedState(request);
      if(state.blocked)return state;
      waitingReason=state.sendReason;
      return state.send?state:null;
    },2500);
    const state=await ready.promise;
    if(!state||state.blocked)return blocked(state?.blocked||waitingReason);
    let permission;
    try{permission=await chrome.runtime.sendMessage({type:'authorize-send',path:route(),arm,doc,token:request.token});}
    catch{return blocked('send-permission-unavailable');}
    if(!permission?.allowed)return blocked('send-permission-unavailable');
    const fresh=preparedState(request);
    if(fresh.blocked)return blocked(fresh.blocked);
    if(fresh.editor!==state.editor)return blocked('editor-remounted');
    if(fresh.region!==state.region)return blocked('composer-changed');
    if(!fresh.send)return blocked(fresh.sendReason);
    // React can replace Send while enabling it. Use the current unique enabled
    // control in the same freshly verified composer, not its former DOM object.
    // Programmatic sending deliberately starts the same local observation used for a human Send.
    // Untrusted page events alone cannot create a cycle.
    if(local&&!startCycle(fresh.editor,false,false,request.binding))return blocked('cycle-anchor-unavailable');
    kickoffMarker=null;
    let sawGeneration=false;
    const receipt=watchState(()=>{
      if(!armed||stopped||arm!==request.arm||route()!==request.path)return 'send-unconfirmed';
      const editors=findEditor().found;
      if(!fresh.editor.isConnected||editors.length!==1||editors[0]!==fresh.editor||visibleAll(document,editable).filter(candidate).length!==1)return 'send-unconfirmed';
      if(interfaceWarnings().present)return 'send-unconfirmed';
      if(generationControl())sawGeneration=true;
      if(sawGeneration&&!editorText(fresh.editor).trim())return 'sent';
      return null;
    },15000);
    try{fresh.send.click();receipt.check();}
    catch{receipt.finish('send-unconfirmed');}
    const outcome=await receipt.promise||'send-unconfirmed';
    if(outcome==='sent')followConversation(true);
    return outcome;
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
  // Identify response controls without reading the response. Across replies,
  // action identity and a coherent group are stronger evidence than transient
  // Copy/feedback artwork. The exact prepared reply is bound separately below.
  const icons='button,[role="button"]';
  const exclude='header,nav,aside,form,footer,[role="dialog"],[role="navigation"],[role="complementary"],[data-testid*="canvas"],[data-message-author-role="user"],pre,code,[contenteditable="true"]';
  function iconShape(b){
    const svg=b.querySelector('svg');
    if(!svg)return '';
    return [...svg.querySelectorAll('use,path,polygon,polyline')].map(s=>
      s.getAttribute('href')||s.getAttribute('xlink:href')||s.getAttribute('d')||s.getAttribute('points')||''
    ).join('|').slice(0,4096);
  }
  function actionName(value){
    const name=String(value||'').trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!]+$/,'');
    if(!name)return null;
    if(/^(?:copy|copy response|copy message|copy to clipboard|copied|copied to clipboard)$/.test(name))return 'copy';
    if(/^(?:good response|thumbs up|like|liked|upvote|upvoted)$/.test(name))return 'positive';
    if(/^(?:bad response|thumbs down|dislike|disliked|downvote|downvoted)$/.test(name))return 'negative';
    if(/^(?:feedback|response feedback|give feedback|rate this response|good response\s*\/\s*bad response)$/.test(name))return 'feedback';
    if(/^(?:read aloud|stop reading aloud|stop reading|stop playback|pause reading aloud|stop)$/.test(name))return 'audio';
    if(/^(?:share|share response|share message)$/.test(name))return 'share';
    if(/^(?:more|more actions|more options|more response actions)$/.test(name))return 'more';
    return 'unknown';
  }
  function actionIdentity(button){
    const label=actionName(button.getAttribute('aria-label'));
    const title=actionName(button.getAttribute('title'));
    const testid=button.getAttribute('data-testid');
    const testRoles={
      'copy-turn-action-button':'copy','good-response-turn-action-button':'positive',
      'bad-response-turn-action-button':'negative'
    };
    const primary=[label,Object.hasOwn(testRoles,testid)?testRoles[testid]:null].filter(Boolean);
    // An unknown primary accessible name still needs inspection. A descriptive
    // tooltip, however, does not contradict an already identified action.
    // Every conflicting known action remains a conflict, including title roles.
    const known=[...primary,title].filter(role=>role&&role!=='unknown');
    if(new Set(known).size>1)return 'conflict';
    // Unclassified optional metadata cannot conceal recognised evidence for a
    // second main action. Keep that ambiguity out of the opaque-slot allowance.
    if(primary.includes('unknown'))return known.length?'ambiguous':'unknown';
    return primary[0]||title||'unlabelled';
  }
  function toolbarGroup(buttons,eligible){
    let root=buttons[0]?.parentElement;
    for(let depth=0;root&&depth<6;depth++,root=root.parentElement){
      if(root===document.body||root===document.documentElement||root.matches?.('main,[role="main"],form'))break;
      if(!buttons.every(button=>root.contains?.(button)))continue;
      const descendants=eligible.filter(button=>root.contains(button));
      return descendants.length===buttons.length&&descendants.every(button=>buttons.includes(button))?root:null;
    }
    return null;
  }
  function toolbarLayout(roles,group){
    const positions=role=>roles.map((item,i)=>item===role?i:-1).filter(i=>i>=0);
    const anchors=['copy','share','more'].map(positions);
    const coreRoles=['positive','negative','feedback','audio','unlabelled'];
    // An extra reply control can follow Share. Only a coherent group with
    // unique positive identities may use this layout; no meaning or action is
    // inferred for the optional slot, and these buttons are never clicked.
    if(group&&anchors.every(list=>list.length===1)){
      const [copy,share,more]=anchors.map(list=>list[0]);
      const ordered=copy===0&&more===roles.length-1&&share>copy&&share<more;
      const optional=ordered?roles.map((_,i)=>i>share&&i<more?i:-1).filter(i=>i>=0):[];
      const valid=ordered&&!roles.includes('conflict')&&
        roles.slice(copy+1,share).every(role=>coreRoles.includes(role))&&
        roles.slice(copy+1,share).some(role=>role!=='unlabelled')&&
        optional.every(i=>['unknown','unlabelled'].includes(roles[i]));
      if(valid)return {valid:true,anchors:[copy,share,more],optional};
    }
    // Preserve the established fallback where semantic anchors or grouping
    // are unavailable. A known Share displaced from this layout must not be
    // mistaken for some other button's artwork.
    if(roles.some(role=>['unknown','conflict','ambiguous'].includes(role)))return {valid:false,anchors:null,optional:[]};
    const expected=new Map([[0,'copy'],[roles.length-2,'share'],[roles.length-1,'more']]);
    return {valid:roles.every((role,i)=>role==='unlabelled'||(expected.has(i)?role===expected.get(i):
      coreRoles.includes(role))),anchors:null,optional:[]};
  }
  function sameToolbarFamily(row,baseline){
    if(!row||!baseline||!row.actionLayout||!baseline.actionLayout)return false;
    if(row.buttons.length===4||baseline.buttons.length===4){
      if(row.buttons.length!==baseline.buttons.length||row.actions.some((role,i)=>
        role!=='unlabelled'&&baseline.actions[i]!=='unlabelled'&&role!==baseline.actions[i]))return false;
      if(row.edgeSignature===baseline.edgeSignature)return true;
      return !!row.group&&!!baseline.group&&
        row.actions.every((role,i)=>role!=='unlabelled'&&role===baseline.actions[i]);
    }
    // Older flattened layouts keep the original conservative raw-shape rule.
    if(row.edgeSignature===baseline.edgeSignature)return true;
    if(!row.group||!baseline.group)return false;
    // Feedback may be two separate buttons or one combined control. Audio is
    // also mutable. Copy, Share and More are the invariant outer actions; a
    // missing semantic label still requires its original exact artwork.
    const anchors=item=>(item.anchorIndices||[0,item.buttons.length-2,item.buttons.length-1]).map(i=>({
      action:item.actions[i],shape:item.shapes[i]
    }));
    const before=anchors(baseline);
    return anchors(row).every((anchor,i)=>
      anchor.action!=='unlabelled'&&before[i].action!=='unlabelled'?
        anchor.action===before[i].action:!!anchor.shape&&anchor.shape===before[i].shape);
  }
  function rows(editor,frozen=null){
    if(!editor)return [];
    const box=frozen?{left:frozen.end.getBoundingClientRect().left,
      right:frozen.end.getBoundingClientRect().left+frozen.columnWidth,top:Infinity}:editor.getBoundingClientRect();
    const root=frozen?.end.closest('main,[role="main"]')||document;
    const composer=composerRegion(editor);
    const result=[],groups=new Map();
    for(const b of visibleAll(root,icons)){
      if(b.closest(exclude)||composer?.contains(b))continue;
      const r=b.getBoundingClientRect();
      if(!(r.width>=12&&r.width<=56&&r.height>=12&&r.height<=56&&r.bottom<=box.top&&r.left>=box.left-85&&r.right<=box.right+85))continue;
      // Keep a mutable middle SVG control in the row count even when its Stop
      // state uses only a rect/circle rather than paths. Stable edge shapes are
      // still required below to identify the reply toolbar.
      if(!b.querySelector('svg'))continue;
      const shape=iconShape(b),action=actionIdentity(b);
      const y=r.top+r.height/2;
      let group=groups.get(Math.round(y));
      if(!group){group=[];groups.set(Math.round(y),group);}
      group.push({b,r,shape,action});
    }
    const eligible=[...groups.values()].flat().map(x=>x.b);
    for(const g of groups.values()){
      g.sort((a,b)=>a.r.left-b.r.left);
      if(g.length<4||g.length>8||Math.abs(g[0].r.left-box.left)>85)continue;
      if(g.some((x,i)=>i&&(x.r.left-g[i-1].r.right>22||x.r.left<g[i-1].r.right-3)))continue;
      // Preserve the exact candidate's raw edges/count for final send checks.
      // Family comparison across different replies uses sameToolbarFamily().
      const stable=g.length>=5?[...g.slice(0,2),...g.slice(-2)]:g;
      const shapes=stable.map(x=>x.shape);
      if(shapes.some(shape=>!shape)||new Set(shapes).size<3)continue;
      const buttons=g.map(x=>x.b),actions=g.map(x=>x.action);
      const group=toolbarGroup(buttons,eligible);
      const layout=toolbarLayout(actions,group);
      const exactIndices=[...new Set([
        ...(g.length>=5?[0,1,g.length-2,g.length-1]:g.map((_,i)=>i)),
        ...(layout.anchors||[]),...layout.optional
      ])].sort((a,b)=>a-b);
      // Share may now be inside the row. Freeze its real artwork and every
      // optional control as well as the existing edge/count/action signature.
      // The known middle audio control retains its play/stop tolerance.
      const exactShapes=exactIndices.map(i=>[i,g[i].shape]);
      result.push({node:g[0].b,buttons,actions,shapes:g.map(x=>x.shape),group,
        actionLayout:layout.valid,anchorIndices:layout.anchors,optionalIndices:layout.optional,
        edgeSignature:JSON.stringify(shapes),signature:JSON.stringify([g.length,exactShapes,actions]),y:g[0].r.bottom});
    }
    return result.sort((a,b)=>a.y-b.y);
  }
  function toolbarDiagnostic(editor){
    const latest=rows(editor).at(-1);
    const summary=row=>row?{count:row.buttons.length,
      actions:row.actions.map((role,i)=>row.optionalIndices.includes(i)?'optional':role),
      optional:row.optionalIndices.length,anchors:row.anchorIndices?'identified':'legacy',
      grouped:!!row.group,valid:row.actionLayout}:null;
    let comparison=latest&&!latest.actionLayout?'unknown-action':'no-baseline';
    if(template){
      comparison=!latest?'missing':!latest.actionLayout?'unknown-action':
        sameToolbarFamily(latest,template)?'match':!latest.group||!template.group?'ungrouped':'anchor-changed';
    }
    // Only allowlisted action categories and counts leave the page. No labels,
    // SVG paths, response text, draft text or DOM markup are collected.
    return {baseline:summary(template),latest:summary(latest),comparison};
  }
  let rowMode=false,template=null;
  const SETTLE_MS=3000;
  const sameCandidate=(a,b)=>!!a&&!!b&&a.editor===b.editor&&a.end===b.end&&a.signature===b.signature;
  function latestSnapshot(editor){
    if(rowMode){
      // Never skip a newer unrecognised row in favour of an older matching one.
      const last=rows(editor).at(-1);
      if(!last||last.y<1){trackingReason='tracking-lost';return null;}
      if(!sameToolbarFamily(last,template)){trackingReason='toolbar-unmatched';return null;}
      if(last.node.closest('[aria-busy="true"],[data-is-streaming="true"]')){trackingReason='toolbar-settling';return null;}
      return {editor,end:last.node,signature:last.signature,buttons:last.buttons,group:last.group,groupParent:last.group?.parentElement,
        columnWidth:editor.getBoundingClientRect().right-editor.getBoundingClientRect().left};
    }
    const list=pairs(),end=list.at(-1);
    if(!end?.isConnected){trackingReason='tracking-lost';return null;}
    return {editor,end,signature:'pair-'+list.length};
  }
  function rememberInitialCandidate(){
    if(!initialPending||sendBarrier)return;
    if(!armed||armedPath!==route()||document.visibilityState!=='visible'){
      initialCandidate=null;return;
    }
    const ui=inspectUI(true);
    if(ui.kind!=='ready'){initialCandidate=null;return;}
    const next=latestSnapshot(ui.editor);
    if(!next){initialCandidate=null;return;}
    if(!sameCandidate(initialCandidate,next)){
      trackingReason=initialCandidate&&initialCandidate.editor!==next.editor?'editor-remounted':'initial-binding';
      initialCandidate={...next,since:Date.now()};
    }
  }
  function bindInitialCandidate(){
    // Called only before a sample. Final same-turn checks never rebind a marker.
    if(!initialPending||sendBarrier||document.visibilityState!=='visible'||!document.hasFocus())return;
    rememberInitialCandidate();
    if(!initialCandidate||Date.now()-initialCandidate.since<SETTLE_MS){trackingReason=trackingReason||'initial-binding';return;}
    kickoffMarker={...initialCandidate,id:initialPending.id};
    trackingReason=null;
  }
  function rowEnd(){
    const current=rows(cycle.editor),last=current.at(-1);
    if(!last||last.y<1){trackingReason='tracking-lost';return null;}
    if(!sameToolbarFamily(last,template)){trackingReason='toolbar-unmatched';return null;}
    const appended=current.filter(x=>!cycle.existing.has(x.node));
    if(appended.length!==1||last!==appended[0]){trackingReason='toolbar-settling';return null;}
    if(!cycle.anchor.isConnected||!(cycle.anchor.compareDocumentPosition(last.node)&4)){
      trackingReason='anchor-lost';return null;
    }
    if(last.node.closest('[aria-busy="true"],[data-is-streaming="true"]')){trackingReason='toolbar-settling';return null;}
    return {editor:cycle.editor,end:last.node,signature:last.signature,buttons:last.buttons,group:last.group,groupParent:last.group?.parentElement,
      columnWidth:cycle.editor.getBoundingClientRect().right-cycle.editor.getBoundingClientRect().left};
  }
  function cycleEnd(){
    if(rowMode)return rowEnd();
    const now=pairs(),old=cycle.before;
    if(now.length!==old.length+1||old.some((x,i)=>x!==now[i])){trackingReason='tracking-lost';return null;}
    const end=now.at(-1);
    if(cycle.existing.has(end)||end.closest('[aria-busy="true"],[data-is-streaming="true"]')){trackingReason='toolbar-settling';return null;}
    return {editor:cycle.editor,end,signature:'pair-'+now.length};
  }
  function rememberCycleCandidate(){
    if(!cycle?.busy)return;
    const editors=findEditor().found;
    if(editors.length!==1||editors[0]!==cycle.editor||!cycle.editor.isConnected){
      if(!recoverCycleEditor(editors)){trackingReason='editor-remounted';return;}
    }
    const next=cycleEnd();
    if(!next){cycle.candidate=null;return;}
    if(!sameCandidate(cycle.candidate,next))cycle.candidate={...next,
      parents:next.buttons?.map(button=>button.parentElement),since:Date.now()};
    if(rowMode&&Date.now()-Math.max(cycle.idleAt||0,cycle.candidate.since)<SETTLE_MS)trackingReason='toolbar-settling';
  }
  function recoverCycleEditor(editors){
    // A finished reply can outlive its input DOM node. Rebind only an unused
    // observed completion in the same composer, with its exact reply controls.
    // A reserved draft/send never uses this recovery path.
    const prior=cycle?.candidate,nextEditor=editors[0];
    if(!autoMode||!cycle?.busy||cycle.reserved||!prior||editors.length!==1||
       cycle.editor.isConnected||!nextEditor?.isConnected||!cycle.region?.isConnected||
       composerRegion(nextEditor)!==cycle.region||generationControl())return false;
    const ui=inspectUI(true);
    if(ui.kind!=='ready'||ui.editor!==nextEditor)return false;
    const current=latestSnapshot(nextEditor);
    if(!current||current.end!==prior.end||current.signature!==prior.signature||!prior.end.isConnected)return false;
    if(rowMode&&(!prior.buttons?.length||current.buttons.length!==prior.buttons.length||
       prior.buttons.some((button,i)=>!button.isConnected||button!==current.buttons[i]||button.parentElement!==prior.parents?.[i])))return false;
    cycle.editor=nextEditor;
    cycle.candidate={...current,parents:current.buttons?.map(button=>button.parentElement),since:Date.now()};
    trackingReason='toolbar-settling';
    return true;
  }
  function resetCycle(force=false){
    // Automatic mode keeps a bounded structural observer while armed so a
    // genuine generation can be seen even if the page consumed its Send event.
    if(force||!armed||!autoMode){observer?.disconnect();observer=null;}
    cycle=null;
  }
  function ensureObserver(){
    if(observer)return;
    observer=new MutationObserver(onUIChange);
    // Mutations only wake control inspection; their message text is never read.
    // Visibility can change through CSS or aria-hidden without adding a node.
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true,
      attributeFilter:['aria-label','title','data-testid','hidden','aria-hidden','class','style','aria-busy','data-is-streaming','open','role','aria-expanded','aria-modal','popover','inert','contenteditable']});
  }
  function hideCycle(){
    initialCandidate=null;
    if(autoMode&&cycle?.busy){cycle.idleAt=0;cycle.candidate=null;return;}
    resetCycle();
  }
  function observeBusy(){
    if(!armed||armedPath!==route()){resetCycle();return;}
    if(document.visibilityState!=='visible'){hideCycle();return;}
    const modal=activeDialog();
    if(modal&&focusReturn&&focusReturn.arm===arm&&focusReturn.path===route())focusReturn.dialogSeen=true;
    // Focus return is a page/UI observation, including stable native-ID mode;
    // only the reply-toolbar tracking below is restricted to local fallback.
    if(!local&&!reminders)return;
    if(interfaceWarnings().present){
      resetCycle();initialCandidate=null;trackingReason='tracking-lost';return;
    }
    if(modal){
      // A transient dialog blocks sending, not the already observed reply.
      // Keep its original anchor, identity, generation evidence and reservation;
      // losing them here would strand every continuation after the first send.
      initialCandidate=null;
      if(cycle)cycle.dialogPaused=true;
      return;
    }
    if(cycle?.dialogPaused){
      cycle.dialogPaused=false;
      // Recheck and settle after closing. Retain the exact candidate controls
      // for the existing same-composer recovery, and the observed idle edge
      // that distinguishes a subsequent generation from the previous one.
      if(cycle.candidate)cycle.candidate={...cycle.candidate,since:Date.now()};
    }
    if(generationControl()){
      if(autoMode){
        // A real generation is a barrier even if no click or Enter reached us.
        sendBarrier=true;kickoffMarker=null;initialCandidate=null;
        const editors=findEditor().found;
        // A composer remount can occur as Send takes effect. Capture its current
        // identity only while actual generation is visible, never after it ends.
        // A second observed generation belongs to a new cycle even when the
        // previous finished reply never reached a scheduled sample.
        if(!cycle||cycle.id||cycle.idleAt||cycle.editor!==editors[0]||(!cycle.busy&&Date.now()>cycle.deadline)){
          if(editors.length!==1||visibleAll(document,editable).filter(candidate).length!==1||
             !startCycle(editors[0],false,true)){
            resetCycle();trackingReason=trackingReason||'tracking-lost';return;
          }
        }
      }
      if(!cycle)return;
      if(cycle.id||(!cycle.busy&&Date.now()>cycle.deadline)){resetCycle();trackingReason='generation-not-observed';return;}
      cycle.busy=true;cycle.idleAt=0;cycle.candidate=null;
      return;
    }
    if(cycle?.busy){
      if(!cycle.idleAt)cycle.idleAt=Date.now();
      rememberCycleCandidate();
    }else if(cycle)trackingReason=Date.now()>cycle.deadline?'generation-not-observed':'manual-send-pending';
    rememberInitialCandidate();
  }
  function startCycle(editor,trustedIntent=false,observed=false,prepared=null){
    // An enabled, unique Send is sufficient evidence of trusted manual intent
    // for unfamiliar attachment previews. It is never evidence of generation.
    if(!observed&&((!editorText(editor).trim()&&!attachmentPresent(editor)&&
       !(trustedIntent&&enabledSendControls(editor).length===1))||generationControl()))return false;
    const before=pairs();
    if(!rowMode&&!reminders&&!before.length){trackingReason='anchor-lost';return false;}
    const prior=rowMode?(prepared&&frozenRowStillValid(prepared)?prepared:prepared?null:latestSnapshot(editor)):null;
    if(rowMode&&!prior)return false;
    resetCycle();
    cycle={before,existing:new Set(pairs(true)),editor,region:composerRegion(editor),
      deadline:Date.now()+15000,busy:observed,id:null,idleAt:0,candidate:null,reserved:false};
    if(rowMode){cycle.anchor=prior.end;cycle.existing=new Set(document.querySelectorAll(icons));}
    sendBarrier=true;kickoffMarker=null;initialCandidate=null;
    trackingReason=observed?'toolbar-settling':'manual-send-pending';
    ensureObserver();
    if(!observed)observeBusy();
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
    if(key?!(editor===e.target||editor.contains(e.target)):!composerRegion(editor)?.contains(send))return;
    const enabled=enabledSendControls(editor);
    if(generationControl()||(!key&&(enabled.length!==1||enabled[0]!==send)))return;
    if(key&&!editorText(editor).trim()&&!attachmentPresent(editor)&&enabled.length!==1)return;
    // Empty Enter has returned above. Genuine intent invalidates the old
    // binding even if an anchor is temporarily unavailable.
    sendBarrier=true;kickoffMarker=null;initialCandidate=null;
    if(!startCycle(editor,true)){resetCycle();trackingReason=trackingReason||'anchor-lost';}
  }
  document.addEventListener('click',e=>{beginCycle(e);requestRecovery();},true);
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='visible'){
      if(armed&&focusReturn&&focusReturn.arm===arm&&focusReturn.path===route())focusReturn.hiddenSeen=true;
      hideCycle();
    }else if(armed)onUIChange();
  });
  window.addEventListener('focus',()=>{if(armed)onUIChange();});
  document.addEventListener('focusin',()=>{if(armed)onUIChange();},true);
  document.addEventListener('focusout',()=>{
    if(!armed)return;
    // activeElement changes after focusout. Coalesce one deferred observation,
    // then let the existing due/quiet/settling machinery decide whether to wake.
    clearTimeout(focusWake);const ticket=arm;
    focusWake=setTimeout(()=>{focusWake=null;if(armed&&ticket===arm)onUIChange();},0);
  },true);
  // Scroll only the active conversation, never click or focus a control.
  const FOLLOW_MS=250;
  let lastAutoScroll=-Infinity,followTimer=null,followAt=0,sizeObserver=null;
  let sizeTargets=new Set(),followBinding=null;
  function clearFollowing(){
    clearTimeout(followTimer);followTimer=null;followAt=0;lastAutoScroll=-Infinity;
    sizeObserver?.disconnect();sizeObserver=null;sizeTargets.clear();followBinding=null;
  }
  function queueFollow(at=Date.now()+FOLLOW_MS){
    if(!armed||!autoMode||stopped)return;
    if(followTimer&&followAt<=at)return;
    clearTimeout(followTimer);followAt=at;
    const ticket=arm;
    followTimer=setTimeout(()=>{
      if(ticket!==arm)return;
      followTimer=null;followAt=0;
      followConversation();
      // Scrolling can expose a completed toolbar. Reuse the ordinary settling
      // and due-time checks; a presentation wake never grants a Send itself.
      if(armed&&autoMode&&!stopped&&route()===armedPath){observeBusy();requestRecovery();}
    },Math.max(0,at-Date.now()));
  }
  function observeSizes(nodes){
    if(typeof ResizeObserver!=='function')return;
    if(!sizeObserver)sizeObserver=new ResizeObserver(()=>queueFollow());
    const next=new Set(nodes);
    for(const node of sizeTargets)if(!next.has(node))sizeObserver.unobserve(node);
    for(const node of next)if(!sizeTargets.has(node))sizeObserver.observe(node);
    sizeTargets=next;
  }
  function followConversation(force=false){
    // Presentation assistance must never interrupt reply observation or turn a
    // confirmed Send receipt into an uncertain result when a layout API fails.
    try{
      if(!armed||!autoMode||stopped||route()!==armedPath||composing||
         document.visibilityState!=='visible'||!document.hasFocus()||
         activeDialog())return;
      if(Date.now()<quietUntil){queueFollow(quietUntil);return;}
      if(!force&&Date.now()-lastAutoScroll<FOLLOW_MS){queueFollow(lastAutoScroll+FOLLOW_MS);return;}
      const panels=visibleAll(document,'main,[role="main"]').filter(el=>!el.parentElement?.closest('main,[role="main"]'));
      if(panels.length!==1)return;
      const main=panels[0],editors=findEditor().found,editor=editors[0];
      if(editors.length!==1||!editor?.isConnected||!main.contains(editor)||
         visibleAll(document,editable).filter(candidate).length!==1)return;
      const draft=String(editor.tagName==='TEXTAREA'?editor.value:editor.textContent||'');
      if(draft.replace(/[\u200B-\u200D\uFEFF]/g,'')||attachmentPresent(editor))return;
      const turns=visibleAll(main,'article[data-turn-id],section[data-turn-id],[data-testid^="conversation-turn-"],section[data-turn],article[data-turn]');
      // Toolbar-only layouts deliberately have no structural turn ID. Reuse
      // their already-bound controls without requiring an in-viewport row.
      const anchors=[turns.at(-1),cycle?.candidate?.end,cycle?.end,cycle?.anchor,
        initialCandidate?.end,kickoffMarker?.end,template?.node];
      if(!rowMode)anchors.push(pairs().at(-1));
      const end=anchors.find(node=>node?.isConnected&&main.contains(node)&&
        !node.closest('aside,nav,[role="complementary"],[role="navigation"],[role="dialog"],[data-testid*="canvas"],pre,code'));
      if(end){
        const roots=[];
        for(let el=end.parentElement;el&&main.contains(el);el=el.parentElement)roots.push(el);
        followBinding={main,editor,roots};
      }
      // A streaming rerender can remove the old toolbar. Its previously
      // identified content wrapper is useful only for scrolling, never as a
      // reply identity or completion receipt.
      const root=followBinding?.main===main&&followBinding.editor===editor?
        followBinding.roots.find(node=>node.isConnected&&main.contains(node)):null;
      if(!root?.isConnected||!main.contains(root)||
         root.closest('aside,nav,[role="complementary"],[role="navigation"],[role="dialog"],[data-testid*="canvas"],pre,code'))return;
      const sized=[];
      lastAutoScroll=Date.now();
      for(let el=root;el;el=el.parentElement){
        // The conversation scrollpane can also enclose main. Only ancestors
        // of the bound reply are eligible; never inspect sibling sidebars.
        if(el!==main&&!main.contains(el)&&!el.contains(main))break;
        sized.push(el);
        if(el!==document.scrollingElement&&!/^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY))continue;
        if(el.scrollHeight<=el.clientHeight+4)continue;
        if(el.scrollHeight-el.clientHeight-el.scrollTop>4){
          el.scrollTo({top:el.scrollHeight,behavior:'instant'});
        }
      }
      // Observe the content ancestors as well as fixed-height scrollpanes:
      // images, fonts and wrapping can grow content without a DOM mutation.
      observeSizes(sized);
    }catch{/* Scrolling is optional; the original monitor and receipt continue. */}
  }
  document.addEventListener('wheel',e=>{if(e.isTrusted){quietUntil=Date.now()+12000;queueFollow(quietUntil);}},{capture:true,passive:true});
  function onUIChange(){followConversation();observeBusy();requestRecovery();}
  function activeMarker(){
    if(!local)return marker();
    if(kickoffMarker){
      if(!autoMode||sendBarrier||generationControl()||findEditor().found[0]!==kickoffMarker.editor)return null;
      const latest=latestSnapshot(kickoffMarker.editor);
      if(!sameCandidate(kickoffMarker,latest)||!kickoffMarker.end?.isConnected)return null;
      trackingReason=null;
      return {id:kickoffMarker.id,complete:true};
    }
    observeBusy();
    if(!cycle?.busy||generationControl()||findEditor().found[0]!==cycle.editor)return null;
    const current=cycleEnd();
    if(!current)return null;
    if(rowMode&&(!sameCandidate(cycle.candidate,current)||
       Date.now()-Math.max(cycle.idleAt||0,cycle.candidate.since)<SETTLE_MS)){
      trackingReason='toolbar-settling';return null;
    }
    if(!cycle.id){
      cycle.end=current.end;cycle.signature=current.signature;
      cycle.id=initialPending?.id||crypto.randomUUID();
      if(!autoMode&&!rowMode){observer?.disconnect();observer=null;}
    }
    if(current.end!==cycle.end||current.signature!==cycle.signature)return null;
    trackingReason=null;return {id:cycle.id,complete:true};
  }
  async function fingerprint(path,id){
    const bits=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(path+'\n'+id));
    return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function sameTurn(request){
    const m=activeMarker();
    return armed&&arm===request.arm&&m?.complete&&m.id===request.id&&!stopped;
  }
  function freezePreparedTurn(request,editor){
    if(!sameTurn(request))return null;
    const region=composerRegion(editor);
    if(!region)return null;
    if(!local)return {editor,region,id:request.id,native:true};
    const snapshot=latestSnapshot(editor);
    if(!snapshot)return null;
    const bound=kickoffMarker||cycle;
    if(bound?.id!==request.id||bound.end!==snapshot.end||bound.signature!==snapshot.signature)return null;
    return {...snapshot,region,id:request.id,rowMode,
      parents:snapshot.buttons?.map(button=>button.parentElement),pairs:rowMode?null:pairs()};
  }
  function frozenRowStillValid(binding){
    if(!binding.end?.isConnected||!binding.editor.isConnected||!binding.buttons?.length)return false;
    if(binding.buttons.some((button,i)=>!button.isConnected||button.parentElement!==binding.parents[i]))return false;
    // The same controls may move or scroll out of view when our draft expands.
    // Keep their horizontal lane, exact nodes and signature; omit only the
    // vertical composer/viewport cutoffs used for discovering a new reply.
    const current=rows(binding.editor,binding),row=current.find(item=>item.node===binding.end);
    if(!row||row.signature!==binding.signature||row.buttons.length!==binding.buttons.length||
       row.buttons.some((button,i)=>button!==binding.buttons[i]))return false;
    if(row.group!==binding.group||binding.group&&(!binding.group.isConnected||binding.group.parentElement!==binding.groupParent))return false;
    if(binding.end.closest('[aria-busy="true"],[data-is-streaming="true"]'))return false;
    // A later row, even with different icons, invalidates the reserved reply.
    return !current.some(item=>item.node!==binding.end&&(binding.end.compareDocumentPosition(item.node)&4));
  }
  function preparedTurnStillValid(request){
    const binding=request.binding;
    if(!binding||binding.id!==request.id||!binding.editor.isConnected||generationControl())return false;
    if(binding.native){const current=marker();return !!current?.complete&&current.id===request.id;}
    if(!local||rowMode!==binding.rowMode||(kickoffMarker||cycle)?.id!==request.id)return false;
    if(rowMode)return frozenRowStillValid(binding);
    const current=pairs();
    return binding.end?.isConnected&&current.length===binding.pairs.length&&
      current.every((item,i)=>item===binding.pairs[i])&&
      !binding.end.closest('[aria-busy="true"],[data-is-streaming="true"]');
  }
  const route=()=>core.targetPath(location.href);
  function disarm(){
    clearFollowing();
    clearTimeout(focusWake);focusWake=null;focusReturn=null;
    resetCycle(true);rowMode=false;template=null;reminders=false;local=false;autoMode=false;
    kickoffMarker=null;initialPending=null;initialCandidate=null;sendBarrier=false;trackingReason=null;
    clearTimeout(timer);clearTimeout(recoveryTimer);recoveryTimer=null;recoveryAt=0;
    nextDue=0;recoveryRequested=false;armed=false;arm=null;staged=null;
  }
  function interrupt(kind,reason=null){
    if(!armed)return;
    const msg={type:'sample',arm,doc,path:route(),kind,reason:core.reasonCode(reason)};
    disarm();chrome.runtime.sendMessage(msg).catch(()=>{});
  }
  window.addEventListener('pagehide',()=>interrupt('changed','page-unloaded'));
  function schedule(ms=core.POLL_MS){
    clearTimeout(timer);timer=setTimeout(probe,ms);
  }
  function requestRecovery(){
    // Keep the normal two-minute polling fallback. Only a restored eligible
    // UI can wake an already-due continuation; focus never advances its due time.
    if(!armed||!autoMode||stopped||Date.now()<nextDue||
       document.visibilityState!=='visible'||!document.hasFocus())return;
    if(probing){recoveryRequested=true;return;}
    const state=sampleState();
    if(state.kind!=='ready'&&!(state.kind==='draft'&&state.reason==='typing'))return;
    const candidate=initialPending&&!sendBarrier?initialCandidate:cycle?.candidate;
    const at=Math.max(Date.now()+100,quietUntil,
      candidate?Math.max(candidate.since,cycle?.idleAt||0)+SETTLE_MS:0);
    if(recoveryTimer&&recoveryAt<=at)return;
    clearTimeout(recoveryTimer);recoveryAt=at;
    const ticket=arm;
    recoveryTimer=setTimeout(()=>{
      if(ticket!==arm)return;
      recoveryTimer=null;recoveryAt=0;
      if(Date.now()<quietUntil){requestRecovery();return;}
      probe();
    },at-Date.now());
  }
  function sampleState(){
    let {kind,reason}=inspectUI();
    if(reason==='editor-ambiguous')kind='multiple';
    if(reason==='editor-missing'||reason==='editor-lost')kind='missing';
    if(['ready','control-focus'].includes(kind)){
      if(document.visibilityState!=='visible'){kind='hidden';reason='hidden';}
      else if(!document.hasFocus()){kind='unfocused';reason='unfocused';}
    }
    return {kind,reason};
  }
  async function probe(){
    if(!armed||probing)return;
    clearTimeout(timer);clearTimeout(recoveryTimer);recoveryTimer=null;recoveryAt=0;recoveryRequested=false;
    probing=true;
    const ticket=arm;
    let delay=core.POLL_MS;
    try{
      const path=route();
      if(path!==armedPath)return interrupt('changed','route-changed');
      followConversation(true);
      let {kind,reason}=sampleState();
      if(autoMode&&local&&kind==='ready'){
        observeBusy();
        const initial=initialPending&&!sendBarrier;
        const candidate=initial?initialCandidate:rowMode?cycle?.candidate:null;
        if(candidate){
          const since=Math.max(candidate.since,initial?0:cycle?.idleAt||0);
          const remaining=SETTLE_MS-(Date.now()-since);
          // Do not spend another full polling interval merely to settle a
          // candidate first discovered at this otherwise eligible check.
          if(remaining>0)await new Promise(resolve=>setTimeout(resolve,Math.min(SETTLE_MS,remaining)));
        }
        if(!armed||ticket!==arm)return;
        if(route()!==path)return interrupt('changed','route-changed');
        ({kind,reason}=sampleState());
        if(kind==='ready'){observeBusy();bindInitialCandidate();}
      }
      if(reminders&&kind==='ready'){
        observeBusy();
        if(cycle?.busy&&findEditor().found[0]===cycle.editor){
          kind='reminder';resetCycle();
        }
      }
      const turn=kind==='ready'&&!reminders?activeMarker():null;
      if(kind==='ready'&&!turn){
        if(autoMode&&local){
          kind=initialPending&&!sendBarrier?'reconnecting':'tracking';
          reason=trackingReason||(!cycle?'tracking-lost':!cycle.busy?'generation-not-observed':'toolbar-settling');
        }else kind=rowMode?(!cycle?'sendFirst':!cycle.busy?'awaitBusy':'awaitRow'):local?'waiting':'identity';
      }
      const key=turn?.complete?await fingerprint(path,turn.id):null;
      if(!armed||ticket!==arm)return;
      const r=await chrome.runtime.sendMessage({type:'sample',path,arm,doc,kind,reason,key,done:!!turn?.complete});
      if(ticket!==arm)return;
      if(!r?.armed)return disarm();
      if(Number.isFinite(r.nextDue))nextDue=r.nextDue;
      if(r.delay)delay=r.delay;
      if(r.fill&&key&&key===r.fill.key&&r.fill.arm===arm){
        // The first matching reservation consumes the original initial key,
        // including when a later final check blocks insertion or sending.
        initialPending=null;initialCandidate=null;
        if(cycle?.id===turn.id)cycle.reserved=true;
        let status='failed';
        const request={...r.fill,id:turn.id};
        try{
          status=prepareDraft(request);
          if(status==='filled'&&r.fill.autoSend)status=await sendPrepared(request);
        }catch{status=r.fill.autoSend?'send-unconfirmed':'failed';}
        const result=await chrome.runtime.sendMessage({type:'result',path:route(),arm:ticket,doc,token:r.fill.token,status,reason:core.reasonCode(request.sendReason)});
        if(ticket===arm&&!result?.armed)disarm();
      }
    }catch{if(ticket===arm)interrupt('error');}
    finally{
      probing=false;
      if(armed&&ticket===arm){
        schedule(delay);
        if(recoveryRequested){recoveryRequested=false;requestRecovery();}
      }
    }
  }
  chrome.runtime.onMessage.addListener((m,s,reply)=>{
    if(s.id!==chrome.runtime.id||s.tab)return;
    if(m.type==='identity'||m.type==='resume-check'){
      // A loading signal does not create a new arm or reply identity. Only the
      // original, still-armed document may resume its existing observation.
      const path=route(),live=armed&&!stopped;
      const ok=live&&m.path===path&&m.path===armedPath&&m.arm===arm&&m.doc===doc;
      reply({ok,version:core.VERSION,path,arm,doc,armed:live});
      if(m.type==='resume-check'&&ok&&Number.isFinite(m.nextDue)){
        nextDue=m.nextDue;
        requestRecovery();
      }
      return;
    }
    if(m.type==='inspect'||m.type==='pick'){
      if(!m.path||m.path!==route()||document.visibilityState!=='visible'){reply({ok:false});return;}
      if(m.type==='pick'){
        if(armed||activeDialog()){reply({ok:false});return;}
        picked=null;picking={path:m.path,until:Date.now()+30000};
        hintText('Click inside the main chat input within 30 seconds. Esc cancels.',30000);
        reply({ok:true});return;
      }
      const ui=inspectUI();
      reply({ok:true,version:core.VERSION,visible:document.visibilityState==='visible',focused:document.hasFocus(),activeControl:activeControlKind(findEditor().found[0])==='other',focusSummary:focusSummary(findEditor().found[0]),inputs:Math.min(2,visibleAll(document,editable).filter(candidate).length),
        initialPending:!!initialPending,cycle:!!cycle,trackingReason:core.reasonCode(trackingReason),
        reason:core.reasonCode(ui.reason),rows:rows(findEditor().found[0]).filter(r=>r.y>0).length,
        toolbar:toolbarDiagnostic(findEditor().found[0]),rowMode,turn:!!marker(),pairs:pairs().length,local,observed:!!cycle?.busy});return;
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
        if(row&&!row.actionLayout){fail('toolbar-unmatched');return;}
        if(ui.kind==='ready'&&(pairs().length||row?.y>0)&&typeof MutationObserver==='function'){
          rowMode=!!row;template=row;
          local=true;staged=m.arm;
          if(m.autoSend===true){
            initialPending={id:'baseline-'+m.arm};
            initialCandidate={...latestSnapshot(findEditor().found[0]),since:Date.now()};
            trackingReason='initial-binding';
          }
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
      armed=true;armedPath=m.path;arm=m.arm;autoMode=m.autoSend===true;staged=null;
      nextDue=Number.isFinite(m.nextDue)?m.nextDue:Date.now()+core.POLL_MS;schedule();
      if(autoMode){ensureObserver();observeBusy();followConversation(true);}
      if(autoMode)hintText('Automatic continuation started · checks every 120 seconds');
      reply({ok:true});return;
    }
    reply({ok:false});
  });
})();

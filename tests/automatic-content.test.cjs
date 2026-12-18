const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {webcrypto,createHash}=require('node:crypto');
const C=require('../core.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

// Run the actual background and content scripts together. Only browser UI and
// transport are simulated; no NEX source or live chat is accessed by these tests.
async function browser(mode='native',actionCount=6,edgeShapes=null){
  const m={now:0,mode,busy:false,done:true,reply:'assistant-000',hidden:false,focus:true,
    clicks:0,clickTimes:[],clickedControls:[],tabMessages:[],blockedSend:false,noReceipt:false,attachment:false,dual:false,warning:'',role:'assistant'};
  const route='/c/automatic-test',url='https://chatgpt.com'+route;
  const location={href:url},events={},windowEvents={},tabEvents={},listeners=new Map(),windowListeners=new Map(),observers=new Set(),sizeObservers=new Set(),timers=new Map(),local={},session={};
  let sequence=0,backgroundListener,contentListener;
  const base={nodeType:1,childNodes:[],isConnected:true,getClientRects:()=>[1],closest:()=>null,getAttribute:()=>null,
    matches:()=>false,querySelectorAll:()=>[],querySelector:()=>null};
  // Match the tag/attribute selectors used by these controls. The same real
  // aria-label="Stop" is present in both the composer and a reply toolbar.
  const matches=(element,query)=>query.split(',').some(raw=>{
    const part=raw.trim(),tag=part.match(/^[a-z][a-z0-9-]*/i)?.[0];
    if(tag&&element.tagName!==tag.toUpperCase())return false;
    const attrs=[...part.matchAll(/\[([\w-]+)(?:([*^]?=)(?:"([^"]*)"|'([^']*)'|([^\]\s]+))\s*(i)?)?\]/g)];
    if(!tag&&!attrs.length)return false;
    return attrs.every(([,key,operator,quoted,single,plain,insensitive])=>{
      let actual=element.getAttribute(key),expected=quoted??single??plain;
      if(actual===null)return false;
      if(!operator)return true;
      if(insensitive){actual=actual.toLowerCase();expected=expected.toLowerCase();}
      return operator==='='?actual===expected:operator==='*='?actual.includes(expected):actual.startsWith(expected);
    });
  });
  const closest=(element,query)=>{
    for(let node=element;node;node=node.parentElement)if(node.matches?.(query))return node;
    return null;
  };
  const element=(tag,attrs={})=>({...base,tagName:tag,attrs,
    getAttribute(key){return this.attrs[key]??null;},setAttribute(key,value){this.attrs[key]=String(value);},
    matches(query){return matches(this,query);},closest(query){return closest(this,query);},
    contains(other){for(let node=other;node;node=node.parentElement)if(node===this)return true;return false;}
  });
  const addListener=(name,fn)=>{
    if(!listeners.has(name))listeners.set(name,[]);
    listeners.get(name).push(fn);
    events[name]=event=>{for(const listener of listeners.get(name))listener(event);};
  };
  const addWindowListener=(name,fn)=>{
    if(!windowListeners.has(name))windowListeners.set(name,[]);
    windowListeners.get(name).push(fn);
    windowEvents[name]=event=>{for(const listener of windowListeners.get(name))listener(event);};
  };
  class TextArea{set value(v){this.v=v;}get value(){return this.v||'';}}
  const editorBox={left:500,right:1200,top:800,bottom:900};
  let editor=Object.assign(new TextArea(),base,{tagName:'TEXTAREA',
    matches:q=>q.startsWith('textarea'),closest(query){return closest(this,query);},
    getBoundingClientRect:()=>({...editorBox}),
    focus(){document.activeElement=this;m.onFocus?.();},dispatchEvent(e){m.onInput?.(e);return true;},contains:()=>false});
  const startGeneration=()=>{
    editor.value='';editor.textContent='';m.attachment=false;m.busy=true;m.done=false;
    mutate();
  };
  let send={...element('BUTTON',{'data-testid':'send-button','aria-label':'Send message'}),click(){
    m.clicks++;m.clickTimes.push(m.now);m.clickedControls.push(this);
    if(m.throwSend)throw Error('UI send failed');
    if(m.noReceipt)return;
    if(m.playbackOnlyReceipt){
      editor.value='';editor.textContent='';setPlayback(true);return;
    }
    editor.value='';editor.textContent='';m.attachment=false;m.busy=true;m.done=false;
    if(m.receiptWarning)m.warning='Usage limit reached';
    if(m.detachedReceipt)editor.isConnected=false;
    if(m.ambiguousReceipt)m.dual=true;
    mutate();
  }};
  const composerStop={...element('BUTTON',{'data-testid':'composer-stop-button','aria-label':'Stop'}),
    getAttribute(key){return key==='data-testid'&&m.genericComposerStop?null:this.attrs[key]??null;},
    click(){m.busy=false;mutate();}};
  const attachment={...element('DIV',{'data-testid':'attachment-preview'}),
    getAttribute(key){return key==='data-testid'&&m.unknownAttachment?'image-upload-chip':this.attrs[key]??null;}};
  const enabledSends=()=>((editor.tagName==='TEXTAREA'?editor.value:editor.textContent)||m.attachment)&&!m.busy&&!m.blockedSend?(m.multipleSend?[send,{...send}]:[send]):[];
  const form={...element('FORM',{'data-testid':'composer'}),querySelectorAll:query=>
    [...enabledSends(),...(m.busy?[composerStop]:[]),...(m.attachment?[attachment]:[])].filter(control=>matches(control,query))};
  for(const child of [editor,send,composerStop,attachment])child.parentElement=form;
  const turn={...base,getAttribute:k=>k==='data-message-id'?m.reply:k==='data-message-author-role'?m.role:null,
    querySelector:q=>q.includes('copy-turn')&&m.done?base:null};
  const nativeTurn=turn;
  Object.defineProperty(turn,'textContent',{get(){throw Error('Transcript must not be read');}});
  const modalDialog=element('DIV',{'role':'dialog','aria-modal':'true'});
  const textNode=(value,parent)=>({nodeType:3,nodeValue:value,parentElement:parent});
  const alertNode=(value,attrs={role:'alert'})=>{
    const node=element('DIV',attrs);node.textContent=value;node.childNodes=[textNode(value,node)];return node;
  };
  const icons=[],pairs=[],toolbarRows=[];
  let scrollFixture=null;
  function addPair(){const b={...base};b.parentElement={querySelectorAll:()=>[b]};pairs.push(b);return b;}
  function addRow(y,count=actionCount,edges=edgeShapes){
    // Five- and six-action toolbars both put mutable Read Aloud in the middle.
    // These controls intentionally have no message/turn ancestor, as in the
    // fallback layout which requires toolbar detection in the first place.
    const row=element('DIV',{'role':'group'});
    if(scrollFixture)row.parentElement=scrollFixture.contentRoot;
    const actions=Array.isArray(count)?[...count]:count===4?['copy','up','share','more']:count===5?['copy','votes','speaker','share','more']:['copy','up','down','speaker','share','more'];
    if(edges)[actions[0],actions[1],actions[actions.length-2],actions[actions.length-1]]=edges;
    // Default rows exercise the unlabelled fallback. Do not make synthetic SVG
    // shape names into authoritative accessible labels; semantic fixtures below
    // explicitly install the aria-label/title/testid metadata they exercise.
    const nodes=actions.map((shape,i)=>({...element('BUTTON',shape==='speaker'?{'aria-label':'Read aloud'}:{}),shape,action:shape==='speaker'?'audio':shape,parentElement:row,
      compareDocumentPosition(other){return icons.indexOf(other)>icons.indexOf(this)?4:2;},
      box:{left:500+i*32,right:532+i*32,width:32,height:32,top:y-16,bottom:y+16},
      getBoundingClientRect(){const offset=scrollFixture?.scroller.scrollTop||0;return {...this.box,top:this.box.top-offset,bottom:this.box.bottom-offset};},
      querySelector(query){return query==='svg'?{querySelectorAll:selectors=>
        this.svgKind==='rect'&&!selectors.split(',').includes('rect')?[]:[{getAttribute:key=>key==='href'?'#'+this.shape:null}]}:null;}
    }));
    row.querySelectorAll=query=>nodes.filter(button=>matches(button,query));
    wireAudio(nodes);
    icons.push(...nodes);toolbarRows.push(nodes);return nodes;
  }
  function audioControl(nodes=toolbarRows.at(-1)){return nodes.find(button=>button.action==='audio');}
  function wireAudio(nodes){const audio=audioControl(nodes);if(audio)audio.click=()=>setPlayback(audio.shape!=='audio-stop',nodes);}
  function setPlayback(playing,nodes=toolbarRows.at(-1)){
    const audio=audioControl(nodes);audio.shape=playing?'audio-stop':'speaker';
    audio.attrs['aria-label']=playing?'Stop':'Read aloud';mutate();
  }
  if(mode==='local')addPair();
  if(mode==='toolbar')addRow(400);
  const document={body:{appendChild(node){node.isConnected=true;}},documentElement:{},activeElement:null,addEventListener:addListener,
    get visibilityState(){return m.hidden?'hidden':'visible';},hasFocus:()=>m.focus,
    createElement:tag=>({...element(tag.toUpperCase()),style:{},remove(){this.isConnected=false;}}),
    querySelectorAll:q=>{
      if(q==='main,[role="main"]'&&scrollFixture)return scrollFixture.panels;
      if(q.startsWith('[role="dialog"],'))return m.dialog&&matches(modalDialog,q)?[modalDialog]:[];
      if(q==='button,[role="button"]')return [...icons,...enabledSends(),...(m.busy?[composerStop]:[])];
      if(q.startsWith('button[data-testid="good-response'))return pairs;
      if(q.startsWith('main '))return m.mode==='native'?[turn]:[];
      if(q.startsWith('#prompt-textarea')||q.startsWith('textarea'))return m.dual?[editor,{...editor}]:[editor];
      if(q.startsWith('button'))return [...icons,...enabledSends(),...(m.busy?[composerStop]:[])].filter(control=>matches(control,q));
      if(q.startsWith('[role="alert"]'))return [...(m.warning?[alertNode(m.warning)]:[]),...(m.alertNodes||[]),...(m.dialog&&matches(modalDialog,q)?[modalDialog]:[])];
      if(q==='form')return [form];
      return [];
    }};
  editor.ownerDocument=document;
  document.createRange=()=>({selectNodeContents(){},collapse(){}});
  document.execCommand=(command,_unused,data)=>{
    a.equal(command,'insertText');
    events.beforeinput?.({type:'beforeinput',isTrusted:true,target:editor,inputType:'insertText',data});
    if(m.otherInputDuringInsert)events.keydown?.({type:'keydown',key:'a',isTrusted:true,target:editor});
    editor.textContent=data;m.onInput?.({type:'input',target:editor,inputType:'insertText',data});return true;
  };
  let batching=false;
  const mutate=()=>{if(!batching)for(const ob of [...observers])if(ob.active)ob.fn();};
  const batch=fn=>{batching=true;try{fn();}finally{batching=false;mutate();}};
  class Observer{constructor(fn){this.fn=fn;}observe(_target,options){this.options=options;this.active=true;observers.add(this);}disconnect(){this.active=false;observers.delete(this);}}
  const mutateAttribute=name=>{
    for(const observer of [...observers])if(observer.active&&observer.options?.attributes&&
      (!observer.options.attributeFilter||observer.options.attributeFilter.includes(name)))observer.fn([{type:'attributes',attributeName:name}]);
  };
  class SizeObserver{
    constructor(fn){this.fn=fn;this.targets=new Set();sizeObservers.add(this);}
    observe(node){this.targets.add(node);}
    unobserve(node){this.targets.delete(node);}
    disconnect(){this.targets.clear();}
  }
  const resize=node=>{for(const observer of sizeObservers)if(observer.targets.has(node))observer.fn([{target:node}]);};
  const setTimer=(fn,delay,owner='content')=>{const id=++sequence;timers.set(id,{fn,due:m.now+delay,owner});return id;};
  const clearTimer=id=>timers.delete(id);
  const area=obj=>({get:async key=>structuredClone({[key]:obj[key]}),set:async value=>Object.assign(obj,structuredClone(value))});
  const tab={id:7,active:true,status:'complete',url};
  const ui={id:'extension',url:'chrome-extension://extension/popup.html'};
  const bgChrome={storage:{local:area(local),session:area(session)},
    runtime:{id:'extension',getURL:p=>'chrome-extension://extension/'+p,onMessage:{addListener:fn=>backgroundListener=fn}},
    action:{async setBadgeText(){},async setBadgeBackgroundColor(){}},notifications:{async create(){}},
    tabs:{get:async()=>({...tab,url:Object.hasOwn(m,'tabUrlOverride')?m.tabUrlOverride:location.href}),sendMessage:async(id,message)=>{
      m.tabMessages.push(structuredClone(message));
      return m.onTabMessage?m.onTabMessage(message,()=>contentCall(message)):contentCall(message);
    },onUpdated:{addListener(fn){tabEvents.updated=fn;}},onRemoved:{addListener(fn){tabEvents.removed=fn;}}}};
  const bg=vm.createContext({chrome:bgChrome,URL,Date:class extends Date{static now(){return m.now;}},crypto:webcrypto,
    setTimeout:(fn,delay)=>setTimer(fn,delay,'background'),clearTimeout:clearTimer});
  bg.importScripts=file=>vm.runInContext(read(file),bg);bg.importScripts('background.js');
  const bgCall=(message,sender=ui)=>new Promise(resolve=>backgroundListener(message,sender,resolve));
  const contentCall=message=>new Promise(resolve=>contentListener(message,{id:'extension'},resolve));
  const contentChrome={runtime:{id:'extension',onMessage:{addListener:fn=>contentListener=fn},sendMessage:async message=>{
    const result=await bgCall(message,{id:'extension',tab:{id:7},frameId:0,url:location.href});
    if(message.type==='authorize-send'&&result.allowed)m.afterAuthorization?.();
    return result;
  }}};
  const crypto={randomUUID:()=>webcrypto.randomUUID(),subtle:{digest:async(algorithm,bytes)=>{
    a.equal(algorithm,'SHA-256');const b=createHash('sha256').update(bytes).digest();
    return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
  }}};
  const mountContent=()=>{
    const content=vm.createContext({document,location,chrome:contentChrome,URL,crypto,TextEncoder,
      Date:{now:()=>m.now},MutationObserver:Observer,ResizeObserver:SizeObserver,HTMLTextAreaElement:TextArea,
      InputEvent:class{constructor(type){this.type=type;}},getComputedStyle:el=>el.computedStyle||({}),
      window:{addEventListener:addWindowListener,innerHeight:1000,getSelection:()=>({removeAllRanges(){},addRange(){}})},setTimeout:setTimer,clearTimeout:clearTimer});
    for(const file of ['core.js','content.js'])vm.runInContext(read(file),content);
  };
  mountContent();
  const settle=async()=>{await new Promise(setImmediate);await new Promise(setImmediate);};
  const at=async time=>{
    m.now=time;
    for(const [id,t] of [...timers])if(t.due<=time){timers.delete(id);t.fn();}
    await settle();
  };
  const advance=async time=>{
    let turns=0;
    while(true){
      const due=Math.min(...[...timers.values()].map(timer=>timer.due));
      if(due>time)break;
      if(++turns>500)throw Error('Unexpected repeated timer wake');
      await at(Math.max(m.now,due));
    }
    await at(time);
  };
  const arm=async(autoSend=true)=>bgCall({type:'arm',tabId:7,path:route,cfg:{autoSend}});
  const finish=(count=actionCount)=>{m.busy=false;m.done=true;m.reply='assistant-'+(++sequence);if(mode==='local')addPair();if(mode==='toolbar')addRow(450+sequence,count);mutate();};
  const appendToolbar=(count=actionCount,edges=edgeShapes)=>{const nodes=addRow(450+(++sequence),count,edges);mutate();return nodes;};
  const remountComposer=()=>{
    const old=editor;editor=Object.assign(new TextArea(),old,{isConnected:true});old.isConnected=false;
    if(document.activeElement===old)document.activeElement=null;
    mutate();return editor;
  };
  const remountToolbar=(index=toolbarRows.length-1)=>{
    const old=toolbarRows[index],row=element('DIV',{'role':'group'});
    const replacements=old.map(button=>({...button,isConnected:true,parentElement:row}));
    row.querySelectorAll=query=>replacements.filter(button=>matches(button,query));
    for(const button of old)button.isConnected=false;
    icons.splice(icons.indexOf(old[0]),old.length,...replacements);toolbarRows[index]=replacements;wireAudio(replacements);
    mutate();return replacements;
  };
  const remountToolbarButton=(buttonIndex,index=toolbarRows.length-1)=>{
    const nodes=toolbarRows[index],old=nodes[buttonIndex],replacement={...old,isConnected:true};
    old.isConnected=false;nodes[buttonIndex]=replacement;icons.splice(icons.indexOf(old),1,replacement);wireAudio(nodes);
    mutate();return replacement;
  };
  const remountSend=()=>{
    const old=send;send={...old,attrs:{...old.attrs},isConnected:true};old.isConnected=false;
    mutate();return send;
  };
  const setEditorBox=box=>{Object.assign(editorBox,box);mutate();};
  const placeToolbar=(y,nodes=toolbarRows.at(-1))=>{
    for(const button of nodes)button.box={...button.box,top:y-16,bottom:y+16};
    mutate();
  };
  // Opt-in geometry for scroll regressions. Existing cases keep their original
  // DOM. Toolbar coordinates are content positions; the composer stays fixed.
  const enableScrollLayout=({turnMarkers=false,outsideMain=false}={})=>{
    Object.assign(document.body,element('BODY'));
    const calls=[],sidebarCalls=[],main=element('MAIN'),scroller=element('DIV'),sidebar=element('ASIDE');
    Object.assign(scroller,{computedStyle:{overflowY:'auto'},scrollTop:0,scrollHeight:600,clientHeight:600,
      scrollTo(options){
        calls.push({...options,at:m.now});
        if(this.throwScroll)throw Error('Presentation-only scroll failure');
        this.scrollTop=Math.max(0,Math.min(options.top,this.scrollHeight-this.clientHeight));
      }});
    Object.assign(sidebar,{parentElement:document.body,computedStyle:{overflowY:'auto'},scrollTop:0,scrollHeight:3000,clientHeight:600,
      scrollTo(options){sidebarCalls.push({...options,at:m.now});throw Error('The conversation must not scroll a sidebar');}});
    if(outsideMain){scroller.parentElement=document.body;main.parentElement=scroller;}
    else{main.parentElement=document.body;scroller.parentElement=main;}
    const contentRoot=outsideMain?main:element('DIV');
    if(!outsideMain)contentRoot.parentElement=scroller;
    scroller.children=[contentRoot];
    form.parentElement=main;
    for(const nodes of toolbarRows)nodes[0].parentElement.parentElement=contentRoot;
    const turn=element('ARTICLE',{'data-turn-id':'scroll-turn-000'});turn.parentElement=contentRoot;
    Object.defineProperty(turn,'textContent',{get(){throw Error('Scrolling must not read the transcript');}});
    scrollFixture={calls,sidebarCalls,main,scroller,sidebar,contentRoot,panels:[main],turns:turnMarkers?[turn]:[]};
    if(mode==='native')nativeTurn.parentElement=contentRoot;
    main.querySelectorAll=query=>query.startsWith('article[data-turn-id]')?scrollFixture.turns:
      query==='[data-message-author-role]'&&mode==='native'?[nativeTurn]:
      query==='main,[role="main"]'?[]:document.querySelectorAll(query);
    return scrollFixture;
  };
  const visibility=visible=>{
    m.hidden=!visible;m.focus=visible;events.visibilitychange?.({type:'visibilitychange'});mutate();
  };
  const dialog=(open,warning='',native=false,notify=true)=>{
    m.dialog=open;modalDialog.tagName=native?'DIALOG':'DIV';
    modalDialog.attrs=native?(open?{open:''}:{}):{role:warning?'alertdialog':'dialog','aria-modal':'true'};
    modalDialog.textContent=warning;modalDialog.childNodes=[textNode(warning,modalDialog)];if(notify)mutate();
  };
  const focus=focused=>{
    m.focus=focused;
    windowEvents[focused?'focus':'blur']?.({type:focused?'focus':'blur'});
  };
  const tabUpdate=(change,{apply=true}={})=>{
    if(apply){Object.assign(tab,change);if(change.url)location.href=change.url;}
    tabEvents.updated?.(tab.id,change,{...tab,url:location.href});
  };
  const replaceDocument=()=>{
    // A new content world has no old arm/cycle even if the server restores the
    // same visible reply. Background state and durable consumed keys survive.
    observers.clear();sizeObservers.clear();listeners.clear();windowListeners.clear();
    for(const name of Object.keys(events))delete events[name];
    for(const name of Object.keys(windowEvents))delete windowEvents[name];
    for(const [id,timer] of timers)if(timer.owner==='content')timers.delete(id);
    remountComposer();for(let i=0;i<toolbarRows.length;i++)remountToolbar(i);
    document.activeElement=null;mountContent();
  };
  const humanClick=async control=>{
    document.activeElement=control;
    events.pointerdown?.({type:'pointerdown',button:0,target:control,isTrusted:true});
    events.click?.({type:'click',target:control,isTrusted:true});
    control.click?.();await settle();
  };
  const humanSend=async({text='',file=false,via='click',deferGeneration=false}={})=>{
    editor.value=text;editor.textContent=text;m.attachment=file;document.activeElement=editor;
    if(via==='Enter')events.keydown?.({type:'keydown',key:'Enter',target:editor,isTrusted:true});
    else{
      events.pointerdown?.({type:'pointerdown',button:0,target:send,isTrusted:true});
      events.click?.({type:'click',target:send,isTrusted:true});
    }
    if(deferGeneration){editor.value='';editor.textContent='';m.attachment=false;m.done=false;mutate();}
    else startGeneration();
    await settle();
  };
  return {m,element,textNode,alertNode,get editor(){return editor;},get send(){return send;},location,tab,events,at,advance,arm,finish,settle,mutate,mutateAttribute,batch,resize,local,document,toolbarRows,composerStop,modalDialog,
    setPlayback,audioControl,humanClick,humanSend,startGeneration,appendToolbar,remountComposer,remountToolbar,remountToolbarButton,remountSend,setEditorBox,placeToolbar,enableScrollLayout,visibility,focus,dialog,tabUpdate,replaceDocument,
    pagehide:()=>windowEvents.pagehide?.({type:'pagehide',persisted:false}),contentRequest:contentCall,foreignControl:element('BUTTON',{'aria-label':'Search chats'}),
    get:()=>bgCall({type:'get'}),stop:()=>bgCall({type:'stop'}),expire:async()=>at(m.now+15000)};
}

for(const mode of ['native','local','toolbar'])test(mode+': first automatic prompt and a second completed cycle without human Send',async()=>{
  const h=await browser(mode);a.equal((await h.arm()).ok,true);
  await h.at(119999);a.equal(h.m.clicks,0);
  await h.at(120000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);a.equal((await h.get()).t.kind,'sent');
  await h.at(240000);a.equal(h.m.clicks,1,'must not interrupt active generation');
  h.m.now=250000;h.finish();
  await h.at(360000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  a.equal((await h.get()).uncertain,false);
});

test('automatic checks do not repeatedly send on one completed reply',async()=>{
  const h=await browser();await h.arm();await h.at(120000);
  h.m.busy=false;h.m.done=true;h.mutate();
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.kind,'repeat');
});

for(const [name,change] of [
  ['typing',h=>h.editor.value='My unsent words'],['attachment',h=>h.m.attachment=true],
  ['hidden tab',h=>h.m.hidden=true],['lost focus',h=>h.m.focus=false],['second composer',h=>h.m.dual=true],
  ['generating response',h=>h.m.busy=true],['usage limit',h=>h.m.warning='Usage limit reached'],
])test(name+' prevents automatic submission',async()=>{
  const h=await browser();await h.arm();change(h);await h.at(120000);a.equal(h.m.clicks,0);
});

for(const mode of ['native','toolbar'])for(const [name,change,reason] of [
  ['edited prompt',h=>h.editor.value='Keep my edit','draft-present'],['attachment',h=>h.m.attachment=true,'draft-present'],
  ['lost focus',h=>h.m.focus=false,'unfocused'],['hidden tab',h=>h.m.hidden=true,'hidden'],
  ['second composer',h=>h.m.dual=true,'editor-ambiguous'],['new generation',h=>h.m.busy=true,'generation-control'],
  ['warning',h=>h.m.warning='Something went wrong','interface-warning'],['different route',h=>h.location.href+='x'],
  ['Stop',h=>h.events.keydown({type:'keydown',key:'Escape',isTrusted:true})]
])test(mode+': '+name+' after durable authorization still prevents the click',async()=>{
  const h=await browser(mode);await h.arm();h.m.afterAuthorization=()=>change(h);
  await h.at(120000);a.equal(h.m.clicks,0);
  if(reason)a.equal((await h.get()).t.reason,reason);
});

test('an attempted send without observed generation stays paused and cannot retry',async()=>{
  const h=await browser();await h.arm();h.m.noReceipt=true;await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,0);a.equal((await h.get()).uncertain,true);
  await h.expire();a.equal((await h.get()).t.kind,'send-unconfirmed');a.equal((await h.get()).t.paused,true);
  await h.at(360000);a.equal(h.m.clicks,1);a.equal((await h.arm()).ok,false);
});

test('throwing Send preserves the uncertain attempt',async()=>{
  const h=await browser();await h.arm();h.m.throwSend=true;await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).uncertain,true);a.equal((await h.get()).sentCount,0);
});

test('no unique enabled Send button leaves the exact prepared prompt and makes no click',async()=>{
  const h=await browser();await h.arm();h.m.multipleSend=true;await h.at(120000);await h.at(122500);
  a.equal(h.m.clicks,0);a.equal(h.editor.value,C.prompt({autoSend:true}));a.equal((await h.get()).t.kind,'send-blocked');
});

test('Stop monitor prevents future checks and submissions',async()=>{
  const h=await browser();await h.arm();await h.stop();await h.at(120000);
  a.equal(h.m.clicks,0);a.equal((await h.get()).t,null);
});

test('manual draft mode never clicks Send',async()=>{
  const h=await browser();await h.arm(false);h.finish();await h.at(120000);
  a.equal(h.m.clicks,0);a.equal(h.editor.value,C.prompt());a.equal((await h.get()).count,1);
});

test('no reply identity or completed toolbar refuses automatic mode',async()=>{
  const h=await browser('unrecognised');const result=await h.arm();
  a.equal(result.ok,false);a.match(result.error,/recognised finished reply/);a.equal((await h.get()).t,null);
});

test('contenteditable trusted insertion event does not block our automatic send',async()=>{
  const h=await browser('toolbar');Object.assign(h.editor,{tagName:'DIV',isContentEditable:true,textContent:''});
  Object.defineProperty(h.editor,'innerText',{get:()=>h.editor.textContent||'\n'});
  await h.arm();await h.at(120000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  h.m.now=130000;h.finish();await h.at(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

test('other trusted input during insertion still blocks automatic send',async()=>{
  const h=await browser('toolbar');Object.assign(h.editor,{tagName:'DIV',isContentEditable:true,textContent:''});
  h.m.otherInputDuringInsert=true;await h.arm();await h.at(120000);a.equal(h.m.clicks,0);
});

for(const condition of ['receiptWarning','detachedReceipt','ambiguousReceipt'])test(condition+' prevents confirmation even with a generation control and cleared input',async()=>{
  const h=await browser();h.m[condition]=true;await h.arm();await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,0);a.equal((await h.get()).uncertain,true);
  a.equal((await h.get()).t.kind,'send-unconfirmed');
});

for(const when of ['before arming','after arming'])test('Read Aloud toggled '+when+' preserves the baseline and subsequent automatic cycle',async()=>{
  const h=await browser('toolbar');
  if(when==='before arming')h.setPlayback(true);
  a.equal((await h.arm()).ok,true);
  if(when==='after arming')h.setPlayback(true);
  await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  h.m.now=130000;h.setPlayback(false);h.finish();h.setPlayback(true);
  await h.at(240000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  a.equal((await h.get()).uncertain,false);
  await h.at(360000);a.equal(h.m.clicks,2,'audio playback must not bypass an actual running response');
});

test('a middle playback icon drawn with rect retains the same six-action reply toolbar',async()=>{
  const h=await browser('toolbar');a.equal((await h.arm()).ok,true);
  h.setPlayback(true);h.audioControl().svgKind='rect';
  await h.at(120000);a.equal(h.m.clicks,1);
  h.m.now=130000;h.finish();h.setPlayback(true);h.audioControl().svgKind='rect';
  await h.at(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

test('clicking the reply toolbar Stop ends playback without stopping the automatic monitor',async()=>{
  const h=await browser('toolbar');await h.arm();h.setPlayback(true);h.m.now=1000;
  await h.humanClick(h.audioControl());
  a.equal((await h.get()).t.paused,false);
  a.equal(h.audioControl().getAttribute('aria-label'),'Read aloud');
  // A fresh structural candidate may use the bounded settling window, but
  // ending playback must not cost another full two-minute check interval.
  await h.at(120000);await h.at(123000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
});

test('read-aloud playback and a cleared input are not a generation receipt',async()=>{
  const h=await browser('toolbar');await h.arm();h.m.playbackOnlyReceipt=true;
  await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,0);
  a.equal(h.m.busy,false);a.equal(h.editor.value,'');
  a.equal(h.audioControl().getAttribute('aria-label'),'Stop');
  await h.expire();
  a.equal((await h.get()).t.kind,'send-unconfirmed');a.equal((await h.get()).t.paused,true);
  a.equal((await h.get()).uncertain,true);
  await h.at(360000);a.equal(h.m.clicks,1,'an unconfirmed send must not be retried');
});

test('passive focus on a recognised reply action permits continuation after the quiet period',async()=>{
  const h=await browser('toolbar');await h.arm();h.m.now=1000;
  // The action has finished; its button remains focused, with no dialog open.
  await h.humanClick(h.toolbarRows.at(-1)[4]);
  await h.at(120000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
});

test('a competing focused control waits without consuming the reply reservation',async()=>{
  const h=await browser('toolbar');await h.arm();h.document.activeElement=h.foreignControl;
  await h.at(120000);
  const held=await h.get();
  a.equal(held.t.kind,'control-focus');a.equal(held.t.paused,false);a.equal(held.uncertain,false);
  a.equal(held.t.kickoff,true);a.equal(h.local.nex040History.keys.length,0);a.equal(h.m.clicks,0);
  h.document.activeElement=h.editor;
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
});

for(const via of ['click','Enter'])test('an image-only manual '+via+' is followed by automatic continuation after the reply',async()=>{
  const h=await browser('toolbar');await h.arm();h.m.now=1000;
  await h.humanSend({file:true,via});
  await h.at(120000);a.equal(h.m.clicks,0);a.equal((await h.get()).t.kind,'running');
  h.m.now=130000;h.finish();
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  h.m.now=250000;h.finish();
  await h.at(360000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

for(const generic of [false,true])test((generic?'generic':'specific')+' composer Stop still blocks generation and stops the monitor when clicked',async()=>{
  const h=await browser('toolbar');await h.arm();h.m.genericComposerStop=generic;h.m.busy=true;
  await h.at(120000);a.equal(h.m.clicks,0);a.equal((await h.get()).t.kind,'running');
  h.m.now=125000;await h.humanClick(h.composerStop);
  a.equal((await h.get()).t.paused,true);a.equal((await h.get()).t.kind,'stopped');
  h.finish();await h.at(240000);a.equal(h.m.clicks,0);
});

for(const edge of [0,5])test('changing a stable toolbar edge '+edge+' still prevents automatic continuation',async()=>{
  const h=await browser('toolbar');await h.arm();h.toolbarRows.at(-1)[edge].shape='unrelated-control';
  await h.at(120000);
  a.equal(h.m.clicks,0);a.equal((await h.get()).uncertain,false);a.equal(h.local.nex040History.keys.length,0);
});

test('five-action combined-votes toolbar preserves two automatic cycles across speaker-to-rect Stop changes',async()=>{
  const h=await browser('toolbar',5);
  a.equal(h.toolbarRows.at(-1).length,5);a.equal((await h.arm()).ok,true);
  h.setPlayback(true);h.audioControl().svgKind='rect';
  await h.at(120000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  h.m.now=130000;h.setPlayback(false);h.finish();
  h.setPlayback(true);h.audioControl().svgKind='rect';
  await h.at(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  a.equal((await h.get()).uncertain,false);
});

test('an enabled manual image Send with unrecognised preview markup still establishes a reply cycle',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.unknownAttachment=true;h.m.now=1000;
  await h.humanSend({file:true});
  await h.at(120000);a.equal(h.m.clicks,0,'the submitted image is still generating');
  h.m.now=130000;h.finish();
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
});

test('a witnessed generation survives hide and show without a hidden send',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.now=1000;await h.humanSend({file:true});
  h.m.now=2000;h.visibility(false);
  h.m.now=30000;h.finish();
  await h.at(120000);a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,0);
  h.m.now=130000;h.visibility(true);
  await h.at(130001);a.equal(h.m.clicks,0);
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  await h.at(360000);a.equal(h.m.clicks,1,'returning to the tab cannot duplicate the completion');
});

test('empty Enter preserves the original initial continuation key',async()=>{
  const h=await browser('toolbar',5);await h.arm();const initial=(await h.get()).t.baseline;
  h.m.now=1000;h.events.keydown({type:'keydown',key:'Enter',target:h.editor,isTrusted:true});
  await h.at(120000);
  a.equal(h.m.clicks,1);a.deepEqual([...h.local.nex040History.keys],[initial]);
});

for(const target of ['composer','toolbar'])test(target+' remount before the first send retains the original continuation key',async()=>{
  const h=await browser('toolbar',5);await h.arm();const initial=(await h.get()).t.baseline;
  h.m.now=1000;
  if(target==='composer')h.remountComposer();else h.remountToolbar();
  await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  a.deepEqual([...h.local.nex040History.keys],[initial]);
});

test('a consumed initial key is not revived by an unchanged or remounted old toolbar',async()=>{
  const h=await browser('toolbar',5);await h.arm();const initial=(await h.get()).t.baseline;
  await h.at(120000);a.equal(h.m.clicks,1);
  // Generation ends, but no new completed reply toolbar appears.
  h.m.now=130000;h.m.busy=false;h.m.done=true;h.mutate();
  await h.at(240000);a.equal(h.m.clicks,1);
  h.m.now=250000;h.remountComposer();h.remountToolbar();
  await h.at(360000);
  a.equal(h.m.clicks,1);a.deepEqual([...h.local.nex040History.keys],[initial]);
});

test('pending manual submission cannot reuse an old toolbar after the empty composer remounts',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.now=1000;
  await h.humanSend({file:true,deferGeneration:true});h.remountComposer();
  // The real submission has cleared the input, but generation has not appeared.
  await h.at(120000);a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,0);
  h.m.now=130000;h.startGeneration();h.m.now=150000;h.finish();
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
});

test('persistent generation observation recovers a send missed by the click and Enter listeners',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.now=1000;
  h.startGeneration(); // The browser UI changes without either captured send event.
  await h.at(120000);a.equal(h.m.clicks,0);
  h.m.now=130000;h.finish();
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
});

test('generation without a new completed toolbar cannot turn the old baseline into a continuation',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.now=1000;h.startGeneration();
  h.m.now=30000;h.m.busy=false;h.m.done=true;h.mutate();
  await h.at(120000);await h.at(240000);
  a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,0);
});

test('initial continuation cannot fall back to an older toolbar behind a newer unmatched one',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.now=1000;
  h.appendToolbar(5,['different-copy','different-votes','share','more']);
  await h.at(120000);
  a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,0);
});

test('an observed reply cannot fall back to a matching toolbar behind a newer unmatched one',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.now=1000;await h.humanSend({text:'Continue'});
  h.m.now=30000;h.finish();h.appendToolbar(5,['different-copy','different-votes','share','more']);
  await h.at(120000);
  a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,0);
});

test('distinct six-to-five-to-six replies continue when their four fixed edge artwork tokens are identical',async()=>{
  const h=await browser('toolbar',6,['copy','votes','share','more']);await h.arm();
  await h.at(120000);a.equal(h.m.clicks,1);
  h.m.now=130000;h.finish(5);
  await h.at(240000);a.equal(h.m.clicks,2);a.equal(h.toolbarRows.at(-1).length,5);
  h.m.now=250000;h.finish(6);
  await h.at(360000);a.equal(h.m.clicks,3);a.equal(h.toolbarRows.at(-1).length,6);
  a.equal((await h.get()).sentCount,3);a.equal(h.local.nex040History.keys.length,3);
});

test('manual Send followed by immediate composer remount before generation preserves the new reply cycle',async()=>{
  const h=await browser('toolbar',5);await h.arm();h.m.now=1000;
  await h.humanSend({file:true,deferGeneration:true});
  h.m.now=1001;h.remountComposer();
  h.m.now=1002;h.startGeneration();
  h.m.now=30000;h.finish();
  await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);a.equal((await h.get()).uncertain,false);
});

test('toolbar remount after durable send authorization cannot rebind or replay the frozen initial candidate',async()=>{
  const h=await browser('toolbar',5);await h.arm();const initial=(await h.get()).t.baseline;
  h.m.afterAuthorization=()=>h.remountToolbar();
  await h.at(120000);
  const state=await h.get();
  a.equal(h.m.clicks,0);a.equal(state.sentCount,0);
  a.equal(state.t.kind,'send-blocked');a.equal(state.t.paused,true);
  a.equal(state.t.reason,'reply-binding-changed');
  a.deepEqual([...h.local.nex040History.keys],[initial]);
  await h.at(360000);
  a.equal(h.m.clicks,0);a.deepEqual([...h.local.nex040History.keys],[initial]);
});

test('v0.6.5: an overdue focus return resumes after the quiet period without shortening send spacing',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.focus(false);
  h.m.now=150000;h.focus(true);await h.at(165000);
  a.equal(h.m.clicks,1,'focus before the next due time cannot send early');
  h.focus(false);await h.at(240000);a.equal(h.m.clicks,1);
  h.m.now=240001;
  h.events.pointerdown({type:'pointerdown',button:0,target:h.document.body,isTrusted:true});
  h.focus(true);
  await h.at(252000);a.equal(h.m.clicks,1,'a trusted interaction keeps the full quiet period');
  await h.at(255001);
  a.equal(h.m.clicks,2,'an overdue ready reply resumes within quiet plus settling time');
  a.equal((await h.get()).sentCount,2);
  await h.at(360000);a.equal(h.m.clicks,2,'the resumed request cannot overlap its running response');
});

test('v0.6.5: repeated typing extends an already scheduled wake until the latest quiet deadline',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);h.focus(false);
  h.m.now=130000;h.finish();await h.at(240000);
  h.m.now=240001;
  h.events.pointerdown({type:'pointerdown',button:0,target:h.document.body,isTrusted:true});
  h.focus(true);
  const typeAndClear=at=>{
    h.m.now=at;h.editor.value='a';
    h.events.beforeinput({type:'beforeinput',isTrusted:true,target:h.editor,inputType:'insertText',data:'a'});h.mutate();
    h.m.now=at+1;h.editor.value='';
    h.events.beforeinput({type:'beforeinput',isTrusted:true,target:h.editor,inputType:'deleteContentBackward',data:null});h.mutate();
  };
  typeAndClear(245000);await h.at(252001);a.equal(h.m.clicks,1);
  typeAndClear(256000);await h.at(257001);a.equal(h.m.clicks,1);
  await h.at(268000);a.equal(h.m.clicks,1,'the previous wake cannot shorten the latest quiet period');
  await h.at(271001);a.equal(h.m.clicks,2,'the postponed wake must not be lost');
  a.equal((await h.get()).sentCount,2);
});

test('v0.6.5: twelve unfocused checks with one sent draft recover on a real window focus event',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);h.focus(false);
  h.m.now=130000;h.finish();
  for(let due=240000;due<=1440000;due+=120000){await h.at(due);a.equal(h.m.clicks,1);}
  const waiting=await h.get();
  a.equal(waiting.t.checks,12);a.equal(waiting.sentCount,1);a.equal(waiting.count,1);
  a.equal(h.editor.value,'');a.equal(waiting.t.kind,'unfocused');
  h.m.now=1440001;h.focus(true);await h.at(1455001);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  await h.at(1575001);a.equal(h.m.clicks,2);
});

test('v0.6.5: a reply finishing after an overdue running check wakes without another two-minute wait',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.kind,'running');
  h.m.now=250000;h.finish();await h.at(265000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

test('v0.6.5: returning from a hidden page wakes an overdue witnessed completion',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);h.visibility(false);
  h.m.now=130000;h.finish();await h.at(240000);a.equal(h.m.clicks,1);
  h.m.now=240001;h.visibility(true);await h.at(255001);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

test('v0.6.5: distinct observed generations before the next poll track the newest finished reply',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=140000;h.finish();
  h.m.now=150000;h.startGeneration(); // The second real generation has no captured click or Enter.
  h.m.now=180000;h.finish();await h.at(200000);a.equal(h.m.clicks,1);
  await h.at(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  await h.at(360000);a.equal(h.m.clicks,2);
});

test('v0.6.5: a completed reply survives an empty editor remount within the same composer',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();
  const old=h.editor,region=old.parentElement,reply=[...h.toolbarRows.at(-1)];
  h.m.now=140000;h.remountComposer();
  a.equal(old.isConnected,false);a.equal(h.editor.parentElement,region);
  a.ok(reply.every((button,i)=>button.isConnected&&button===h.toolbarRows.at(-1)[i]));
  await h.at(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  await h.at(360000);a.equal(h.m.clicks,2);
});

test('v0.6.5: steering during uninterrupted generation cannot authorise two ambiguous new toolbars',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=125000;await h.humanSend({text:'congrats',via:'Enter'});
  h.m.now=140000;h.appendToolbar();
  h.m.now=150000;await h.humanSend({text:'pushgit',via:'Enter'});
  h.m.now=180000;h.finish();
  await h.at(240000);await h.at(255000);await h.at(360000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  a.equal(h.local.nex040History.keys.length,1,'ambiguous completions cannot reserve another key');
});

test('v0.6.5: multiple appended rows without another observed generation remain blocked',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=140000;h.finish();h.m.now=150000;h.appendToolbar();
  await h.at(240000);await h.at(255000);await h.at(360000);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.5: a remounted editor cannot reuse the consumed old reply without a new completion',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.m.busy=false;h.m.done=true;h.mutate();h.remountComposer();
  await h.at(240000);await h.at(255000);await h.at(360000);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.5: replacing completed reply controls together with its editor cannot reuse the old completion evidence',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.m.now=140000;
  h.batch(()=>{h.remountComposer();h.remountToolbar();});
  await h.at(240000);await h.at(255000);await h.at(360000);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.5: moving a completed reply editor into a different composer stays blocked',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.m.now=140000;
  const replacement={...h.editor.parentElement};
  h.batch(()=>{h.remountComposer();h.editor.parentElement=replacement;h.send.parentElement=replacement;});
  await h.at(240000);await h.at(255000);await h.at(360000);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.5: an overdue focus wake preserves a user draft and does not reserve its reply',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);h.focus(false);
  h.m.now=130000;h.finish();await h.at(240000);
  h.editor.value='Private note in progress';h.editor.textContent=h.editor.value;
  h.m.now=240001;h.focus(true);h.mutate();await h.at(255001);
  a.equal(h.m.clicks,1);a.equal(h.editor.value,'Private note in progress');
  a.equal(h.local.nex040History.keys.length,1);a.equal((await h.get()).uncertain,false);
});

test('v0.6.5: Stop before an overdue focus return prevents the scheduled wake',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);h.focus(false);
  h.m.now=130000;h.finish();await h.at(240000);await h.stop();
  h.m.now=240001;h.focus(true);await h.at(255001);await h.at(360000);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.5: focus lost after authorization on an overdue wake prevents the click and replay',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);h.focus(false);
  h.m.now=130000;h.finish();await h.at(240000);
  let preparedDraft;
  h.m.afterAuthorization=()=>{preparedDraft=h.editor.value;h.focus(false);};
  h.m.now=240001;h.focus(true);await h.at(255001);
  const blocked=await h.get();
  a.equal(h.m.clicks,1);a.equal(blocked.sentCount,1);a.equal(blocked.t.kind,'send-blocked');
  a.equal(blocked.t.paused,true);a.equal(blocked.t.reason,'unfocused');
  a.equal(h.local.nex040History.keys.length,2);a.ok(preparedDraft);a.equal(h.editor.value,preparedDraft);
  h.m.afterAuthorization=null;h.focus(true);await h.at(375001);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,2);
});

test('replacement of only Send after durable authorization clicks the current unique enabled control once per completed reply',async()=>{
  const h=await browser('toolbar',5);await h.arm();const original=h.send;
  h.m.afterAuthorization=()=>h.remountSend();
  await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  a.equal(original.isConnected,false);a.notEqual(h.send,original);a.equal(h.m.clickedControls[0],h.send);
  const first=h.send;
  h.m.now=130000;h.finish();
  await h.at(240000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  a.notEqual(h.send,first);a.equal(h.m.clickedControls[1],h.send);
  await h.at(360000);a.equal(h.m.clicks,2,'a Send remount cannot create an extra reply cycle');
});

for(const when of ['after insertion','after authorization'])for(const movement of ['composer expansion','toolbar above viewport'])
test(movement+' '+when+' keeps the exact frozen toolbar and supports a second automatic cycle',async()=>{
  const h=await browser('toolbar',5);
  Object.assign(h.editor,{tagName:'DIV',isContentEditable:true,textContent:''});
  Object.defineProperty(h.editor,'innerText',{get:()=>h.editor.textContent||'\n'});
  await h.arm();const frozen=[...h.toolbarRows[0]];
  const shift=()=>{
    if(movement==='composer expansion')h.setEditorBox({top:350});
    else h.placeToolbar(-24);
  };
  if(when==='after insertion')h.m.onInput=e=>{if(e.type==='input')shift();};
  else h.m.afterAuthorization=shift;
  await h.at(120000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
  a.ok(frozen.every((button,i)=>button.isConnected&&button===h.toolbarRows[0][i]),'layout movement cannot replace the frozen controls');
  h.m.now=130000;h.setEditorBox({top:800});h.placeToolbar(400,frozen);h.finish();
  await h.at(240000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  a.equal((await h.get()).uncertain,false);
  await h.at(360000);a.equal(h.m.clicks,2,'layout movement cannot bypass the running response');
});

for(const [name,change,reason] of [
  ['changed frozen toolbar edge',h=>{h.toolbarRows[0][0].shape='different-copy';h.mutate();},'reply-binding-changed'],
  ['replaced frozen middle toolbar control',h=>h.remountToolbarButton(2),'reply-binding-changed'],
  ['new later reply toolbar',h=>h.appendToolbar(),'reply-binding-changed'],
  ['changed editor',h=>h.remountComposer(),'editor-remounted'],
  ['missing Send',h=>{h.m.blockedSend=true;},'send-control-missing'],
  ['disabled Send',h=>{h.send.disabled=true;},'send-control-disabled'],
  ['multiple Send controls',h=>{h.m.multipleSend=true;},'send-control-ambiguous'],
])test(name+' after authorization remains blocked with no replay of the consumed key',async()=>{
  const h=await browser('toolbar',5);await h.arm();const initial=(await h.get()).t.baseline;
  h.m.afterAuthorization=()=>change(h);
  await h.at(120000);
  const state=await h.get();
  a.equal(h.m.clicks,0);a.equal(state.sentCount,0);
  a.equal(state.t.kind,'send-blocked');a.equal(state.t.paused,true);
  a.equal(state.t.reason,reason);
  a.deepEqual([...h.local.nex040History.keys],[initial]);
  await h.at(360000);
  a.equal(h.m.clicks,0);a.deepEqual([...h.local.nex040History.keys],[initial]);
});

test('v0.6.6: same-document loading preserves the running cycle and permits second and third continuations',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  await h.at(240000);await h.at(360000);
  const saved=(await h.get()).t,keys=[...h.local.nex040History.keys];
  h.m.now=480000;h.tabUpdate({status:'loading'});await h.settle();
  const loading=await h.get();
  a.equal(loading.t.paused,false);a.equal(loading.t.loading,true);
  for(const field of ['arm','doc','baseline','nextDue','kickoff'])a.equal(loading.t[field],saved[field],field);
  a.deepEqual([...h.local.nex040History.keys],keys);a.equal(loading.sentCount,1);
  await h.at(480000);a.equal(h.m.clicks,1,'loading cannot permit another send');
  h.m.now=490000;h.tabUpdate({status:'complete'});await h.settle();
  const resumed=await h.get();
  a.equal(resumed.t.paused,false);a.ok(!resumed.t.loading);
  for(const field of ['arm','doc','baseline','nextDue','kickoff'])a.equal(resumed.t[field],saved[field],field);
  a.equal(h.m.clicks,1,'identity verification cannot interrupt the running reply');
  h.m.now=500000;h.finish();await h.advance(515000);a.equal(h.m.clicks,2);
  const second=(await h.get()).t;
  h.m.now=520000;h.finish();await h.advance(second.nextDue-1);a.equal(h.m.clicks,2);
  await h.advance(second.nextDue);a.equal(h.m.clicks,3);a.equal((await h.get()).sentCount,3);
  a.equal(new Set(h.local.nex040History.keys).size,3);
  a.ok(h.local.nex040History.keys.includes(keys[0]));
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='watch').length,1);
  a.ok(h.m.tabMessages.some(message=>message.type==='identity'&&message.doc===saved.doc&&message.arm===saved.arm));
  a.ok(h.m.tabMessages.some(message=>message.type==='resume-check'&&message.nextDue===saved.nextDue));
});

test('v0.6.6: sample-only loading recovers through a completed same-document sample without a fresh baseline',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();const saved=(await h.get()).t;
  h.tab.status='loading';await h.at(240000);
  const held=await h.get();a.equal(held.t.paused,false);a.equal(held.t.loading,true);
  a.equal(held.t.arm,saved.arm);a.equal(held.t.doc,saved.doc);a.equal(held.t.nextDue,saved.nextDue);
  a.equal(h.m.clicks,1);
  h.tab.status='complete';h.m.now=250000;h.focus(true);await h.advance(265000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
});

test('v0.6.6: a delayed loading event after the tab is already complete verifies the original document',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);await h.at(240000);
  const saved=(await h.get()).t;
  h.m.now=250000;h.finish();h.tabUpdate({status:'loading'},{apply:false});await h.settle();
  a.equal(h.tab.status,'complete');
  const state=await h.get();a.equal(state.t.paused,false);a.equal(state.t.doc,saved.doc);a.equal(state.t.arm,saved.arm);
  await h.advance(265000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

test('v0.6.6: a genuinely new content document cannot reuse an old toolbar or automatically re-arm',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  const saved=(await h.get()).t;
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  h.replaceDocument();h.m.busy=false;h.m.done=true;h.mutate();
  const identity=await h.contentRequest({type:'identity',path:saved.path,arm:saved.arm,doc:saved.doc});
  a.notEqual(identity.doc,saved.doc);a.equal(identity.ok,false);a.equal(identity.armed,false);
  h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();
  const held=await h.get();a.equal(held.t.paused,true);a.equal(held.t.reason,'document-replaced');
  await h.advance(360000);a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='watch').length,1);
});

for(const [fault,reason] of [['unavailable','page-unreachable'],['stale version','page-code-mismatch']])
test('v0.6.6: '+fault+' identity verification fails closed without consuming another reply',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  h.m.onTabMessage=async(message,forward)=>{
    if(message.type!=='identity')return forward();
    if(fault==='unavailable')throw Error('Content receiver unavailable');
    return {...await forward(),version:'0.0.0'};
  };
  h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();
  const held=await h.get();a.equal(held.t.paused,true);a.equal(held.t.reason,reason);
  h.m.now=150000;h.finish();await h.advance(360000);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
});

test('v0.6.6: a locally disarmed monitor cannot be revived by a same-document completion event',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);const saved=(await h.get()).t;
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  await h.contentRequest({type:'disarm',arm:saved.arm});
  h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();
  const held=await h.get();a.equal(held.t.paused,true);a.equal(held.t.reason,'monitor-disarmed');
  h.m.now=150000;h.finish();await h.advance(360000);a.equal(h.m.clicks,1);
});

test('v0.6.6: Stop completes while identity is pending and a late reply cannot restore the monitor',{timeout:2000},async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  let release,entered=false;const waiting=new Promise(resolve=>{release=resolve;});
  h.m.onTabMessage=async(message,forward)=>{
    if(message.type==='identity'){entered=true;await waiting;}
    return forward();
  };
  h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();a.equal(entered,true);
  a.equal((await h.get()).t.loading,true,'status reads remain available during the identity request');
  a.equal((await h.stop()).ok,true);a.equal((await h.get()).t,null);
  release();await h.settle();h.m.now=150000;h.finish();await h.advance(360000);
  a.equal((await h.get()).t,null);a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.6: a route change during identity verification cannot resume the previous chat',{timeout:2000},async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  let release,entered=false;const waiting=new Promise(resolve=>{release=resolve;});
  h.m.onTabMessage=async(message,forward)=>{
    if(message.type==='identity'){entered=true;await waiting;}
    return forward();
  };
  h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();a.equal(entered,true);
  h.tabUpdate({url:'https://chatgpt.com/c/different-conversation'});await h.settle();
  a.equal((await h.get()).t.reason,'route-changed');
  release();await h.settle();await h.advance(360000);
  a.equal((await h.get()).t.paused,true);a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.6: a newer loading event invalidates the previous identity reply',{timeout:2000},async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  let release,entered=false;const waiting=new Promise(resolve=>{release=resolve;});
  h.m.onTabMessage=async(message,forward)=>{
    if(message.type==='identity'&&!entered){entered=true;const old=await forward();await waiting;return old;}
    return forward();
  };
  h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();a.equal(entered,true);
  h.m.now=140001;h.tabUpdate({status:'loading'});await h.settle();release();await h.settle();
  const held=await h.get();a.equal(held.t.paused,false);a.equal(held.t.loading,true);
  a.equal(h.m.tabMessages.filter(message=>message.type==='resume-check').length,0);
  h.m.now=150000;h.tabUpdate({status:'complete'});await h.settle();
  h.m.now=160000;h.finish();await h.advance(255000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

test('v0.6.6: loading with a prepared unattempted draft preserves uncertainty and its consumed key',async()=>{
  const h=await browser('toolbar');await h.arm();
  h.m.onInput=event=>{if(event.type==='input')h.tabUpdate({status:'loading'});};
  await h.at(120000);await h.advance(135000);
  const held=await h.get();a.equal(held.t.paused,true);a.equal(held.t.reason,'loading-during-send');
  a.equal(held.uncertain,true);a.equal(h.local.nex040History.pending.attempted,false);
  a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,1);a.ok(h.editor.value);
  const draft=h.editor.value;h.m.onInput=null;h.tabUpdate({status:'complete'});await h.settle();await h.advance(360000);
  a.equal(h.m.clicks,0);a.equal(h.editor.value,draft);a.equal((await h.get()).uncertain,true);
});

test('v0.6.6: loading after send authorization retains the uncertain attempt and never replays it',async()=>{
  const h=await browser('toolbar');await h.arm();
  h.m.afterAuthorization=()=>h.tabUpdate({status:'loading'});
  await h.at(120000);await h.advance(135000);
  const held=await h.get(),clicks=h.m.clicks;
  a.equal(held.t.paused,true);a.equal(held.t.reason,'loading-during-send');a.equal(held.uncertain,true);
  a.equal(h.local.nex040History.pending.attempted,true);a.equal(h.local.nex040History.keys.length,1);
  a.ok(clicks<=1,'a click already authorised may complete, but cannot be repeated');
  h.m.afterAuthorization=null;h.tabUpdate({status:'complete'});await h.settle();
  h.m.now=150000;if(h.m.busy)h.finish();await h.advance(360000);
  a.equal(h.m.clicks,clicks);a.equal((await h.get()).uncertain,true);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.6: replacing the document between identity proof and resume-check remains held',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  let replaced=false;
  h.m.onTabMessage=async(message,forward)=>{
    if(message.type==='resume-check'){replaced=true;h.replaceDocument();}
    return forward();
  };
  h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();
  a.equal(replaced,true);a.equal((await h.get()).t.paused,true);
  await h.advance(360000);a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.6: same-document recovery preserves an unsent user draft',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.tabUpdate({status:'loading'});await h.settle();
  h.m.now=140000;h.finish();h.editor.value='Keep my unsent work';h.editor.textContent=h.editor.value;
  h.tabUpdate({status:'complete'});await h.settle();await h.advance(255000);
  a.equal(h.m.clicks,1);a.equal(h.editor.value,'Keep my unsent work');
  a.equal(h.local.nex040History.keys.length,1);a.equal((await h.get()).uncertain,false);
});


for(const when of ['during generation','after completion'])
test('v0.6.7: dialog '+when+' preserves the observed reply and permits second and third continuations',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  const original=(await h.get()).t,keys=[...h.local.nex040History.keys];
  h.m.now=130000;if(when==='after completion')h.finish();h.dialog(true);
  h.m.now=140000;if(when==='during generation')h.finish();
  await h.advance(240000);
  const held=await h.get();a.equal(held.t.kind,'dialog');a.equal(held.t.paused,false);
  for(const field of ['arm','doc','baseline','nextDue','kickoff'])a.equal(held.t[field],original[field],field);
  a.equal(h.m.clicks,1);a.equal(held.sentCount,1);a.equal(held.count,1);a.equal(h.editor.value,'');
  a.deepEqual([...h.local.nex040History.keys],keys,'an open dialog cannot reserve or fill a continuation');
  h.m.now=250000;h.dialog(false);await h.advance(252999);
  a.equal(h.m.clicks,1,'closing a dialog must freshly settle the completion for three seconds');
  await h.advance(265000);
  a.equal(h.m.clicks,2,'closing the dialog resumes the overdue witnessed completion');
  const second=(await h.get()).t;h.m.now=270000;h.finish();
  await h.advance(second.nextDue-1);a.equal(h.m.clicks,2,'the next continuation retains its full interval');
  await h.advance(second.nextDue);a.equal(h.m.clicks,3);a.equal((await h.get()).sentCount,3);
  a.equal(new Set(h.local.nex040History.keys).size,3);
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1,'dialog recovery cannot re-arm');
  a.equal(h.m.tabMessages.filter(message=>message.type==='watch').length,1);
});

test('v0.6.7: closing a dialog before the due time cannot advance the continuation',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.dialog(true);h.m.now=150000;h.dialog(false);
  await h.advance(239999);a.equal(h.m.clicks,1);
  await h.advance(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
});

test('v0.6.7: dialog recovery with no newly completed toolbar cannot reuse the consumed reply',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.dialog(true);h.m.busy=false;h.m.done=true;h.mutate();
  await h.advance(240000);h.m.now=250000;h.dialog(false);await h.advance(480000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);a.equal(h.local.nex040History.keys.length,1);
  a.equal(h.editor.value,'');
});

test('v0.6.7: Stop during a dialog prevents recovery and future sends',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.dialog(true);h.finish();await h.advance(240000);
  await h.stop();h.m.now=250000;h.dialog(false);await h.advance(480000);
  a.equal((await h.get()).t,null);a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.7: closing a dialog cannot replay an uncertain send without observed generation',async()=>{
  const h=await browser('toolbar');await h.arm();h.m.noReceipt=true;await h.at(120000);
  h.m.now=120100;h.dialog(true);await h.advance(135000);
  const held=await h.get();a.equal(held.t.paused,true);a.equal(held.uncertain,true);
  h.m.now=140000;h.dialog(false);await h.advance(480000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,0);a.equal((await h.get()).uncertain,true);
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.7: navigation during a dialog cannot resume in another conversation',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.dialog(true);h.finish();
  h.tabUpdate({url:'https://chatgpt.com/c/different-dialog-conversation'});await h.settle();
  h.m.now=140000;h.dialog(false);await h.advance(480000);
  a.equal((await h.get()).t.paused,true);a.equal((await h.get()).t.reason,'route-changed');
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

for(const replacement of ['anchor','editor and reply'])
test('v0.6.7: dialog recovery rejects a replaced '+replacement,async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.dialog(true);
  h.m.now=140000;
  h.batch(()=>{if(replacement==='anchor')h.remountToolbar(0);else{h.remountComposer();h.remountToolbar();}});
  await h.advance(240000);h.m.now=250000;h.dialog(false);await h.advance(480000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.7: closing a dialog preserves an unsent user draft until the user clears it',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.dialog(true);h.finish();h.editor.value='Keep my private draft';h.editor.textContent=h.editor.value;
  await h.advance(240000);h.m.now=250000;h.dialog(false);await h.advance(360000);
  a.equal(h.editor.value,'Keep my private draft');a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.7: a dialog opened after send authorization blocks the click and never replays the reservation',async()=>{
  const h=await browser('toolbar');await h.arm();h.m.afterAuthorization=()=>h.dialog(true);
  await h.at(120000);await h.advance(135000);
  const held=await h.get();a.equal(h.m.clicks,0);a.equal(held.t.paused,true);a.equal(held.t.reason,'dialog-open');
  const draft=h.editor.value;h.m.afterAuthorization=null;h.m.now=140000;h.dialog(false);await h.advance(480000);
  a.equal(h.m.clicks,0);a.equal(h.editor.value,draft);a.equal(h.local.nex040History.keys.length,1);
});


test('v0.6.7: a completed candidate survives dialog-time input-only remount with its exact reply controls',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();const reply=[...h.toolbarRows.at(-1)],region=h.editor.parentElement;
  h.m.now=140000;h.dialog(true);h.m.now=150000;const old=h.editor;h.remountComposer();
  a.equal(old.isConnected,false);a.equal(h.editor.parentElement,region);
  a.ok(reply.every((button,i)=>button.isConnected&&button===h.toolbarRows.at(-1)[i]));
  await h.advance(240000);a.equal(h.m.clicks,1);
  h.m.now=250000;h.dialog(false);await h.advance(265000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);a.equal(h.local.nex040History.keys.length,2);
  await h.advance(360000);a.equal(h.m.clicks,2,'the recovered reply is consumed only once');
});

test('v0.6.7: a second generation observed after a dialog belongs to a new reply cycle',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.m.now=140000;h.dialog(true);
  h.m.now=150000;h.startGeneration();
  h.m.now=160000;h.dialog(false);await h.settle();a.equal(h.m.clicks,1);
  h.m.now=180000;h.finish();await h.advance(239999);a.equal(h.m.clicks,1);
  await h.advance(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  await h.advance(360000);a.equal(h.m.clicks,2,'a new generation cannot reuse the earlier completed candidate');
  a.equal(h.local.nex040History.keys.length,2);a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
});


test('v0.6.7: an entire extra generation hidden by a dialog cannot choose among ambiguous appended replies',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.m.now=140000;h.dialog(true);
  h.m.now=150000;h.startGeneration();h.m.now=160000;h.finish();
  await h.advance(240000);h.m.now=250000;h.dialog(false);await h.advance(480000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);a.equal(h.local.nex040History.keys.length,1);
  a.equal(h.editor.value,'');
});

test('v0.6.7: a nonempty alertdialog warning cannot resume after disappearing between scheduled checks',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.finish();h.m.now=140000;h.dialog(true,'Something went wrong');
  h.m.now=150000;h.dialog(false);await h.advance(480000);
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);a.equal(h.local.nex040History.keys.length,1);
  a.equal(h.editor.value,'');
});

// These fixtures model valid DOM variations, not a capture of live ChatGPT.
// SVG artwork and accessible control identity are independently mutable, so a
// test cannot make reply-family compatibility true merely by sharing icon stubs.
function toolbarMetadata(nodes,channel='aria-label'){
  const labels={copy:'Copy',up:'Good response',down:'Bad response',votes:'Good response / Bad response',audio:'Read aloud',share:'Share',more:'More actions'};
  for(const [index,button] of nodes.entries()){
    for(const attr of ['aria-label','title','data-testid'])delete button.attrs[attr];
    const label=labels[button.action];
    if(!label)continue;
    if(channel==='mixed'&&button.action==='copy')button.attrs['data-testid']='copy-turn-action-button';
    else button.attrs[channel==='mixed'?(index%2?'title':'aria-label'):channel]=label;
  }
}
function toolbarSvg(button,parts){
  button.querySelector=query=>query==='svg'?{querySelectorAll:selectors=>parts.filter(part=>selectors.split(',').includes(part.tag)).map(part=>({getAttribute:key=>part.attrs[key]??null}))}:null;
}
function finishToolbar(h,count=6,channel='aria-label',change=()=>{}){
  h.batch(()=>{
    h.finish(count);
    const row=h.toolbarRows.at(-1);
    if(channel)toolbarMetadata(row,channel);
    change(row);
  });
}
async function firstToolbarSend(h,channel='aria-label'){
  if(channel)toolbarMetadata(h.toolbarRows.at(-1),channel);
  const armed=await h.arm();a.equal(armed.ok,true);a.equal(armed.rowMode,true,'this case must use reply-toolbar fallback');
  await h.at(120000);a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);
}
async function toolbarSent(h,time,count){
  await h.at(time);
  const state=await h.get();
  a.equal(h.m.clicks,count,'Unexpected continuation state '+JSON.stringify({kind:state.t.kind,reason:state.t.reason,sent:state.sentCount,paused:state.t.paused}));
  a.equal(state.sentCount,count);a.equal(state.uncertain,false);
  a.equal(new Set(h.local.nex040History.keys).size,count,'each continued reply needs its own durable key');
}

test('v0.6.8: ordinary unlabelled six-to-five-to-six replies continue without overriding edge artwork',async()=>{
  const h=await browser('toolbar',6);await firstToolbarSend(h,null);
  a.equal(h.toolbarRows[0][1].shape,'up');
  h.m.now=130000;finishToolbar(h,5,null);a.equal(h.toolbarRows.at(-1)[1].shape,'votes');
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,6,null);a.equal(h.toolbarRows.at(-1)[1].shape,'up');
  await toolbarSent(h,360000,3);
  await toolbarSent(h,480000,3);
});

test('v0.6.8: a Copy control with copied checkmark artwork belongs to the next completed reply',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>{row[0].shape='copied-checkmark';});
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,6,'aria-label',row=>{row[0].attrs['aria-label']='Copied';row[0].shape='checkmark';});
  await toolbarSent(h,360000,3);
});

test('v0.6.8: selected Good response artwork and combined votes do not become reply identity',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>{row[1].shape='thumb-up-filled';row[1].attrs['aria-pressed']='true';});
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,5,'aria-label',row=>{row[1].shape='combined-feedback-v2';});
  await toolbarSent(h,360000,3);
});

for(const [description,parts] of [
  ['inline paths',[{tag:'path',attrs:{d:'M8 4h10v12H8z'}},{tag:'path',attrs:{d:'M5 7v12h10'}}]],
  ['a changed SVG resource ID',[{tag:'use',attrs:{href:'#icon-copy-render-2'}}]],
])test('v0.6.8: semantic Copy identity survives '+description+' on the next reply',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>toolbarSvg(row[0],parts));
  await toolbarSent(h,240000,2);
});

test('v0.6.8: nested SVG wrappers with the same descendant fragments still match',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h,null);
  h.m.now=130000;finishToolbar(h,6,null,row=>{
    for(const button of row)toolbarSvg(button,[{tag:'use',attrs:{href:'#'+button.shape}}]);
  });
  await toolbarSent(h,240000,2);
});

for(const channel of ['aria-label','title','mixed'])test('v0.6.8: '+channel+' metadata recognises changing copy, share and more artwork across three continuations',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h,channel);
  h.m.now=130000;finishToolbar(h,5,channel,row=>{
    row[0].shape='copy-layout-two';row.at(-2).shape='share-layout-two';row.at(-1).shape='more-layout-two';
  });
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,6,channel,row=>{
    row[0].shape='copy-layout-three';row.at(-2).shape='share-layout-three';row.at(-1).shape='more-layout-three';
  });
  await toolbarSent(h,360000,3);
});

test('v0.6.8: mixed labelled and unlabelled anchors require exact artwork for each unlabelled role',async()=>{
  const h=await browser('toolbar');
  toolbarMetadata(h.toolbarRows[0]);delete h.toolbarRows[0].at(-2).attrs['aria-label'];
  await firstToolbarSend(h,null);
  h.m.now=130000;finishToolbar(h,5,'aria-label',row=>{
    row[0].shape='copy-alternate';delete row.at(-2).attrs['aria-label'];
  });
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,6,'aria-label',row=>{
    row[0].shape='another-copy';delete row.at(-2).attrs['aria-label'];row.at(-2).shape='unknown-unlabelled-share';
  });
  await h.at(360000);const held=await h.get();
  a.equal(h.m.clicks,2);a.equal(held.sentCount,2);a.equal(held.t.reason,'toolbar-unmatched');
  a.equal(held.uncertain,false);a.equal(h.local.nex040History.keys.length,2);
});

for(const [description,metadata] of [
  ['unknown Copy label',{'aria-label':'Buy now'}],
  ['contradictory known labels',{'aria-label':'Copy','title':'Share'}],
  ['known label with contradictory recognised testid',{'aria-label':'Copy','data-testid':'good-response-turn-action-button'}],
])test('v0.6.8: '+description+' rejects the newer reply even when all SVG artwork matches',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>Object.assign(row[0].attrs,metadata));
  await h.at(240000);const held=await h.get();
  a.equal(h.m.clicks,1);a.equal(held.t.reason,'toolbar-unmatched');a.equal(held.uncertain,false);
  a.equal(h.editor.value,'');a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: removing Copy metadata cannot authorise unfamiliar unlabelled artwork',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>{delete row[0].attrs['aria-label'];row[0].shape='unrecognised';});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: a newer unknown labelled row blocks fallback to a matching completed row',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label');
  h.batch(()=>{const newer=h.appendToolbar();toolbarMetadata(newer);newer[0].attrs['aria-label']='Buy now';});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: a changed semantic family cannot replay the consumed old reply without a new completed toolbar',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;h.m.busy=false;h.m.done=true;h.toolbarRows[0][0].shape='copied-checkmark';h.mutate();
  await h.at(240000);a.equal(h.m.clicks,1);
  h.m.now=250000;h.remountToolbar();await h.at(360000);
  a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);a.equal((await h.get()).uncertain,false);
});

for(const [description,change] of [
  ['Copy artwork',row=>{row[0].shape='copied-checkmark';}],
  ['Copy control identity with unchanged artwork',row=>{row[0].attrs['aria-label']='Share';}],
])test('v0.6.8: changing frozen '+description+' after authorization blocks Send and cannot retry the key',async()=>{
  const h=await browser('toolbar');toolbarMetadata(h.toolbarRows[0]);await h.arm();
  h.m.afterAuthorization=()=>{change(h.toolbarRows[0]);h.mutate();};
  await h.at(120000);const held=await h.get();
  a.equal(h.m.clicks,0);a.equal(held.sentCount,0);a.equal(held.t.paused,true);a.equal(held.t.reason,'reply-binding-changed');
  a.equal(h.local.nex040History.keys.length,1);
  h.m.afterAuthorization=null;await h.at(360000);a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: four-action toolbars with unlabelled roles keep exact artwork matching',async()=>{
  const h=await browser('toolbar',4);await firstToolbarSend(h,null);
  h.m.now=130000;finishToolbar(h,4,null);await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,4,null,row=>{row[0].attrs['aria-label']='Copy';row[0].shape='copied-checkmark';});
  await h.at(360000);a.equal(h.m.clicks,2);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,2);
});

test('v0.6.8: four-action grouped toolbars may change artwork when all four known roles still match',async()=>{
  const h=await browser('toolbar',4);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,4,'aria-label',row=>{row[0].shape='copied-checkmark';row[1].shape='selected-thumb';});
  await toolbarSent(h,240000,2);
});

for(const [description,count,change] of [
  ['changed known interior role despite identical artwork',4,row=>{row[1].attrs['aria-label']='Bad response';}],
  ['changed action count despite identical edge artwork',5,row=>{row[1].attrs['aria-label']='Good response';row[1].shape='up';}],
])test('v0.6.8: four-action family rejects '+description,async()=>{
  const h=await browser('toolbar',4);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,count,'aria-label',change);
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: an opaque structural testid does not contradict a recognised Copy label',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>{row[0].attrs['data-testid']='dynamic-control-7';row[0].shape='copy-alternative';});
  await toolbarSent(h,240000,2);
});

test('v0.6.8: five automatic prompts survive changing reply families, playback, focus and a dialog without overlapping',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,5,'title',row=>{row[0].attrs.title='Copied';row[0].shape='checkmark';});
  h.setPlayback(true);h.audioControl().svgKind='rect';
  await h.advance(239999);a.equal(h.m.clicks,1);
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,6,'mixed',row=>{
    toolbarSvg(row.at(-2),[{tag:'path',attrs:{d:'M12 3v12M8 7l4-4 4 4M5 12v7h14v-7'}}]);
  });
  h.focus(false);await h.advance(360000);a.equal(h.m.clicks,2);
  h.m.now=360001;h.focus(true);await h.advance(375001);a.equal(h.m.clicks,3);
  h.m.now=390000;h.dialog(true);finishToolbar(h,5,null);
  await h.advance(495001);a.equal(h.m.clicks,3,'a dialog cannot cause a hidden send');
  h.m.now=500000;h.dialog(false);await h.advance(515001);a.equal(h.m.clicks,4);
  h.m.now=530000;finishToolbar(h,6,'aria-label',row=>{row.at(-1).shape='three-dots-alternative';});
  await h.advance(635001);a.equal(h.m.clicks,5);
  await h.advance(755001);a.equal(h.m.clicks,5,'running generation cannot overlap a continuation');
  const state=await h.get();a.equal(state.sentCount,5);a.equal(state.uncertain,false);a.equal(state.t.paused,false);
  a.equal(new Set(h.local.nex040History.keys).size,5);a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
});

test('v0.6.8: ungrouped six-to-five actions retain strict original artwork matching',async()=>{
  const h=await browser('toolbar');for(const button of h.toolbarRows[0])button.parentElement=null;
  await firstToolbarSend(h,null);
  h.m.now=130000;finishToolbar(h,5,null,row=>{for(const button of row)button.parentElement=null;});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: changing only a frozen toolbar group parent after authorization blocks Send',async()=>{
  const h=await browser('toolbar');toolbarMetadata(h.toolbarRows[0]);await h.arm();
  const group=h.toolbarRows[0][0].parentElement,buttons=[...h.toolbarRows[0]];
  h.m.afterAuthorization=()=>{
    group.parentElement={tagName:'DIV',isConnected:true,parentElement:null,matches:()=>false,getAttribute:()=>null};h.mutate();
  };
  await h.at(120000);const held=await h.get();
  a.ok(buttons.every(button=>button.parentElement===group&&button.isConnected),'button identity and direct parents did not change');
  a.equal(h.m.clicks,0);a.equal(held.t.paused,true);a.equal(held.t.reason,'reply-binding-changed');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: an explicitly unknown interior action cannot hide between compatible anchors',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>{row[2].attrs['aria-label']='Purchase access';});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.editor.value,'');a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: Check input describes matching six-to-five action families without changing send state',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,5,'aria-label',row=>{row[0].shape='copied-checkmark';});
  const inspected=await h.contentRequest({type:'inspect',path:'/c/automatic-test'});
  a.equal(inspected.ok,true);a.equal(inspected.version,C.VERSION);a.equal(inspected.rowMode,true);
  a.deepEqual(JSON.parse(JSON.stringify(inspected.toolbar)),{
    baseline:{count:6,actions:['copy','positive','negative','audio','share','more'],optional:0,anchors:'identified',grouped:true,valid:true},
    latest:{count:5,actions:['copy','feedback','audio','share','more'],optional:0,anchors:'identified',grouped:true,valid:true},
    comparison:'match'
  });
  a.equal(h.m.clicks,1);a.equal((await h.get()).sentCount,1);a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.8: toolbar diagnostics expose only categories and never raw labels, SVG, draft or markup',async()=>{
  const h=await browser('toolbar');await firstToolbarSend(h);
  const privateLabel='PRIVATE_CONTROL_LABEL_73541',privateShape='PRIVATE_SVG_FRAGMENT_54736',privateDraft='PRIVATE_USER_DRAFT_82534';
  h.m.now=130000;finishToolbar(h,6,'aria-label',row=>{
    row[0].attrs['aria-label']=privateLabel;
    toolbarSvg(row[0],[{tag:'path',attrs:{d:privateShape}}]);
  });
  h.editor.value=privateDraft;h.editor.textContent=privateDraft;
  const inspected=await h.contentRequest({type:'inspect',path:'/c/automatic-test'}),diagnostic=inspected.toolbar;
  a.equal(diagnostic.comparison,'unknown-action');a.equal(diagnostic.latest.valid,false);
  a.equal(diagnostic.latest.actions[0],'unknown');
  a.deepEqual(Object.keys(diagnostic).sort(),['baseline','comparison','latest']);
  for(const summary of [diagnostic.baseline,diagnostic.latest]){
    a.deepEqual(Object.keys(summary).sort(),['actions','anchors','count','grouped','optional','valid']);
    a.ok(['identified','legacy'].includes(summary.anchors));a.ok(Number.isInteger(summary.optional)&&summary.optional>=0&&summary.optional<=8);
    a.ok(summary.actions.every(action=>['copy','positive','negative','feedback','audio','share','more','optional','unlabelled','unknown','conflict','ambiguous'].includes(action)));
  }
  const message=JSON.stringify(inspected);
  for(const secret of [privateLabel,privateShape,privateDraft])a.equal(message.includes(secret),false);
  a.equal(h.m.clicks,1);a.equal(h.editor.value,privateDraft);
});

test('v0.6.8: an explicitly invalid initial toolbar is rejected before the monitor arms',async()=>{
  const h=await browser('toolbar');toolbarMetadata(h.toolbarRows[0]);h.toolbarRows[0][0].attrs['aria-label']='Buy now';
  const result=await h.arm();a.equal(result.ok,false);
  a.equal((await h.get()).t,null);a.equal(h.m.tabMessages.some(message=>message.type==='watch'),false);
  await h.at(240000);a.equal(h.m.clicks,0);a.equal((await h.get()).sentCount,0);
});

// The visible book-like control's accessible label has not been captured. These
// optional fixtures deliberately keep its meaning opaque: only its position,
// containing group and surrounding positively identified anchors are known.
const optionalActions=['copy','votes','speaker','share','optional','more'];
function optionalMetadata(row,kind='opaque label'){
  for(const button of row.filter(button=>button.action.startsWith('optional'))){
    if(kind==='opaque label')button.attrs['aria-label']='Auxiliary response control '+button.action;
  }
}

test('v0.6.9: the valid latest five-action row starts even when an older six-action row contains an opaque extra',async()=>{
  const h=await browser('toolbar',optionalActions);toolbarMetadata(h.toolbarRows[0]);optionalMetadata(h.toolbarRows[0]);
  h.batch(()=>{const latest=h.appendToolbar(5);toolbarMetadata(latest);});
  const inspected=await h.contentRequest({type:'inspect',path:'/c/automatic-test'});
  a.equal(inspected.toolbar.latest.count,5);a.equal(inspected.toolbar.latest.valid,true);
  a.deepEqual([...inspected.toolbar.latest.actions],['copy','feedback','audio','share','more']);
  await firstToolbarSend(h,null);
  h.m.now=130000;finishToolbar(h,5);await toolbarSent(h,240000,2);
});

for(const kind of ['unlabelled','opaque label'])test('v0.6.9: startup on a grouped six-action toolbar accepts an '+kind+' extra only between known Share and More',async()=>{
  const h=await browser('toolbar',optionalActions);toolbarMetadata(h.toolbarRows[0]);optionalMetadata(h.toolbarRows[0],kind);
  const inspected=await h.contentRequest({type:'inspect',path:'/c/automatic-test'});
  a.deepEqual([...inspected.toolbar.latest.actions],['copy','feedback','audio','share','optional','more']);
  a.equal(inspected.toolbar.latest.optional,1);a.equal(inspected.toolbar.latest.anchors,'identified');
  a.equal(JSON.stringify(inspected).includes('Auxiliary response control'),false,'opaque labels are never exported');
  await firstToolbarSend(h,null);
  h.m.now=130000;finishToolbar(h,5);await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,optionalActions,'aria-label',row=>optionalMetadata(row,kind));
  await toolbarSent(h,360000,3);
});

for(const kind of ['unlabelled','opaque label'])test('v0.6.9: five-to-six-to-five automatic cycles find the actual Share anchor around an '+kind+' extra',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,optionalActions,'aria-label',row=>optionalMetadata(row,kind));
  a.equal(h.toolbarRows.at(-1)[3].action,'share');a.equal(h.toolbarRows.at(-1)[4].action,'optional');
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,5);await toolbarSent(h,360000,3);
  await toolbarSent(h,480000,3);
});

test('v0.6.9: optional controls appear and disappear across four replies without becoming another continuation key',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,['copy','votes','speaker','share','optional-one','optional-two','more'],'aria-label',row=>optionalMetadata(row));
  await toolbarSent(h,240000,2);
  h.m.now=250000;finishToolbar(h,optionalActions,'aria-label',row=>optionalMetadata(row,'unlabelled'));
  await toolbarSent(h,360000,3);
  h.m.now=370000;finishToolbar(h,5);await toolbarSent(h,480000,4);
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
});

test('v0.6.9: semantic anchors in the wrong order cannot authorise the next reply',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,['copy','votes','speaker','more','optional','share'],'aria-label',row=>optionalMetadata(row));
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

for(const duplicate of ['Copy','Share','More actions'])test('v0.6.9: an optional position cannot hide a duplicate '+duplicate+' anchor',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,optionalActions,'aria-label',row=>{row[4].attrs['aria-label']=duplicate;});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.9: conflicting known identities stay invalid inside the optional region',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,optionalActions,'aria-label',row=>{row[4].attrs['aria-label']='Share';row[4].attrs.title='More actions';});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

for(const [description,attrs,category] of [
  ['a known testid-title conflict',{'aria-label':'Context action','data-testid':'copy-turn-action-button',title:'Share'},'conflict'],
  ['a recognised duplicate Copy testid',{'aria-label':'Context action','data-testid':'copy-turn-action-button'},'ambiguous'],
])test('v0.6.9: an opaque primary label cannot hide '+description+' inside the optional region',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,optionalActions,'aria-label',row=>{
    Object.assign(row[4].attrs,attrs);
  });
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  const inspected=await h.contentRequest({type:'inspect',path:'/c/automatic-test'});
  a.equal(inspected.toolbar.latest.actions[4],category);a.equal(inspected.toolbar.latest.valid,false);
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.9: optional extras without a bounded common group retain strict fallback matching',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,optionalActions,'aria-label',row=>{
    optionalMetadata(row);for(const button of row)button.parentElement=null;
  });
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.9: unknown actions before Share cannot use the optional-extra allowance',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,['copy','votes','speaker','optional','share','more'],'aria-label',row=>optionalMetadata(row));
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

for(const [description,change] of [
  ['optional control remount',h=>h.remountToolbarButton(4)],
  ['actual Share artwork outside the old edge positions',h=>{h.toolbarRows[0][3].shape='changed-actual-share';}],
  ['optional control artwork',h=>{h.toolbarRows[0][4].shape='changed-optional-control';}],
])test('v0.6.9: '+description+' after authorization blocks Send without retrying the reserved key',async()=>{
  const h=await browser('toolbar',optionalActions);toolbarMetadata(h.toolbarRows[0]);optionalMetadata(h.toolbarRows[0]);
  a.equal((await h.arm()).ok,true);
  h.m.afterAuthorization=()=>{change(h);h.mutate();};
  await h.at(120000);const held=await h.get();
  a.equal(h.m.clicks,0);a.equal(held.sentCount,0);a.equal(held.t.paused,true);a.equal(held.t.reason,'reply-binding-changed');
  a.equal(h.local.nex040History.keys.length,1);
  h.m.afterAuthorization=null;await h.at(360000);a.equal(h.m.clicks,0);a.equal(h.local.nex040History.keys.length,1);
});

function copyWithAuxiliaryTitle(row,primary){
  const copy=row[0];
  if(primary==='testid'){
    delete copy.attrs['aria-label'];copy.attrs['data-testid']='copy-turn-action-button';
  }
  copy.attrs.title='Copy response (Ctrl+C)';
}

for(const primary of ['aria-label','testid'])test('v0.6.9: recognised Copy '+primary+' takes precedence over an unclassified auxiliary title',async()=>{
  const h=await browser('toolbar',5);toolbarMetadata(h.toolbarRows[0]);copyWithAuxiliaryTitle(h.toolbarRows[0],primary);
  await firstToolbarSend(h,null);
  h.m.now=130000;finishToolbar(h,5,'aria-label',row=>{copyWithAuxiliaryTitle(row,primary);row[0].shape='copied-checkmark';});
  await toolbarSent(h,240000,2);
});

test('v0.6.9: an unknown primary aria-label remains invalid even with a recognised Copy testid',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,5,'aria-label',row=>{row[0].attrs['aria-label']='Purchase account';row[0].attrs['data-testid']='copy-turn-action-button';});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

test('v0.6.9: an unknown title without any recognised primary identity cannot be ignored',async()=>{
  const h=await browser('toolbar',5);await firstToolbarSend(h);
  h.m.now=130000;finishToolbar(h,5,'aria-label',row=>{delete row[0].attrs['aria-label'];row[0].attrs.title='Unclassified response action';});
  await h.at(240000);a.equal(h.m.clicks,1);a.equal((await h.get()).t.reason,'toolbar-unmatched');
  a.equal(h.local.nex040History.keys.length,1);
});

for(const [layout,options] of [
  ['recognized turn container',{turnMarkers:true}],
  ['toolbar-only conversation',{}],
  ['toolbar-only conversation inside an outer scrollpane',{outsideMain:true}],
])test('v0.6.13: '+layout+' follows two long replies and preserves the continuation interval',async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout(options);
  await firstToolbarSend(h);
  const finishLong=(time,height)=>{
    h.m.now=time;
    h.batch(()=>{
      scroll.scroller.scrollHeight=height;
      h.finish(5);toolbarMetadata(h.toolbarRows.at(-1));
      h.placeToolbar(height-150);
    });
  };
  finishLong(130000,2000);
  await h.advance(239999);a.equal(h.m.clicks,1,'scrolling must not advance the 120-second due time');
  await toolbarSent(h,240000,2);
  a.equal(scroll.scroller.scrollTop,1400,'the new reply controls must be brought above the fixed composer');
  finishLong(250000,3400);
  await h.advance(359999);a.equal(h.m.clicks,2);
  await toolbarSent(h,360000,3);
  a.equal(scroll.scroller.scrollTop,2800);
  a.equal(scroll.calls.length,2,'each content growth requires one conversation scroll');
  a.equal(scroll.sidebar.scrollTop,0);
  a.equal(scroll.sidebarCalls.length,0,'a caught exception must not hide an attempted sidebar scroll');
  await h.advance(480000);a.equal(h.m.clicks,3,'scrolling cannot resubmit the same reply or overlap generation');
  a.equal(h.local.nex040History.keys.length,3);
});

for(const hold of ['unfocused','user draft','whitespace-only draft','disarmed','ambiguous main'])test('v0.6.13: scrolling respects '+hold,async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout({turnMarkers:true});
  toolbarMetadata(h.toolbarRows[0]);a.equal((await h.arm()).ok,true);
  if(hold==='unfocused')h.focus(false);
  if(hold==='user draft')h.editor.value='Keep my unsent work';
  if(hold==='whitespace-only draft')h.editor.value=' \t\n ';
  if(hold==='disarmed')await h.stop();
  if(hold==='ambiguous main'){
    const other=h.document.createElement('main');other.parentElement=h.document.body;scroll.panels.push(other);
  }
  h.m.now=5000;scroll.scroller.scrollHeight=1400;h.mutate();await h.settle();
  a.equal(scroll.calls.length,0);
  a.equal(scroll.scroller.scrollTop,0);
  a.equal(scroll.sidebar.scrollTop,0);
  a.equal(scroll.sidebarCalls.length,0);
  a.equal(h.m.clicks,0);
  if(hold==='user draft')a.equal(h.editor.value,'Keep my unsent work');
  if(hold==='whitespace-only draft')a.equal(h.editor.value,' \t\n ');
});

test('v0.6.13: a post-send scroll exception cannot replace a verified send receipt',async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout({turnMarkers:true});
  toolbarMetadata(h.toolbarRows[0]);a.equal((await h.arm()).ok,true);
  scroll.scroller.scrollHeight=800;
  h.m.afterAuthorization=()=>{scroll.scroller.scrollHeight=1100;scroll.scroller.throwScroll=true;};
  await h.at(120000);
  a.equal(h.m.clicks,1,'Send itself succeeded and started observed generation');
  a.equal(scroll.calls.length,2,'the first scroll succeeds and the forced post-send scroll throws');
  const state=await h.get();
  a.equal(state.sentCount,1,'a presentation failure must not erase a verified send');
  a.equal(state.uncertain,false);a.equal(state.t.paused,false);
  a.equal(h.local.nex040History.keys.length,1);
  a.equal(scroll.sidebarCalls.length,0);
});

for(const outsideMain of [false,true])test('v0.6.14: the final streaming burst reaches bottom without another DOM event '+outsideMain,async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout({outsideMain});
  await firstToolbarSend(h);
  h.m.now=130000;scroll.scroller.scrollHeight=1400;h.mutate();await h.settle();
  h.m.now=130050;scroll.scroller.scrollHeight=2200;h.mutate();
  h.m.now=130100;scroll.scroller.scrollHeight=2600;h.mutate();
  await h.advance(130350);
  a.equal(scroll.scroller.scrollHeight-scroll.scroller.clientHeight-scroll.scroller.scrollTop,0);
  a.equal(h.m.clicks,1,'presentation callbacks must not send during generation');
  a.equal((await h.get()).sentCount,1);
  a.equal(scroll.calls.length,2,'the burst is coalesced into one trailing scroll');
  a.equal(scroll.sidebarCalls.length,0);
});

for(const outsideMain of [false,true])test('v0.6.14: resize-only reply growth reaches bottom '+outsideMain,async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout({outsideMain});
  await firstToolbarSend(h);
  h.m.now=130000;scroll.scroller.scrollHeight=1800;h.resize(scroll.contentRoot);
  await h.advance(130350);
  a.equal(scroll.scroller.scrollTop,1200,'layout growth must not require a DOM mutation');
  a.equal(h.m.clicks,1);a.equal(scroll.sidebarCalls.length,0);
});

test('v0.6.14: following resumes when the user-scroll quiet period expires',async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout();
  await firstToolbarSend(h);
  h.m.now=130000;h.events.wheel({isTrusted:true});
  h.m.now=130100;scroll.scroller.scrollHeight=2000;h.mutate();
  await h.advance(141999);a.equal(scroll.scroller.scrollTop,0);
  await h.advance(142100);a.equal(scroll.scroller.scrollTop,1400);
  a.equal(h.m.clicks,1);a.equal(scroll.sidebarCalls.length,0);
});

for(const hold of ['Stop','draft','whitespace draft','attachment','composition','unfocused','hidden','dialog','route change'])test('v0.6.14: a queued streaming scroll rechecks '+hold,async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout();
  await firstToolbarSend(h);
  h.m.now=130000;scroll.scroller.scrollHeight=1400;h.mutate();await h.settle();
  h.m.now=130100;scroll.scroller.scrollHeight=2200;h.mutate();
  if(hold==='Stop')await h.stop();
  if(hold==='draft')h.editor.value='Keep this draft';
  if(hold==='whitespace draft')h.editor.value='  \t ';
  if(hold==='attachment')h.m.attachment=true;
  if(hold==='composition')h.events.compositionstart({type:'compositionstart'});
  if(hold==='unfocused')h.focus(false);
  if(hold==='hidden')h.visibility(false);
  if(hold==='dialog')h.dialog(true);
  if(hold==='route change')h.location.href='https://chatgpt.com/c/another-conversation';
  await h.advance(131500);
  a.equal(scroll.scroller.scrollTop,800,'the queued callback must honor the current guard');
  a.equal(scroll.calls.length,1);a.equal(h.m.clicks,1);
  if(hold==='draft')a.equal(h.editor.value,'Keep this draft');
  if(hold==='whitespace draft')a.equal(h.editor.value,'  \t ');
  if(hold==='Stop'){
    h.m.now=132000;scroll.scroller.scrollHeight=3000;h.resize(scroll.contentRoot);
    await h.advance(133000);a.equal(scroll.calls.length,1);
  }
  a.equal(scroll.sidebarCalls.length,0);
});

for(const emptyUrl of [undefined,''])test('v0.6.14: '+(emptyUrl===undefined?'missing':'empty')+' tab URL during loading retains the running conversation',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);await h.at(240000);
  const saved=(await h.get()).t,keys=[...h.local.nex040History.keys];
  h.m.now=250000;h.m.tabUrlOverride=emptyUrl;h.tabUpdate({status:'loading'});await h.settle();
  const held=(await h.get()).t;
  a.equal(held.paused,false);a.equal(held.loading,true);
  for(const field of ['arm','doc','path','baseline','nextDue','kickoff'])a.equal(held[field],saved[field],field);
  a.deepEqual([...h.local.nex040History.keys],keys);a.equal(h.m.clicks,1);
  h.m.now=260000;delete h.m.tabUrlOverride;h.tabUpdate({status:'complete'});await h.settle();
  const resumed=(await h.get()).t;
  a.equal(resumed.paused,false);a.equal(resumed.loading,false);
  for(const field of ['arm','doc','path','baseline','nextDue','kickoff'])a.equal(resumed[field],saved[field],field);
  h.m.now=270000;h.finish();await h.advance(285000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
  const second=(await h.get()).t;
  h.m.now=290000;h.finish();await h.advance(second.nextDue-1);a.equal(h.m.clicks,2);
  await h.advance(second.nextDue);a.equal(h.m.clicks,3);
  a.equal(new Set(h.local.nex040History.keys).size,3);
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='watch').length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='identity').length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='resume-check').length,1);
});

test('v0.6.14: a new document after an unknown loading URL cannot inherit the existing monitor',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  const saved=(await h.get()).t;
  h.m.now=130000;h.m.tabUrlOverride=undefined;h.tabUpdate({status:'loading'});await h.settle();
  a.equal((await h.get()).t.paused,false);
  h.replaceDocument();delete h.m.tabUrlOverride;h.m.now=140000;h.tabUpdate({status:'complete'});await h.settle();
  const held=await h.get();
  a.equal(held.t.paused,true);a.equal(held.t.reason,'document-replaced');
  a.equal(held.t.doc,saved.doc);a.equal(held.t.arm,saved.arm);
  await h.advance(360000);a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
  a.equal(h.m.tabMessages.filter(message=>message.type==='baseline').length,1);
});

test('v0.6.14: Stop during an unknown loading URL remains stopped after metadata recovers',async()=>{
  const h=await browser('toolbar');await h.arm();await h.at(120000);
  h.m.now=130000;h.m.tabUrlOverride=undefined;h.tabUpdate({status:'loading'});await h.settle();
  a.equal((await h.get()).t.paused,false);
  await h.stop();a.equal((await h.get()).t,null);
  delete h.m.tabUrlOverride;h.tabUpdate({status:'complete'});await h.settle();
  h.m.now=140000;h.finish();await h.advance(360000);
  a.equal((await h.get()).t,null);a.equal(h.m.clicks,1);a.equal(h.local.nex040History.keys.length,1);
});

for(const outsideMain of [false,true])test('v0.6.14: trailing scroll exposes two late completions without another two-minute wait '+outsideMain,async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout({outsideMain});
  await firstToolbarSend(h);
  for(const count of [2,3]){
    const due=(await h.get()).t.nextDue;
    await h.advance(due);a.equal(h.m.clicks,count-1,'a streaming reply must not be interrupted');
    h.m.now=due+10000;scroll.scroller.scrollHeight=1400*count;h.mutate();await h.settle();
    h.m.now=due+10100;
    h.batch(()=>{
      scroll.scroller.scrollHeight=1400*count+1200;
      h.finish(5);toolbarMetadata(h.toolbarRows.at(-1));h.placeToolbar(scroll.scroller.scrollHeight-150);
    });
    await h.advance(due+14000);
    const state=await h.get();
    a.equal(scroll.scroller.scrollHeight-scroll.scroller.clientHeight-scroll.scroller.scrollTop,0);
    a.equal(h.m.clicks,count,'settled completion must resume an already-due continuation');
    a.equal(state.sentCount,count);a.equal(state.uncertain,false);
    a.equal(new Set(h.local.nex040History.keys).size,count);
    a.ok(h.m.clickTimes.at(-1)>=due+13100,'the fresh completion must settle before Send');
    a.ok(h.m.clickTimes.at(-1)-h.m.clickTimes.at(-2)>=120000,'scrolling must not shorten the send interval');
    a.ok(state.t.nextDue>=h.m.clickTimes.at(-1)+120000,'the next continuation must retain its two-minute deadline');
  }
  a.equal(scroll.sidebarCalls.length,0);
  await h.stop();await h.advance(h.m.now+240000);a.equal(h.m.clicks,3);
});

test('v0.6.14: an inner pane already at bottom does not prevent the outer conversation from following',async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout(),inner=h.document.createElement('div');
  Object.assign(inner,{parentElement:scroll.scroller,computedStyle:{overflowY:'auto'},scrollHeight:800,clientHeight:600,scrollTop:200,
    scrollTo(){throw Error('The inner pane is already at bottom');}});
  h.toolbarRows[0][0].parentElement.parentElement=inner;
  await firstToolbarSend(h);
  h.m.now=130000;scroll.scroller.scrollHeight=1800;h.mutate();await h.advance(130400);
  a.equal(scroll.scroller.scrollHeight-scroll.scroller.clientHeight-scroll.scroller.scrollTop,0);
  a.equal(inner.scrollTop,200);a.equal(h.m.clicks,1);a.equal(scroll.sidebarCalls.length,0);
});

for(const tag of ['BODY','HTML'])test('v0.6.14: follows the document scrolling element '+tag,async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout({outsideMain:true}),root=tag==='BODY'?h.document.body:h.document.createElement('html');
  scroll.main.parentElement=h.document.body;
  if(tag==='HTML')h.document.body.parentElement=root;
  Object.assign(root,{computedStyle:{overflowY:'visible'},scrollHeight:600,clientHeight:600,scrollTop:0,
    scrollTo(options){this.scrollTop=Math.max(0,Math.min(options.top,this.scrollHeight-this.clientHeight));}});
  h.document.scrollingElement=root;
  await firstToolbarSend(h);
  h.m.now=130000;root.scrollHeight=1800;h.mutate();await h.advance(130400);
  a.equal(root.scrollHeight-root.clientHeight-root.scrollTop,0);
  a.equal(h.m.clicks,1);a.equal(scroll.sidebarCalls.length,0);
});

test('v0.6.14: removing the prior toolbar group during streaming retains only presentation following',async()=>{
  const h=await browser('toolbar',5),scroll=h.enableScrollLayout();
  scroll.scroller.scrollHeight=800;await firstToolbarSend(h);
  a.equal(scroll.scroller.scrollTop,200);
  h.m.now=130000;
  const group=h.toolbarRows[0][0].parentElement;
  for(const button of h.toolbarRows[0])button.isConnected=false;
  group.isConnected=false;group.parentElement=null;
  scroll.scroller.scrollHeight=1800;h.mutate();await h.advance(130400);
  a.equal(scroll.scroller.scrollHeight-scroll.scroller.clientHeight-scroll.scroller.scrollTop,0);
  await h.advance(360000);
  const state=await h.get();a.equal(h.m.clicks,1);a.equal(state.sentCount,1);a.equal(state.uncertain,false);
  a.equal(scroll.sidebarCalls.length,0);a.equal(h.local.nex040History.keys.length,1);
});

function focusNode(h,scroll,tag='div',attrs={}){
  const node=h.document.createElement(tag);node.parentElement=scroll.contentRoot;
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  return node;
}
async function twoSendsAndFinishedReply(h){
  a.equal((await h.arm()).ok,true);
  await h.advance(120000);a.equal(h.m.clicks,1);
  h.m.now=130000;h.finish();await h.advance(240000);a.equal(h.m.clicks,2);
  h.m.now=250000;h.finish();
}

test('v0.6.15: dialog and tab return to a passive conversation surface resume third and fourth sends',async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout();
  await twoSendsAndFinishedReply(h);
  h.dialog(true);await h.advance(360000);a.equal(h.m.clicks,2);
  h.visibility(false);h.dialog(false);h.document.activeElement=scroll.main;
  scroll.main.setAttribute('tabindex','-1');
  await h.advance(370000);a.equal(h.m.clicks,2);
  h.visibility(true);await h.advance(385000);a.equal(h.m.clicks,3);
  h.m.now=400000;h.finish();await h.advance(520000);a.equal(h.m.clicks,4);
  a.equal((await h.get()).uncertain,false);a.equal(h.local.nex040History.keys.length,4);
});

for(const mode of ['toolbar','native'])for(const native of [false,true])test('v0.6.15: '+mode+' witnessed document opener recovers after '+(native?'native':'ARIA')+' dialog closes',async()=>{
  const h=await browser(mode),scroll=h.enableScrollLayout();
  const opener=focusNode(h,scroll,'button',{'aria-label':'a private filename that must not leave the page'});
  await twoSendsAndFinishedReply(h);await h.humanClick(opener);
  h.dialog(true,'',native);await h.advance(360000);a.equal(h.m.clicks,2,'an open preview cannot send');
  h.m.now=370000;h.dialog(false,'',native);h.document.activeElement=opener;
  h.events.focusin?.({type:'focusin',isTrusted:true,target:opener});
  await h.advance(385000);a.equal(h.m.clicks,3,'returned opener focus is not an unfinished edit');
  h.m.now=400000;h.finish();await h.advance(520000);a.equal(h.m.clicks,4);
  a.equal((await h.get()).uncertain,false);
});

test('v0.6.15: witnessed document opener survives a hidden tab without sending there',async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout(),opener=focusNode(h,scroll,'button');
  await twoSendsAndFinishedReply(h);await h.humanClick(opener);h.visibility(false);
  await h.advance(370000);a.equal(h.m.clicks,2);
  h.visibility(true);await h.advance(385000);a.equal(h.m.clicks,3);
});

for(const href of ['/library?file_id=libfile_fixture','/space/page_aabbcc','/api/library/files/libfile_fixture/download'])
test('v0.6.15: a known saved document link does not indefinitely hold an overdue continuation '+href.split('?')[0],async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout(),link=focusNode(h,scroll,'a',{href});
  await twoSendsAndFinishedReply(h);h.document.activeElement=link;
  await h.advance(375000);a.equal(h.m.clicks,3);a.equal((await h.get()).sentCount,3);
});

for(const [name,configure] of [
  ['unwitnessed button',(h,s)=>focusNode(h,s,'button')],
  ['unknown link',(h,s)=>focusNode(h,s,'a',{href:'https://example.test/unrelated'})],
  ['nested editable',(h,s)=>{const parent=focusNode(h,s,'div',{contenteditable:'true'}),node=focusNode(h,s);node.parentElement=parent;return node;}],
  ['menu',(h,s)=>{const parent=focusNode(h,s,'div',{role:'menu'}),node=focusNode(h,s);node.parentElement=parent;return node;}],
  ['native popover',(h,s)=>{const parent=focusNode(h,s,'div',{popover:'auto'}),node=focusNode(h,s);node.parentElement=parent;return node;}],
  ['expanded control',(h,s)=>focusNode(h,s,'div',{'aria-expanded':'true'})],
  ['unknown widget role',(h,s)=>focusNode(h,s,'div',{role:'unknown-widget'})],
  ['application ancestor',(h,s)=>{const parent=focusNode(h,s,'div',{role:'application'}),node=focusNode(h,s);node.parentElement=parent;return node;}],
  ['shadow widget',(h,s)=>Object.assign(focusNode(h,s),{shadowRoot:{activeElement:{tagName:'INPUT'}}})],
  ['foreign form',(h,s)=>{const parent=focusNode(h,s,'form'),node=focusNode(h,s);node.parentElement=parent;return node;}],
  ['sidebar',(h,s)=>{const node=focusNode(h,s);node.parentElement=s.sidebar;return node;}],
  ['disconnected input',(h,s)=>Object.assign(focusNode(h,s,'input'),{isConnected:false})]
])test('v0.6.15: passive focus recovery protects '+name,async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout();await twoSendsAndFinishedReply(h);
  h.document.activeElement=configure(h,scroll);await h.advance(500000);
  const state=await h.get();a.equal(h.m.clicks,2);a.equal(state.t.kind,'control-focus');
  a.equal(state.uncertain,false);a.equal(h.local.nex040History.keys.length,2);
});

test('v0.6.15: focusout wakes an overdue continuation after activeElement settles to body',async()=>{
  const h=await browser('toolbar');await twoSendsAndFinishedReply(h);
  h.document.activeElement=h.foreignControl;await h.advance(360000);a.equal(h.m.clicks,2);
  h.m.now=370000;h.events.focusout?.({type:'focusout',isTrusted:true,target:h.foreignControl});
  h.document.activeElement=h.document.body;
  await h.advance(385000);a.equal(h.m.clicks,3,'focusout-only must not wait another two minutes');
});

for(const changed of ['Stop','another interaction','opener replacement','editor replacement','route change','expanded opener'])
test('v0.6.15: a witnessed opener cannot transfer recovery after '+changed,async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout(),opener=focusNode(h,scroll,'button');
  await twoSendsAndFinishedReply(h);await h.humanClick(opener);h.dialog(true);await h.advance(360000);
  h.m.now=370000;h.dialog(false);h.document.activeElement=opener;
  if(changed==='Stop')await h.stop();
  if(changed==='another interaction'){
    await h.humanClick(h.foreignControl);h.document.activeElement=opener;
  }
  if(changed==='opener replacement'){
    opener.isConnected=false;h.document.activeElement=focusNode(h,scroll,'button');
  }
  if(changed==='editor replacement')h.remountComposer();
  if(changed==='route change')h.tabUpdate({url:'https://chatgpt.com/c/another-conversation'});
  if(changed==='expanded opener')opener.setAttribute('aria-expanded','true');
  h.events.focusin?.({type:'focusin',isTrusted:true,target:h.document.activeElement});
  await h.advance(520000);a.equal(h.m.clicks,2);a.equal(h.local.nex040History.keys.length,2);
});

test('v0.6.15: returned document focus cannot overwrite a draft inserted by a focus handler',async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout(),opener=focusNode(h,scroll,'button');
  await twoSendsAndFinishedReply(h);await h.humanClick(opener);h.dialog(true);await h.advance(360000);
  h.m.now=370000;h.m.onFocus=()=>{h.editor.value='My words must survive';};h.dialog(false);
  h.events.focusin?.({type:'focusin',isTrusted:true,target:opener});await h.advance(385000);
  a.equal(h.m.clicks,2);a.equal(h.editor.value,'My words must survive');
});

test('v0.6.15: Stop cancels the deferred focusout observation',async()=>{
  const h=await browser('toolbar');await twoSendsAndFinishedReply(h);
  h.document.activeElement=h.foreignControl;await h.advance(360000);
  h.m.now=370000;h.events.focusout?.({type:'focusout',isTrusted:true,target:h.foreignControl});
  h.document.activeElement=h.document.body;await h.stop();await h.advance(520000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).t,null);
});

test('v0.6.15: focus diagnostics return only bounded control categories',async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout();
  const node=focusNode(h,scroll,'button',{'aria-label':'private filename','role':'secret-role','data-secret':'private value'});
  h.document.activeElement=node;
  const result=await h.contentRequest({type:'inspect',path:'/c/automatic-test'});
  a.deepEqual(JSON.parse(JSON.stringify(result.focusSummary)),{kind:'other',tag:'BUTTON',role:'other',scope:'conversation'});
  a.ok(!JSON.stringify(result).includes('private'));a.ok(!JSON.stringify(result).includes('secret-role'));
});

for(const mode of ['toolbar','native'])test('v0.6.15: '+mode+' native preview closing by open-attribute change wakes the due continuation',async()=>{
  const h=await browser(mode),scroll=h.enableScrollLayout(),opener=focusNode(h,scroll,'button');
  await twoSendsAndFinishedReply(h);await h.humanClick(opener);
  h.dialog(true,'',true);await h.advance(360000);a.equal(h.m.clicks,2);
  h.m.now=370000;h.dialog(false,'',true,false);h.document.activeElement=opener;
  // No child mutation or focusin event: the existing dialog only lost open.
  h.mutateAttribute('open');await h.advance(385000);a.equal(h.m.clicks,3);
});

test('v0.6.15: an expanded recognized reply action remains an active control hold',async()=>{
  const h=await browser('toolbar');await twoSendsAndFinishedReply(h);
  const more=h.toolbarRows.at(-1).at(-1);more.setAttribute('aria-expanded','true');h.document.activeElement=more;
  await h.advance(375000);a.equal(h.m.clicks,2);a.equal((await h.get()).t.kind,'control-focus');
  h.m.now=380000;more.setAttribute('aria-expanded','false');h.mutateAttribute('aria-expanded');
  await h.advance(395000);a.equal(h.m.clicks,3);
});

test('v0.6.15: an actual preview inside an assistant article blocks until closed',async()=>{
  const h=await browser('toolbar'),scroll=h.enableScrollLayout(),article=focusNode(h,scroll,'article');
  article.setAttribute('data-message-author-role','assistant');h.modalDialog.parentElement=article;
  await twoSendsAndFinishedReply(h);h.dialog(true);await h.advance(375000);
  a.equal(h.m.clicks,2);a.equal((await h.get()).t.kind,'dialog');
  h.m.now=380000;h.dialog(false);await h.advance(395000);a.equal(h.m.clicks,3);
});

// Alert-container regressions: fixtures expose real child/text-node boundaries
// while executing the unchanged background protocol and actual content script.
function alertChildren(h,children,attrs={role:'alert'}){
  const root=h.element('DIV',attrs);root.childNodes=children;
  for(const node of children)node.parentElement=root;
  Object.defineProperty(root,'textContent',{get(){throw Error('Aggregate alert text must not be read');}});
  return root;
}
function privateAlertChild(h,tag='ARTICLE',attrs={'data-message-author-role':'assistant'}){
  const node=h.element(tag,attrs);
  Object.defineProperty(node,'textContent',{get(){throw Error('Private message or draft text read');}});
  Object.defineProperty(node,'childNodes',{get(){throw Error('Private subtree traversed');}});
  return node;
}
for(const mode of ['native','toolbar']){
  test('alert boundary: '+mode+' message-only wrapper permits two sends without reading the transcript',async()=>{
    const h=await browser(mode);h.m.alertNodes=[alertChildren(h,[privateAlertChild(h)])];
    a.equal((await h.arm()).ok,true);await h.at(120000);a.equal(h.m.clicks,1);
    h.finish();await h.at(240000);a.equal(h.m.clicks,2);a.equal((await h.get()).sentCount,2);
    a.equal((await h.get()).uncertain,false);
  });
  test('alert boundary: '+mode+' current rich-text draft is preserved without becoming a length warning',async()=>{
    const h=await browser(mode),phrase='Private draft: this conversation is too long';
    const rich=h.element('DIV',{contenteditable:'true'}),form=h.editor.parentElement;
    Object.assign(h.editor,{tagName:'DIV',isContentEditable:true,textContent:phrase,attrs:rich.attrs,
      matches:rich.matches,getAttribute:rich.getAttribute});
    Object.defineProperty(h.editor,'childNodes',{get(){throw Error('Draft subtree traversed for alerts');}});
    form.childNodes=[h.editor];h.m.alertNodes=[alertChildren(h,[form])];
    const result=await h.arm();a.equal(result.ok,false);a.equal(result.reason,'draft-present');
    a.equal(h.editor.textContent,phrase);a.equal(h.m.clicks,0);
  });
  test('alert boundary: '+mode+' mixed message wrapper retains genuine length warning',async()=>{
    const h=await browser(mode),warning=h.element('SPAN');
    warning.childNodes=[h.textNode('This conversation is too long',warning)];
    h.m.alertNodes=[alertChildren(h,[privateAlertChild(h),warning])];
    const result=await h.arm();a.equal(result.ok,false);a.equal(result.reason,'length');a.equal(h.m.clicks,0);
  });
  test('alert boundary: '+mode+' genuine warning inside composer remains a length warning',async()=>{
    const h=await browser(mode),warning=h.alertNode('This conversation is too long');
    warning.parentElement=h.editor.parentElement;h.m.alertNodes=[warning];
    const result=await h.arm();a.equal(result.ok,false);a.equal(result.reason,'length');a.equal(h.m.clicks,0);
  });
  test('alert boundary: '+mode+' independent warning survives a private-only wrapper',async()=>{
    const h=await browser(mode);
    h.m.alertNodes=[alertChildren(h,[privateAlertChild(h)]),h.alertNode('Usage limit reached')];
    const result=await h.arm();a.equal(result.ok,false);a.equal(result.reason,'limit');a.equal(h.m.clicks,0);
  });
}
for(const [name,attrs,style] of [
  ['hidden',{hidden:''},{}],['aria-hidden',{'aria-hidden':'true'},{}],['inert',{inert:''},{}],
  ['display none',{}, {display:'none'}],['content visibility hidden',{}, {contentVisibility:'hidden'}]
])test('alert boundary: '+name+' subtree is pruned before text access',async()=>{
  const h=await browser('toolbar'),hidden=privateAlertChild(h,'DIV',attrs);hidden.computedStyle=style;
  h.m.alertNodes=[alertChildren(h,[hidden])];a.equal((await h.arm()).ok,true);
  await h.at(120000);a.equal(h.m.clicks,1);a.equal((await h.get()).uncertain,false);
});
test('alert boundary: visibility-hidden own text is ignored but visible child warning survives',async()=>{
  const h=await browser(),wrapper=h.element('DIV'),child=h.element('SPAN');
  wrapper.computedStyle={visibility:'hidden'};child.computedStyle={visibility:'visible'};
  child.parentElement=wrapper;child.childNodes=[h.textNode('This conversation is too long',child)];
  wrapper.childNodes=[h.textNode('Usage limit reached',wrapper),child];
  h.m.alertNodes=[alertChildren(h,[wrapper])];
  const result=await h.arm();a.equal(result.reason,'length');a.equal(h.m.clicks,0);
});
test('alert boundary: display-contents wrapper retains rendered warning text',async()=>{
  const h=await browser(),wrapper=h.element('SPAN');wrapper.computedStyle={display:'contents'};
  wrapper.getClientRects=()=>[];wrapper.childNodes=[h.textNode('This conversation is too long',wrapper)];
  h.m.alertNodes=[alertChildren(h,[wrapper])];a.equal((await h.arm()).reason,'length');
});
for(const [name,build] of [
  ['text limit',h=>h.alertNode(' '.repeat(513))],
  ['node limit',h=>alertChildren(h,Array.from({length:257},()=>h.element('SPAN')))],
  ['unknown node',h=>alertChildren(h,[{nodeType:11}])],
  ['unreadable text',h=>{const node=h.alertNode('');Object.defineProperty(node.childNodes[0],'nodeValue',{get(){throw Error('Text unavailable');}});return node;}],
  ['shadow content',h=>{const node=h.alertNode('');node.shadowRoot={};return node;}]
])test('alert boundary: '+name+' blocks without inventing a conversation-length diagnosis',async()=>{
  const h=await browser();h.m.alertNodes=[build(h)];
  const result=await h.arm();a.equal(result.ok,false);a.equal(result.reason,'inspection-error');a.equal(h.m.clicks,0);
});
test('alert boundary: too many alerts block without sending',async()=>{
  const h=await browser();h.m.alertNodes=Array.from({length:33},()=>h.alertNode(''));
  const result=await h.arm();a.equal(result.ok,false);a.equal(result.reason,'inspection-error');a.equal(h.m.clicks,0);
});
test('alert boundary: genuine length pause remains after warning disappears and needs explicit rearm',async()=>{
  const h=await browser();a.equal((await h.arm()).ok,true);await h.at(120000);h.finish();await h.at(240000);
  h.m.warning='This conversation is too long';h.finish();await h.at(360000);
  const paused=await h.get();a.equal(paused.t.kind,'length');a.equal(paused.t.paused,true);a.equal(paused.sentCount,2);
  h.m.warning='';h.finish();await h.at(480000);a.equal((await h.get()).t.paused,true);a.equal(h.m.clicks,2);
  a.equal((await h.arm()).ok,true);await h.at(600000);a.equal(h.m.clicks,3);
});
test('alert boundary: clearing irrelevant wrapper does not undo explicit Stop',async()=>{
  const h=await browser('toolbar');h.m.alertNodes=[alertChildren(h,[privateAlertChild(h)])];
  a.equal((await h.arm()).ok,true);await h.stop();h.m.alertNodes=[];h.mutate();await h.at(600000);
  a.equal((await h.get()).t,null);a.equal(h.m.clicks,0);
});

for(const attrs of [{'data-turn-id':'assistant-turn-001'},{'data-turn':'assistant'},{'data-turn':'user','data-turn-id':'user-turn-001'}])
test('alert boundary: recognized section turn '+JSON.stringify(attrs)+' is pruned before text access',async()=>{
  const h=await browser('toolbar');h.m.alertNodes=[alertChildren(h,[privateAlertChild(h,'SECTION',attrs)])];
  a.equal((await h.arm()).ok,true);await h.at(120000);a.equal(h.m.clicks,1);a.equal((await h.get()).uncertain,false);
});

test('alert boundary: many message-owned alerts do not consume the interface alert limit',async()=>{
  const h=await browser('toolbar');h.m.alertNodes=Array.from({length:40},()=>{
    const alert=h.alertNode('This conversation is too long');alert.parentElement=privateAlertChild(h);return alert;
  });
  a.equal((await h.arm()).ok,true);await h.at(120000);a.equal(h.m.clicks,1);
});
test('alert boundary: many hidden alerts do not consume the interface alert limit',async()=>{
  const h=await browser('toolbar');h.m.alertNodes=Array.from({length:40},()=>h.alertNode('This conversation is too long',{role:'alert',hidden:''}));
  a.equal((await h.arm()).ok,true);await h.at(120000);a.equal(h.m.clicks,1);
});

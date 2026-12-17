const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {webcrypto,createHash}=require('node:crypto');
const C=require('../core.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

// Run the actual background and content scripts together. Only browser UI and
// transport are simulated; no NEX source or live chat is accessed by these tests.
async function browser(mode='native'){
  const m={now:0,mode,busy:false,done:true,reply:'assistant-000',hidden:false,focus:true,
    clicks:0,blockedSend:false,noReceipt:false,attachment:false,dual:false,warning:'',role:'assistant'};
  const route='/c/automatic-test',url='https://chatgpt.com'+route;
  const location={href:url},events={},observers=new Set(),timers=new Map(),local={},session={};
  let sequence=0,backgroundListener,contentListener;
  const base={isConnected:true,getClientRects:()=>[1],closest:()=>null,getAttribute:()=>null,
    matches:()=>false,querySelectorAll:()=>[],querySelector:()=>null};
  class TextArea{set value(v){this.v=v;}get value(){return this.v||'';}}
  const editor=Object.assign(new TextArea(),base,{tagName:'TEXTAREA',
    matches:q=>q.startsWith('textarea'),closest:q=>q==='form'||q.startsWith('form,')?form:null,
    getBoundingClientRect:()=>({left:500,right:1200,top:800,bottom:900}),
    focus(){document.activeElement=editor;},dispatchEvent(e){m.onInput?.(e);return true;},contains:()=>false});
  const send={...base,click(){
    m.clicks++;
    if(m.throwSend)throw Error('UI send failed');
    if(m.noReceipt)return;
    editor.value='';editor.textContent='';m.busy=true;m.done=false;
    if(m.receiptWarning)m.warning='Usage limit reached';
    if(m.detachedReceipt)editor.isConnected=false;
    if(m.ambiguousReceipt)m.dual=true;
    mutate();
  }};
  const form={...base,contains:x=>x===send,querySelectorAll:q=>{
    if(q.includes('attachment'))return m.attachment?[base]:[];
    if(q.startsWith('button[data-testid="send-button"]'))return (editor.tagName==='TEXTAREA'?editor.value:editor.textContent)&&!m.busy&&!m.blockedSend?(m.multipleSend?[send,{...send}]:[send]):[];
    return [];
  }};
  const turn={...base,getAttribute:k=>k==='data-message-id'?m.reply:k==='data-message-author-role'?m.role:null,
    querySelector:q=>q.includes('copy-turn')&&m.done?base:null};
  Object.defineProperty(turn,'textContent',{get(){throw Error('Transcript must not be read');}});
  const icons=[],pairs=[];
  function addPair(){const b={...base};b.parentElement={querySelectorAll:()=>[b]};pairs.push(b);return b;}
  function addRow(y){
    const nodes=['copy','up','down','share','more'].map((shape,i)=>({...base,
      compareDocumentPosition:other=>icons.indexOf(other)>icons.indexOf(nodes[i])?4:2,
      getBoundingClientRect:()=>({left:500+i*32,right:532+i*32,width:32,height:32,top:y-16,bottom:y+16}),
      querySelector:q=>q==='svg'?{querySelectorAll:()=>[{getAttribute:k=>k==='href'?'#'+shape:null}]}:null
    }));icons.push(...nodes);return nodes;
  }
  if(mode==='local')addPair();
  if(mode==='toolbar')addRow(400);
  const document={body:{},documentElement:{},activeElement:null,addEventListener:(name,fn)=>events[name]=fn,
    get visibilityState(){return m.hidden?'hidden':'visible';},hasFocus:()=>m.focus,
    querySelectorAll:q=>{
      if(q==='button,[role="button"]')return icons;
      if(q.startsWith('button[data-testid="good-response'))return pairs;
      if(q.startsWith('main '))return m.mode==='native'?[turn]:[];
      if(q.startsWith('#prompt-textarea')||q.startsWith('textarea'))return m.dual?[editor,{...editor}]:[editor];
      if(q.startsWith('button[data-testid="stop-button"]'))return m.busy?[base]:[];
      if(q.startsWith('[role="alert"]'))return m.warning?[{...base,textContent:m.warning}]:[];
      return [];
    }};
  editor.ownerDocument=document;
  document.createRange=()=>({selectNodeContents(){},collapse(){}});
  document.execCommand=(command,_unused,data)=>{
    a.equal(command,'insertText');
    events.beforeinput?.({type:'beforeinput',isTrusted:true,target:editor,inputType:'insertText',data});
    if(m.otherInputDuringInsert)events.keydown?.({type:'keydown',key:'a',isTrusted:true,target:editor});
    editor.textContent=data;return true;
  };
  const mutate=()=>{for(const ob of [...observers])if(ob.active)ob.fn();};
  class Observer{constructor(fn){this.fn=fn;}observe(){this.active=true;observers.add(this);}disconnect(){this.active=false;observers.delete(this);}}
  const setTimer=(fn,delay)=>{const id=++sequence;timers.set(id,{fn,due:m.now+delay});return id;};
  const clearTimer=id=>timers.delete(id);
  const area=obj=>({get:async key=>structuredClone({[key]:obj[key]}),set:async value=>Object.assign(obj,structuredClone(value))});
  const tab={id:7,active:true,status:'complete',url};
  const ui={id:'extension',url:'chrome-extension://extension/popup.html'};
  const bgChrome={storage:{local:area(local),session:area(session)},
    runtime:{id:'extension',getURL:p=>'chrome-extension://extension/'+p,onMessage:{addListener:fn=>backgroundListener=fn}},
    action:{async setBadgeText(){},async setBadgeBackgroundColor(){}},notifications:{async create(){}},
    tabs:{get:async()=>({...tab,url:location.href}),sendMessage:async(id,message)=>contentCall(message),
      onUpdated:{addListener(){}},onRemoved:{addListener(){}}}};
  const bg=vm.createContext({chrome:bgChrome,URL,Date:class extends Date{static now(){return m.now;}},crypto:webcrypto});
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
  const content=vm.createContext({document,location,chrome:contentChrome,URL,crypto,TextEncoder,
    Date:{now:()=>m.now},MutationObserver:Observer,HTMLTextAreaElement:TextArea,
    InputEvent:class{constructor(type){this.type=type;}},getComputedStyle:()=>({}),
    window:{addEventListener(){},innerHeight:1000,getSelection:()=>({removeAllRanges(){},addRange(){}})},setTimeout:setTimer,clearTimeout:clearTimer});
  for(const file of ['core.js','content.js'])vm.runInContext(read(file),content);
  const settle=async()=>{await new Promise(setImmediate);await new Promise(setImmediate);};
  const at=async time=>{
    m.now=time;
    for(const [id,t] of [...timers])if(t.due<=time){timers.delete(id);t.fn();}
    await settle();
  };
  const arm=async(autoSend=true)=>bgCall({type:'arm',tabId:7,path:route,cfg:{autoSend}});
  const finish=()=>{m.busy=false;m.done=true;m.reply='assistant-'+(++sequence);if(mode==='local')addPair();if(mode==='toolbar')addRow(450+sequence);mutate();};
  return {m,editor,location,tab,events,at,arm,finish,settle,mutate,local,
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

for(const [name,change] of [
  ['edited prompt',h=>h.editor.value='Keep my edit'],['attachment',h=>h.m.attachment=true],
  ['lost focus',h=>h.m.focus=false],['hidden tab',h=>h.m.hidden=true],
  ['second composer',h=>h.m.dual=true],['new generation',h=>h.m.busy=true],
  ['warning',h=>h.m.warning='Something went wrong'],['different route',h=>h.location.href+='x'],
  ['Stop',h=>h.events.keydown({type:'keydown',key:'Escape',isTrusted:true})]
])test(name+' after durable authorization still prevents the click',async()=>{
  const h=await browser();await h.arm();h.m.afterAuthorization=()=>change(h);
  await h.at(120000);a.equal(h.m.clicks,0);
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

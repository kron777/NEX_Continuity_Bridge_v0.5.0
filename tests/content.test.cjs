const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../core.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
async function tab(){
  let watch,timer,sent=[],sp={},events={},ch='first000',arm='armed',doc,hidden=false,busy=false,done=true,role='assistant';
  const current={href:'https://chatgpt.com/c/example'},route='/c/example';
  const base={nodeType:1,childNodes:[],getClientRects:()=>[1],closest:()=>null,getAttribute:()=>null,matches:()=>false,querySelectorAll:()=>[],querySelector:()=>null,
    contains(node){for(let current=node;current;current=current.parentElement)if(current===this)return true;return false;}};
  const form={...base,querySelectorAll:q=>q.includes('attachment')&&sp.file?[base]:[]};
  class TextArea{set value(v){this.v=v;}get value(){return this.v||'';}}
  const editor=Object.assign(new TextArea(),base,{tagName:'TEXTAREA',matches:q=>q.startsWith('textarea'),closest:q=>q==='form'?form:null,
    dispatchEvent:e=>{sp[e.type]?.();return !sp.cancel;},focus(){sp.focus?.();}});
  const turn={...base,isConnected:true,getAttribute:k=>k==='data-message-id'?ch:role,
    querySelector:q=>q.includes('copy-turn')&&done?base:null};
  Object.defineProperty(turn,'textContent',{get(){throw Error('Message body read');}});
  const document={body:{appendChild(el){sp.hint=el.textContent;}},createElement(){return {style:{},setAttribute(){},remove(){}};},addEventListener:(k,fn)=>events[k]=fn,get visibilityState(){return hidden?'hidden':'visible';},hasFocus:()=>true,
    querySelectorAll:q=>q==='button,[role="button"]'?sp.icons||[]:q.startsWith('button[data-testid="good-response')?sp.pairs||[]:q.startsWith('article[data-turn-id]')&&sp.container?[sp.container]:
    q.startsWith('#prompt-textarea')&&sp.unmarked?[]:q.startsWith('main ')?(sp.blank?[]:[turn]):q.startsWith('#prompt-textarea')||q.startsWith('textarea')?(sp.hideInput?[]:sp.dual?[editor,{...editor}]:[editor]):
    q.startsWith('button[data-testid="stop-button"]')&&busy?[base]:
    q.startsWith('[role="alert"]')&&sp.warning?[warningNode()]:[]};
  const warningNode=()=>{const node={...base,textContent:sp.warning};node.childNodes=[{nodeType:3,nodeValue:sp.warning,parentElement:node}];return node;};
  editor.ownerDocument=document;editor.isConnected=true;editor.parentElement=form;
  editor.getBoundingClientRect=()=>({bottom:sp.top?120:840});
  editor.getAttribute=k=>sp.attrs?.[k]||null;
  document.createRange=()=>({selectNodeContents(){},collapse(){}});
  document.execCommand=(op,ui,data)=>{a.equal(op,'insertText');editor.textContent=data;return true;};
  const chrome={runtime:{id:'ext',onMessage:{addListener:f=>watch=f},sendMessage:async m=>{
    sent.push(m);if(m.type==='sample'&&m.kind==='ready'&&m.done&&sp.issue){
      sp.issue();
      return {armed:true,fill:{arm,path:route,prompt:C.prompt(),key:m.key,token:'one'}};
    }return {armed:true};
  }}};
  const win=vm.createContext({Date:{now:()=>sp.now||100},MutationObserver:class{constructor(f){sp.observe=f;}observe(){}disconnect(){}},document,window:{getSelection:()=>({removeAllRanges(){},addRange(){}}),innerHeight:900,addEventListener(){}},chrome,URL,crypto,TextEncoder,location:current,
   getComputedStyle:()=>({}),HTMLTextAreaElement:TextArea,InputEvent:class{constructor(type){this.type=type;}},
   setTimeout:(fn,n)=>{if(n===120000){timer=fn;return n;}a.ok([30000,4500].includes(n));return n;},clearTimeout:n=>{if(n===120000)timer=null;}});
  for(const f of ['core.js','content.js'])vm.runInContext(read(f),win);
  const call=m=>new Promise(resolve=>watch({arm,path:route,...m},{id:'ext'},resolve));
  const b=await call({type:'baseline'});doc=b.doc;a.ok(b.ok);a.match(b.key,/^[a-f0-9]{64}$/);
  a.ok((await call({type:'watch',doc})).ok);ch='second000';
  return {sent,sp,editor,current,events,turn,base,tick:()=>timer(),busy:()=>busy=true,idle:()=>busy=false,hide:()=>hidden=true,
   incomplete:()=>done=false,user:()=>role='user',newID:()=>ch='third000',call};
}
for(const [name,change,expected] of [
 ['generation',h=>h.busy(),'running'],['existing typed content',h=>h.editor.value='abc','draft'],
 ['whitespace',h=>h.editor.value=' ','draft'],['IME',h=>h.events.compositionstart(),'draft'],
 ['attachment',h=>h.sp.file=true,'draft'],['hidden',h=>h.hide(),'hidden'],
 ['limit',h=>h.sp.warning='Usage limit reached','limit'],['length',h=>h.sp.warning='This conversation is too long','length'],
 ['unclassified warning',h=>h.sp.warning='Please verify','error'],['wrong route',h=>h.current.href+='x','changed'],
 ['stopped',h=>h.events.keydown({isTrusted:true,type:'keydown',key:'Escape'}),'stopped']
])test(name+' blocks draft',async()=>{const h=await tab();change(h);if(expected!=='stopped')await h.tick();a.equal(h.sent[0].kind,expected);a.ok(!h.sent[0].key);});
for(const [name,change] of [['unfinished',h=>h.incomplete()],['user turn',h=>h.user()]])test(name+' has no key',async()=>{
 const h=await tab();change(h);await h.tick();a.equal(h.sent[0].key,null);
});
test('one compact JSON draft, no message content transmitted',async()=>{
 const h=await tab();h.sp.issue=()=>{};await h.tick();a.equal(h.sent[1].status,'filled');a.equal(h.editor.value,C.prompt());a.ok(!JSON.stringify(h.sent).includes('second000'));
});
for(const [label,change] of [
 ['different turn',h=>h.newID()],['focus handler',h=>h.sp.focus=()=>h.editor.value='human'],
 ['input cancellation',h=>h.sp.cancel=true],['user typing',h=>h.editor.value='human'],
 ['attachment',h=>h.sp.file=true],['new generation',h=>h.busy()],['hidden',h=>h.hide()],
 ['warning',h=>h.sp.warning='Usage limit reached'],['changed route',h=>h.current.href+='x']
])test('final check protects against '+label,async()=>{
 const h=await tab();h.sp.issue=()=>change(h);await h.tick();a.equal(h.sent[1].status,'blocked');a.equal(h.editor.value,['focus handler','user typing'].includes(label)?'human':'');
});
test('blank thread permits observation only',async()=>{
 const h=await tab();h.sp.blank=true;a.equal((await h.call({type:'baseline'})).waiting,true);
 h.sp.blank=false;a.ok((await h.call({type:'baseline'})).ok);
});
test('two inputs and blank main panel report multiple inputs first',async()=>{
 const h=await tab();h.sp.blank=true;h.sp.dual=true;
 a.equal((await h.call({type:'baseline'})).reason,'editor-ambiguous');
 h.sp.dual=false;a.equal((await h.call({type:'baseline'})).waiting,true);
});
test('second panel after arming prevents preparation',async()=>{
 const h=await tab();h.sp.dual=true;await h.tick();a.equal(h.sent[0].kind,'multiple');a.equal(h.editor.value,'');
});
test('missing input reports a specific reason',async()=>{
 const h=await tab();h.sp.hideInput=true;a.equal((await h.call({type:'baseline'})).reason,'editor-missing');
});
test('service warning does not get a loading retry',async()=>{
 const h=await tab();h.sp.warning='Usage limit reached';a.equal((await h.call({type:'baseline'})).reason,'limit');
});
test('stable turn container works when inner message ID absent',async()=>{
 const h=await tab();h.sp.container={...h.base,getAttribute:k=>({'data-turn-id':'abc-def-ghi','data-turn':'assistant'})[k],querySelector:q=>q.includes('copy-turn')?h.base:null};
 await h.tick();a.ok(C.validKey(h.sent[0].key));
});
test('empty latest turn cannot reuse previous message ID',async()=>{
 const h=await tab();h.sp.container=h.base;await h.tick();a.equal(h.sent[0].kind,'identity');a.equal(h.sent[0].key,null);
});
test('positional conversation keys cannot establish identity',async()=>{
 const h=await tab();h.sp.container={...h.base,getAttribute:k=>({'data-turn-id':'conversation-turn-123','data-turn':'assistant'})[k]};
 a.equal((await h.call({type:'baseline'})).waiting,true);
});
test('second composer arrives after authorization',async()=>{
 const h=await tab();h.sp.issue=()=>h.sp.dual=true;await h.tick();a.equal(h.sent[1].status,'blocked');a.equal(h.editor.value,'');
});
test('one visible input during generation with no turn ID attaches in waiting mode',async()=>{
 const h=await tab();h.sp.blank=true;h.busy();const r=await h.call({type:'baseline'});
 a.equal(r.key,null);a.ok(r.ok&&r.waiting);a.equal(h.editor.value,'');
});
test('two visible inputs during generation still block attachment',async()=>{
 const h=await tab();h.sp.blank=true;h.sp.dual=true;h.busy();
 a.equal((await h.call({type:'baseline'})).reason,'editor-ambiguous');
});
async function pickable(){
 const h=await tab();await h.call({type:'disarm'});h.sp.unmarked=true;
 h.pick=async(trusted=true)=>{a.ok((await h.call({type:'pick'})).ok);
  h.events.pointerdown({type:'pointerdown',button:0,isTrusted:trusted,target:h.editor,composedPath:()=>[h.editor]});};
 h.check=()=>h.call({type:'inspect'});return h;
}
for(const attr of ['placeholder','aria-label','data-placeholder','aria-placeholder','data-lexical-placeholder'])
 test('Work with ChatGPT via '+attr,async()=>{
  const h=await pickable();h.sp.attrs={[attr]:'Work with ChatGPT'};
  a.equal((await h.check()).reason,'editor-label');a.ok((await h.call({type:'baseline'})).ok);
 });
test('unknown field has no write access until user picks an eligible input',async()=>{
 const h=await pickable();a.equal((await h.check()).reason,'editor-missing');
 await h.pick();a.equal((await h.check()).reason,'editor-picked');a.ok(h.sp.hint.includes('Input selected'));
 const r=await h.call({type:'baseline'});a.ok(r.ok);a.ok((await h.call({type:'watch',doc:r.doc})).ok);
 h.newID();h.sp.issue=()=>{};await h.tick();a.equal(h.editor.value,C.prompt());
});
test('manual selection never stores or reports a draft',async()=>{
 const h=await pickable();h.editor.value='Private message';await h.pick();const r=await h.check();
 a.equal(r.reason,'draft-present');a.ok(!JSON.stringify(r).includes('Private'));a.equal(h.editor.value,'Private message');
});
test('picking is denied when armed',async()=>{const h=await tab();a.equal((await h.call({type:'pick'})).ok,false);});
test('lost selection cannot fall through to a new auto-matched field',async()=>{
 const h=await pickable();await h.pick();h.editor.isConnected=false;h.sp.unmarked=false;
 a.equal((await h.check()).reason,'editor-lost');a.equal((await h.call({type:'baseline'})).ok,false);
});
for(const [name,change] of [['top field',h=>h.sp.top=true],['search',h=>h.sp.attrs={placeholder:'Search chats'}],['two inputs',h=>h.sp.dual=true]]){
 test('reject '+name,async()=>{const h=await pickable();change(h);await h.pick();a.ok(h.sp.hint.includes('No selection'));a.notEqual((await h.check()).reason,'editor-picked');});
}
test('ignore scripted clicks',async()=>{const h=await pickable();await h.pick(false);a.equal((await h.check()).reason,'editor-missing');});
async function localTab(){
 const h=await tab();h.sp.blank=true;
 h.pair=()=>{const b={...h.base};b.parentElement={querySelectorAll:q=>[b]};return b;};
 h.sp.pairs=[h.pair()];
 const b=await h.call({type:'baseline'});a.ok(b.local&&b.key);
 a.ok((await h.call({type:'watch',doc:b.doc})).ok);
 h.send=(trusted=true)=>{h.editor.value='test';h.events.keydown({type:'keydown',key:'Enter',target:h.editor,isTrusted:trusted});h.editor.value='';};
 h.finish=()=>{h.idle();h.sp.pairs.push(h.pair());h.sp.now=120100;};
 return h;
}
test('local cycle has a repeatable key and a single draft',async()=>{
 const h=await localTab();h.send();h.busy();h.sp.observe();h.finish();h.sp.issue=()=>{};await h.tick();
 a.equal(h.editor.value,C.prompt());h.editor.value='';h.sp.issue=null;await h.tick();
 a.ok(h.sent[0].key);a.equal(h.sent[0].key,h.sent[2].key);
 a.equal(C.judge({last:0,baseline:'a'.repeat(64),cfg:C.config()},h.sent[2],{keys:[h.sent[0].key]},240000).kind,'repeat');
});
for(const mode of ['scripted','unseen','redraw','missing','multiple','hidden','warning','late','edited']){
 test('local cycle rejects '+mode,async()=>{
 const h=await localTab();h.send(mode!=='scripted');
 if(mode==='late')h.sp.now=30000;
 if(mode!=='unseen'){h.busy();h.sp.observe?.();}
 h.finish();
 if(mode==='redraw')h.sp.pairs[0]=h.pair();
 if(mode==='missing')h.sp.pairs.pop();
 if(mode==='multiple')h.sp.pairs.push(h.pair());
 if(mode==='hidden'){h.hide();h.events.visibilitychange();}
 if(mode==='warning')h.sp.warning='Something went wrong';
 if(mode==='edited')h.editor.value='private';
 await h.tick();a.ok(!h.sent[0].key);
 });
}
test('reply controls replaced after reservation block insertion',async()=>{
 const h=await localTab();h.send();h.busy();h.sp.observe();h.finish();h.sp.issue=()=>h.sp.pairs[1]=h.pair();await h.tick();
 a.equal(h.sent[1].status,'blocked');a.equal(h.editor.value,'');
});
test('an unmatched older button cannot suppress a valid pair',async()=>{
 const h=await localTab();h.sp.pairs.unshift(h.base);a.equal((await h.call({type:'inspect'})).pairs,1);
});
test('existing unpaired button gaining a partner is not a fresh reply',async()=>{
 const h=await localTab();const old={...h.base};h.sp.pairs.push(old);h.send();h.busy();h.sp.observe();h.finish();h.sp.pairs.pop();old.parentElement=h.pair().parentElement;
 await h.tick();a.equal(h.sent[0].key,null);
});
for(const scenario of ['normal','missing stop','no send','hidden']){
 test('reminder only '+scenario,async()=>{
 const h=await localTab();h.sp.pairs=[];const b=await h.call({type:'baseline'});a.ok(b.reminders);
 a.ok((await h.call({type:'watch',doc:b.doc})).ok);
 if(scenario!=='no send')h.send();
 if(scenario!=='missing stop'){h.busy();h.sp.observe?.();h.idle();}
 if(scenario==='hidden'){h.hide();h.events.visibilitychange();}
 h.sp.now=120100;await h.tick();await h.tick();
 a.equal(h.sent.filter(m=>m.kind==='reminder').length,scenario==='normal'?1:0);
 a.ok(h.sent.every(m=>!m.key));a.equal(h.editor.value,'');
 });
}
async function toolbar(){
 const h=await localTab();h.sp.pairs=[];h.sp.icons=[];
 h.editor.getBoundingClientRect=()=>({left:747,right:1516,top:903,bottom:1005});
 h.row=(y=830,shapes=['copy','up','down','share','more'])=>{
   const nodes=shapes.map((d,i)=>({...h.base,isConnected:true,
    compareDocumentPosition:other=>h.sp.icons.indexOf(other)>h.sp.icons.indexOf(nodes[i])?4:2,
    getBoundingClientRect:()=>({left:747+i*32,right:779+i*32,width:32,height:32,top:y-16,bottom:y+16}),
    querySelector:q=>q==='svg'?{querySelectorAll:()=>[{getAttribute:k=>k==='href'?'#'+d:null}]}:null
   }));
   h.sp.icons.push(...nodes);return nodes;
 };
 h.old=h.row();
 const b=await h.call({type:'baseline'});a.ok(b.rowMode&&b.local&&b.key);
 a.ok((await h.call({type:'watch',doc:b.doc})).ok);
 h.start=()=>{h.send();h.busy();h.sp.observe();};
 h.end=()=>{h.idle();h.sp.now=3000;h.sp.observe?.();h.sp.now=120100;};
 return h;
}
test('Brave layout without turn IDs or feedback labels prepares one JSON draft',async()=>{
 const h=await toolbar();a.equal((await h.call({type:'inspect'})).rows,1);
 h.start();h.row(875);h.end();h.sp.issue=()=>{};await h.tick();
 a.equal(h.sent[1].status,'filled');a.equal(h.editor.value,C.prompt());
 h.editor.value='';h.sp.issue=null;await h.tick();a.equal(h.sent[0].key,h.sent[2].key);
 a.equal(C.judge({last:0,baseline:'a'.repeat(64),cfg:C.config()},h.sent[2],{keys:[h.sent[0].key]},240000).kind,'repeat');
});
for(const scenario of ['existing','no send','missing busy','running','settling','earlier row','lost anchor','different icons','duplicate rows','draft','hidden','attachment','warning','changed route','stop','late change']){
 test('toolbar guard: '+scenario,async()=>{
 const h=await toolbar();
 if(scenario==='missing busy')h.send();else if(scenario!=='no send')h.start();
 if(scenario==='different icons')h.row(875,['other','up','down','share']);
 else if(scenario!=='existing')h.row(875);
 if(scenario==='earlier row')h.sp.icons.unshift(...h.sp.icons.splice(5));
 if(scenario==='lost anchor')h.old[0].isConnected=false;
 if(scenario==='duplicate rows')h.row(750);
 if(scenario!=='running')h.end();
 if(scenario==='settling'){h.sp.now=120100;h.busy();h.sp.observe();h.idle();h.sp.observe();}
 if(scenario==='draft')h.editor.value='keep';
 if(scenario==='hidden')h.hide();
 if(scenario==='attachment')h.sp.file=true;
 if(scenario==='warning')h.sp.warning='Something went wrong';
 if(scenario==='changed route')h.current.href+='z';
 if(scenario==='stop')h.events.keydown({type:'keydown',key:'Escape',isTrusted:true});
 if(scenario==='late change')h.sp.issue=()=>h.sp.icons.splice(5);
 if(scenario!=='stop')await h.tick();
 if(scenario==='late change')a.equal(h.sent[1].status,'blocked');else a.ok(!h.sent[0].key);
 a.equal(h.editor.value,scenario==='draft'?'keep':'');
 });
}
test('Work with ChatGPT contenteditable and trusted Enter, no IDs or labels on buttons',async()=>{
 const h=await toolbar();h.sp.unmarked=true;h.sp.attrs={'aria-label':'Work with ChatGPT'};
 Object.assign(h.editor,{tagName:'DIV',isContentEditable:true,textContent:'test'});
 h.start();h.editor.textContent='';h.row(875);h.end();h.sp.issue=()=>{};
 await h.tick();a.equal(h.sent[1].status,'filled');a.equal(h.editor.textContent,C.prompt());
});

test('visually empty rich-text line break can arm automatic toolbar detection',async()=>{
 const h=await toolbar();
 // An empty contenteditable paragraph can render a line break through innerText
 // while containing no text node. It is still an empty composer.
 Object.assign(h.editor,{tagName:'DIV',isContentEditable:true,textContent:'',innerText:'\n'});
 const check=await h.call({type:'inspect'});
 a.equal(check.inputs,1);a.equal(check.rows,1);a.equal(check.turn,false);
 a.notEqual(check.reason,'draft-present');
 const baseline=await h.call({type:'baseline',autoSend:true});
 a.equal(baseline.ok,true);a.equal(baseline.rowMode,true);a.equal(baseline.local,true);
 a.ok(C.validKey(baseline.key));
});

for(const [label,value] of [['space',' '],['newline','\n'],['tab','\t']]){
 test('real rich-text '+label+' is preserved and diagnosed as a draft',async()=>{
  const h=await toolbar();
  Object.assign(h.editor,{tagName:'DIV',isContentEditable:true,textContent:value,innerText:value});
  a.equal((await h.call({type:'inspect'})).reason,'draft-present');
  const baseline=await h.call({type:'baseline',autoSend:true});
  a.equal(baseline.ok,false);a.equal(baseline.reason,'draft-present');
  a.equal(h.editor.textContent,value);a.equal(h.sent.length,0);
 });
}

test('a textarea containing only a user newline cannot be mistaken for empty rich text',async()=>{
 const h=await toolbar();h.editor.value='\n';
 const baseline=await h.call({type:'baseline',autoSend:true});
 a.equal(baseline.ok,false);a.equal(baseline.reason,'draft-present');
 a.equal(h.editor.value,'\n');a.equal(h.sent.length,0);
});

test('recent interaction reports typing, then the same toolbar arms after the quiet period',async()=>{
 const h=await toolbar();
 h.events.pointerdown({type:'pointerdown',isTrusted:true,target:h.editor});
 const check=await h.call({type:'inspect'});
 a.equal(check.reason,'typing');a.equal(check.rows,1);
 const waiting=await h.call({type:'baseline',autoSend:true});
 a.equal(waiting.ok,false);a.equal(waiting.reason,'typing');
 h.sp.now=13000;
 const ready=await h.call({type:'baseline',autoSend:true});
 a.equal(ready.ok,true);a.equal(ready.rowMode,true);
 a.equal(h.editor.value,'');a.equal(h.sent.length,0);
});

test('an attachment with an empty composer reports a draft instead of a missing turn',async()=>{
 const h=await toolbar();h.sp.file=true;
 a.equal((await h.call({type:'inspect'})).reason,'draft-present');
 const baseline=await h.call({type:'baseline',autoSend:true});
 a.equal(baseline.ok,false);a.equal(baseline.reason,'draft-present');
 a.equal(h.editor.value,'');a.equal(h.sent.length,0);
});

test('visible generation is reported directly even with a previous completed toolbar',async()=>{
 const h=await toolbar();h.busy();
 const check=await h.call({type:'inspect'});
 a.equal(check.reason,'generation-control');a.equal(check.rows,1);
 const baseline=await h.call({type:'baseline',autoSend:true});
 a.equal(baseline.ok,true);a.equal(baseline.waiting,true);a.equal(baseline.key,null);
 a.equal(h.editor.value,'');a.equal(h.sent.length,0);
});

test('a second input still blocks arming despite an identifiable reply toolbar',async()=>{
 const h=await toolbar();h.sp.dual=true;
 const check=await h.call({type:'inspect'});
 a.equal(check.inputs,2);a.equal(check.reason,'editor-ambiguous');a.equal(check.rows,1);
 const baseline=await h.call({type:'baseline',autoSend:true});
 a.equal(baseline.ok,false);a.equal(baseline.reason,'editor-ambiguous');
 a.equal(h.editor.value,'');a.equal(h.sent.length,0);
});

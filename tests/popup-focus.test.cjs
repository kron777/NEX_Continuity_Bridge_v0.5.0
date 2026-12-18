const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../core.js');

// Exercise the actual Check input handler and its rendered feedback. Browser
// storage/transport and DOM controls are minimal fixtures; no live page is used.
async function inspect(reply){
  const elements=new Map(),messages=[];
  const get=id=>{
    if(!elements.has(id))elements.set(id,{value:'',checked:false,disabled:false,
      hidden:false,textContent:'',dataset:{},replaceChildren(){}});
    return elements.get(id);
  };
  const tab={id:7,url:'https://chatgpt.com/c/popup-focus-test',status:'complete'};
  const config=C.config({autoSend:true});
  const state={ok:true,cfg:config,t:null,uncertain:false,history:[],count:2,sentCount:2};
  const document={getElementById:get,createElement:()=>({textContent:''})};
  const chrome={
    tabs:{query:async()=>[tab],sendMessage:async(id,message)=>{
      a.equal(id,tab.id);messages.push(message);return {ok:true,version:C.VERSION,
        visible:true,focused:true,activeControl:false,inputs:1,reason:'editor-id',
        rows:1,turn:false,pairs:0,...reply};
    }},
    runtime:{sendMessage:async message=>{messages.push(message);a.equal(message.type,'get');return state;}}
  };
  const context=vm.createContext({NexBridgeCore:C,chrome,document,window:{close(){}},
    setInterval(){},setTimeout,Date,console,confirm:()=>false,navigator:{clipboard:{}}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','popup.js'),'utf8'),context);
  for(let i=0;i<12;i++)await Promise.resolve();
  await get('inspect').onclick();
  a.equal(messages.filter(message=>message.type==='inspect').length,1);
  a.ok(messages.every(message=>['get','inspect'].includes(message.type)),
    'diagnostics cannot arm, prepare, authorize or send a continuation');
  return get('feedback').textContent;
}

test('v0.6.15: Check input identifies a passive document link without hiding lost page focus',async()=>{
  const output=await inspect({focused:false,focusSummary:{kind:'document-link',tag:'A',role:'link',scope:'conversation'}});
  a.match(output,/Page focus held by another surface/);
  a.match(output,/saved document link/i);
  a.match(output,/A/);
  a.match(output,/conversation/i);
});

test('v0.6.15: Check input explains an active input using only bounded focus metadata',async()=>{
  const output=await inspect({activeControl:true,focusSummary:{kind:'other',tag:'INPUT',role:'textbox',scope:'outside',
    label:'PRIVATE LABEL',value:'PRIVATE DRAFT',href:'https://private.invalid/PRIVATE LINK'}});
  a.match(output,/Another control has focus/);
  a.match(output,/INPUT/);
  a.match(output,/textbox/);
  a.doesNotMatch(output,/PRIVATE|private\.invalid/);
});

test('v0.6.15: unknown focus metadata cannot leak arbitrary page strings',async()=>{
  const output=await inspect({focusSummary:{kind:'PRIVATE KIND',tag:'PRIVATE TAG',role:'PRIVATE ROLE',scope:'PRIVATE SCOPE'}});
  a.match(output,/Page focused/);
  a.doesNotMatch(output,/PRIVATE/);
});

test('v0.6.15: older page inspection keeps the existing focus fallback',async()=>{
  const output=await inspect({activeControl:true});
  a.match(output,/Another control has focus/);
  a.doesNotMatch(output,/Focused item/);
});

'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const C=require('../core.js');
const A='a'.repeat(64),B='b'.repeat(64),D='d'.repeat(64);
const route='/c/automatic-state',url='https://chatgpt.com'+route;

// Exercise the real background message handler and persistent stores. No live
// browser action or send is performed by this harness.
function harness(local={},session={}){
  const tab={id:7,active:true,url,status:'complete'};
  const popup={id:'extension',url:'chrome-extension://extension/popup.html'};
  const hooks={},writes=[],messages=[];
  let now=0,serial=0,arm,listener,failArea=null;
  function area(name,obj){
    return {
      get:async key=>structuredClone({[key]:obj[key]}),
      set:async value=>{
        if(failArea===name)throw Error(name+' storage unavailable');
        const copy=structuredClone(value);Object.assign(obj,copy);
        writes.push({area:name,value:copy});
      }
    };
  }
  const chrome={
    runtime:{id:'extension',getURL:file=>'chrome-extension://extension/'+file,onMessage:{addListener(fn){listener=fn;}}},
    storage:{local:area('local',local),session:area('session',session)},
    action:{async setBadgeText(){},async setBadgeBackgroundColor(){}},
    notifications:{async create(){}},
    tabs:{
      async get(){return {...tab};},
      async sendMessage(id,message){
        messages.push(message);
        if(message.type==='baseline'){
          arm=message.arm;
          if(tab.staleCode)return {ok:true,key:A,doc:'document',...(tab.staleCode==='missing'?{}:{version:tab.staleCode})};
          if(tab.waiting)return {ok:true,waiting:true,reminders:!!tab.reminders,key:null,doc:'document',version:C.VERSION};
          if(tab.invalidBaseline)return {ok:true,key:'invalid',doc:'document',version:C.VERSION};
          return {ok:true,key:A,doc:'document',version:C.VERSION};
        }
        return {ok:true};
      },
      onUpdated:{addListener(fn){hooks.updated=fn;}},
      onRemoved:{addListener(fn){hooks.removed=fn;}}
    }
  };
  const ctx=vm.createContext({
    chrome,URL,Date:class extends Date{static now(){return now;}},
    crypto:{randomUUID:()=>String(++serial)}
  });
  ctx.importScripts=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);
  ctx.importScripts('background.js');
  const call=(message,sender=popup)=>new Promise(resolve=>listener(message,sender,resolve));
  const content=(message,sender={})=>call({arm,doc:'document',path:route,...message},
    {id:'extension',tab:{id:7},frameId:0,url,...sender});
  return {
    local,session,tab,hooks,writes,messages,call,content,
    time:at=>{now=at;},fail:areaName=>{failArea=areaName;},
    arm:(cfg={autoSend:true})=>call({type:'arm',tabId:7,path:route,cfg}),
    get:()=>call({type:'get'}),
    sample:(at,key=A,extra={})=>{now=at;return content({type:'sample',kind:'ready',done:true,key,...extra});},
    authorize:token=>content({type:'authorize-send',token}),
    receipt:(token,status='sent')=>content({type:'result',token,status})
  };
}

async function reserve(h,at=120000,key=A){
  assert.equal((await h.arm()).ok,true);
  const result=await h.sample(at,key);
  assert.ok(result.fill,'a completed eligible reply should reserve one continuation');
  return result.fill;
}

test('automatic mode requires an explicit boolean and preserves legacy preferences',async()=>{
  assert.equal(C.config().autoSend,false);
  for(const value of ['true',1,null,undefined])assert.equal(C.config({autoSend:value}).autoSend,false);
  const config=C.config({autoSend:true,autoFill:false});
  assert.equal(config.autoSend,true);assert.equal(config.autoFill,true);
  const fresh=harness();assert.equal((await fresh.get()).cfg.autoSend,true);
  const legacy=harness({nex040History:{cfg:{task:'G-0',autoFill:false},keys:[],events:[],pending:null,count:5}});
  const state=await legacy.get();
  assert.equal(state.cfg.autoSend,false);assert.equal(state.cfg.autoFill,false);
  assert.equal(state.count,5);assert.equal(state.sentCount,0);
});

test('automatic continuation is bounded to existing NEX authority',()=>{
  const prompt=C.prompt({autoSend:true});
  assert.ok(prompt.length<1000);
  assert.match(prompt,/already authorised/);
  assert.match(prompt,/Gate 0 pending/);
  assert.match(prompt,/no new permission/);
  assert.match(prompt,/Do not duplicate/);
  assert.doesNotThrow(()=>JSON.parse(C.prompt({autoSend:false})));
});

for(const version of ['missing','0.6.0','0.6.1','0.6.2','0.6.3'])test('stale page code '+version+' gives refresh guidance and cannot arm',async()=>{
  const h=harness();h.tab.staleCode=version;
  const result=await h.arm();assert.equal(result.ok,false);assert.match(result.error,/Refresh this ChatGPT tab/);
  assert.equal((await h.get()).t,null);assert.deepEqual(h.local.nex040History?.keys||[],[]);
  delete h.tab.staleCode;assert.equal((await h.arm()).ok,true);
});

test('first automatic continuation waits two minutes and uses the current finished baseline once',async()=>{
  const h=harness();await h.arm();
  assert.equal((await h.sample(119999)).fill,undefined);
  const f=(await h.sample(120000)).fill;
  assert.ok(f);assert.equal(f.autoSend,true);assert.equal(f.prompt,C.prompt({autoSend:true}));
  const state=await h.get();
  assert.equal(state.t.kickoff,false);assert.equal(state.uncertain,true);
  assert.deepEqual(h.local.nex040History.keys,[A]);
});

test('a running reply postpones automatic continuation without interrupting it',async()=>{
  const h=harness();await h.arm();
  assert.equal((await h.sample(120000,null,{kind:'running',done:false})).fill,undefined);
  assert.equal((await h.get()).t.kickoff,true);
  assert.equal((await h.sample(240000,null,{kind:'running',done:false})).fill,undefined);
  assert.ok((await h.sample(360000)).fill);
});

for(const condition of ['draft','hidden','unfocused','control-focus','dialog','multiple','missing','identity','unknown','reconnecting','tracking']){
  test('automatic mode cannot reserve a continuation while '+condition,async()=>{
    const h=harness();await h.arm();
    assert.equal((await h.sample(120000,A,{kind:condition})).fill,undefined);
    assert.equal((await h.get()).sentCount,0);
    assert.deepEqual(h.local.nex040History.keys,[]);
  });
}

test('automatic arming refuses reminder-only or unidentified baselines',async()=>{
  for(const reminders of [false,true]){
    const h=harness();h.tab.waiting=true;h.tab.reminders=reminders;
    const response=await h.arm();
    assert.equal(response.ok,false);assert.match(response.error,/recognised finished reply/);
    assert.equal((await h.get()).t,null);
    assert.equal(h.messages.some(message=>message.type==='watch'),false);
  }
  const malformed=harness();malformed.tab.invalidBaseline=true;
  assert.equal((await malformed.arm()).ok,false);
  assert.equal((await malformed.get()).t,null);
});

test('two concurrent authorizations grant exactly one durable send attempt',async()=>{
  const h=harness(),f=await reserve(h);
  const permissions=await Promise.all([h.authorize(f.token),h.authorize(f.token)]);
  assert.equal(permissions.filter(result=>result.allowed===true).length,1);
  assert.equal(h.local.nex040History.pending.attempted,true);
  assert.equal((await h.get()).t.kind,'sending');
  assert.ok(h.writes.some(write=>write.area==='local'&&write.value.nex040History?.pending?.attempted===true));
});

test('wrong token and wrong content sender cannot obtain send permission',async()=>{
  const h=harness(),f=await reserve(h);
  assert.notEqual((await h.authorize('different-token')).allowed,true);
  for(const sender of [{frameId:1},{tab:{id:8}},{id:'other-extension'}]){
    assert.notEqual((await h.content({type:'authorize-send',token:f.token},sender)).allowed,true);
  }
  assert.notEqual((await h.content({type:'authorize-send',token:f.token,doc:'different-document'})).allowed,true);
  assert.equal(h.local.nex040History.pending.attempted,false);
  assert.equal((await h.authorize(f.token)).allowed,true);
});

test('a sent claim without prior authorization pauses without credit',async()=>{
  const h=harness(),f=await reserve(h);
  assert.equal((await h.receipt(f.token)).armed,false);
  const state=await h.get();
  assert.equal(state.t.kind,'send-unconfirmed');assert.equal(state.t.paused,true);
  assert.equal(state.sentCount,0);assert.equal(state.uncertain,true);
});

test('confirmed send credits once, rejects duplicate receipt, and waits for a distinct reply',async()=>{
  const h=harness(),f=await reserve(h);
  assert.equal((await h.authorize(f.token)).allowed,true);
  assert.equal((await h.receipt(f.token)).armed,true);
  assert.equal((await h.receipt(f.token)).armed,false);
  const state=await h.get();
  assert.equal(state.sentCount,1);assert.equal(state.count,1);assert.equal(state.uncertain,false);
  assert.equal((await h.sample(240000,A)).fill,undefined);
  assert.equal((await h.sample(240001,B)).fill,undefined);
  const next=(await h.sample(360000,B)).fill;
  assert.ok(next);assert.notEqual(next.token,f.token);
});

test('a delayed timer never creates a catch-up burst',async()=>{
  const h=harness(),f=await reserve(h,900000);
  await h.authorize(f.token);await h.receipt(f.token);
  assert.equal((await h.sample(900001,B)).fill,undefined);
  assert.equal((await h.sample(1019999,B)).fill,undefined);
  assert.ok((await h.sample(1020000,B)).fill);
});

test('unknown send outcome survives worker restart and blocks new work',async()=>{
  const h=harness(),f=await reserve(h);await h.authorize(f.token);
  await h.receipt(f.token,'send-unconfirmed');
  const restarted=harness(h.local);
  assert.equal((await restarted.get()).uncertain,true);
  assert.equal((await restarted.arm()).ok,false);
  assert.equal((await restarted.call({type:'resolve'})).ok,true);
  await restarted.arm();
  assert.equal((await restarted.sample(120000,A)).fill,undefined);
  assert.ok((await restarted.sample(240000,B)).fill);
  assert.equal((await restarted.get()).sentCount,0);
});

test('a blocked send does not replay the consumed reply after re-arming',async()=>{
  const h=harness(),f=await reserve(h);
  await h.receipt(f.token,'send-blocked');
  const state=await h.get();
  assert.equal(state.uncertain,false);assert.equal(state.t.paused,true);assert.equal(state.sentCount,0);
  await h.arm();
  assert.equal((await h.sample(240000,A)).fill,undefined);
  assert.ok((await h.sample(360000,B)).fill);
});

test('a final send blocker records its allowlisted reason without claiming a send',async()=>{
  const h=harness(),f=await reserve(h);await h.authorize(f.token);
  await h.content({type:'result',token:f.token,status:'send-blocked',reason:'reply-binding-changed'});
  const state=await h.get();
  assert.equal(state.t.reason,'reply-binding-changed');
  assert.equal(state.t.paused,true);assert.equal(state.sentCount,0);
  assert.equal(state.history[0][1],C.statusLabel('send-blocked','reply-binding-changed'));
  assert.equal(state.history[1][1],C.labels.sending);
  assert.match(state.history[0][1],/Reserved reply controls changed/);
  assert.equal(state.uncertain,false);
});

test('arbitrary send-error content is never retained in the local activity log',async()=>{
  const h=harness(),f=await reserve(h);await h.authorize(f.token);
  const privateText='unsent private text from the page';
  await h.content({type:'result',token:f.token,status:'send-blocked',reason:privateText});
  const state=await h.get();
  assert.equal(state.t.reason,null);
  assert.equal(state.history[0][1],C.labels['send-blocked']);
  assert.equal(JSON.stringify({local:h.local,session:h.session}).includes(privateText),false);
});

test('storage failure cannot grant send permission',async()=>{
  const h=harness(),f=await reserve(h);h.fail('local');
  const denied=await h.authorize(f.token);
  assert.notEqual(denied.allowed,true);assert.equal(denied.armed,false);
  assert.equal(h.local.nex040History.pending.attempted,false);
  assert.equal((await h.get()).sentCount,0);
});

test('partial authorization persistence cannot grant a second attempt after recovery',async()=>{
  const h=harness(),f=await reserve(h);h.fail('session');
  assert.notEqual((await h.authorize(f.token)).allowed,true);
  assert.equal(h.local.nex040History.pending.attempted,true);
  h.fail(null);
  assert.notEqual((await h.authorize(f.token)).allowed,true);
  assert.equal((await h.get()).sentCount,0);
});

test('manual Stop before authorization prevents sending and retains unresolved evidence',async()=>{
  const h=harness(),f=await reserve(h);
  assert.equal((await h.call({type:'stop'})).ok,true);
  assert.notEqual((await h.authorize(f.token)).allowed,true);
  const state=await h.get();
  assert.equal(state.t,null);assert.equal(state.uncertain,true);assert.equal(state.sentCount,0);
});

for(const change of ['inactive','loading','different-route']){
  test('send authorization rejects '+change+' tab',async()=>{
    const h=harness(),f=await reserve(h);
    if(change==='inactive')h.tab.active=false;
    if(change==='loading')h.tab.status='loading';
    if(change==='different-route')h.tab.url=url+'-other';
    assert.notEqual((await h.authorize(f.token)).allowed,true);
    assert.equal((await h.get()).t.paused,true);
    assert.equal(h.local.nex040History.pending.attempted,false);
  });
}

test('draft-only monitor cannot escalate its reservation into an automatic send',async()=>{
  const h=harness();await h.arm({autoSend:false});
  const f=(await h.sample(120000,B)).fill;assert.ok(f);
  assert.equal(f.autoSend,false);assert.notEqual((await h.authorize(f.token)).allowed,true);
  await h.receipt(f.token,'sent');
  assert.equal((await h.get()).sentCount,0);assert.equal((await h.get()).uncertain,true);
});

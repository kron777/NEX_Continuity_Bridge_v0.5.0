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
  const hooks={},writes=[],messages=[],timeouts=new Map();
  let now=0,serial=0,arm=session.nex060Tab?.arm,listener,failArea=null,timerSerial=0;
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
          if(tab.baselineReason)return {ok:false,reason:tab.baselineReason,version:C.VERSION};
          if(tab.waiting)return {ok:true,waiting:true,reminders:!!tab.reminders,key:null,doc:'document',version:C.VERSION};
          if(tab.invalidBaseline)return {ok:true,key:'invalid',doc:'document',version:C.VERSION};
          return {ok:true,key:A,doc:'document',version:C.VERSION};
        }
        if(message.type==='watch')tab.pageArmed=true;
        if(message.type==='disarm')tab.pageArmed=false;
        if(message.type==='identity'){
          if(tab.identityUnavailable)throw Error('No content listener');
          const identity={ok:true,version:tab.identityVersion??C.VERSION,path:tab.identityPath??C.targetPath(tab.url),
            arm:tab.identityArm??arm,doc:tab.identityDoc??'document',armed:tab.pageArmed!==false};
          identity.ok=identity.armed&&identity.path===message.path&&identity.arm===message.arm&&identity.doc===message.doc;
          return hooks.identity?hooks.identity(identity,message):identity;
        }
        if(message.type==='resume-check')return hooks.resume?hooks.resume(message):{ok:tab.pageArmed!==false&&message.arm===arm&&message.doc==='document'&&message.path===C.targetPath(tab.url)};
        return {ok:true};
      },
      onUpdated:{addListener(fn){hooks.updated=fn;}},
      onRemoved:{addListener(fn){hooks.removed=fn;}}
    }
  };
  const ctx=vm.createContext({
    chrome,URL,Date:class extends Date{static now(){return now;}},
    crypto:{randomUUID:()=>String(++serial)},
    setTimeout:(fn,ms)=>{const id=++timerSerial;timeouts.set(id,{fn,due:now+ms});return id;},
    clearTimeout:id=>timeouts.delete(id)
  });
  ctx.importScripts=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);
  ctx.importScripts('background.js');
  const call=(message,sender=popup)=>new Promise(resolve=>listener(message,sender,resolve));
  const content=(message,sender={})=>call({arm,doc:'document',path:route,...message},
    {id:'extension',tab:{id:7},frameId:0,url,...sender});
  const settle=async()=>{await new Promise(setImmediate);await new Promise(setImmediate);};
  return {
    local,session,tab,hooks,writes,messages,call,content,settle,
    time:at=>{now=at;},fail:areaName=>{failArea=areaName;},
    update:async change=>{hooks.updated(7,change);await settle();},
    at:async at=>{now=at;for(const [id,t] of [...timeouts])if(t.due<=now){timeouts.delete(id);t.fn();}await settle();},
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

test('automatic continuation carries standing NEX approval and preserves specific controls',()=>{
  const prompt=C.prompt({autoSend:true});
  assert.ok(prompt.length<1000);
  assert.match(prompt,/I give standing approval for NEX and extension changes/);
  assert.match(prompt,/implement, test, fix, install, integrate, commit, push, merge, deploy and publish/);
  assert.match(prompt,/existing project destinations at their current visibility/);
  assert.match(prompt,/Do not request approval again for this scope/);
  assert.match(prompt,/Gate 0 remains pending/);
  assert.match(prompt,/Respect explicit STOPs, protected reviews and specific holds/);
  assert.doesNotMatch(prompt,/no new permission|no new approval|no new publication|no live change/);
  assert.match(prompt,/Do not duplicate/);
  assert.doesNotThrow(()=>JSON.parse(C.prompt({autoSend:false})));
});

test('manifest, popup and page injection guard agree with the runtime version',()=>{
  const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  const manifest=JSON.parse(read('manifest.json'));
  const displayed=read('popup.html').match(/<p class="sub">v([^\s<]+)/)?.[1];
  const guards=[...new Set([...read('content.js').matchAll(/globalThis\.(__nexBridgeV[0-9]+)\b/g)].map(match=>match[1]))];
  assert.equal(manifest.version,C.VERSION);
  assert.equal(displayed,manifest.version,'the popup must identify the package actually being armed');
  assert.deepEqual(guards,['__nexBridgeV'+manifest.version.replace(/\./g,'')],
    'the page injection guard must identify the same package');
});

for(const version of ['missing','0.6.0','0.6.1','0.6.2','0.6.3','0.6.4','0.6.5','0.6.6','0.6.7','0.6.8','0.6.9','0.6.10','0.6.11','0.6.12','0.6.13','0.6.14','0.6.15'])test('stale page code '+version+' gives refresh guidance and cannot arm',async()=>{
  const h=harness();h.tab.staleCode=version;
  const result=await h.arm();assert.equal(result.ok,false);assert.match(result.error,/Refresh this ChatGPT tab/);
  assert.equal((await h.get()).t,null);assert.deepEqual(h.local.nex040History?.keys||[],[]);
  delete h.tab.staleCode;assert.equal((await h.arm()).ok,true);
});

for(const [reason,detail] of [['toolbar-unmatched',/latest reply controls/],['composer-missing',/composer container/]]){
  test('failed arming preserves '+reason+' with specific guidance and no monitor',async()=>{
    const h=harness();h.tab.baselineReason=reason;
    const result=await h.arm();
    assert.equal(result.ok,false);assert.equal(result.reason,reason);assert.equal(result.retry,false);
    assert.match(result.error,detail);assert.match(result.error,/Check input/);
    assert.doesNotMatch(result.error,/Chat controls unavailable/);
    const state=await h.get();
    assert.equal(state.t,null);assert.equal(state.sentCount,0);assert.equal(state.count,0);assert.equal(state.uncertain,false);
    assert.deepEqual(h.local.nex040History?.keys||[],[]);
    assert.equal(h.messages.some(message=>message.type==='watch'),false);
  });
}

test('an unknown baseline failure exposes no arbitrary page reason or permission',async()=>{
  const h=harness(),privateReason='PRIVATE_BASELINE_REASON_46591';h.tab.baselineReason=privateReason;
  const result=await h.arm();
  assert.equal(result.ok,false);assert.equal(result.reason,null);assert.equal(result.retry,false);
  assert.match(result.error,/Chat controls unavailable/);assert.equal(JSON.stringify(result).includes(privateReason),false);
  const state=await h.get();
  assert.equal(state.t,null);assert.equal(state.sentCount,0);assert.equal(state.uncertain,false);
  assert.equal(JSON.stringify(state.history).includes(privateReason),false);
  assert.equal(h.messages.some(message=>message.type==='watch'),false);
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

test('watch carries the sending deadline and early focus checks do not move it',async()=>{
  const h=harness();h.time(10000);await h.arm();
  assert.equal(h.messages.find(message=>message.type==='watch').nextDue,130000);
  const held=await h.sample(50000,null,{kind:'unfocused',done:false});
  assert.equal(held.fill,undefined);assert.equal(held.nextDue,130000);assert.equal(held.delay,80000);
  const state=await h.get();
  assert.equal(state.t.last,10000);assert.equal(state.t.checks,0);assert.equal(state.t.nextDue,130000);
  const early=await h.sample(129999);
  assert.equal(early.fill,undefined);assert.equal(early.nextDue,130000);assert.equal(early.delay,1);
  const due=await h.sample(130000);
  assert.ok(due.fill);assert.equal(due.nextDue,250000);assert.equal(due.delay,120000);
});

test('a running reply postpones automatic continuation without interrupting it',async()=>{
  const h=harness();await h.arm();
  const first=await h.sample(120000,null,{kind:'running',done:false});
  assert.equal(first.fill,undefined);assert.equal(first.nextDue,120000);assert.equal(first.delay,120000);
  assert.equal((await h.get()).t.kickoff,true);
  assert.equal((await h.sample(240000,null,{kind:'running',done:false})).fill,undefined);
  assert.equal((await h.get()).t.nextDue,120000);
  assert.ok((await h.sample(240001)).fill,'a verified finish can use the overdue opportunity');
});

for(const condition of ['draft','hidden','unfocused','control-focus','dialog','multiple','missing','identity','unknown','reconnecting','tracking']){
  test('automatic mode cannot reserve a continuation while '+condition,async()=>{
    const h=harness();await h.arm();
    const held=await h.sample(120000,A,{kind:condition});
    assert.equal(held.fill,undefined);assert.equal(held.nextDue,120000);assert.equal(held.delay,120000);
    assert.equal((await h.get()).sentCount,0);
    assert.deepEqual(h.local.nex040History.keys,[]);
    const recovered=await h.sample(120001);
    assert.ok(recovered.fill,'only a freshly verified ready sample may recover');
    assert.equal(recovered.nextDue,240001);assert.equal(recovered.delay,120000);
  });
}

test('twelve checks with one sent continuation recover immediately after a due focus hold without replay',async()=>{
  const h=harness(),first=await reserve(h);await h.authorize(first.token);await h.receipt(first.token);
  for(let check=2;check<=12;check++){
    const held=await h.sample(check*120000,null,{kind:'unfocused',done:false});
    assert.equal(held.fill,undefined);assert.equal(held.nextDue,240000);assert.equal(held.delay,120000);
  }
  const waiting=await h.get();
  assert.equal(waiting.t.checks,12);assert.equal(waiting.t.kind,'unfocused');assert.equal(waiting.t.paused,false);
  assert.equal(waiting.t.last,1440000);assert.equal(waiting.t.nextDue,240000);
  assert.equal(waiting.sentCount,1);assert.equal(waiting.count,1);assert.equal(waiting.uncertain,false);
  assert.deepEqual(h.local.nex040History.keys,[A]);
  const recovered=await h.sample(1440001,B);
  assert.ok(recovered.fill);assert.equal(recovered.nextDue,1560001);
  await h.authorize(recovered.fill.token);await h.receipt(recovered.fill.token);
  assert.equal((await h.get()).sentCount,2);assert.deepEqual(h.local.nex040History.keys,[B,A]);
  assert.equal((await h.sample(1440002,D)).fill,undefined,'focus recovery does not grant a catch-up send');
  const repeated=await h.sample(1560001,B);
  assert.equal(repeated.fill,undefined);assert.equal((await h.get()).t.kind,'repeat');
  assert.equal(repeated.nextDue,1680001);
  assert.equal((await h.sample(1560002,D)).fill,undefined);
});

test('an overdue opportunity still requires both a finished reply and its valid identity',async()=>{
  const h=harness();await h.arm();
  const unfinished=await h.sample(120000,A,{done:false});
  assert.equal(unfinished.fill,undefined);assert.equal(unfinished.nextDue,120000);
  const unidentified=await h.sample(120001,null);
  assert.equal(unidentified.fill,undefined);assert.equal(unidentified.nextDue,120000);
  assert.deepEqual(h.local.nex040History.keys,[]);
  assert.ok((await h.sample(120002,A)).fill);
});

test('an inactive tab keeps the overdue opportunity blocked until the selected chat is active',async()=>{
  const h=harness();await h.arm();h.tab.active=false;
  const hidden=await h.sample(120000);
  assert.equal(hidden.fill,undefined);assert.equal(hidden.nextDue,120000);
  assert.equal((await h.get()).t.kind,'hidden');assert.deepEqual(h.local.nex040History.keys,[]);
  h.tab.active=true;
  assert.ok((await h.sample(120001)).fill);
});

test('manual draft monitoring keeps its full cadence after a focus hold',async()=>{
  const h=harness();await h.arm({autoSend:false});
  const held=await h.sample(120000,B,{kind:'unfocused'});
  assert.equal(held.fill,undefined);assert.equal(held.nextDue,240000);
  const early=await h.sample(120001,B);
  assert.equal(early.fill,undefined);assert.equal(early.delay,119999);
  const ready=await h.sample(240000,B);assert.ok(ready.fill);
  await h.receipt(ready.fill.token,'filled');
  assert.equal((await h.get()).count,1);assert.equal((await h.get()).sentCount,0);
});

test('a legacy session materialises its original deadline before recording a temporary hold',async()=>{
  const h=harness();await h.arm();delete h.session.nex060Tab.nextDue;
  const early=await h.sample(119999);
  assert.equal(early.fill,undefined);assert.equal(early.nextDue,120000);assert.equal(early.delay,1);
  const held=await h.sample(120000,null,{kind:'unfocused',done:false});
  assert.equal(held.nextDue,120000);assert.equal((await h.get()).t.last,120000);
  assert.ok((await h.sample(120001)).fill);
});

test('a stale wake cannot carry an old overdue deadline into a new arm',async()=>{
  const h=harness();await h.arm();const oldArm=(await h.get()).t.arm;
  await h.sample(120000,null,{kind:'unfocused',done:false});
  h.time(120001);await h.call({type:'stop'});
  h.time(120010);await h.arm();
  assert.equal(h.messages.filter(message=>message.type==='watch').at(-1).nextDue,240010);
  const stale=await h.content({type:'sample',arm:oldArm,kind:'ready',done:true,key:A});
  assert.equal(stale.armed,false);assert.equal(stale.fill,undefined);
  const early=await h.sample(120011);
  assert.equal(early.fill,undefined);assert.equal(early.nextDue,240010);assert.equal(early.delay,119999);
  assert.deepEqual(h.local.nex040History.keys,[]);
  assert.ok((await h.sample(240010)).fill);
});

test('clock rollback still pauses an overdue focus recovery',async()=>{
  const h=harness();await h.arm();await h.sample(240000,null,{kind:'unfocused',done:false});
  const result=await h.sample(239999);
  assert.equal(result.armed,false);assert.equal(result.fill,undefined);
  assert.equal((await h.get()).t.kind,'error');assert.equal((await h.get()).t.paused,true);
  assert.deepEqual(h.local.nex040History.keys,[]);
});

test('simultaneous overdue recovery samples cannot grant two reservations',async()=>{
  const h=harness();await h.arm();await h.sample(120000,null,{kind:'unfocused',done:false});
  const results=await Promise.all([h.sample(120001),h.sample(120001)]);
  assert.equal(results.filter(result=>result.fill).length,1);
  assert.deepEqual(h.local.nex040History.keys,[A]);
  const state=await h.get();
  assert.equal(state.t.kind,'missed');assert.equal(state.t.paused,true);assert.equal(state.uncertain,true);
});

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
    assert.equal((await h.get()).t.reason,{'inactive':'tab-inactive','loading':'loading-during-send','different-route':'route-changed'}[change]);
    assert.equal((await h.get()).uncertain,true);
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

test('a complete-only event cannot manufacture a loading hold during a reserved send',async()=>{
  for(const attempted of [false,true]){
    const h=harness(),f=await reserve(h);
    if(attempted)await h.authorize(f.token);
    const before=await h.get();await h.update({status:'complete',url});
    const after=await h.get();
    assert.equal(after.t.paused,false);assert.equal(after.t.kind,before.t.kind);
    assert.equal(after.uncertain,true);assert.equal(h.local.nex040History.pending.attempted,attempted);
    assert.equal(h.messages.some(message=>message.type==='identity'||message.type==='resume-check'),false);
    if(!attempted)assert.equal((await h.authorize(f.token)).allowed,true);
    assert.equal((await h.receipt(f.token)).armed,true);
  }
});

for(const [kind,reason] of [['changed','page-unloaded'],['stopped','stop']])
test(kind+' during loading remains terminal with its exact reason',async()=>{
  const h=harness();await h.arm();h.tab.status='loading';await h.update({status:'loading'});
  const result=await h.sample(120000,null,{kind,reason,done:false});
  assert.equal(result.armed,false);
  const state=await h.get();assert.equal(state.t.paused,true);assert.equal(state.t.kind,kind);assert.equal(state.t.reason,reason);
  h.tab.status='complete';await h.update({status:'complete'});
  assert.equal((await h.get()).t.paused,true);
  assert.equal(h.messages.some(message=>message.type==='resume-check'),false);
});

test('v0.6.14: sample-only loading with no committed tab URL waits for the original document proof',async()=>{
  const h=harness(),first=await reserve(h);await h.authorize(first.token);await h.receipt(first.token);
  const saved=(await h.get()).t;
  h.tab.status='loading';delete h.tab.url;
  const loading=await h.sample(240000,B);
  assert.equal(loading.armed,true);assert.equal(loading.fill,undefined);
  const held=(await h.get()).t;
  assert.equal(held.paused,false);assert.equal(held.loading,true);
  for(const field of ['arm','doc','path','baseline','nextDue','kickoff'])assert.equal(held[field],saved[field],field);
  assert.deepEqual(h.local.nex040History.keys,[A]);
  h.tab.url=url;h.tab.status='complete';
  const proving=await h.sample(250000,B);assert.equal(proving.fill,undefined);
  await h.settle();
  const resumed=(await h.get()).t;
  assert.equal(resumed.paused,false);assert.equal(resumed.loading,false);
  for(const field of ['arm','doc','path','baseline','nextDue','kickoff'])assert.equal(resumed[field],saved[field],field);
  assert.equal(h.messages.filter(message=>message.type==='baseline').length,1);
  assert.equal(h.messages.filter(message=>message.type==='identity').length,1);
  assert.equal(h.messages.filter(message=>message.type==='resume-check').length,1);
  const next=await h.sample(250001,B);assert.ok(next.fill);
  assert.equal((await h.authorize(next.fill.token)).allowed,true);await h.receipt(next.fill.token);
  assert.equal((await h.get()).sentCount,2);assert.deepEqual(h.local.nex040History.keys,[B,A]);
});

test('v0.6.14: a loading URL gap after identity was requested cannot turn its late reply into a route change',async()=>{
  const h=harness();await h.arm();const saved=(await h.get()).t;
  let release;
  h.hooks.identity=reply=>new Promise(resolve=>{release=()=>resolve(reply);});
  h.time(5000);h.tab.status='loading';await h.update({status:'loading'});
  h.tab.status='complete';await h.update({status:'complete'});
  assert.equal(typeof release,'function');
  // The tab snapshot has advanced to another loading phase before the event
  // and the original response have both reached the worker.
  h.tab.status='loading';h.tab.url='';release();await h.settle();
  const held=(await h.get()).t;
  assert.equal(held.paused,false);assert.equal(held.loading,true);
  assert.equal(h.messages.some(message=>message.type==='resume-check'),false);
  h.hooks.identity=null;h.tab.url=url;h.tab.status='complete';await h.update({status:'complete'});
  const resumed=(await h.get()).t;
  assert.equal(resumed.paused,false);assert.equal(resumed.loading,false);
  for(const field of ['arm','doc','path','baseline','nextDue','kickoff'])assert.equal(resumed[field],saved[field],field);
  assert.deepEqual(h.local.nex040History.keys,[]);
});

for(const [name,committed,pending] of [
  ['a different conversation',url+'-other',undefined],
  ['a known non-conversation route','https://chatgpt.com/',undefined],
  ['a different origin','https://example.com/',undefined],
  ['a different pending conversation',undefined,url+'-other'],
])test('v0.6.14: loading URL recovery cannot adopt '+name,async()=>{
  const h=harness();await h.arm();
  h.tab.status='loading';h.tab.url=committed;h.tab.pendingUrl=pending;
  await h.update({status:'loading'});
  const held=await h.get();
  assert.equal(held.t.paused,true);assert.equal(held.t.reason,'route-changed');
  assert.equal(h.messages.some(message=>message.type==='identity'||message.type==='resume-check'),false);
  h.tab.url=url;delete h.tab.pendingUrl;h.tab.status='complete';await h.update({status:'complete'});
  assert.equal((await h.sample(120000)).fill,undefined);
  assert.deepEqual(h.local.nex040History.keys,[]);
});

for(const attempted of [false,true])test('v0.6.14: a loading URL gap preserves a '+(attempted?'used':'reserved')+' send token as uncertain',async()=>{
  const h=harness(),fill=await reserve(h);
  if(attempted)assert.equal((await h.authorize(fill.token)).allowed,true);
  h.tab.status='loading';delete h.tab.url;await h.update({status:'loading'});
  const held=await h.get();
  assert.equal(held.t.paused,true);assert.equal(held.uncertain,true);
  assert.equal(h.local.nex040History.pending.token,fill.token);
  assert.equal(h.local.nex040History.pending.attempted,attempted);
  assert.deepEqual(h.local.nex040History.keys,[A]);
  h.tab.url=url;h.tab.status='complete';await h.update({status:'complete'});
  assert.notEqual((await h.authorize(fill.token)).allowed,true);
  assert.equal(h.messages.some(message=>message.type==='resume-check'),false);
});

test('a missing identity reply times out without reserving or clearing the saved checkpoint',async()=>{
  const h=harness();await h.arm();const before=(await h.get()).t;
  h.hooks.identity=()=>new Promise(()=>{});
  h.time(120000);h.tab.status='loading';await h.update({status:'loading'});
  h.tab.status='complete';await h.update({status:'complete'});
  assert.equal((await h.get()).t.paused,false);
  await h.at(121999);assert.equal((await h.get()).t.paused,false);
  await h.at(122000);
  const state=await h.get();
  assert.equal(state.t.paused,true);assert.equal(state.t.reason,'page-unreachable');
  assert.equal(state.t.arm,before.arm);assert.equal(state.t.doc,before.doc);assert.equal(state.t.nextDue,before.nextDue);
  assert.deepEqual(h.local.nex040History.keys,[]);assert.equal(state.uncertain,false);
  assert.equal(h.messages.some(message=>message.type==='resume-check'),false);
});

test('a worker restart recovers persisted loading through a new same-document proof, without baseline reset',async()=>{
  const h=harness(),first=await reserve(h);await h.authorize(first.token);await h.receipt(first.token);
  let release;
  h.hooks.identity=reply=>new Promise(resolve=>{release=()=>resolve(reply);});
  h.time(240000);h.tab.status='loading';await h.update({status:'loading'});
  h.tab.status='complete';await h.update({status:'complete'});
  const saved=(await h.get()).t;assert.equal(saved.loading,true);assert.equal(typeof release,'function');
  // Only storage and the already-armed content document survive this worker.
  const restarted=harness(h.local,h.session);
  const held=await restarted.sample(240001,B);
  assert.equal(held.armed,true);assert.equal(held.fill,undefined);assert.equal(held.nextDue,saved.nextDue);
  await restarted.settle();
  const recovered=(await restarted.get()).t;
  assert.equal(recovered.loading,false);assert.equal(recovered.paused,false);
  for(const key of ['arm','doc','baseline','nextDue','kickoff'])assert.equal(recovered[key],saved[key]);
  assert.equal(restarted.messages.some(message=>message.type==='baseline'||message.type==='watch'),false);
  assert.equal(restarted.messages.filter(message=>message.type==='identity').length,1);
  assert.equal(restarted.messages.filter(message=>message.type==='resume-check').length,1);
  const next=await restarted.sample(240002,B);assert.ok(next.fill);
  await restarted.authorize(next.fill.token);await restarted.receipt(next.fill.token);
  release();await h.settle();
  assert.equal((await restarted.get()).sentCount,2);assert.deepEqual(h.local.nex040History.keys,[B,A]);
  assert.equal(h.messages.some(message=>message.type==='resume-check'),false);
});

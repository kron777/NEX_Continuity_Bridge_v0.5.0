const {test}=require('node:test'), a=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const C=require('../core.js'), A='a'.repeat(64),B='b'.repeat(64),D='d'.repeat(64);
const localRoute='/c/thread-123',url='https://chatgpt.com'+localRoute;
test('120 seconds and Phase 0 JSON',()=>{
 a.equal(C.POLL_MS,120000);a.equal(JSON.parse(C.prompt()).NEX['#'],'G-0');
 for(const mode of ['🔍','▶'])for(const delta of ['?','✗','✓']){
 const raw=C.prompt({task:'e-04',mode,delta}),n=JSON.parse(raw).NEX;
 a.equal(n.P,0);a.equal(n.G,0);a.equal(n[mode],1);a.equal(n['Δ'],delta);a.equal(n['#'],'E-04');
 a.equal(n['②']['🔀'].length,2);a.equal(n['②']['⏭️'].length,3);a.equal(n.G0,'→100%');
 a.equal(Number(!!n['▶'])+Number(!!n['🔍']),1);a.ok(!raw.includes('\n')&&raw.length<1000);}
 a.throws(()=>C.config({task:'invalid task'}));
});
test('only established chat routes',()=>{
 for(const u of ['https://chatgpt.com/','http://chatgpt.com/c/x','https://wrong.site/c/t','https://chatgpt.com/other/c/t'])a.equal(C.targetPath(u),null);
 a.equal(C.targetPath(url+'?x=1'),localRoute);a.equal(C.targetPath('https://chatgpt.com/g/g-abc/c/123'),'/g/g-abc/c/123');
});
test('popup IDs match code and manifest paths exist',()=>{
 const html=read('popup.html');for(const x of read('popup.js').matchAll(/\$\('([^']+)'\)/g))a.ok(html.includes('id="'+x[1]+'"'),x[1]);
 const m=JSON.parse(read('manifest.json'));for(const p of [m.background.service_worker,m.action.default_popup,m.action.default_icon,...m.content_scripts[0].js])a.ok(read(p).length);
 a.deepEqual(m.permissions,['storage','activeTab','notifications']);a.equal(m.version,'0.6.10');a.equal(m.version,C.VERSION);
});
for (const [label,msg] of Object.entries({draft:{kind:'draft'},running:{kind:'running'},loading:{kind:'loading'},hidden:{kind:'hidden'},unknown:{kind:'xyz'},modal:{kind:'dialog'},stop:{kind:'stopped'},limit:{kind:'limit'},length:{kind:'length'},error:{kind:'error'},changed:{kind:'changed'},emptyID:{key:null},unfinished:{done:false},baseline:{key:A},used:{key:D}})){
 test('no draft on '+label,()=>a.ok(!C.judge({last:0,baseline:A,cfg:C.config()},{key:B,done:true,kind:'ready',...msg},{keys:[D]},120000).reserve));
}
function harness(local={}){
 const session={},events={},tab={id:7,active:true,url,status:'complete'},ui={id:'x',url:'chrome-extension://x/popup.html'};
 let now=0,serial=0,arm,listener,badWrite=false;
 function area(obj){return {get:async k=>structuredClone({[k]:obj[k]}),set:async kv=>{if(badWrite)throw Error('storage unavailable');Object.assign(obj,structuredClone(kv));}};}
 const chrome={runtime:{id:'x',getURL:s=>'chrome-extension://x/'+s,onMessage:{addListener(fn){listener=fn;}}},
 storage:{local:area(local),session:area(session)},notifications:{async create(){}},action:{async setBadgeText(){},async setBadgeBackgroundColor(){}},
 tabs:{async get(){return {...tab};},async sendMessage(id,m){
 if(m.type==='identity'||m.type==='resume-check')return {ok:m.doc===(tab.doc||'doc'),path:localRoute,arm,doc:tab.doc||'doc',armed:true,version:C.VERSION};
 if(m.type==="baseline"){arm=m.arm;if(tab.reminders)return {ok:true,waiting:true,reminders:true,key:null,doc:'doc',version:C.VERSION};if(tab.wait)return {ok:true,waiting:true,key:null,doc:'doc',version:C.VERSION};if(tab.reason)return {ok:false,reason:tab.reason,version:C.VERSION};}return {ok:true,key:A,doc:'doc',version:C.VERSION};},
 onUpdated:{addListener(fn){events.updated=fn;}},onRemoved:{addListener(fn){events.removed=fn;}}}};
 const ctx=vm.createContext({chrome,URL,setTimeout,clearTimeout,Date:class extends Date{static now(){return now;}},crypto:{randomUUID:()=>String(++serial)}});
 ctx.importScripts=f=>vm.runInContext(read(f),ctx);ctx.importScripts('background.js');
 const call=(m,s=ui)=>new Promise(resolve=>listener(m,s,resolve));
 const send=(m,override={})=>call({arm,doc:'doc',path:localRoute,...m},{id:'x',tab:{id:7},frameId:0,url,...override});
 return {call,send,tab,events,local,fail:()=>badWrite=true,arm:(cfg={})=>call({type:'arm',cfg,tabId:7,path:localRoute}),get:()=>call({type:'get'}),
 sample:(at,key=B,extra={})=>{now=at;return send({type:'sample',key,kind:'ready',done:true,...extra});},
 ack:(f,status='filled')=>send({type:'result',token:f.token,status})};
}
test('no initial prompt, one fresh draft, skip cleared duplicate, accept next identity',async()=>{
 const h=harness();a.ok((await h.arm({task:'E-04'})).ok);
 a.equal((await h.sample(119999)).fill,undefined);a.equal((await h.sample(120000,A)).fill,undefined);
 const f=(await h.sample(240000)).fill;a.equal(f.prompt,C.prompt({task:'E-04'}));a.ok((await h.get()).uncertain);
 a.ok((await h.ack(f)).armed);a.equal((await h.get()).count,1);a.equal((await h.sample(360000)).fill,undefined);
 a.ok((await h.sample(480000,D)).fill);
});
test('two concurrent checks reserve once, missing confirmation holds',async()=>{
 const h=harness();await h.arm();const r=await Promise.all([h.sample(120000),h.sample(120000)]);
 a.equal(r.filter(x=>!!x.fill).length,1);a.equal((await h.get()).t.kind,'missed');a.ok(!(await h.arm()).ok);
});
test('lost acknowledgement across restart locks, manual review never replays',async()=>{
 const h=harness();await h.arm();await h.sample(120000);
 const z=harness(h.local);a.ok((await z.get()).uncertain);a.ok(!(await z.arm()).ok);a.ok((await z.call({type:'resolve'})).ok);
 await z.arm();a.equal((await z.sample(120000)).fill,undefined);
});
test('successful history survives restart',async()=>{
 const h=harness();await h.arm();await h.ack((await h.sample(120000)).fill);
 const z=harness(h.local);await z.arm();a.equal((await z.sample(120000)).fill,undefined);a.equal((await z.get()).count,1);
});
test('non-popup cannot arm, second arm denied, stale identity and frame rejected',async()=>{
 const h=harness();a.ok(!(await h.send({type:'arm'})).ok);await h.arm();a.ok(!(await h.arm()).ok);
 for(const change of [{tab:{id:9}},{frameId:2},{id:'z'}])a.equal((await h.send({type:'sample'},change)).armed,false);
 a.equal((await h.send({type:'sample',doc:'other'})).armed,false);
});
test('alert-only mode has no draft and no duplicate notifications',async()=>{
 const h=harness();await h.arm({autoFill:false});a.ok(!(await h.sample(120000)).fill);a.equal((await h.get()).t.kind,'review');
 await h.sample(240000);a.equal((await h.get()).t.kind,'repeat');
});
test('late timer records real gap and no catch-up burst',async()=>{
 const h=harness();await h.arm();const r=await h.sample(999999);await h.ack(r.fill);
 a.equal((await h.get()).t.gap,999999);a.ok(!(await h.sample(1000000,D)).fill);
});
test('unknown draft result locks and stale token ignored',async()=>{
 const h=harness();await h.arm();const f=(await h.sample(120000)).fill;await h.ack({token:'wrong'});a.ok((await h.get()).uncertain);
 await h.ack(f,'failed');a.ok((await h.get()).uncertain);a.ok((await h.get()).t.paused);
});
test('no draft when storage fails',async()=>{const h=harness();await h.arm();h.fail();a.ok(!(await h.sample(120000)).fill);});
test('real document replacement holds, tab close disarms',async()=>{
 const h=harness();await h.arm();h.tab.status='loading';h.events.updated(7,{status:'loading'});
 a.equal((await h.get()).t.paused,false);
 h.tab.doc='replacement-document';h.tab.status='complete';h.events.updated(7,{status:'complete'});
 await new Promise(resolve=>setImmediate(resolve));
 a.equal((await h.get()).t.paused,true);
 h.events.removed(7);a.equal((await h.get()).t,null);
});
test('manual stop prevents subsequent drafts',async()=>{const h=harness();await h.arm();await h.call({type:'stop'});a.ok(!(await h.sample(120000)).fill);});
test('URL mismatch holds even after ready signal',async()=>{const h=harness();await h.arm();h.tab.url=url+'-changed';a.ok(!(await h.sample(120000)).fill);a.ok((await h.get()).t.paused);});
test('loading wait never arms until a baseline is established',async()=>{
 const h=harness();h.tab.reason='no-turn';a.equal((await h.arm()).retry,true);a.equal((await h.get()).t,null);
 h.tab.reason='editor-missing';a.equal((await h.arm()).retry,true);a.equal((await h.get()).t,null);
 h.tab.reason=null;a.equal((await h.arm()).ok,true);a.equal((await h.sample(120000,A)).fill,undefined);
});
test('panel ambiguity has direct guidance without retries',async()=>{
 const h=harness();h.tab.reason='editor-ambiguous';const r=await h.arm();a.equal(r.retry,false);a.match(r.error,/right-hand panel/);a.equal((await h.get()).t,null);
});
test('missing ID arms observation, first stable completion anchors, only new reply permits draft',async()=>{
 const h=harness();h.tab.wait=true;const r=await h.arm();a.ok(r.ok&&r.waiting);
 a.equal((await h.sample(120000,null,{kind:'running',done:false})).fill,undefined);
 a.equal((await h.sample(240000,null,{kind:'identity',done:false})).fill,undefined);
 a.equal((await h.sample(360000,B)).fill,undefined);
 a.equal((await h.get()).t.baseline,B);
 a.equal((await h.sample(480000,B)).fill,undefined);
 a.ok((await h.sample(600000,D)).fill);
});
test('reminders cannot authorize a draft even with valid new IDs',async()=>{
 const h=harness();h.tab.reminders=true;a.ok((await h.arm()).reminders);
 for(const [at,key,kind] of [[120000,A,'reminder'],[240000,B,'ready'],[360000,D,'ready']])
  a.equal((await h.sample(at,key,{kind})).fill,undefined);
 a.equal((await h.get()).count,0);a.equal((await h.get()).t.baseline,null);
});

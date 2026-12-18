'use strict';

// Independent initial-ResizeObserver/late-after-Stop probe used for the
// v0614-resize-cleanup-review.json report. Only source/report paths have been
// parameterized; the reviewed runtime and parent test files are never edited.
// Usage: node resize-cleanup-probe.cjs [sourceDir] [reportPath]
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const base=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const reportPath=path.resolve(process.argv[3]||path.join(__dirname,'v0614-resize-cleanup-review.json'));
const filename=path.join(base,'tests/automatic-content.test.cjs');
const raw=fs.readFileSync(filename,'utf8'),boundary=raw.indexOf("\nfor(const mode of ['native','local','toolbar'])test(");
assert.ok(boundary>0);let fixture=raw.slice(0,boundary);
const observe='observe(node){this.targets.add(node);}';assert.equal(fixture.split(observe).length,2);
fixture=fixture.replace(observe,"observe(node){const fresh=!this.targets.has(node);this.targets.add(node);if(fresh){m.reviewObserveCalls=(m.reviewObserveCalls||0)+1;queueMicrotask(()=>{if(this.targets.has(node)){m.reviewResizeDeliveries=(m.reviewResizeDeliveries||0)+1;this.fn([{target:node}]);}});}}");
const ret='return {m,get editor(){return editor;}';assert.equal(fixture.split(ret).length,2);
fixture=fixture.replace(ret,'return {reviewObservers:()=>[...sizeObservers].map(o=>({targets:o.targets.size})),reviewTimers:()=>[...timers.values()].map(t=>({due:t.due,owner:t.owner})),reviewLateResize:()=>{for(const o of sizeObservers)o.fn([]);},m,get editor(){return editor;}');
const loaded=new Module(filename,module);loaded.filename=filename;loaded.paths=Module._nodeModulePaths(path.dirname(filename));loaded._compile(fixture+'\nmodule.exports={browser};\n',filename);
(async()=>{
 const h=await loaded.exports.browser('toolbar',5),scroll=h.enableScrollLayout();scroll.scroller.scrollHeight=800;
 assert.equal((await h.arm()).ok,true);await h.settle();await h.advance(10000);
 const settled={time:h.m.now,observe_calls:h.m.reviewObserveCalls,initial_resize_deliveries:h.m.reviewResizeDeliveries,observer_targets:h.reviewObservers(),timers:h.reviewTimers(),scroll_calls:scroll.calls.length};
 assert.equal(settled.observe_calls,settled.observer_targets.reduce((n,o)=>n+o.targets,0));
 assert.ok(settled.timers.every(t=>t.due>=120000),'initial ResizeObserver delivery must not create a self-sustaining follow timer');
 await h.at(120000);assert.equal(h.m.clicks,1);
 h.m.now=130000;scroll.scroller.scrollHeight=1800;h.resize(scroll.contentRoot);const before=scroll.calls.length;
 await h.stop();h.reviewLateResize();await h.advance(132000);
 const stopped={time:h.m.now,observer_targets:h.reviewObservers(),timers:h.reviewTimers(),scroll_calls:scroll.calls.length,sidebar_calls:scroll.sidebarCalls.length,send_clicks:h.m.clicks};
 assert.ok(stopped.observer_targets.every(o=>o.targets===0),'Stop must disconnect resize observation');
 assert.equal(stopped.scroll_calls,before);assert.equal(stopped.sidebar_calls,0);assert.equal(stopped.send_clicks,1);assert.equal(stopped.timers.length,0,'Stop and an already-queued resize callback must not retain follow work');
 const report={result:'PASS',source_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(base,'content.js'))).digest('hex'),scope:'Independent harness instrumentation models initial ResizeObserver delivery and a late callback after Stop; runtime source unchanged.',settled,stopped};
 fs.mkdirSync(path.dirname(reportPath),{recursive:true});
 fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({report:reportPath,...report},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});

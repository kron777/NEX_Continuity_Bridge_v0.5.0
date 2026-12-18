'use strict';
// Independent, synthetic layout probes. Reads extension files but never edits
// them. Uses the existing in-memory browser harness without registering its tests.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const sourceDir=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const reportPath=path.resolve(process.argv[3]||path.join(__dirname,'geometry-report.json'));
const testPath=path.join(sourceDir,'tests/automatic-content.test.cjs');
const contentPath=path.join(sourceDir,'content.js');
const sha256=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const initialContent=fs.readFileSync(contentPath);
const testSource=fs.readFileSync(testPath,'utf8');
const boundary=testSource.indexOf("\nfor(const mode of ['native','local','toolbar'])");
if(boundary<0)throw Error('The existing browser harness boundary was not found.');
const harness=new Module(testPath,module);
harness.filename=testPath;
harness.paths=Module._nodeModulePaths(path.dirname(testPath));
harness._compile(testSource.slice(0,boundary)+'\nmodule.exports={browser};\n',testPath);
const {browser}=harness.exports;
const gap=el=>Math.max(0,el.scrollHeight-el.clientHeight-el.scrollTop);
async function armAndSend(h){
  const armed=await h.arm();
  assert.equal(armed.ok,true,'The fixture must arm through the actual background/content protocol.');
  await h.at(120000);
  const state=await h.get();
  assert.equal(h.m.clicks,1,'The first continuation must succeed before geometry changes.');
  assert.equal(state.sentCount,1);
  assert.equal(state.uncertain,false);
  assert.equal(h.m.busy,true);
}
async function inspect(h,scroll,target,extra={}){
  await h.advance(132100);
  const boundedGap=gap(target),boundedTop=target.scrollTop;
  // Exercise the existing due checks while the first response is still running.
  // Single clock jumps avoid inventing catch-up timer behavior.
  await h.at(240000);
  await h.at(360000);
  const state=await h.get();
  const assertions={
    reached_bottom_within_follow_window:boundedGap<=4,
    no_sidebar_scroll_attempt:scroll.sidebarCalls.length===0,
    one_send_while_generation_remains_active:h.m.busy===true&&h.m.clicks===1&&state.sentCount===1,
    verified_send_stays_certain:state.uncertain===false
  };
  const result={
    ...extra,follow_window_end_ms:132100,
    scroll_height:target.scrollHeight,client_height:target.clientHeight,
    scroll_top_after_follow_window:boundedTop,
    remaining_gap_after_follow_window:boundedGap,
    remaining_gap_after_due_checks:gap(target),
    conversation_scroll_attempts:scroll.calls.length,
    sidebar_scroll_attempts:scroll.sidebarCalls.length,
    send_clicks:h.m.clicks,sent_count:state.sentCount,
    generation_active:h.m.busy,uncertain:state.uncertain,
    assertions,passed:Object.values(assertions).every(Boolean)
  };
  await h.stop();
  return result;
}
const cases=[
  {
    name:'nested_inner_at_bottom_outer_conversation_not_at_bottom',
    source_references:['content.js:739-748','tests/automatic-content.test.cjs:230-250'],
    async run(){
      const h=await browser('toolbar',5),scroll=h.enableScrollLayout();
      const inner=h.document.createElement('div'),innerCalls=[];
      Object.assign(inner,{
        parentElement:scroll.scroller,computedStyle:{overflowY:'auto'},
        scrollHeight:800,clientHeight:600,scrollTop:200,
        scrollTo(options){innerCalls.push({...options,at:h.m.now});this.scrollTop=Math.max(0,Math.min(options.top,200));}
      });
      // Existing baseline group is now inside a small overflow wrapper whose
      // content is already fully followed. The outer conversation later grows.
      h.toolbarRows[0][0].parentElement.parentElement=inner;
      await armAndSend(h);
      h.m.now=130000;scroll.scroller.scrollHeight=1800;h.mutate();
      const result=await inspect(h,scroll,scroll.scroller);
      result.inner_remaining_gap=gap(inner);
      result.inner_scroll_attempts=innerCalls.length;
      return result;
    }
  },
  {
    name:'document_scrolling_element_is_the_conversation_scroll_root',
    source_references:['content.js:739','tests/automatic-content.test.cjs:230-250'],
    async run(){
      const h=await browser('toolbar',5),scroll=h.enableScrollLayout({outsideMain:true}),rootCalls=[];
      // Bypass the fixture's extra DIV. Its main and toolbar groups now descend
      // directly from the actual scrollingElement, here the document body.
      scroll.main.parentElement=h.document.body;
      Object.assign(h.document.body,{
        computedStyle:{overflowY:'auto'},scrollHeight:600,clientHeight:600,scrollTop:0,
        scrollTo(options){rootCalls.push({...options,at:h.m.now});this.scrollTop=Math.max(0,Math.min(options.top,this.scrollHeight-this.clientHeight));}
      });
      h.document.scrollingElement=h.document.body;
      // Keep the existing synthetic toolbar geometry faithful to root scrolling.
      for(const nodes of h.toolbarRows)for(const button of nodes){
        const original=button.getBoundingClientRect.bind(button);
        button.getBoundingClientRect=()=>{
          const box=original(),offset=h.document.body.scrollTop;
          return {...box,top:box.top-offset,bottom:box.bottom-offset};
        };
      }
      await armAndSend(h);
      h.m.now=130000;h.document.body.scrollHeight=1800;h.mutate();
      const result=await inspect(h,scroll,h.document.body,{root_element:'body'});
      result.root_scroll_attempts=rootCalls.length;
      return result;
    }
  },
  {
    name:'detached_prior_toolbar_during_generation_preserves_presentation_follow',
    source_references:['content.js:733-738','tests/automatic-content.test.cjs:230-250'],
    async run(){
      const h=await browser('toolbar',5),scroll=h.enableScrollLayout();
      // Establish a real, already-followed scroll container before the prior
      // controls disappear. This tests retaining that presentation binding,
      // not treating a new toolbar as authorization to send.
      scroll.scroller.scrollHeight=800;
      await armAndSend(h);
      const initialGap=gap(scroll.scroller);
      assert.ok(initialGap<=4,'The conversation pane must have been reached before anchor detachment.');
      h.m.now=130000;
      for(const button of h.toolbarRows[0])button.isConnected=false;
      h.toolbarRows[0][0].parentElement.isConnected=false;
      h.toolbarRows[0][0].parentElement.parentElement=null;
      scroll.scroller.scrollHeight=1800;
      h.mutate();
      return inspect(h,scroll,scroll.scroller,{initial_gap_before_detachment:initialGap,prior_toolbar_detached:true});
    }
  }
];
(async()=>{
  const results=[];
  for(const item of cases){
    try{results.push({name:item.name,source_references:item.source_references,...await item.run()});}
    catch(error){results.push({name:item.name,source_references:item.source_references,passed:false,error:{message:error.message,stack:error.stack}});}
  }
  const finalContent=fs.readFileSync(contentPath);
  const report={
    schema:'nex-independent-scroll-geometry/v1',
    setting:'Synthetic in-memory browser fixtures; no live browser inspected.',
    source_directory:sourceDir,
    content_sha256:sha256(initialContent),
    harness_sha256:sha256(Buffer.from(testSource)),
    source_unchanged_during_run:sha256(initialContent)===sha256(finalContent),
    version:JSON.parse(fs.readFileSync(path.join(sourceDir,'manifest.json'),'utf8')).version,
    result:results.every(item=>item.passed)?'PASS':'FAIL',
    pass_count:results.filter(item=>item.passed).length,
    fail_count:results.filter(item=>!item.passed).length,
    results,
    limits:['No parent source or test file edited.','No Browser or network tool used.','No reply-completion or send-authorization guard relaxed.']
  };
  fs.mkdirSync(path.dirname(reportPath),{recursive:true});
  fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({report:reportPath,result:report.result,pass:report.pass_count,fail:report.fail_count,results:results.map(item=>({name:item.name,passed:item.passed,remaining_gap:item.remaining_gap_after_follow_window,sidebar_attempts:item.sidebar_scroll_attempts,send_clicks:item.send_clicks,error:item.error?.message}))},null,2));
  if(report.result!=='PASS'||!report.source_unchanged_during_run)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=2;});

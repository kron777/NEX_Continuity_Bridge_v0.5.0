const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createRequire}=require('node:module');
const root=path.resolve(process.argv[2]);
const testFile=path.join(root,'tests/automatic-content.test.cjs');
const source=fs.readFileSync(testFile,'utf8');
const boundary=source.indexOf("\nfor(const mode of ['native','local','toolbar'])test(");
if(boundary<0)throw Error('Fixture function boundary changed');
const box={require:createRequire(testFile),module:{exports:{}},__dirname:path.dirname(testFile),console,setImmediate,structuredClone,URL,TextEncoder};
vm.runInNewContext(source.slice(0,boundary)+'\nmodule.exports={browser};',box,{filename:testFile});
const {browser}=box.module.exports;
const output=[];
function dom(h){
  const reads={aggregate:0,private:0,public:0};
  function text(value,secret=false){
    const n={nodeType:3,parentElement:null,parentNode:null};
    for(const key of ['nodeValue','data','textContent'])Object.defineProperty(n,key,{get(){reads[secret?'private':'public']++;if(secret)throw Error('Private text read');return value;}});
    return n;
  }
  function el(tag='DIV',attrs={},children=[]){
    const n={...h.foreignControl,nodeType:1,tagName:tag,attrs,parentElement:null,parentNode:null,childNodes:children,isConnected:true};
    n.children=children.filter(c=>c.nodeType===1);
    for(let i=0;i<children.length;i++){children[i].parentElement=n;children[i].parentNode=n;children[i].nextSibling=children[i+1]||null;children[i].previousSibling=children[i-1]||null;}
    n.firstChild=children[0]||null;n.lastChild=children.at(-1)||null;
    n.getClientRects=()=>n.hiddenGeometry?[]:[1];
    n.querySelectorAll=q=>{const result=[];function visit(parent){for(const child of parent.children||[]){if(child.matches(q))result.push(child);visit(child);}}visit(n);return result;};
    n.querySelector=q=>n.querySelectorAll(q)[0]||null;
    Object.defineProperty(n,'textContent',{get(){reads.aggregate++;return 'This conversation is too long';}});
    return n;
  }
  function attach(alerts){const old=h.document.querySelectorAll;h.document.querySelectorAll=q=>q.startsWith('[role="alert"]')?alerts:old(q);}
  return {reads,text,el,attach};
}
(async()=>{
  const cases=[
    ['mixed warning and article',d=>d.el('DIV',{role:'alert'},[d.el('ARTICLE',{},[d.text('secret',true)]),d.text('This conversation is too long')]),'length'],
    ['mixed warning and composer',d=>d.el('DIV',{role:'alert'},[d.el('DIV',{'data-testid':'composer'},[d.el('TEXTAREA',{},[d.text('draft',true)])]),d.text('Usage limit reached')]),'limit'],
    ['warning inside composer outside editor',d=>{const alert=d.el('DIV',{role:'alert'},[d.text('This conversation is too long')]);d.el('DIV',{'data-testid':'composer'},[d.el('TEXTAREA',{},[d.text('draft',true)]),alert]);return alert;},'length'],
    ['message subtree only',d=>d.el('DIV',{role:'alert'},[d.el('ARTICLE',{},[d.text('private quotation',true)])]),null],
    ['section turn subtree only',d=>d.el('DIV',{role:'alert'},[d.el('SECTION',{'data-turn':'assistant','data-turn-id':'turn-12345'},[d.text('private section message',true)])]),null],
    ['many message-owned alerts stay excluded',d=>Array.from({length:40},()=>{const alert=d.el('DIV',{role:'alert'},[d.text('private alert quotation',true)]);d.el('ARTICLE',{},[alert]);return alert;}),null],
    ['hidden subtree only',d=>d.el('DIV',{role:'alert'},[d.el('SPAN',{hidden:''},[d.text('old alert',true)])]),null],
    ['editable subtree only',d=>d.el('DIV',{role:'alert'},[d.el('DIV',{contenteditable:'true'},[d.text('draft',true)])]),null],
    ['split visible warning',d=>d.el('DIV',{role:'alert'},[d.text('This conversation is '),d.el('SPAN',{},[d.text('too long')])]),'length'],
    ['hidden subtree plus visible error',d=>d.el('DIV',{role:'alert'},[d.el('SPAN',{'aria-hidden':'true'},[d.text('old alert',true)]),d.el('SPAN',{},[d.text('Something went wrong')])]),'error'],
    ['midword split warning',d=>d.el('DIV',{role:'alert'},[d.text('This conversation is t'),d.el('SPAN',{},[d.text('oo long')])]),'length'],
    ['display contents alert root',d=>{const alert=d.el('DIV',{role:'alert'},[d.text('This conversation is too long')]);alert.hiddenGeometry=true;alert.computedStyle={display:'contents'};return alert;},'length'],
    ['display contents wrapper',d=>{const wrapper=d.el('DIV',{},[d.el('SPAN',{},[d.text('This conversation is too long')])]);wrapper.hiddenGeometry=true;wrapper.computedStyle={display:'contents'};return d.el('DIV',{role:'alert'},[wrapper]);},'length'],
    ['script only',d=>d.el('DIV',{role:'alert'},[d.el('SCRIPT',{},[d.text('code text',true)])]),null],
    ['style only',d=>d.el('DIV',{role:'alert'},[d.el('STYLE',{},[d.text('style text',true)])]),null],
    ['template only',d=>d.el('DIV',{role:'alert'},[d.el('TEMPLATE',{},[d.text('template text',true)])]),null],
    ['inert subtree only',d=>d.el('DIV',{role:'alert'},[d.el('DIV',{inert:''},[d.text('inert old warning',true)])]),null],
    ['CSS hidden subtree only',d=>{const child=d.el('SPAN',{},[d.text('hidden text',true)]);child.computedStyle={visibility:'hidden'};return d.el('DIV',{role:'alert'},[child]);},null],
    ['comment node only',d=>{const comment=d.text('comment text',true);comment.nodeType=8;return d.el('DIV',{role:'alert'},[comment]);},null],
    ['many empty visible nodes fail closed',d=>d.el('DIV',{role:'alert'},Array.from({length:2000},()=>d.el('SPAN'))),'inspection-error'],
  ];
  for(const [name,build,expected]of cases){
    const h=await browser('native'),d=dom(h);const alert=build(d);d.attach(Array.isArray(alert)?alert:[alert]);
    let result;try{result=await h.arm();}catch(error){result={error:error.message};}
    output.push({name,expected,reason:result.reason||null,ok:result.ok===true,error:result.error,reads:d.reads,pass:(expected?result.reason===expected:result.ok===true)&&d.reads.private===0&&d.reads.aggregate===0});
  }
  console.log(JSON.stringify(output,null,2));
  if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(output,null,2)+'\n');
  if(output.some(x=>!x.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

// node test-seek.cjs [cfg.js]  — determinism check: frame(t) must be identical regardless of seek order (forward, backward, repeat).
const path=require('path'),fs=require('fs'),crypto=require('crypto');const ROOT=path.resolve(__dirname,'../..');
const {chromium}=require(ROOT+'/node_modules/playwright');
(async()=>{const cfg=process.argv[2]?path.resolve(process.argv[2]):__dirname+'/examples/whiteboard-agent.cfg.js';const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/stage.html');await p.addScriptTag({path:cfg});
const A=await p.evaluate(()=>CFG.assets),as={};for(const [k,v] of Object.entries(A))as[k]=fs.readFileSync(path.resolve(ROOT,v),'utf8');
await p.evaluate(([w,a])=>init(CFG,w,a),[process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3])):[],as]);await p.evaluate(()=>document.fonts.ready);
const h=async t=>{await p.evaluate(t=>frame(t),t);return crypto.createHash('md5').update(await p.screenshot()).digest('hex')};
const T=[8.2,1.4,15.1,3.3,19.6,8.2,0.5,15.1];const first={};let bad=0;
for(const t of T){const x=await h(t);if(first[t]&&first[t]!==x){bad++;console.log('MISMATCH',t)}first[t]=x}
console.log(bad?'FAIL':'OK: '+Object.keys(first).length+' times identical across out-of-order seeks');await b.close();process.exit(bad?1:0)})();

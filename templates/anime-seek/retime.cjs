// node retime.cjs <cfg.js> --words words.json --narration narration.mp3 --out-dir <dir>
// Rule "scene length >= draw end + hold": renders nothing; loads the cfg, reads window.REPORT (draw ends per scene) and, where a scene would be
// cut before its drawings finish, inserts silence into the narration before the next scene's anchor word and shifts words.json accordingly.
// Writes <dir>/words.json + narration.mp3 (originals kept as words.v1.json / narration.v1.mp3). Prints the per-scene table. Run until "OK".
const path=require('path'),fs=require('fs'),{execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'../..');const {chromium}=require(ROOT+'/node_modules/playwright');
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf(k);return i<0?null:a[i+1]};
const cfg=path.resolve(a[0]),wf=path.resolve(opt('--words')),nf=path.resolve(opt('--narration')),dir=path.resolve(opt('--out-dir')||path.dirname(wf));
const CHECK=a.includes('--check');
(async()=>{const W=JSON.parse(fs.readFileSync(!CHECK&&fs.existsSync(dir+'/words.v1.json')?dir+'/words.v1.json':wf));   // always retime from the untouched v1 words
const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+__dirname+'/stage.html');await p.addScriptTag({path:cfg});
const A=await p.evaluate(()=>window.CFG.assets||{});const assets={};
for(const [k,v] of Object.entries(A)){const f=path.resolve(ROOT,v);assets[k]=/\.svg$/i.test(f)?fs.readFileSync(f,'utf8'):'file://'+f}
await p.evaluate(()=>document.fonts.ready);await p.evaluate(([w,s])=>window.init(window.CFG,w,s),[W,assets]);
const rep=await p.evaluate(()=>window.REPORT),anch=await p.evaluate(()=>window.ANCHORS);await b.close();
console.table(rep.map(r=>({start:r.a,drawEnd:+r.drawEnd.toFixed(2),cutAt:r.end&&+r.end.toFixed(2),hold:r.hold&&+r.hold.toFixed(2),nominalEnd:r.nominalEnd&&+r.nominalEnd.toFixed(2)})));
const HOLD=.4,cuts=[];
for(let k=0;k<anch.length;k++){const idx=W.findIndex(w=>w.word.includes(anch[k]));const nextStart=W[idx].start-.1;const delta=rep[k].drawEnd+HOLD-nextStart;
  if(delta>.01)cuts.push({idx,delta:+(delta+.02).toFixed(3)})}
if(CHECK&&cuts.length){console.log('FAIL: scenes cut before draw end + hold',JSON.stringify(cuts));process.exit(1)}
if(!cuts.length){console.log('OK: every scene holds >= draw end + '+HOLD+'s');return}
if(!fs.existsSync(dir+'/words.v1.json')){fs.copyFileSync(wf,dir+'/words.v1.json');fs.copyFileSync(nf,dir+'/narration.v1.mp3')}
// narration: split at the midpoint of the gap before each anchor word, insert silence
const pts=cuts.map(c=>({t:(W[c.idx-1].end+W[c.idx].start)/2,d:c.delta})),segs=[];let prev=0,fc='',n=0,lab='';
pts.forEach((q,i)=>{fc+=`[0]atrim=${prev}:${q.t},asetpts=PTS-STARTPTS[s${n}];anullsrc=r=44100:cl=mono,atrim=0:${q.d}[z${n}];`;lab+=`[s${n}][z${n}]`;n++;prev=q.t});
fc+=`[0]atrim=${prev},asetpts=PTS-STARTPTS[s${n}];`;lab+=`[s${n}]`;
fc+=`${lab}concat=n=${2*n+1}:v=0:a=1[o]`;
const src=dir+'/narration.v1.mp3';
execFileSync('ffmpeg',['-v','error','-y','-i',src,'-filter_complex',fc.replace(/\[0\]/g,'[0]'),'-map','[o]','-ar','44100','-b:a','192k',nf]);
let S=0;const out=W.map((w,j)=>{cuts.forEach(c=>{if(j===c.idx)S+=c.delta});return {...w,start:+(w.start+S).toFixed(3),end:+(w.end+S).toFixed(3)}});
// words were already v1-based only on first run; always derive from v1
fs.writeFileSync(wf,JSON.stringify(out,null,1));console.log('inserted',JSON.stringify(cuts),'-> re-run to verify');
})();

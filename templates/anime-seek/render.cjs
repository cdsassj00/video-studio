// node render.cjs <cfg.js> --words words.json [--still t1,t2 | --range f0 f1] [--out dir] [--fps 30]
// Headless per-frame render of an anime.js timeline page (stage.html). Writes <out>/events.json (sfx cues from ctx.sfx) + <out>/video.mp4 (silent, 1080x1920, 30 fps) or still_<t>.jpg
const path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..');const {chromium}=require(ROOT+'/node_modules/playwright');
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf(k);return i<0?null:a[i+1]};
const cfg=path.resolve(a[0]),OUT=path.resolve(opt('--out')||path.dirname(cfg)+'/out-'+path.basename(cfg,'.js'));fs.mkdirSync(OUT,{recursive:true});
const words=opt('--words')?JSON.parse(fs.readFileSync(opt('--words'))):[];
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('console',m.text())});
await p.goto('file://'+__dirname+'/stage.html');await p.addScriptTag({path:cfg});
const A=await p.evaluate(()=>window.CFG.assets||{});const assets={};
for(const [k,v] of Object.entries(A)){const f=path.resolve(ROOT,v);assets[k]=/\.svg$/i.test(f)?fs.readFileSync(f,'utf8'):'file://'+f}
await p.evaluate(()=>document.fonts.ready);
const DUR=await p.evaluate(([w,s])=>window.init(window.CFG,w,s),[words,assets]);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
fs.writeFileSync(OUT+'/events.json',JSON.stringify((await p.evaluate(()=>window.EVENTS)).sort((x,y)=>x.t-y.t)));
const shot=async t=>{await p.evaluate(t=>frame(t),t);return p.screenshot({type:'jpeg',quality:92})};
const st=opt('--still');if(st){for(const t of st.split(',').map(Number)){fs.writeFileSync(`${OUT}/still_${t}.jpg`,await shot(t));console.log('still',t)}return b.close()}
const fps=+(opt('--fps')||30),r=opt('--range');const [f0,f1]=r?[+r,+a[a.indexOf('--range')+2]]:[0,Math.round(DUR*fps)];
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',''+fps,'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',OUT+'/video.mp4'],{stdio:['pipe','inherit','inherit']});
for(let i=f0;i<f1;i++){const buf=await shot(i/fps);if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%90===0)console.log('f',i,'/',f1)}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('DONE',OUT);await b.close()})();

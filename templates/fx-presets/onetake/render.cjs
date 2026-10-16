// node render.cjs <cfg.js> --words words.json [--still t1,t2 | --range f0 f1] [--out dir]
// Writes <out>/video.mp4 (30 fps, 1080x1920, silent) + <out>/events.json (SFX events for sfx/sfx_mix.py) or still_<t>.jpg
const path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../../..');const {chromium}=require(ROOT+'/node_modules/playwright');
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf(k);return i<0?null:a[i+1]};
const cfg=path.resolve(a[0]),OUT=path.resolve(opt('--out')||path.dirname(cfg)+'/out-onetake');fs.mkdirSync(OUT,{recursive:true});
const words=opt('--words')?JSON.parse(fs.readFileSync(opt('--words'))):[];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())});
await p.goto('file://'+__dirname+'/onetake.html');await p.addScriptTag({path:cfg});await p.evaluate(()=>document.fonts.ready);
await p.waitForFunction(()=>window.init,{timeout:60000});
await p.evaluate(w=>window.init(window.CFG,w),words);await p.waitForFunction(()=>window.READY,{timeout:60000});await p.waitForTimeout(500);
const ev=await p.evaluate(()=>window.EVENTS),DUR=await p.evaluate(()=>window.DURATION);fs.writeFileSync(OUT+'/events.json',JSON.stringify(ev,null,1));
const shot=async t=>{await p.evaluate(t=>frame(t),t);return p.screenshot({type:'jpeg',quality:92})};
const st=opt('--still');if(st){for(const t of st.split(',').map(Number)){fs.writeFileSync(`${OUT}/still_${t}.jpg`,await shot(t));console.log('still',t)}return b.close()}
const fps=30,r=opt('--range');const [f0,f1]=r?[+r,+a[a.indexOf('--range')+2]]:[0,Math.round(DUR*fps)];
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',''+fps,'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',OUT+'/video.mp4'],{stdio:['pipe','inherit','inherit']});
for(let i=f0;i<f1;i++){const buf=await shot(i/fps);if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%60===0)console.log('f',i,'/',f1)}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('DONE',OUT);await b.close()})();

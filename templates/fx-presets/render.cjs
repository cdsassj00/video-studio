// node render.cjs <cfg.js> [--subs subtitles.json] [--list cards.json] [--still t1,t2 | --range a b] [--out dir]
// No --subs: CFG.beats (seconds) become silent subtitle starts, so S(i)=beats[i]. Output: <out>/video.mp4 (30fps) or still_<t>.jpg
const path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..');const {chromium}=require(ROOT+'/node_modules/playwright');
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf(k);return i<0?null:a[i+1]};
const cfg=path.resolve(a[0]),OUT=path.resolve(opt('--out')||path.dirname(cfg)+'/out-'+path.basename(cfg,'.js'));fs.mkdirSync(OUT,{recursive:true});
const subs=opt('--subs')?JSON.parse(fs.readFileSync(opt('--subs'))):null;
const lp=opt('--list');const list=lp?JSON.parse(fs.readFileSync(lp)).map(x=>({...x,f:x.f.startsWith('http')||x.f.startsWith('/')?x.f:'file://'+path.resolve(path.dirname(lp),x.f)})):null;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/engine.html');await p.addScriptTag({path:__dirname+'/presets.js'});await p.addScriptTag({path:cfg});
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
const DUR=await p.evaluate(([s,l])=>{const C=window.CFG;const S=s||C.beats.map((t,i,A)=>({start:t,end:A[i+1]??C.duration,text:''}));C.duration=C.duration||(S[S.length-1].end+.9);window.init(S,C,l);return C.duration},[subs,list]);
await p.waitForTimeout(2000);const shot=async t=>{await p.evaluate(t=>frame(t),t);return p.screenshot({type:'jpeg',quality:92})};
const st=opt('--still');if(st){for(const t of st.split(',').map(Number)){fs.writeFileSync(`${OUT}/still_${t}.jpg`,await shot(t));console.log('still',t)}return b.close()}
const fps=30,r=opt('--range');const [f0,f1]=r?[+r,+a[a.indexOf('--range')+2]]:[0,Math.round(DUR*fps)];
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',''+fps,'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',OUT+'/video.mp4'],{stdio:['pipe','inherit','inherit']});
for(let i=f0;i<f1;i++){const buf=await shot(i/fps);if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%60===0)console.log('f',i,'/',f1)}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('DONE',OUT);await b.close()})();

// vector-motion primitives (1080x1920 canvas; wide: <script src=/vm/vm.js data-w=1920 data-h=1080>, DPR 1, seekable: the page defines setT(t) and draws frame t from scratch).
// Narration timing: the page calls VM.load('tl.json') -> TL = {dur, lines:[{text,start,end,words:[{w,s,e}]}]}.
const W=+((document.currentScript&&document.currentScript.dataset.w)||1080),H=+((document.currentScript&&document.currentScript.dataset.h)||1920);const cv=document.getElementById('c');cv.width=W;cv.height=H;const g=cv.getContext('2d');
// ---- easing ----
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};          // in-out cubic
const ob=x=>{x=cl(x);const c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)}; // back-out (overshoot)
const eo=x=>1-Math.pow(1-cl(x),4);                                           // ease-out quart
const P=(t,a,b)=>cl((t-a)/(b-a));                                            // progress of t in [a,b]
const lerp=(a,b,k)=>a+(b-a)*k;
const MONO='"Geist Mono", monospace';
// ---- text ----
function txt(s,x,y,size,w=400,col='#111',al='center',ls=0,fam='Pretendard'){g.font=`${w} ${size}px ${fam}`;g.fillStyle=col;g.textAlign=al;g.textBaseline='middle';g.letterSpacing=ls+'px';g.fillText(s,x,y);g.letterSpacing='0px'}
function mono(s,x,y,size=18,col='#111',al='left',ls=1){txt(s,x,y,size,500,col,al,ls,MONO)}
function ktext(s,x,y,size,w,col,p,al='center'){g.font=`${w} ${size}px Pretendard`;const tw=g.measureText(s).width;let cx=al==='center'?x-tw/2:x;const ch=[...s];ch.forEach((c,i)=>{const q=ob(P(p,i/ch.length*0.6,i/ch.length*0.6+0.4));const cw=g.measureText(c).width;g.save();g.globalAlpha*=cl(q*1.5);txt(c,cx,y+(1-q)*size*0.6,size,w,col,'left');g.restore();cx+=cw})}
function fit(s,size,w,maxW){g.font=`${w} ${size}px Pretendard`;const m=g.measureText(s).width;return m>maxW?size*maxW/m:size}
// ---- strokes (hairlines: use +.5 offsets on odd widths so 1 px lines stay 1 px) ----
function line(x1,y1,x2,y2,p=1){if(p<=0)return;g.beginPath();g.moveTo(x1,y1);g.lineTo(x1+(x2-x1)*p,y1+(y2-y1)*p);g.stroke()}
function arc(x,y,r,p=1,s=-Math.PI/2){if(p<=0)return;g.beginPath();g.arc(x,y,r,s,s+Math.PI*2*p);g.stroke()}
function plen(a){let L=0;for(let i=1;i<a.length;i++)L+=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);return L}
function poly(pts,p=1,close=false){if(p<=0)return;const a=close?[...pts,pts[0]]:pts;let r=plen(a)*p;g.beginPath();g.moveTo(a[0][0],a[0][1]);for(let i=1;i<a.length;i++){if(r<=0)break;const d=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);const k=Math.min(1,r/d);g.lineTo(a[i-1][0]+(a[i][0]-a[i-1][0])*k,a[i-1][1]+(a[i][1]-a[i-1][1])*k);r-=d}g.stroke()}
function along(a,p){let r=plen(a)*cl(p);for(let i=1;i<a.length;i++){const d=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);if(r<=d){const k=r/d;return[a[i-1][0]+(a[i][0]-a[i-1][0])*k,a[i-1][1]+(a[i][1]-a[i-1][1])*k]}r-=d}return a[a.length-1]}
function rr(x,y,w,h){return[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}
function hash(n){const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)}
// ---- composable primitives ----
// grid that draws on (p 0..1); minor every `s`, major every `5s`
function grid(x0,y0,w,h,s,p,fa,fb){g.lineWidth=1;for(let x=x0;x<=x0+w;x+=s){g.strokeStyle=(x-x0)%(s*5)==0?fb:fa;line(x+.5,y0,x+.5,y0+h*p)}for(let y=y0;y<=y0+h;y+=s){g.strokeStyle=(y-y0)%(s*5)==0?fb:fa;line(x0,y+.5,x0+w*p,y+.5)}}
// dimension line with arrowheads and a label knocked out of the line
function dim(x1,y1,x2,y2,label,p,col,bg,ext=12){if(p<=0)return;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1;const a=Math.atan2(y2-y1,x2-x1),nx=-Math.sin(a),ny=Math.cos(a);line(x1-nx*ext,y1-ny*ext,x1+nx*ext,y1+ny*ext,p);line(x2-nx*ext,y2-ny*ext,x2+nx*ext,y2+ny*ext,p);line(x1,y1,x2,y2,p);
 if(p>=1){[[x1,y1,a],[x2,y2,a+Math.PI]].forEach(([x,y,b])=>{g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(b)*12-Math.sin(b)*5,y+Math.sin(b)*12+Math.cos(b)*5);g.lineTo(x+Math.cos(b)*12+Math.sin(b)*5,y+Math.sin(b)*12-Math.cos(b)*5);g.fill()});
 g.font=`500 15px ${MONO}`;const tw=g.measureText(label).width+16,mx=(x1+x2)/2,my=(y1+y2)/2;g.fillStyle=bg;g.fillRect(mx-tw/2,my-11,tw,22);mono(label,mx,my,15,col,'center')}}
// callout: dot on target -> elbow leader -> title + sub. side=+1 right, -1 left. Returns text box for overlap QA.
function callout(x,y,ex,ey,len,title,sub,p,col,side=1){if(p<=0)return;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1;g.beginPath();g.arc(x,y,3.5,0,7);g.fill();line(x,y,ex,ey,P(p,0,.5));line(ex,ey,ex+side*len,ey,P(p,.5,1));
 if(p>.6){g.save();g.globalAlpha*=P(p,.6,1);const al=side>0?'left':'right',tx=ex+side*24;txt(title,tx,ey-26,26,800,col,al);if(sub)mono(sub,tx,ey+22,13,col,al);g.restore()}}
function bubble(x,y,n,p,col,fg){const s=ob(p);if(s<=0)return;g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=col;g.beginPath();g.arc(0,0,17,0,7);g.fill();txt(String(n),0,1,18,800,fg);g.restore()}
function corners(x,y,w,h,p,o=10,l=6){g.save();g.globalAlpha*=p;[[x-o,y-o],[x+w+o,y-o],[x-o,y+h+o],[x+w+o,y+h+o]].forEach(([a,b])=>{line(a-l,b,a+l,b);line(a,b-l,a,b+l)});g.restore()}
function counter(label,v,x,y,col,lab,digits=3,suffix=''){mono(label,x,y,14,lab);mono(String(Math.round(v)).padStart(digits,'0')+suffix,x,y+32,30,col,'left',2)}
function packets(path,t,n,speed,col,size=10,rev=false,phase=0){g.fillStyle=col;for(let k=0;k<n;k++){let ph=(t*speed+k/n+phase)%1;if(rev)ph=1-ph;const[x,y]=along(path,ph);g.fillRect(x-size/2,y-size/2,size,size)}}
// morph two equal-length point lists (match-cut between shapes)
function morph(A,B,k){return A.map((a,i)=>[lerp(a[0],B[i][0],k),lerp(a[1],B[i][1],k)])}
function circlePts(cx,cy,r,n){return[...Array(n)].map((_,i)=>{const a=i/n*Math.PI*2-Math.PI/2;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]})}
// isometric projection (2:1)
const ISO={x0:540,y0:900,s:1};function iso(x,y,z=0){return[ISO.x0+(x-y)*0.866*ISO.s,ISO.y0+((x+y)*0.5-z)*ISO.s]}
function isoBox(x,y,z,w,d,h,stroke,fillTop,fillL,fillR){const p=(a,b,c)=>iso(a,b,c);const T=[p(x,y,z+h),p(x+w,y,z+h),p(x+w,y+d,z+h),p(x,y+d,z+h)],L=[p(x,y+d,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x,y+d,z+h)],R=[p(x+w,y,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x+w,y,z+h)];
 [[L,fillL],[R,fillR],[T,fillTop]].forEach(([q,f])=>{g.beginPath();q.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();if(f){g.fillStyle=f;g.fill()}g.strokeStyle=stroke;g.stroke()})}
// ---- narration timeline ----
let TL={dur:20,lines:[]};const CUES=[];
const L=i=>TL.lines[i]?TL.lines[i].start:1e9, Le=i=>TL.lines[i]?TL.lines[i].end:1e9;
function Wd(i,k){const l=TL.lines[i];if(!l)return 1e9;const w=l.words[Math.min(k,l.words.length-1)];return w?w.s:l.start}
function cue(t,type,d){CUES.push({t:+t.toFixed(3),type,d})}            // sound cue (tick|hit|pop|swoosh|whoosh) for scripts/audio.py
// caption of the current narration line (on-screen text = what is said; institution names may appear only on screen)
function caption(t,y,col,bg,maxW=900){const l=TL.lines.find(l=>t>=l.start-.05&&t<l.end+.25);if(!l||l.nocap)return;const k=P(t,l.start-.05,l.start+.2);const s=l.cap||l.text;const sz=fit(s,42,800,maxW);g.save();g.globalAlpha*=k;g.font=`800 ${sz}px Pretendard`;const tw=g.measureText(s).width;g.fillStyle=bg;g.fillRect(540-tw/2-22,y-sz*.75,tw+44,sz*1.5);txt(s,540,y+(1-k)*8,sz,800,col);g.restore()}
// ending: payoff already shown by the page; this draws the Work by AX end card + at most ONE CTA line
function endCard(t,t0,o){const sp=ob(P(t,t0,t0+.6));if(sp<=0)return;const {ink,acc,bg,tag='',cta=''}=o;g.save();g.globalAlpha=cl(sp*2);g.fillStyle=bg;g.fillRect(0,0,W,H);g.globalAlpha=cl(sp*2);
 g.translate(540,900);g.rotate(-0.04*(1-sp));g.scale(1.4-0.4*sp,1.4-0.4*sp);g.strokeStyle=acc;g.lineWidth=4;g.strokeRect(-320,-130,640,260);g.lineWidth=1.5;g.strokeRect(-308,-118,616,236);
 txt('Work by AX',0,-16,100,900,acc);if(tag)mono(tag,0,66,18,acc,'center',3);g.restore();
 if(cta){const c=io(P(t,t0+.8,t0+1.4));g.save();g.globalAlpha=c;txt(cta,540,1180+(1-c)*16,fit(cta,40,700,900),700,ink);g.restore()}}
const VM={async load(u='tl.json'){try{TL=await (await fetch(u)).json()}catch(e){console.log('no tl.json, using defaults')}window.TL=TL;window.CUES=CUES;if(window.buildCues)buildCues();window.ready=true}};
{const me=document.currentScript;if(me&&me.dataset.tl)addEventListener('load',()=>VM.load(me.dataset.tl));else window.ready=true}

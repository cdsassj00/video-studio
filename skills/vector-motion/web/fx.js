// fx.js — champion-message techniques as reusable helpers (load AFTER vm.js: <script src="/vm/fx.js"></script>).
// Works on vertical (1080x1920) and wide (1920x1080) canvases; everything is seekable (pure function of t).
// Theme: set FX.light/FX.dark/FX.acc once; call FX.theme(t) at the top of setT() to get flip-cut colours.
const FX={light:'#F3EBDD',dark:'#141518',ink:'#1E1F22',acc:'#B8693A',DARK:0,FG:'#1E1F22',BG:'#F3EBDD',flips:[],emph:[]};

// ---------- colour + flip cuts (hard dark/light inversions on word timings) ----------
FX.mix=(a,b,k)=>{const h=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16));const A=h(a),B=h(b);return`rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],k))).join(',')})`};
FX.rgba=(al,k=FX.DARK)=>k>.5?`rgba(243,235,221,${al})`:`rgba(30,31,34,${al})`;           // soft ink that follows the flip
FX.darkness=t=>{let d=0;FX.flips.forEach(([a,b])=>{d=Math.max(d,Math.min(P(t,a-.06,a),1-P(t,b-.06,b)))});return d};
// FX.flips = [[start,end],...] spans that are DARK (use Wd(i,k)-.04 so the flip lands on the syllable). Add cue(start,'hit') per flip.
FX.theme=t=>{FX.DARK=FX.darkness(t);FX.FG=FX.mix(FX.ink,FX.light,FX.DARK);FX.BG=FX.mix(FX.light,FX.dark,FX.DARK);g.fillStyle=FX.BG;g.fillRect(0,0,W,H);return FX};
// emphasis bounce: scale kick that decays; FX.emph=[Wd(2,7),...]. Use: const s=FX.punch(t); g.translate(cx,cy);g.scale(s,s);g.translate(-cx,-cy)
FX.punch=(t,amt=.07,decay=4.5)=>{let s=1;FX.emph.forEach(e=>{if(t>=e)s+=amt*Math.exp(-(t-e)*decay)});return s};
FX.win=(t,a,b,f=.3)=>Math.min(io(P(t,a-f,a)),1-io(P(t,b-f,b)));   // scene alpha with soft edges
FX.hard=(t,a,b)=>t>=a&&t<b?1:0;                                     // scene alpha for a hard cut

// ---------- noise + curves ----------
function smoothC(a,n=8){if(a.length<3)return a;const o=[];for(let i=0;i<a.length-1;i++){const p0=a[Math.max(0,i-1)],p1=a[i],p2=a[i+1],p3=a[Math.min(a.length-1,i+2)];for(let k=0;k<n;k++){const u=k/n,u2=u*u,u3=u2*u;o.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*u+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*u2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*u3)))}}o.push(a[a.length-1]);return o}
const h2=(a,b)=>hash(a*57.13+b*131.7);
function vn(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);return lerp(lerp(h2(ix,iy),h2(ix+1,iy),sx),lerp(h2(ix,iy+1),h2(ix+1,iy+1),sx),sy)}
const fbm=(x,y)=>vn(x,y)+.5*vn(x*2.1+5,y*2.1+3);
function curl(x,y,z){const e=.05,X=x+z*.7,Y=y-z*.4;return[(fbm(X,Y+e)-fbm(X,Y-e))/(2*e),-(fbm(X+e,Y)-fbm(X-e,Y))/(2*e)]}
function flow(x,y,amp,t,steps=5){for(let s=0;s<steps;s++){const c=curl(x*.0035,y*.0035,t*.25);x+=c[0]*amp;y+=c[1]*amp}return[x,y]}

// ---------- point clouds: sample shapes, morph A->B through curl-noise flow ----------
FX.N=3200;  // points per shape (all shapes in one morph must have the same length)
function sampleStrokes(list,n=FX.N,seed=1){const segs=[];let T=0;list.forEach(p=>{for(let i=1;i<p.length;i++){const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);segs.push([p[i-1],p[i],T,d]);T+=d}});const o=[];
 for(let i=0;i<n;i++){let r=hash(i*1.37+seed)*T,lo=0,hi=segs.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(segs[m][2]<=r)lo=m;else hi=m-1}const[a,b,s0,d]=segs[lo],k=d?(r-s0)/d:0;o.push([lerp(a[0],b[0],k)+(hash(i+seed*7)-.5)*2,lerp(a[1],b[1],k)+(hash(i*3+seed)-.5)*2])}return o}
function sampleText(s,cx,cy,size,w=800,n=FX.N,fam='Pretendard',seed=2,maxW=W*.8){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.font=`${w} ${size}px ${fam}`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#000';const sc=Math.min(1,maxW/x.measureText(s).width);x.font=`${w} ${size*sc}px ${fam}`;x.fillText(s,W/2,H/2);
 const d=x.getImageData(0,0,W,H).data,pts=[];for(let y=0;y<H;y+=2)for(let X=0;X<W;X+=2)if(d[(y*W+X)*4+3]>128)pts.push([X,y]);const o=[];for(let i=0;i<n;i++){const p=pts[Math.floor(hash(i*.917+seed)*pts.length)]||[W/2,H/2];o.push([p[0]-W/2+cx+(hash(i+9)-.5)*1.5,p[1]-H/2+cy+(hash(i+4)-.5)*1.5])}return o}
const dustPts=(n=FX.N,s=1,y0=0,y1=H)=>[...Array(n)].map((_,i)=>[hash(i*1.1+s)*W,y0+hash(i*2.3+s)*(y1-y0)]);
const ringPts=(cx,cy,r,n=FX.N,s=3)=>[...Array(n)].map((_,i)=>{const a=hash(i*.77+s)*6.283,rr=r*(.96+.08*hash(i*1.3+s));return[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]});
// k: 0..1 morph progress. amp: curl displacement at mid-morph (14-30). stag: per-point stagger. Every 11th point is an accent dot.
function cloud(A,B,k,t,amp=22,col=FX.ink,acc=FX.acc,stag=.35,sz=2){const out=[];for(let i=0;i<A.length;i++){const ki=io(cl(k*(1+stag)-hash(i*.31)*stag));const x=lerp(A[i][0],B[i][0],ki),y=lerp(A[i][1],B[i][1],ki);const a=amp*Math.sin(Math.PI*ki);out.push(a>.3?flow(x,y,a,t+hash(i)*.3,4):[x,y])}
 g.fillStyle=col;out.forEach(([x,y],i)=>{if(i%11)g.fillRect(x-sz/2,y-sz/2,sz,sz)});g.fillStyle=acc;out.forEach(([x,y],i)=>{if(!(i%11))g.fillRect(x-1.5,y-1.5,3,3)});return out}
// radial particle burst + ring (on a hit word)
function burst(cx,cy,t,t0,n=260,col=FX.acc,R=520){const k=t-t0;if(k<0||k>1.6)return;const e=eo(k/1.6);g.save();g.fillStyle=col;for(let i=0;i<n;i++){const a=hash(i*3.1+t0)*6.283,sp=.3+hash(i*7.7+t0)*.7,r=e*R*sp;g.globalAlpha=(1-e)*.9;g.fillRect(cx+Math.cos(a)*r-1,cy+Math.sin(a)*r-1,2,2)}
 g.globalAlpha=(1-e)*.6;g.strokeStyle=col;g.lineWidth=1;arc(cx,cy,e*R*1.05,1);g.restore()}

// ---------- type ----------
// glyphDrop: each letter falls in with gravity bounce + settling rotation, 50 ms stagger. Start t0 = Wd(i,k)-.1.
function glyphDrop(s,x,y,size,w,col,t0,t,fam='Pretendard',drop=260){g.font=`${w} ${size}px ${fam}`;const tw=g.measureText(s).width;let cx=x-tw/2;[...s].forEach((c,i)=>{g.font=`${w} ${size}px ${fam}`;const cw=g.measureText(c).width,tau=t-t0-i*.05;if(tau<0){cx+=cw;return}
 const off=-drop*Math.exp(-6*tau)*Math.abs(Math.cos(8*tau)),rot=(hash(i+size)-.5)*.9*Math.exp(-5*tau);g.save();g.translate(cx+cw/2,y+off);g.rotate(rot);g.globalAlpha*=cl(tau*6);txt(c,0,0,size,w,col,'center',0,fam);g.restore();cx+=cw})}
function strike(x1,y,x2,p,col=FX.acc,w=5){if(p<=0)return;g.save();g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';line(x1,y+8,x2,y-8,p);g.restore()}
// screen-fixed caption: draw AFTER restoring every camera/punch/whip transform. cap may be "small|BIG".
function capFixed(t,y=H*(W>H?.9:.8),maxW=W*.8){const l=TL.lines.find(l=>t>=l.start-.1&&t<l.end+.45);if(!l||l.nocap)return;const k=io(P(t,l.start-.1,l.start+.35))*(1-io(P(t,l.end+.1,l.end+.45)));const s=(l.cap||l.text).split('|');
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=k;if(s.length>1){txt(s[0],W/2,y-32+(1-k)*8,30,500,FX.rgba(.75));txt(s[1],W/2,y+20+(1-k)*8,fit(s[1],48,800,maxW),800,FX.FG)}else txt(s[0],W/2,y+(1-k)*8,fit(s[0],50,800,maxW),800,FX.FG);g.restore()}

// ---------- 3D perspective camera (orbit / push-in / pull-back) ----------
// World: y is up-negative (boxes stand on y=0 and grow to y=-h). Set CAM fields per scene, then use pj/line3/box3/bill.
const CAM={yaw:0,pitch:0,dist:1400,f:1400,cx:W/2,cy:H/2,tx:0,ty:0,tz:0};
function pj(x,y,z){x-=CAM.tx;y-=CAM.ty;z-=CAM.tz;const cy=Math.cos(CAM.yaw),sy=Math.sin(CAM.yaw);const X=x*cy+z*sy;let Z=-x*sy+z*cy;const cp=Math.cos(CAM.pitch),sp=Math.sin(CAM.pitch);const Y=y*cp-Z*sp;Z=y*sp+Z*cp;const d=Math.max(CAM.dist+Z,40),s=CAM.f/d;return[CAM.cx+X*s,CAM.cy+Y*s,s,d]}
function line3(a,b,p=1){const A=pj(...a),B=pj(...b);line(A[0],A[1],B[0],B[1],p)}
// opaque box: faces depth-sorted and filled with bg first, so back edges never show through (fixes the '변화' back-line leak if you pass the CURRENT bg)
function box3(x,z,sz,h,stroke,lw=1.5,bg=FX.BG,shade=[.04,.10,.16]){if(h<=.5)return;const s=sz/2,V=[];[0,-h].forEach(y=>[[-s,-s],[s,-s],[s,s],[-s,s]].forEach(([a,c])=>V.push(pj(x+a,y,z+c))));
 const F=[[0,1,2,3,0],[4,5,6,7,1],[0,1,5,4,2],[1,2,6,5,2],[2,3,7,6,2],[3,0,4,7,2]];g.save();g.lineJoin='round';F.map(f=>[f,(V[f[0]][3]+V[f[1]][3]+V[f[2]][3]+V[f[3]][3])/4]).sort((a,b)=>b[1]-a[1]).forEach(([f])=>{g.beginPath();for(let i=0;i<4;i++){const v=V[f[i]];i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1])}g.closePath();g.globalAlpha=1;g.fillStyle=bg;g.fill();g.fillStyle=FX.rgba(shade[f[4]]);g.fill();g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()});g.restore()}
// billboard: 2D drawing (labels, icons) that always faces camera, scaled by depth
function bill(x,y,z,fn){const[p,q,s]=pj(x,y,z);g.save();g.translate(p,q);g.scale(s,s);fn(s);g.restore()}
function floor3(n=12,step=140,al=.08){g.save();g.lineWidth=1;g.strokeStyle=FX.rgba(al);for(let i=-n;i<=n;i++){line3([i*step,0,-n*step*.55],[i*step,0,n*step*.55]);if(Math.abs(i)<=n/2)line3([-n*step,0,i*step],[n*step,0,i*step])}g.restore()}
function orbitRing3(x,y,z,R,p=1,tilt=0,t=0){const pts=[];for(let j=0;j<=96;j++){const a=j/96*6.283,q=pj(x+Math.cos(a)*R,y+Math.sin(a*2+t)*6+Math.sin(a)*R*Math.sin(tilt),z+Math.sin(a)*R*Math.cos(tilt));pts.push([q[0],q[1]])}poly(pts,p)}
function net3(P3,col,maxD=430,lw=1,dot=5){g.save();g.strokeStyle=col;g.lineWidth=lw;const Q=P3.map(p=>pj(...p));for(let i=0;i<P3.length;i++)for(let j=i+1;j<P3.length;j++){if(Math.hypot(P3[i][0]-P3[j][0],P3[i][1]-P3[j][1],P3[i][2]-P3[j][2])<maxD){g.beginPath();g.moveTo(Q[i][0],Q[i][1]);g.lineTo(Q[j][0],Q[j][1]);g.stroke()}}
 g.fillStyle=col;Q.forEach(q=>{g.beginPath();g.arc(q[0],q[1],dot*q[2],0,7);g.fill()});g.restore()}
// camera keys: camAt(t,[[t0,{yaw,pitch,dist,tx,...}],[t1,{...}]]) eases every field between keys (io). Typical: wide establish (dist 2600)
// -> push-in (980) on the subject word -> swing yaw +-.5 while tx slides to the next block -> pull-back reveal (3000, pitch .52).
function camAt(t,keys){if(t<=keys[0][0])return Object.assign(CAM,keys[0][1]);for(let i=1;i<keys.length;i++){const[a,A]=keys[i-1],[b,B]=keys[i];if(t<=b){const k=io(P(t,a,b));for(const f in B)CAM[f]=lerp(A[f]??CAM[f],B[f],k);return CAM}}return Object.assign(CAM,keys[keys.length-1][1])}
// whip pan: lateral offset bump centred on scene boundary s0 (apply as g.translate(FX.whip(t,[...]),0)). Pair with cue(s0-.3,'swoosh').
FX.whip=(t,times,amp=-140,pre=.6,post=.5)=>{let x=0;times.forEach(s0=>{x+=amp*Math.sin(Math.PI*P(t,s0-pre,s0+post))});return x};
// push-in/pull-back breathing on scene starts: scale 1 -> 1.09 into the cut, back to 1 after
FX.push=(t,starts,amt=.09)=>{let s=0;starts.forEach(s0=>{s+=amt*(t<s0?io(P(t,s0-.3,s0)):1-io(P(t,s0,s0+1.3)))});return 1+s};

// ---------- generative devices ----------
// moiré clock: two counter-rotating radial families + ticks + speed-ramped accent sweep. c=draw-on 0..1, sp=sweep 0..1
function moireClock(cx,cy,R,t,c=1,sp=0,acc=FX.acc){g.save();g.translate(cx,cy);g.lineWidth=1;for(let fam=0;fam<2;fam++){const ro=fam?-t*.031+.02:t*.05;g.strokeStyle=FX.rgba(fam?.22:.3);g.beginPath();for(let i=0;i<180;i++){if(i/180>c)break;const a=i/180*6.283+ro;g.moveTo(Math.cos(a)*R*.12,Math.sin(a)*R*.12);g.lineTo(Math.cos(a)*R,Math.sin(a)*R)}g.stroke()}
 g.strokeStyle=FX.FG;g.lineWidth=2;arc(0,0,R,c);g.lineWidth=1;for(let i=0;i<60;i++){if(i/60>c)break;const a=i/60*6.283-1.5708,l=i%5?8:22;line(Math.cos(a)*R,Math.sin(a)*R,Math.cos(a)*(R-l),Math.sin(a)*(R-l))}
 if(sp>0){const ang=-1.5708+sp*6.283;g.strokeStyle=acc;g.lineWidth=4;g.beginPath();g.arc(0,0,R*.93,-1.5708,ang);g.stroke();g.lineWidth=2;line(0,0,Math.cos(ang)*R*.8,Math.sin(ang)*R*.8,c)}
 g.fillStyle=acc;g.beginPath();g.arc(0,0,7,0,7);g.fill();g.restore()}
// ink branches: organic tapered stems with twigs grow from root to each node, nearest first. gr=0..1. accIdx: nodes drawn in accent.
function inkBranches(root,nodes,gr,t,accIdx=[],packetsOn=false){const order=nodes.map((p,i)=>[i,Math.hypot(p[0]-root[0],p[1]-root[1])]).sort((a,b)=>a[1]-b[1]);const n0=nodes.length;
 order.forEach(([i,d],r)=>{const q=io(P(gr,r/n0*.6,r/n0*.6+.4));if(q<=0)return;const[x,y]=nodes[i],mx=(root[0]+x)/2+(hash(i*4.4)-.5)*d*.5,my=(root[1]+y)/2+(hash(i*8.8)-.5)*d*.5;
  const stem=smoothC([root,[lerp(root[0],mx,.6),lerp(root[1],my,.6)],[mx,my],[lerp(mx,x,.6),lerp(my,y,.6)],[x,y]],10);const n=stem.length,m=Math.floor((n-1)*q);
  g.strokeStyle=accIdx.includes(i)?FX.acc:FX.FG;for(let j=1;j<=m;j++){g.lineWidth=lerp(3.2,.9,j/n);g.beginPath();g.moveTo(...stem[j-1]);g.lineTo(...stem[j]);g.stroke()}
  [.3,.55,.78].forEach((u,b)=>{if(q<u+.05)return;const[a1,b1]=stem[Math.floor(u*(n-1))],[a2,b2]=stem[Math.floor(u*(n-1))+1],ang=Math.atan2(b2-b1,a2-a1)+(b%2?.7:-.7),L1=(14+hash(i+b)*26)*io(P(q,u+.05,u+.3));g.lineWidth=.9;line(a1,b1,a1+Math.cos(ang)*L1,b1+Math.sin(ang)*L1);
   const ang2=ang+(b%2?-.5:.5);line(a1+Math.cos(ang)*L1*.6,b1+Math.sin(ang)*L1*.6,a1+Math.cos(ang)*L1*.6+Math.cos(ang2)*L1*.5,b1+Math.sin(ang)*L1*.6+Math.sin(ang2)*L1*.5)});
  if(packetsOn&&q>=1)packets(stem,t+i*.13,1,.45,FX.acc,6)})}
// flower of life: 19 circles drawn on in order, then the bounding circle. p=0..1
function flowerOfLife(cx,cy,R,p,al=.22){g.save();g.lineWidth=1;g.strokeStyle=FX.rgba(al);const cs=[[0,0]];for(let r=1;r<=2;r++)for(let k=0;k<6*r;k++){const a=Math.floor(k/r)*1.0472,b=a+2.0944;cs.push([Math.cos(a)*r*R+(Math.cos(b)*R)*(k%r),Math.sin(a)*r*R+(Math.sin(b)*R)*(k%r)])}
 cs.forEach(([x,y],i)=>{const q=io(P(p,i/cs.length*.8,i/cs.length*.8+.2));if(q>0)arc(cx+x,cy+y,R,q,Math.atan2(y,x)+Math.PI)});g.strokeStyle=FX.rgba(al+.13);arc(cx,cy,R*3,io(P(p,.6,1)));g.restore()}
// narration-driven waveform: needs env.js (scripts/envelope.py). Scrolls right->left with `lag` seconds of history. p=draw-on.
const envAt=t=>typeof ENV==='undefined'?0:(ENV[Math.max(0,Math.min(ENV.length-1,Math.floor(t*(typeof ENV_FPS==='undefined'?60:ENV_FPS))))]||0);
function wave(t,x0,x1,y,amp=40,p=1,col=FX.acc,lag=1.2,freq=60,lw=2){const pts=[];for(let j=0;j<=200;j++){const u=j/200;pts.push([lerp(x0,x1,u),y+Math.sin(u*freq)*envAt(t-(1-u)*lag)*amp*(1-u*.3)])}g.save();g.strokeStyle=col;g.lineWidth=lw;poly(pts,p);g.restore()}

// ---------- clean modern human silhouette (NEVER stick figures, NEVER Da Vinci / Vitruvian) ----------
// Standing front view, one closed smooth outline + head. Native box: x 380..700, y 468..1250 (centre x 540). s = scale.
let _SIL=null;
function silhouettePaths(){if(_SIL)return _SIL;const R=[[556,568],[559,590],[574,604],[610,614],[646,624],[666,642],[674,670],[678,740],[681,820],[683,880],[680,912],[685,944],[679,974],[666,984],[656,970],[656,932],[651,885],[644,820],[637,750],[630,700],[624,702],[616,760],[606,820],[606,862],[618,905],[624,960],[618,1050],[606,1130],[597,1200],[602,1224],[612,1240],[590,1248],[562,1246],[553,1230],[553,1150],[556,1050],[553,985],[546,956],[540,950]];
 const Lh=R.map(([x,y])=>[1080-x,y]).reverse().slice(1);const body=smoothC(R.concat(Lh).concat([R[0]]),8);const head=[];for(let j=0;j<=72;j++){const a=j/72*6.283-1.5708,lo=Math.max(0,Math.sin(a));head.push([540+Math.cos(a)*38*(1-.16*lo*lo),521+Math.sin(a)*(Math.sin(a)>0?52:47)])}
 return _SIL=[{pts:head,a:0,b:.16},{pts:body,a:.1,b:.62}]}
// v: 0..1 build — outline draws on (pen dot leads) 0..62%, solid gradient fill 55..85%, light sweep 78..100%, accent rim 80..100%.
// (cx,top) = where the head top lands; s = scale (1 => ~780 px tall). yaw = small 2.5D turn (-.6..6) for an orbit feel.
function silhouette(v,cx,top,s=1,yaw=0,o={}){const VS=silhouettePaths(),ink=o.ink||FX.FG,acc=o.acc||FX.acc;g.save();g.translate(cx,top);g.transform(Math.cos(yaw),Math.sin(yaw)*.07,0,1,0,0);g.scale(s,s);g.translate(-540,-470);g.lineCap='round';g.lineJoin='round';
 const path=()=>{g.beginPath();VS.forEach(q=>{g.moveTo(...q.pts[0]);q.pts.forEach(p=>g.lineTo(p[0],p[1]));g.closePath()})};
 const fl=io(P(v,.55,.85));if(fl>0){g.save();g.globalAlpha*=fl;const gr=g.createLinearGradient(0,470,0,1250);gr.addColorStop(0,o.top||'#24252A');gr.addColorStop(.55,o.mid||'#2E2622');gr.addColorStop(1,o.bot||'#6E3E22');g.fillStyle=gr;path();g.fill();
  g.save();path();g.clip();const sx=380+(P(v,.78,1)*1.6-.3)*360;const lg=g.createLinearGradient(sx-90,0,sx+90,0);lg.addColorStop(0,'rgba(255,214,170,0)');lg.addColorStop(.5,'rgba(255,214,170,.32)');lg.addColorStop(1,'rgba(255,214,170,0)');g.fillStyle=lg;g.fillRect(sx-200,440,400,840);g.restore();g.restore()}
 VS.forEach(q=>{const p=P(v,q.a,q.b);if(p<=0)return;g.strokeStyle=ink;g.lineWidth=2/s;poly(q.pts,p)});
 const rm=io(P(v,.8,1));if(rm>0){g.save();g.globalAlpha*=rm;g.strokeStyle=acc;g.lineWidth=2.5/s;g.beginPath();g.rect(560,440,200,840);g.clip();path();g.stroke();g.restore()}
 const act=VS.filter(q=>v>q.a&&v<q.b);if(act.length){const q=act[act.length-1],[x,y]=along(q.pts,P(v,q.a,q.b));g.fillStyle=acc;g.beginPath();g.arc(x,y,4/s,0,7);g.fill()}
 g.restore()}
// silhouette as a point cloud (outline + interior) for cloud() morphs, placed like silhouette()
function silhouettePts(cx,top,s=1,n=FX.N){const VS=silhouettePaths();const o=sampleStrokes(VS.map(q=>q.pts),n,5);const c=document.createElement('canvas');c.width=1080;c.height=1300;const x=c.getContext('2d');x.beginPath();VS.forEach(q=>{x.moveTo(...q.pts[0]);q.pts.forEach(p=>x.lineTo(...p));x.closePath()});x.fill();
 const d=x.getImageData(0,0,1080,1300).data,ins=[];for(let y=440;y<1280;y+=3)for(let X=380;X<700;X+=3)if(d[(y*1080+X)*4+3]>128)ins.push([X,y]);for(let i=0;i<n;i++)if(i%3==1)o[i]=ins[Math.floor(hash(i*.613+3)*ins.length)];
 return o.map(([X,Y])=>[cx+(X-540)*s,top+(Y-470)*s])}

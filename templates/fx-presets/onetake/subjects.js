// onetake subject generators: each returns exactly n points [x,y,z,c,nx,ny,nz]; c = colour slot 0 base / 1 accent / 2 accent2.
// Register your own: window.GEN.mine=(n,opts)=>[...]. Everything is theme-agnostic (colours come from CFG.theme).
(function(){
let sd=7;const rn=()=>((sd=(sd*16807)%2147483647)/2147483647);
const norm=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
function car(n,o={}){ // low wedge two-seater, nose +x. o:{flip,scale,dx,dy,dz,rotz}
 const ytop=u=>u<.35?.55+.3*(u/.35):.85-.73*Math.pow((u-.35)/.65,1.25),hw=u=>.62+.3*Math.sin(Math.PI*Math.min(u,.85)/.85)*.95;
 const out=[];const L=4.4;
 for(let i=0;i<n;i++){const r=rn();let x,y,z,c=0,nx=0,ny=1,nz=0;const u=rn();x=(u-.5)*L;
  if(r<.40){z=(rn()*2-1)*hw(u);y=ytop(u);const e=.01;const s=(ytop(Math.min(1,u+e))-ytop(Math.max(0,u-e)))/(2*e*L);[nx,ny,nz]=norm(-s,1,0);if(u>.22&&u<.52&&Math.abs(z)<hw(u)*.55)c=0;if(Math.abs(z)<.04)c=1}
  else if(r<.62){const sg=rn()<.5?-1:1;z=sg*hw(u);y=.12+rn()*(ytop(u)-.12);nx=0;ny=0;nz=sg;if(y<.15)c=1}
  else if(r<.82){const wx=[-1.35,1.35][rn()<.5?0:1],sg=rn()<.5?-1:1,a=rn()*6.283,rr=.3+rn()*.1;x=wx+Math.cos(a)*rr;y=.2+Math.sin(a)*rr;z=sg*(hw((wx/L)+.5)-.02+(rn()-.5)*.14);nx=0;ny=0;nz=sg;c=rr>.36?0:1}
  else if(r<.9){x=-2.05+rn()*.3;z=(rn()*2-1)*.8;y=ytop(.06)+.2+rn()*.04;nx=0;ny=1;nz=0;c=2}
  else if(r<.95){const sg=rn()<.5?-1:1;x=L/2-.05-rn()*.1;z=sg*rn()*.5;y=.2+rn()*.06;[nx,ny,nz]=[1,0,0];c=1}
  else{z=(rn()*2-1)*hw(u);y=.06;nx=0;ny=-1;nz=0}
  out.push([x,y,z,c,nx,ny,nz])}
 return tf(out,o)}
function tf(p,o={}){const s=o.scale||1,fl=o.flip?-1:1,cz=Math.cos(o.rotz||0),sz=Math.sin(o.rotz||0);
 return p.map(q=>{let [x,y,z,c,nx,ny,nz]=q;y-=.42;y*=fl;ny*=fl;let X=x*cz-y*sz,Y=x*sz+y*cz;let NX=nx*cz-ny*sz,NY=nx*sz+ny*cz;
  return [X*s+(o.dx||0),Y*s+(o.dy||0),z*s+(o.dz||0),c,NX,NY,nz]})}
function arch(n,o={}){const R=o.R||2.5,cy=o.cy??-.9,nc=Math.round(n*.68),out=[];
 for(let i=0;i<nc;i++){const th=(20+rn()*160)*Math.PI/180,z=(rn()*2-1)*1.05;out.push([R*Math.cos(th),cy+R*Math.sin(th),z,Math.abs(z)>.95?1:0,-Math.cos(th),-Math.sin(th),0])}
 const cp=car(n-nc,{flip:true,scale:.5,dy:cy+R-.32});return out.concat(cp)}
function rocket(n,o={}){const np=Math.round(n*.16),c=car(n-np,{});const out=c.slice();
 for(let i=0;i<np;i++){const t=rn(),x=-2.2-t*1.6,r=t*.55*rn();const a=rn()*6.283;out.push([x,-.1+Math.sin(a)*r,Math.cos(a)*r,2,1,0,0])}
 return out}
function ring(n,o={}){const R=o.R||1.7,fill=o.fill??.81,out=[];
 for(let i=0;i<n;i++){const r=rn();let a=rn(),rr,w=.07;if(r<.75){rr=R}else if(r<.9){rr=R*.72;w=.03}else{rr=R+.22+rn()*.08;a=Math.round(a*60)/60;w=.02}
  const th=Math.PI/2-a*6.283185;out.push([Math.cos(th)*(rr+(rn()-.5)*w*2),Math.sin(th)*(rr+(rn()-.5)*w*2),(rn()-.5)*.14,(r<.75&&a<fill)?1:0,Math.cos(th),Math.sin(th),0])}
 return out}
function text(n,o={}){const lines=o.lines||['TEXT'],w=900,h=700,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';const fs=Math.min(o.fs||260,w/(Math.max(...lines.map(l=>l.length))*.82));x.font=`900 ${fs}px ${o.font||'"Gothic A1"'}`;
 lines.forEach((l,i)=>x.fillText(l,w/2,h/2+(i-(lines.length-1)/2)*fs*1.15));const d=x.getImageData(0,0,w,h).data;const Pp=[];
 for(let y=0;y<h;y+=2)for(let X=0;X<w;X+=2)if(d[(y*w+X)*4+3]>128)Pp.push([X/w-.5,(h/2-y)/w]);
 const s=o.scale||4.2,out=[];for(let i=0;i<n;i++){const q=Pp[(rn()*Pp.length)|0];out.push([q[0]*s,q[1]*s+(o.dy||0),(rn()-.5)*.12,rn()<(o.acc??.14)?1:0,0,0,1])}return out}
function grid(n,o={}){const cols=o.cols||4,rows=o.rows||5,per=Math.floor(n/(cols*rows)),out=[];const cw=.82,ch=1.1,gx=.98,gy=1.3;
 for(let r=0;r<rows;r++)for(let q=0;q<cols;q++)for(let k=0;k<per;k++){const edge=rn()<.35;let u=rn()-.5,v=rn()-.5;if(edge){if(rn()<.5)u=(u<0?-.5:.5);else v=(v<0?-.5:.5)}
  out.push([(q-(cols-1)/2)*gx+u*cw,(r-(rows-1)/2)*gy+v*ch+(o.dy||0),(rn()-.5)*.05,edge&&(r*cols+q)%(o.hi||7)===0?1:0,0,0,1])}
 while(out.length<n)out.push(out[out.length-1]);return out}
function sphere(n,o={}){const R=o.R||1.5,out=[];for(let i=0;i<n;i++){const a=rn()*6.283,b=Math.acos(2*rn()-1);const nx=Math.sin(b)*Math.cos(a),ny=Math.cos(b),nz=Math.sin(b)*Math.sin(a);out.push([nx*R,ny*R,nz*R,rn()<.12?1:0,nx,ny,nz])}return out}
function cloud(n,o={}){const R=o.R||6,out=[];for(let i=0;i<n;i++){const a=rn()*6.283,b=Math.acos(2*rn()-1),r=R*Math.cbrt(rn());out.push([r*Math.sin(b)*Math.cos(a),r*Math.cos(b),r*Math.sin(b)*Math.sin(a),rn()<.1?1:0,0,0,1])}return out}
window.GEN={car,arch,rocket,ring,text,grid,sphere,cloud};
})();

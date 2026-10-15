// (5) Spreadsheet cells shatter -> error text -> cloud -> scatter plot + regression line (swarm line:true).
window.CFG={duration:11,beats:[0,2.5,5,7.5,9.5],swarm:{N:6000,line:true,stages:(tp,gp,sp,cp,N)=>[{pts:cp(N,7),shape:[1.6,.7]},{pts:gp(N),shape:[3.2,1.6],sz:1.4,calm:1},{pts:tp(['#N/A'],N)},{pts:cp(N,5)},{pts:sp(N),sz:.8}]},
build(S){const P=kf([[0,0],[S(1)-.6,1],[S(1)+.4,1],[S(2),2],[S(3)-.6,3],[S(3)+.6,4],[99,4]]);const mp=(f,lt,t)=>P(t);
return [{start:0,fx:'swarm',p:mp,dof:.4,texts:[{at:0,html:'표 안의 <span class="l">셀들이</span>',y:8,size:100}]},
 {start:S(2),fx:'swarm',p:mp,dof:.4,texts:[{at:S(2),html:'<span class="o">깨지고</span>',y:8,size:110}]},
 {start:S(3),fx:'swarm',p:mp,dof:.5,texts:[{at:S(3),html:'<span class="l">추세</span>가 보인다',y:8,size:110}]},
 takeaway(S,4,'swarm','숫자보다<br><span class="l">패턴.</span>',{p:mp,dof:.6})]}};

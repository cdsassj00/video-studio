// (2) Glass shard swarm: cloud -> text A -> vortex cloud -> text B. p = stage index (fractional = in flight).
window.CFG={duration:10,beats:[0,3,6,8.5],swarm:{N:7000,stages:(tp,gp,sp,cp,N)=>[{pts:cp(N,6)},{pts:tp(['첫 번째','문장'],N)},{pts:cp(N,5.5)},{pts:tp(['두 번째','문장'],N)}]},
build(S){const P=kf([[0,0],[S(1)-.6,1],[S(1)+.6,1],[S(2)-.4,2],[S(2)+.6,3],[99,3]]);const mp=(f,lt,t)=>P(t);
return [{start:0,fx:'swarm',p:mp,dof:.3,focus:.48,texts:[]},
 {start:S(1),fx:'swarm',p:mp,dof:.5,texts:[{at:S(1),html:'흩어졌다가',y:8,size:100}]},
 {start:S(2),fx:'swarm',p:mp,dof:.4,texts:[{at:S(2),html:'<span class="l">다시</span> 맞춰진다',y:8,size:110}]},
 endcard(S,3,{a:'끝 화면',b:'<span class="l">3초 유지.</span>',box:'📌 고정 댓글 확인'})]}};

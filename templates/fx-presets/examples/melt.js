// (1) SDF chrome melt: 10 chrome slabs smooth-union into one glowing core. p 0..1 = melt amount.
window.CFG={duration:9,beats:[0,2.5,5,7],build(S){const P=kf([[0,0],[S(1),.15],[S(2),.42],[S(2)+1.5,1],[99,1]]);const mp=(f,lt,t)=>P(t);
return [{start:0,fx:'melt',p:mp,focus:.5,texts:[{at:0,html:'흩어진 <span class="l">10개</span>가',y:8,size:110}]},
 {start:S(1),fx:'melt',p:mp,texts:[{at:S(1),html:'<span class="o">하나로</span> 녹는다',y:9,size:120}]},
 {start:S(2),fx:'melt',p:mp,dof:.4,texts:[{at:S(2),html:'<span class="l">녹이기.</span>',y:12,size:230}]},
 takeaway(S,3,'melt','더하기보다<br><span class="l">녹이기.</span>',{p:mp})]}};

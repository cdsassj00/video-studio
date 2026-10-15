// (3) Glass sphere cell division with refraction + RGB fringe; tint splits lime | orange; labels under each half.
window.CFG={duration:9,beats:[0,2.5,5.5,7.5],build(S){const P=kf([[0,0],[S(1),.3],[S(2),1],[99,1]]);const mp=(f,lt,t)=>P(t);
return [{start:0,fx:'mito',p:mp,texts:[{at:0,html:'하나가<br><span class="l">둘로</span> 갈라졌다',y:8,size:120}]},
 {start:S(1),fx:'mito',p:mp,dof:.6,texts:[{at:S(1),html:'갈라진 이유',y:9,size:110}]},
 {start:S(2),fx:'mito',p:mp,dof:.4,texts:[{at:S(2),raw:'<span class="tag" style="font-size:54px;margin-right:120px">A · 왼쪽</span><span class="otag" style="font-size:54px">B · 오른쪽</span>',y:63}]},
 question(S,3,'mito','여러분은','<span class="l">A</span>? <span class="o">B</span>?',{p:mp})]}};

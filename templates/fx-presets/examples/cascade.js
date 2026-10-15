// (4) Thumbnail card tunnel -> wall finale. Run with --list cards.json ([{f:"url or relative path", title}], 20-60 cards).
// p 0..1 = flythrough, 1..2 = cards assemble into a 4-col wall (staggered). Narrate categories over the flythrough.
window.CFG={duration:10,beats:[0,2,4,6,8.5],build(S){const C=kf([[0,0],[S(3),1],[S(4),2],[99,2]]);const cp=(f,lt,t)=>C(t);
const cat=(i,txt)=>({at:S(i),until:S(i+1)-.05,html:txt,y:9,size:96});
return [{start:0,fx:'cascade',p:cp,dof:.25,focus:.5,texts:[cat(0,'<span class="l">카테고리 A</span>'),cat(1,'<span class="l">카테고리 B</span>'),cat(2,'<span class="l">카테고리 C</span>'),
 {at:S(3),html:'<span class="l">전부</span> 한곳에',y:8,size:110},
 {at:S(4),raw:'<div style="display:inline-block;background:rgba(5,5,7,.86);border:4px solid #D4FF3A;border-radius:24px;padding:28px 44px"><div style="font-size:46px;color:#ddd;font-weight:800">조건 라벨</div><div style="font-size:150px;font-weight:900;color:#D4FF3A">가격·숫자</div><div style="font-size:36px;color:#bbb;font-weight:700">근거 · 출처 · 기준</div></div>',y:36}]}]}};

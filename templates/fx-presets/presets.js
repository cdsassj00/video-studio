// Generic scene helpers for engine.html. S(i)=start time of subtitle i. Copy is yours to write.
window.kf=(K)=>(t)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<=K[i][0]){const [a,pa]=K[i-1],[b,pb]=K[i];const x=(t-a)/Math.max(b-a,1e-4);const e=x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;return pa+(pb-pa)*e}return K[K.length-1][1]};
// end card held >=3 s on the rays background: big line + accent line + tag + box (e.g. link/where to find it)
window.endcard=(S,i,{a='제목',b='<span class="l">강조 문장.</span>',tag='',box=''}={})=>({start:S(i),fx:'rays',nosub:true,dof:0,mb:0,texts:[
 {at:S(i),html:a,y:13,size:120},{at:S(i)+.25,html:b,y:21,size:150},
 ...(tag?[{at:S(i)+.7,raw:`<span class="tag" style="font-size:52px;line-height:1.35">${tag}</span>`,y:47}]:[]),
 ...(box?[{at:S(i)+1.1,raw:`<span class="box" style="font-size:54px">${box}</span>`,y:62}]:[])]});
window.cta=(S,i,j,k,line,brand,action,box='')=>({start:S(i),fx:'rays',dof:0,mb:0,texts:[
 {at:S(i),html:line,y:12,size:96},
 {at:S(j),raw:`<span style="font-weight:900;font-size:150px;letter-spacing:-.04em;color:#fff">${brand}</span>`,y:30},
 {at:S(k),html:`<span class="l">${action}</span>`,y:42,size:150},
 ...(box?[{at:S(k)+.5,raw:`<span class="box" style="font-size:44px">${box}</span>`,y:58}]:[])]});
window.takeaway=(S,i,fx,html,extra={})=>({start:S(i),fx,dof:1,...extra,texts:[{at:S(i),raw:'<span class="otag" style="font-size:50px">시사점</span>',y:12},{at:S(i)+.15,html,y:19,size:118,stag:.05}]});
window.question=(S,i,fx,a,b,extra={})=>({start:S(i),fx,dof:1.2,...extra,texts:[{at:S(i),html:a,y:12,size:96},{at:S(i+1),html:b,y:20,size:140},{at:S(i+1)+.6,raw:'<span class="box" style="font-size:46px">댓글로 알려주세요 👇</span>',y:42}]});
// typed-prompt card ("이 장면, AI한테 이렇게 시켰어요")
window.prompt=(at,txt)=>({at,raw:`<div style="display:inline-block;text-align:left;font-family:'NanumGothicCoding',monospace;font-size:38px;color:#D4FF3A;background:rgba(10,10,12,.85);border:2px solid #333;border-radius:14px;padding:.6em .8em;max-width:860px;white-space:pre-wrap;line-height:1.4"><span style="color:#888">AI에게 &gt;</span> ${txt}<span style="opacity:.8">▍</span></div>`,y:44});

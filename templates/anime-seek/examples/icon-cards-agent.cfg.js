/* Explainer: floating 3dicons CC0 cards (spring-in, 3D tilt, bob = pure function of t, contact shadow) on a dark gradient.
   Topic: "AI 에이전트가 뭔가요" (beginner concept, no numbers). Cues from words.json. */
const D='assets/vendor/3dicons/png/';
window.CFG={duration:21.6,
 theme:{bg:'linear-gradient(170deg,#141a3a 0%,#0b0f24 60%,#1a1236 100%)',subY:1540,accent:'#7dd3fc',pink:'#f9a8d4',lime:'#bef264'},
 assets:Object.fromEntries(['target','notebook','mail','zoom','calculator','tick','shield','chat-bubble','computer','setting','tools','bulb','folder'].map(n=>[n,D+n+'.webp'])),
 build(c){
  const {AS,at,theme:T,assets,sfx}=c,S=AS.anime;
  const px=o=>{for(const k of ['top','left','width','height','fontSize'])if(typeof o[k]==='number')o[k]+='px';return o};
  c.el('',{inset:'0',background:'radial-gradient(circle at 70% 18%,rgba(125,211,252,.22),rgba(0,0,0,0) 45%),radial-gradient(circle at 15% 85%,rgba(249,168,212,.16),rgba(0,0,0,0) 40%)'});
  const scene=(a,b)=>{if(a>.5)sfx(a,'whoosh',.25);const d=c.el('',{inset:'0',opacity:0});AS.visible(d,a*1000,b?b*1000:0,220,260);return d};
  const text=(p,str,css,a,col)=>{const d=c.el(str,px(Object.assign({font:'900 92px/1.12 Pretendard',color:col||'#fff',textAlign:'center',width:'100%',left:0,opacity:0,whiteSpace:'pre',textShadow:'0 6px 30px rgba(0,0,0,.5)'},css)),p);
    AS.add(d,{opacity:[0,1],translateY:[30,0],duration:480,ease:'out(3)'},a*1000);return d};
  const bobs=[];
  // card: glass tile + icon + contact shadow; enters with spring 3D flip; bobs forever (onFrame)
  const card=(p,name,x,y,size,a,o={})=>{sfx(a,'whoosh',.3);sfx(a+.4,'hit',.4);
    const root=c.el('',px({left:x,top:y,width:size,height:size,perspective:'900px'}),p);
    const sh=c.el('',px({left:size*.12,top:size*1.0,width:size*.76,height:size*.12,borderRadius:'50%',background:'radial-gradient(rgba(0,0,0,.55),rgba(0,0,0,0) 70%)',filter:'blur(6px)'}),root);
    const tile=c.el(`<img src="${assets[name]}" style="width:80%;height:80%;object-fit:contain;mix-blend-mode:multiply">`,px({inset:0,borderRadius:size*.24+'px',display:'flex',alignItems:'center',justifyContent:'center',
      background:'#ffffff',boxShadow:'0 30px 60px rgba(0,0,0,.45), 0 0 0 3px rgba(255,255,255,.25), inset 0 -10px 24px rgba(15,23,42,.08)'}),root);
    root.style.opacity=0;
    AS.add(root,{opacity:[0,1],duration:220,ease:'linear'},a*1000);
    AS.add(tile,{rotateY:[o.fromRot??-70,0],rotateX:[18,0],scale:[.4,1],duration:900,ease:S.createSpring?S.createSpring({stiffness:170,damping:15}):'out(4)'},a*1000);
    AS.add(sh,{opacity:[0,1],scaleX:[.3,1],duration:700,ease:'out(3)'},a*1000);
    bobs.push({el:root,ph:o.ph??Math.random()*6,amp:o.amp??10});
    return root};
  // connector path drawn on (AS-free stroke tween)
  const link=(p,d,box,a,dur,col)=>{const e=c.el(`<svg width="${box[2]}" height="${box[3]}" viewBox="0 0 ${box[2]} ${box[3]}" style="overflow:visible"><path d="${d}" fill="none" stroke="${col||T.accent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="1" pathLength="1" opacity=".85"/></svg>`,px({left:box[0],top:box[1]}),p);
    AS.stroke(e.querySelector('path'),{at:a*1000,dur:dur*1000});return e};
  window.CFG.onFrame=t=>{bobs.forEach((b,i)=>{b.el.style.marginTop=(Math.sin(t*1.7+b.ph)*b.amp)+'px';})};
  const lab=(p,str,x,y,w,a,col,al='left')=>text(p,str,{left:x,top:y,width:w,fontSize:68,textAlign:al,color:col},a);

  // 1 title (0 - 1.9)
  const s1=scene(0,c.at('쉽게',0,1.7)+.2);
  text(s1,'AI 에이전트?',{top:300,fontSize:156},.1);
  card(s1,'chat-bubble',330,800,420,.5,{ph:0});
  // 2 AI 비서 (1.7 - 5.0)
  const s2=scene(c.at('쉽게',0,1.7),c.at('먼저',0,5.2)+.1);
  text(s2,'일을 대신 해주는',{top:240,fontSize:92,color:T.accent},c.at('쉽게',0,1.7)+.15);
  text(s2,'AI 비서',{top:360,fontSize:170},c.at('AI',1,3.6));
  card(s2,'computer',290,720,500,c.at('대신',0,2.8),{ph:1});
  card(s2,'setting',70,1010,240,c.at('해주는',0,3.1),{ph:2,amp:8,fromRot:70});
  card(s2,'folder',770,1030,240,c.at('비서예요.',0,4.2),{ph:3,amp:8});
  // 3 pipeline (5.2 - 14.6)
  const s3=scene(c.at('먼저',0,5.2),14.7);
  const tg=Math.max(c.at('목표를',0,5.7),5.45),pl=c.at('계획을',0,6.9),tl=c.at('메일이나',0,8.7),ck=c.at('결과를',0,11.3),fx=c.at('고쳐요.',0,13.6);
  text(s3,'에이전트는 이렇게 일해요',{top:100,fontSize:62,font:'800 62px/1.1 Pretendard',color:'#cbd5e1'},c.at('먼저',0,5.2)+.1);
  const X1=90,X2=690,SZ=300;
  card(s3,'target',X1,230,SZ,tg,{ph:0}); lab(s3,'1 목표',X1+SZ+40,330,500,tg+.2,T.accent);
  card(s3,'notebook',X2,560,SZ,pl,{ph:1}); lab(s3,'2 계획',60,660,600,pl+.2,T.pink,'right');
  card(s3,'mail',90,900,230,tl,{ph:2}); card(s3,'zoom',380,900,230,tl+.55,{ph:3,amp:8}); card(s3,'calculator',670,900,230,tl+1.0,{ph:4,amp:8});
  lab(s3,'3 도구를 직접 써요',40,1150,1000,tl+.3,T.lime,'center');
  card(s3,'tick',X2+30,1250,240,ck,{ph:5}); lab(s3,'4 확인',60,1330,600,ck+.2,'#fde68a','right');
  // loop arrow (틀리면 스스로 고쳐요) around the check card
  link(s3,'M 20 150 C -40 40, 120 -60, 250 30 M 250 30 L 195 20 M 250 30 L 252 88',[X2-40,1215,280,190],fx,.8,'#fb7185');
  text(s3,'틀리면 다시!',{top:1410,fontSize:60,color:'#fb7185',left:60,width:600,textAlign:'right'},fx+.1);
  // 4 human sets goal (14.4 - 16.3)
  const s4=scene(c.at('사람은',0,14.5)-.05,c.at('다만',0,16.3)+.05);
  text(s4,'사람은\n목표만 정하면 OK',{top:250,fontSize:100},c.at('사람은',0,14.5));
  card(s4,'target',290,760,500,c.at('목표만',0,14.8),{ph:1});
  // 5 takeaway: human checks the big decisions (16.3 - 18.7)
  const s5=scene(c.at('다만',0,16.3),c.at('어떤',0,18.8)+.05);
  text(s5,'중요한 결정은',{top:250,fontSize:96,color:T.accent},c.at('중요한',0,16.5));
  text(s5,'사람이 확인!',{top:380,fontSize:150,color:'#fff'},c.at('사람이',0,17.5));
  card(s5,'shield',290,740,500,c.at('결정은',0,16.8),{ph:2});
  // 6 viewer question (18.7 - end)
  const s6=scene(c.at('어떤',0,18.8)-.05,0);
  text(s6,'어떤 일을\n맡기고 싶나요?',{top:260,fontSize:128,color:T.pink},c.at('어떤',0,18.8));
  card(s6,'chat-bubble',330,830,420,c.at('맡기고',0,19.4),{ph:3});
  text(s6,'댓글로 알려주세요',{top:1380,fontSize:62,font:'700 62px/1.1 Pretendard',color:'#cbd5e1'},c.at('싶으세요?',0,19.7));
 }};

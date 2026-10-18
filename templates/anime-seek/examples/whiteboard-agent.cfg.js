/* Whiteboard explainer: kitbitz CC0 illustrations drawn on stroke by stroke (AS.draw), then coloured in.
   Topic: "AI 에이전트가 뭔가요" (concept explainer for beginners, no claims/numbers). Cues come from words.json. */
const K='assets/vendor/kitbitz/svg/';
const HOLD=.4;window.ANCHORS=['챗봇','에이전트는','말만','이제는','여러분은'];   // word that starts scenes 2..6; retime.cjs delays narration there when a draw needs more time
   // rule: scene length >= draw end + HOLD  (see ../README.md)
window.CFG={duration:W=>W.length?W[W.length-1].end+1.6:24,
 theme:{bg:'#fbf9f3',subY:1500,subColor:'#1b1b1b',subShadow:'none',ink:'#1b1b1b',blue:'#2563eb',red:'#e11d48',green:'#16a34a'},
 assets:{terminal:K+'cyberpunk-computer-terminal.svg',radio:K+'ruins-radio-console.svg',robot:K+'space-robot-control-panel.svg',
   target:K+'medieval-bullseye-target-with-arrows.svg',map:K+'pirate-treasure-map-scroll.svg',clock:K+'interior-wall-clock.svg',
   cabinet:K+'interior-filing-cabinet.svg',chest:K+'pirate-treasure-chest-with-jewels.svg',warn:K+'city-warning-sign.svg'},
 build(c){
  const {AS,at,theme:T,sfx}=c,S=AS.anime;
  const paper=c.el('',{inset:'0',background:'radial-gradient(ellipse at 30% 20%,rgba(0,0,0,0) 40%,rgba(120,100,60,.10) 100%)',zIndex:0});
  const T0=(m,n,d)=>at(m,n,d)*1000;
  // scene container with fade in/out
  const REP=window.REPORT=[];let cur=null;
  const scene=(a,b)=>{if(a>.5)sfx(a,'tick',.3);const d=c.el('',{inset:'0'});cur=d;d._a=a;d._b=b;d._need=0;d._end=0;REP.push(d);return d};
  const track=(d,t0,t1)=>{d._need=Math.max(d._need,t1)};
  const fin=()=>{REP.forEach(d=>{const b=d._b?Math.max(d._b,d._need+HOLD):0;d._fb=b;AS.visible(d,d._a*1000,b?b*1000:0,200,250)});
    window.REPORT=REP.map(d=>({a:d._a,nominalEnd:d._b,drawEnd:d._need,end:d._fb,hold:d._fb?d._fb-d._need:null}))};
  const px=o=>{for(const k of ['top','left','width','fontSize'])if(typeof o[k]==='number')o[k]+='px';return o};
  const text=(parent,str,css,a,col)=>{const d=c.el(str,px(Object.assign({font:'400 96px/1.1 BHS',color:col||T.ink,textAlign:'center',width:'100%',left:0,opacity:0,whiteSpace:'pre'},css)),parent);
    AS.add(d,{opacity:[0,1],translateY:[24,0],scale:[.9,1],duration:420,ease:'out(3)'},a*1000);return d};
  const ill=(parent,name,x,y,w,a,dur,o={})=>{const d=c.svg(name,{left:x+'px',top:y+'px',width:w+'px',height:(o.h||w)+'px',transform:'rotate('+(o.rot||0)+'deg)'},parent);
    AS.draw(d.querySelector('svg'),{at:a*1000,dur:dur*1000,stroke:T.ink,strokeWidth:o.sw||4.5});
    const L=AS.lastDraw;sfx(L.start/1000,'scribble',.5,(L.strokeEnd-L.start)/1000);track(parent,0,L.end/1000);   // swish = exactly the line-draw
    if(o.bob)AS.add(d,{translateY:[0,-10],duration:1,ease:'linear'},0);return d};
  // marker stroke (underline / X / arrow) drawn on
  const mark=(parent,pathD,box,col,a,dur,w=10)=>{sfx(a,'scribble',.4,dur);track(parent,0,a+dur);const d=c.el(`<svg viewBox="0 0 ${box[2]} ${box[3]}" width="${box[2]}" height="${box[3]}" style="overflow:visible"><path d="${pathD}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></svg>`,{left:box[0]+'px',top:box[1]+'px'},parent);
    AS.stroke(d.querySelector('path'),{at:a*1000,dur:dur*1000});return d};

  // ---- 1  title + computer (0 - 3.4)
  const s1=scene(0,c.at('챗봇',0,1.7)-.1);
  text(s1,'AI 에이전트?',{top:260,fontSize:150,color:T.ink},.1);
  mark(s1,'M 60 14 C 220 -4, 420 22, 640 4',[220,430,700,30],T.blue,.9,.7,12);
  ill(s1,'terminal',340,640,400,.3,1.3,{h:560});
  text(s1,'초보자용 설명',{top:1260,fontSize:64,color:'#555',font:'700 64px/1.1 Pretendard'},1.4);
  // ---- 2  chatbot = radio that only talks (1.7 - 4.2)
  const s2=scene(c.at('챗봇',0,1.7)-.1,c.at('에이전트는',0,4.2)-.1);
  text(s2,'챗봇',{top:250,fontSize:130,color:T.blue},c.at('챗봇',0,1.7));
  ill(s2,'radio',200,520,680,c.at('물어보면',0,2.2),1.2,{h:500});
  [0,1,2].forEach(i=>mark(s2,`M ${i*34} ${40-i*14} Q ${60+i*34} ${-10-i*14} ${i*34} ${-40-i*14}`,[800+i*10,760,120,100],T.blue,c.at('말로',0,3)+i*.12,.35,9));
  text(s2,'말로 답해요',{top:1230,fontSize:84},c.at('말로',0,3));
  // ---- 3  agent (4.2 - 12.9)
  const s3=scene(c.at('에이전트는',0,4.2)-.1,c.at('말만',0,12.7)-.1);
  text(s3,'에이전트',{top:170,fontSize:130,color:T.red},c.at('에이전트는',0,4.2));
  ill(s3,'robot',390,330,300,c.at('달라요',0,4.8),1.2,{h:300});
  const cells=[['target','목표',140,640,'목표를'],['map','계획',640,640,'계획을'],['terminal','도구',140,1010,'컴퓨터로'],['clock','확인·재시도',640,1010,'결과를']];
  const colr=[T.red,T.blue,T.green,'#f59e0b'];
  cells.forEach(([n,lab,x,y,m],i)=>{const t=c.at(m,0,5.7+i*1.5);
    c.el(`<div style="font:900 70px/1 BHS;color:${colr[i]};opacity:.9">${i+1}</div>`,{left:(x-8)+'px',top:(y-4)+'px'},s3);
    ill(s3,n,x+40,y+10,230,t,1.0,{h:230});
    text(s3,lab,{left:(x-30)+'px',width:'330px',top:(y+252)+'px',fontSize:54,font:'900 54px/1.1 Pretendard'},t+.6,colr[i]);});
  // loop arrow (다시)
  mark(s3,'M 20 90 C 20 10, 120 0, 200 40 L 170 6 M 200 40 L 160 62',[860,1080,220,110],T.red,c.at('다시',0,11.8),.7,9);
  // ---- 4  takeaway: talk AI -> work AI (12.7 - 15.7)
  const s4=scene(c.at('말만',0,12.7)-.1,c.at('이제는',0,15.6)-.1);
  ill(s4,'radio',60,560,400,c.at('말만',0,12.7),.9,{h:300});
  mark(s4,'M 20 20 L 330 360 M 330 20 L 20 360',[90,520,380,380],T.red,c.at('아니라,',0,13.7),.5,14);
  mark(s4,'M 0 60 L 140 60 M 100 20 L 150 60 L 100 100',[455,640,160,120],T.ink,c.at('일하는',0,14.3),.5,10);
  ill(s4,'robot',640,430,380,c.at('일하는',0,14.3)+.1,1.2,{h:460});
  text(s4,'말하는 AI → 일하는 AI',{top:1150,fontSize:92,color:T.ink},c.at('일하는',0,14.3)+.4);
  mark(s4,'M 0 8 C 160 -6, 380 14, 600 2',[240,1262,620,20],T.blue,c.at('AI예요.',0,14.6)+.3,.6,12);
  // ---- 5  질문 대신 일을 맡긴다 (15.6 - 18.4)
  const s5=scene(c.at('이제는',0,15.6)-.1,c.at('여러분은',0,18.4)-.1);
  text(s5,'질문  →  일 맡기기',{top:300,fontSize:96},c.at('질문',0,16.1));
  ill(s5,'chest',250,560,580,c.at('일을',0,17.1),1.3,{h:600});
  mark(s5,'M 0 8 C 160 -6, 380 14, 520 2',[280,300+135,540,20],T.red,c.at('맡기는',0,17.3),.6,12);
  // ---- 6  viewer question (18.4 - end)
  const s6=scene(c.at('여러분은',0,18.4)-.1,0);
  text(s6,'어떤 일을\n맡기고 싶나요?',{top:330,fontSize:128,color:T.blue},c.at('여러분은',0,18.4));
  ill(s6,'target',340,870,400,c.at('어떤',0,19.1),1.2,{h:400});
  text(s6,'댓글로 알려주세요',{top:1330,fontSize:62,font:'700 62px/1.1 Pretendard',color:'#555'},c.at('싶나요?',0,19.9));
  fin();
 }};

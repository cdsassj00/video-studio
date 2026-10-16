// onetake sample cfg — NEW TESLA ROADSTER reveal (facts: episodes/onetake-roadster/facts.md). All look/theme values are config.
const K=(t,pos,look,fov=34,sfx)=>({t,pos,look,fov,sfx});
window.CFG={duration:29.9,N:9000,shardSize:.055,fadeOut:true,floorY:-.62,
 theme:{bg:'#07090c',ink:'#f1f3f6',accent:'#7fd0ff',accent2:'#ffb35c',shard:'#d6dbe2',font:'"Gothic A1", sans-serif',logo:''},
 // 4) finish pass — each switch defaults ON
 finish:{grain:.07,bloom:.4,vignette:.45,reflections:true,shadows:true,motionBlur:1,shake:.015},
 // 1) subjects morph into each other while ONE camera path keeps moving (no cuts). at=morph start, dur=morph length
 subjects:[
  {gen:'cloud',at:0,dur:1,sz:1,spread:3},
  {gen:'car',at:.05,dur:1.4,sz:1,spread:2.6},
  {gen:'arch',at:6.5,dur:1.3,sz:1,spread:3.2},
  {gen:'rocket',at:8.9,dur:1.0,sz:1,lift:1.1,spread:2.2},
  {gen:'ring',at:11.0,dur:1.0,sz:1,lift:.9,spread:2},
  {gen:'text',o:{lines:['2017'],scale:4.4,dy:1.0},at:16.6,dur:1.0,sz:1.1,lift:1.0,spread:1.8},
  {gen:'text',o:{lines:['2028'],scale:4.4,dy:1.0,acc:.3},at:19.5,dur:.9,sz:1.1,lift:1.0,spread:1.8},
  {gen:'grid',o:{cols:4,rows:5,hi:7},at:21.8,dur:1.2,sz:1.15,lift:1.4,spread:3},
  {gen:'car',at:26.5,dur:1.3,sz:1,spread:2.6,swirl:.35}],
 camera:[K(0,[-10,2,12],[0,0,0],38),K(1.6,[-9,3.2,14],[0,-.9,0]),K(3.6,[3,2.8,14],[0,-.9,0],34,'whoosh'),K(5.6,[10,2.6,11],[0,-.6,0]),
  K(7.0,[4,1.5,11],[0,.8,0],34,'whoosh'),K(8.6,[-1,.5,12],[0,1,0],36),K(9.9,[-8,2.2,13],[0,1.0,0],34,'whoosh'),K(11.4,[0,.8,13],[0,.7,0],34,'whoosh'),
  K(13.5,[2.5,1,10],[0,.7,0]),K(16,[-2.5,.9,9.5],[0,.8,0]),K(17.3,[0,1,10],[0,1,0],34,'whoosh'),K(20,[1.5,1.2,10.5],[0,1,0]),
  K(22,[0,1,17],[0,1.3,0],34,'whoosh'),K(24.5,[-2.5,1.4,16],[0,1.3,0]),K(26,[0,3,23],[0,-.2,0],34,'whoosh'),K(27.8,[-8,2.2,14],[0,-.9,0]),K(30.5,[-9,1.6,12],[0,0,0],36)],
 // 2) narration-synced reactions: match = exact word (punctuation ignored) or RegExp, resolved against words.json timestamps
 reactions:[
  {match:'날았습니다',type:'pulse'},{match:'이천이십팔',type:'pulse'},{match:'구',nth:1,type:'pulse'},
  {match:'한',type:'roll',deg:360,dur:.95},
  {match:'영점',type:'count',from:0,to:.81,dec:2,suffix:'초',dur:1.3,hold:4.2,y:40,ticks:12},
  {match:'일',type:'count',from:0,to:1.9,dec:1,suffix:'초',dur:.9,hold:2.4,y:57,size:150,ticks:8},
  {match:'주장한',type:'split'},{match:'않았어요',type:'split'},
  ...['거꾸로','시월','영점','팔일','주장한','없고','승인되지','없어요'].map(m=>({match:m,type:'highlight'}))],
 wordMap:(w,i,W)=>{const p=i?W[i-1].word:'';return ({'시월':'10월','십오일':'15일','영점':'0.','팔일':'~81','초.':'~초.','육십':'60','이천십칠':'2017','년엔':'~년엔','점':'~.','초라고':'~초라고','이천이십팔':'2028','년이라는데,':'~년이라는데,','년':'~년'})[w]??(w==='일'&&p==='년엔'?'1':w==='구'?(p==='점'?'~9':'9'):w)},
 texts:[
  {at:.3,until:3.2,html:'TESLA ROADSTER · NEW',y:7,size:40,color:'var(--accent)'},
  {at:3.6,until:8.2,html:'2026.10.15 · McGregor, Texas',y:7,size:40},
  {at:11.4,until:16.6,html:'0–60 MPH · 테슬라 주장',y:20,size:46,color:'var(--accent)'},
  {at:17.0,until:19.8,html:'2017 발표 사양 · 0–60 mph',y:20,size:42},
  {at:19.8,until:21.8,html:'양산 목표 · 머스크 발언',y:20,size:42,color:'var(--accent)'},
  {at:22,until:27,html:'가격 · 출시일 미공개',y:7,size:42},{at:24.3,until:27,html:'비행 버전 · 공공도로 미승인',y:12,size:38,color:'var(--accent2)'}],
 source:'출처: The Verge · Car and Driver (2026.10.16) · 수치는 테슬라 주장',sourceAt:24};

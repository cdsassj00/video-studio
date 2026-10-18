/* anime-seek v1 — deterministic anime.js v4 adapter for per-frame headless rendering (video-studio v2.9.0, generic).
 * Needs ../vendor/animejs/anime.umd.min.js loaded first (global `anime`). MIT notice: ../vendor/animejs/LICENSE.md
 *
 *   const AS = AnimeSeek.create({duration:30000});     // ms; main loop is OFF, nothing runs unless you call seek()
 *   AS.add(targets, params, atMs)                      // anime.animate(...) placed on the master timeline (paused)
 *   AS.draw(svgRoot, {at,dur,stagger,ease,fill})       // line-draw every path/rect/circle/line, then fade the fill in
 *   AS.seek(ms)                                        // pure function of ms: any order, any number of times
 * Rules: use only time-based tweens (no loop:true/alternate callbacks with side effects, no onUpdate that reads wall clock);
 * helpers: AS.anime.stagger / .createSpring / .svg. Use AS.stroke()/AS.draw() for dash tweens (a bare tween writes '1px', which pathLength does not scale). */
(function(g){
  const A=g.anime; if(!A) throw new Error('anime-seek: load anime.umd.min.js first');
  // headless safety: no rAF loop, no visibility pause, no global time scaling
  if(A.engine){A.engine.useDefaultMainLoop=false;A.engine.pauseOnDocumentHidden=false;if(A.engine.timeUnit!==undefined)A.engine.timeUnit='ms'}
  const NS='http://www.w3.org/2000/svg';
  function create(o={}){
    const tl=A.createTimeline({autoplay:false,defaults:{ease:'out(3)'},...(o.timeline||{})});
    let last=-1;
    const api={anime:A,timeline:tl,duration:o.duration||0,
      add(targets,params,at=0){tl.add(targets,params,at);return api},
      set(targets,props,at=0){tl.set(targets,props,at);return api},
      call(fn,at=0){tl.call(fn,at);return api},
      seek(ms){ms=Math.max(0,Math.min(ms,api.duration||ms));tl.seek(ms,true);last=ms;return api},
      /* show el from a to b (ms): ONE keyframed opacity tween. Never put two tweens on the same property of one target
         (a fade-in + a later fade-out): rewinding past the later one leaves its end state behind. Use keyframes. */
      visible(el,a,b,inMs=200,outMs=250){el.style.opacity=0;
        const kf=[{from:0,to:1,duration:inMs,ease:'linear'}];
        if(b){kf.push({to:1,duration:Math.max(1,b-a-inMs-outMs),ease:'linear'},{to:0,duration:outMs,ease:'linear'})}
        tl.add(el,{opacity:kf},a);return api},
      /* draw ONE path on (marker underline, arrow, connector): unitless dash values so pathLength scaling stays valid */
      stroke(path,p={}){path.setAttribute('pathLength','1');path.style.strokeDasharray='1 1';path.style.strokeDashoffset='1';path.style.strokeOpacity='0';
        const at=p.at||0,dur=p.dur||600;   /* opacity 0 until the stroke starts: a round-cap dash of length 0 would show as a dot */
        tl.add(path,{strokeOpacity:[0,1],duration:1,ease:'linear'},at);
        tl.add(path,{strokeDashoffset:[1,0],duration:dur,ease:p.ease||'out(2)'},at);
        api.lastDraw={start:at,strokeEnd:at+dur,end:at+dur};return api},
      /* line-draw an inlined <svg>: stroke offset 1->0 per shape (staggered), then fill fades 0->1 (the "colour-in") */
      draw(svg,p={}){
        const at=p.at||0,dur=p.dur||1200,gap=p.stagger??Math.min(60,.5*dur/ Math.max(1,svg.querySelectorAll('path,rect,circle,ellipse,polygon,line').length));
        const els=[...svg.querySelectorAll('path,rect,circle,ellipse,polygon,line')].filter(e=>!e.closest('defs,clipPath,mask,filter'));
        const vb=svg.viewBox&&svg.viewBox.baseVal,bb=svg.getBoundingClientRect(),sc=vb&&vb.width?Math.min(bb.width/vb.width,bb.height/vb.height)||1:1;
        const stroke=p.stroke||'#1b1b1b',sw=(p.strokeWidth||2.4)/sc,   /* strokeWidth is in SCREEN px; non-scaling-stroke would break pathLength dashes */
        fillDur=p.fillDur||Math.round(dur*.55);
        let sEnd=0,end=0;
        els.forEach((e,i)=>{
          const keep=e.getAttribute('fill')||'';e.dataset.fill=keep;
          e.setAttribute('pathLength','1');
          e.style.stroke=stroke;e.style.strokeWidth=sw;e.style.strokeLinecap='round';e.style.strokeLinejoin='round';
          e.style.strokeDasharray='1 1';e.style.strokeDashoffset='1';e.style.strokeOpacity='0';
          const fo=e.getAttribute('fill-opacity');e.style.fillOpacity='0';e._fo=fo===null?1:+fo;
          const t0=at+i*gap,sd=Math.max(250,dur-i*gap*.5),fillAt=at+dur*.6+i*gap*.5,fadeAt=at+dur+fillDur*.5+i*gap*.6;
          /* ONE keyframed strokeOpacity tween: 0 (hidden, no round-cap dots) until this path starts, 1 while drawing, fade-out after the colour-in */
          const kf=[{from:0,to:0,duration:Math.max(1,t0-at),ease:'linear'},{to:1,duration:1,ease:'linear'}];
          if(p.fadeStroke!==false)kf.push({to:1,duration:Math.max(1,fadeAt-t0-1),ease:'linear'},{to:0,duration:350,ease:'linear'});
          tl.add(e,{strokeOpacity:kf},at);
          tl.add(e,{strokeDashoffset:[1,0],duration:sd,ease:p.ease||'out(2)'},t0);   /* out(2): fast first segment, not a slow dotted start */
          tl.add(e,{fillOpacity:[0,e._fo],duration:fillDur,ease:'linear'},fillAt);
          sEnd=Math.max(sEnd,t0+sd);end=Math.max(end,t0+sd,fillAt+fillDur,p.fadeStroke!==false?fadeAt+350:0);
        });
        api.lastDraw={start:at,strokeEnd:sEnd,end};   /* ms: swish SFX = start..strokeEnd; scene must last >= end + hold */
        return api;
      }
    };
    return api;
  }
  g.AnimeSeek={create,version:'1.0'};
})(window);

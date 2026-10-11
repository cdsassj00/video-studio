// Motion storyboard. One scene per spoken beat (12-18 scenes for a 42-48 s short).
// draw(g, lt, S): g = 1080x608 stage context, lt = seconds since scene start, S.t = global time, S.dur, S.p (0..1).
// Times come from the narration: M.w('단어', nth) = start of the nth word containing '단어'.
// Keep key content above stage y≈440 (subtitles cover stage y≈480-570). Pure functions of time only:
// no Math.random / Date.now — use M.rnd(i, salt); precompute physics with M.sim({...}) in prepare().
// Techniques: see styles/motion/CATALOG.md. Full worked example: examples/motion-panicbar/scenes.js.
MS.episode({
  tail: 0.6,
  flashes: (M) => [],
  shakes: (M) => [],
  hits: (M) => [],
  scenes(M) {
    const { C, E, prog, lerp, txt, f, drawPoly, rect, arrow, ping, stamp, kinetic, counter, comma, NUM } = M;
    const words = window.EPISODE_DATA.words;
    const end = words[words.length - 1].end;
    const third = (k) => words[Math.min(words.length - 1, Math.floor(words.length * k / 3))].start;
    return [
      { id: 1, start: 0, label: '오늘의 물건', tr: 'cut', draw(g, lt) {
        // close-up of the everyday object: draw it in with a pen line
        drawPoly(g, rect(390, 120, 300, 260), prog(lt, 0, 1.2), { width: 6 });
        ping(g, 540, 250, lt - 1.2, { r1: 180 });
      } },
      { id: 2, start: third(1), label: '그날', tr: 'iris', draw(g, lt) {
        kinetic(g, ['그날,', '무슨', '일이?'], 540, 260, lt, { font: f(900, 96) });
      } },
      { id: 3, start: third(2), label: '숫자', tr: 'push', draw(g, lt) {
        // counter + a bar that fills with it (a number is never text alone: give it an event)
        txt(g, comma(counter(0, 100, E.outCubic(prog(lt, 0, 1.5)))), 540, 250, { font: f(900, 180, NUM), color: C.yel });
        drawPoly(g, [[290, 360], [790, 360]], E.outCubic(prog(lt, 0, 1.5)), { width: 12, color: C.yel });
      } },
      { id: 4, start: Math.max(third(2) + 1, end - 4), label: '다음에 보면', tr: 'fade', draw(g, lt) {
        stamp(g, '그래서 지금', 540, 250, lt - 0.2, { color: C.green, size: 72 });
        ping(g, 540, 250, lt - 0.2, { color: C.green, r1: 220 });
      } },
    ];
  },
});

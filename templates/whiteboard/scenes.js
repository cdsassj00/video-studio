// Whiteboard storyboard (motion engine + whiteboard.js). One scene per spoken beat.
// draw(g, lt, S): g = 1080x608 stage (paper), lt = seconds since scene start, S.t = global time.
// WB.seq(g, lt, [[start, dur, (p) => WB.xxx(g, ..., p)], ...]) draws items stroke by stroke and returns the pen tip;
// WB.hand(g, tip) puts the marker hand there (omit it for a clean look). Everything is a pure function of time.
// Keep key content inside stage y 80..440 (subtitles below, chapter tag top-left in landscape).
// API + patterns: styles/whiteboard/NOTES.md. Shapes: circle box bar person door house building bulb gear clock doc key chip chat star arrowR.
MS.episode({
  tail: 0.6,
  hits: (M) => [],
  scenes(M) {
    const { prog, E } = M; const C = WB.C;
    const words = window.EPISODE_DATA.words;
    const end = words[words.length - 1].end;
    const at = (k) => words[Math.min(words.length - 1, Math.floor(words.length * k))].start;   // replace with M.w('단어')
    return [
      { id: 1, start: 0, label: '질문', tr: 'cut', draw(g, lt) {
        const tip = WB.seq(g, lt, [
          [0.2, 0.9, (p) => WB.shape(g, 'bulb', 300, 250, 150, p)],
          [1.0, 0.9, (p) => WB.write(g, '왜 그럴까?', 480, 250, p, { size: 96 })],
          [1.9, 0.4, (p) => WB.underline(g, 480, 860, 280, p, { color: C.red })],
        ]);
        WB.hand(g, tip);
      } },
      { id: 2, start: at(0.33), label: '원인', tr: 'wipe', draw(g, lt) {
        const tip = WB.seq(g, lt, [
          [0.0, 0.8, (p) => WB.box(g, 140, 150, 300, 200, p)],
          [0.6, 0.5, (p) => WB.write(g, '원인', 220, 270, p, { size: 70 })],
          [1.1, 0.6, (p) => WB.arrow(g, 460, 250, 620, 250, p, { color: C.blue })],
          [1.6, 0.8, (p) => WB.write(g, '결과', 660, 270, p, { size: 70, color: C.blue })],
          [2.4, 0.5, (p) => WB.circleAround(g, 730, 245, 120, 80, p)],
        ]);
        WB.hand(g, tip);
      } },
      { id: 3, start: at(0.66), label: '숫자', tr: 'wipe', draw(g, lt) {
        const tip = WB.seq(g, lt, [
          [0.0, 1.0, (p) => WB.write(g, '100', 300, 280, p, { size: 180, color: C.red })],
          [1.0, 0.6, (p) => WB.highlight(g, 290, 160, 330, 150, p)],
          [1.4, 0.8, (p) => WB.note(g, 700, 140, 260, 200, '핵심\n숫자', p, { size: 64 })],
        ]);
        WB.hand(g, tip);
      } },
      { id: 4, start: Math.max(at(0.66) + 1, end - 3.5), label: '정리', tr: 'fade', draw(g, lt) {
        const tip = WB.seq(g, lt, [
          [0.1, 0.5, (p) => WB.check(g, 300, 250, 60, p)],
          [0.5, 0.9, (p) => WB.write(g, '한 줄 결론', 400, 270, p, { size: 84 })],
        ]);
        WB.hand(g, tip);
      } },
    ];
  },
});

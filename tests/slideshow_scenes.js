// DELIBERATELY BAD (core/rules/no-slideshow.md): the "slides → video" failure. Each scene is a static page; the only
// motion is the full-frame transition between them. `python -m studio scenecheck tests/slideshow_scenes.js` must flag it.
MS.episode({
  tail: 0.6,
  scenes(M) {
    const { C, txt, f } = M;
    const page = (g, title, body) => { g.fillStyle = '#fff'; g.fillRect(60, 40, 960, 520); txt(g, title, 540, 140, { font: f(900, 64), color: '#111' }); txt(g, body, 540, 300, { font: f(500, 40), color: '#333' }); };
    return [
      { id: 1, start: 0, tr: 'cut', label: '슬라이드 1', draw(g) { page(g, 'AI 에이전트란?', '스스로 계획하고 실행하는 AI'); } },
      { id: 2, start: 4, tr: 'fade', label: '슬라이드 2', draw(g) { page(g, '왜 중요한가', '업무 자동화 범위가 넓어짐'); } },
      { id: 3, start: 8, tr: 'push', label: '슬라이드 3', draw(g) { txt(g, '핵심 3가지', 540, 250, { font: f(900, 96), color: C.yel }); } },
      { id: 4, start: 11, tr: 'wipe', label: '슬라이드 4', draw(g, lt) { txt(g, '1. 계획', 540, 200 - Math.min(0, lt), { font: f(800, 72) }); } },
      { id: 5, start: 14, tr: 'fade', label: '슬라이드 5', draw(g, lt) { txt(g, '2. 실행', 540, 200 - Math.min(0, lt), { font: f(800, 72) }); } },
    ];
  },
});

// video-studio 2.1.0 demo: K.morphCard (one card morphs chip -> search -> modal -> chart -> button on a closed-form
// spring), spring scene transition, beat-grid snap. Flip SPRING to false to get the "before" look (old inOutCubic
// easing, no overshoot) for comparisons — everything else is identical.
// S1 0-2.6 s  IDEA: one window   HERO: chip -> search bar on '창' (snappy spring, ~2% overshoot)
// S2 w6-w20   IDEA: same card changes job   HERO: search -> modal (w10) -> chart (w14) -> button (w17); contents crossfade 0.15/0.22 s
// S3 w20 snapped to the 120 BPM grid (b20 = 10.0 s)   IDEA: card, not pages   HERO: versus, push transition on a gentle spring
const SPRING = true;
const SP = SPRING ? 'snappy' : 'cubic';
const PLAN = [
  { id: 1, kind: 'morphCard', start: 0, tr: 'cut', label: 'AI 도구 = 창 하나',
    opts: { states: ['chip', 'search'], tS1: 'w3', spring: SP, query: 'AI에게 물어보기…' } },
  { id: 2, kind: 'morphCard', start: 'w6', tr: 'fade', label: '검색 → 답변 → 차트 → 버튼', ...(SPRING ? { ease: 'spring' } : {}),
    opts: { states: ['search', 'modal', 'chart', { kind: 'button', label: '실행' }], tS1: 'w10', tS2: 'w14', tS3: 'w17', spring: SP,
      query: '이번 달 매출 정리해 줘', title: '답변', chartTitle: '월별 매출' } },
  { id: 3, kind: 'versus', start: 'w20', tr: 'push', label: '페이지가 아니라 카드 하나', ...(SPRING ? { ease: 'springGentle', trd: 0.5, snap: true } : {}),
    opts: { heading: '', a: ['화면', '넘김'], b: ['카드', '모핑'], tA: 'w21', tX: 'w23', tB: 'w24' }, hit: true },
];
MS.episode({
  tail: 0.6,
  flashes: (M) => [],
  shakes: (M) => [],
  hits: (M) => M.planHits(PLAN),
  scenes: (M) => M.planScenes(PLAN),
});

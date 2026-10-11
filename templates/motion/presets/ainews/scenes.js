// AI-news preset (motion style) — the "ai_fake_tip" look: dark blueprint, browser windows, AI chip + cursor,
// stamps, pings. Built from the component kit MS.K (styles/motion/engine/kit.js, CATALOG.md "Components").
//
// HOW TO ADAPT (daily routine):
//   1. Run tts first, then read the sentence list it prints (0-based sentence numbers).
//   2. Edit TEXT below: every on-screen string. Keep stage text short (≤ 14 Korean chars per line).
//   3. Edit PLAN: which component tells each beat, when it starts (`start`) and its impact times (opts t*).
//      Time specs (MS.at): 's3' start of sentence 3 | 'e3' last word of sentence 3 | 'm3' middle word of sentence 3 |
//      'w44' word #44 (words.json) | '스팸함' first word containing it ('살인#1' = 2nd) | +/- offset ('e0-0.05') | seconds.
//   4. Drop, reorder or swap scenes freely: one idea per scene, 12-16 scenes for a 42-48 s short.
//      Components: formSubmit cityPin nightClock envelopeIn quoteBubble senderReveal browserGrid recordFlash versus
//      folderDrop(spamDrop) dateCounter policeStamp cableSnap questionButton commentPoll (+ any custom draw fn).
//   5. sound.json uses "k:<scene id>" = that scene's impact moment, so it follows the PLAN automatically.
// The defaults below are the ai_fake_tip story (13 sentences) as a worked example — replace them.
const TEXT = {
  form:   { title: '살인 사건 제보', url: 'police tip form', text: '봤어요… 그 사람을…', button: '제출', stampText: '가짜 제보' },
  city:   { city: 'PHILADELPHIA', site: '미제 살인 제보 사이트' },
  night:  { time: '23:27', badge: '익명' },
  quote:  { lines: ['“인상착의가 비슷한', '사람을 봤어요.”'], who: '?' },
  sender: { heading: '보낸 사람', a: 'ANTHROPIC', b: 'AI · Claude' },
  grid:   { stampText: '예시 작업' },
  record: { url: 'unsolved case page', rows: [['사건', '미제 살인'], ['장소', '○○ 거리'], ['범인 인상착의', '']], empty: '— 없음 —', stampText: '없음' },
  vs:     { heading: '회사 설명', a: ['속이려는', '의도'], b: ['그냥', '예시 만들기'] },
  folder: { folder: '스팸함', note: '수사 미전달' },
  dates:  { from: '7/18 제보', to: '9/28 발견', value: 72, unit: '일' },
  police: { line: '두 달 넘은 지연', stampText: '용납할 수 없다' },
  cable:  { a: '내부 테스트', b: '인터넷', stampText: '전부 차단' },
  ask:    { question: 'AI에게 맡길까요?', button: '제출' },
  poll:   { options: ['맡긴다', 'vs', '안 맡긴다'] },
};
const PLAN = [
  { id: 1, kind: 'formSubmit', start: 0, tr: 'cut', label: 'AI → 경찰 제보 양식', opts: { ...TEXT.form, tClick: 'e0' }, flash: true, shake: [0.4, 8] },
  { id: 2, kind: 'cityPin', start: 's1', tr: 'iris', label: '2026년 7월 · 미국 필라델피아', opts: { ...TEXT.city, tSite: 'm1' } },
  { id: 3, kind: ['nightClock', 'envelopeIn'], start: 's2', tr: 'push', label: '밤 11시 27분 · 익명 제보 도착', opts: { ...TEXT.night, tArrive: 'm2' } },
  { id: 4, kind: 'quoteBubble', start: 's3', tr: 'fade', label: '제보 내용 (번역)', opts: TEXT.quote },
  { id: 5, kind: 'senderReveal', start: 's4', tr: 'cut', label: '보낸 사람은…', opts: { ...TEXT.sender, tB: 'e4', tA: 'm4' }, key: 'e4', flash: true },
  { id: 6, kind: 'browserGrid', start: 's5', tr: 'fade', label: '무작위 웹사이트에서 「예시 작업」 테스트', opts: { ...TEXT.grid, tStamp: 'm5' }, hit: true },
  { id: 7, kind: 'recordFlash', start: 's6', tr: 'push', label: '그 페이지엔 인상착의가 없었다', opts: { ...TEXT.record, tStamp: 'e6-0.3', tFlash: 'm6' }, shake: [0.35, 6] },
  { id: 8, kind: 'versus', start: 's7', tr: 'fade', label: '앤트로픽 설명', opts: { ...TEXT.vs, tB: 'm7+0.6', tA: 's7+0.8', tX: 'm7' }, hit: true },
  { id: 9, kind: 'folderDrop', start: 's8', tr: 'push', label: '스팸 처리 · 수사엔 안 넘어감', opts: { ...TEXT.folder, tLand: 'm8+0.3' }, hit: true },
  { id: 10, kind: 'dateCounter', start: 's9', tr: 'fade', label: '7월 18일 → 9월 28일', opts: { ...TEXT.dates, tLand: 'm9' }, hit: true },
  { id: 11, kind: 'policeStamp', start: 's10', tr: 'cut', label: '필라델피아 경찰 「용납할 수 없다」', opts: { ...TEXT.police, tStamp: 's10+0.45' }, shake: [0.4, 8] },
  { id: 12, kind: 'cableSnap', start: 'm10', tr: 'wipe', label: '내부 테스트 → 인터넷 연결 차단', opts: { ...TEXT.cable, tCut: 'e10-0.35' }, flash: true },
  { id: 13, kind: 'questionButton', start: 's11', tr: 'iris', label: '여러분이라면?', opts: { ...TEXT.ask, tPress: 'm11+0.6' }, hit: true },
  { id: 14, kind: 'commentPoll', start: 's12', tr: 'fade', label: '댓글로 알려주세요', opts: TEXT.poll },
];
MS.episode({
  tail: 0.6,
  glow: 'rgba(90,120,200,0.22)',
  flashes: (M) => M.planFlashes(PLAN),
  shakes: (M) => M.planShakes(PLAN),
  hits: (M) => M.planHits(PLAN),
  scenes: (M) => M.planScenes(PLAN),
});

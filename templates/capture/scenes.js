// Capture storyboard (motion engine + kit.js + capture.js). Real sources re-typeset as cards; the spoken sentence's
// source line gets a highlighter swipe while the camera zooms in; a translation chip (kr + short original en) appears.
// RULES: every card string is VERBATIM from the source (copy-paste, keep ’ “ ” and punctuation; skipped text = a
// separate '[…]' paragraph). X/tweet cards only for posts fetched with the x tools (get_posts_by_id); metrics only as
// fetched + metricsNote with the fetch time. No screenshots, no logos: outlet / company names are plain text.
// Times: MS.at specs ('s3' sentence 3 (0-based), 'w44' word, '단어#1', seconds, 's3+0.4'). API: styles/capture/NOTES.md.
const CARDS = {
  article: { kind: 'article', url: 'example.com/news/…', outlet: 'Outlet Name', section: 'Tech',
    headline: 'REPLACE: exact headline from the article',
    deck: 'REPLACE: exact subheadline (optional)', byline: 'By Reporter Name', date: 'Oct. 9, 2026',
    body: ['REPLACE: exact first paragraph.', '[…]', 'REPLACE: another exact paragraph.'] },
  blog: { kind: 'blog', url: 'company.com/news/…', org: 'Company', kicker: 'Announcements', date: 'Oct 9, 2026',
    title: 'REPLACE: exact post title', body: ['REPLACE: exact paragraph from the announcement.'] },
  quote: { kind: 'quote', quote: 'REPLACE: exact quoted sentence.', who: 'Speaker or organization', role: 'Statement, Oct. 9, 2026' },
  // tweet: { kind: 'tweet', name: 'Display Name', handle: 'handle', verified: true, date: '2026년 10월 10일 오전 7:04 (KST)',
  //   text: 'exact post text', metrics: [['답글', '412'], ['재게시', '319'], ['좋아요', '3,402']], metricsNote: '10월 10일 23:47 KST 기준' },
};
MS.episode({
  tail: 0.6,
  scenes: (M) => CAP.scenes(M, [
    { start: 's0', source: 'Outlet Name · 2026.10.09', card: CARDS.article,
      marks: [{ text: 'exact headline', at: 's0+0.6', kr: '한국어 번역', en: 'short original phrase' }] },
    { start: 's1', card: CARDS.article, cont: true,                 // same card: camera scrolls on, marks stay
      marks: [{ text: 'exact first paragraph', at: 's1+0.3', kr: '번역' }] },
    { start: 's2', source: 'Company 발표 · 2026.10.09', card: CARDS.blog,   // new card stacks in from below
      marks: [{ text: 'exact paragraph', at: 's2+0.3', kr: '번역', en: 'exact paragraph' }] },
    { start: 's3', source: '공식 성명', card: CARDS.quote, marks: [{ text: 'exact quoted sentence', at: 's3+0.3', kr: '번역' }] },
    { start: 's4', source: '출처 전체 · 설명란 링크', fan: [CARDS.article, CARDS.blog, CARDS.quote], kr: '출처 3곳 · 링크는 설명란에' },
  ]),
});

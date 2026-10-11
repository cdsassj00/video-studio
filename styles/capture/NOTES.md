# capture style (트윗·기사 캡처형)

Real sources on screen: articles, company announcements/reports, official statements and X posts are **re-typeset**
as clean light cards on a dark backdrop (no screenshots, no logos — outlet/company names are plain text). The
sentence the narrator is saying gets a yellow highlighter swipe while the camera pans/zooms into it, a Korean
translation chip (with the short original English phrase) appears below, new cards stack in from below, and a
source label (`출처 · …`) is always visible (shorts: under the stage; landscape: bottom-left).
Engine: the motion engine + `kit.js` + `capture.js` (loaded after them). Same pipeline, sound.json, overlay, QA.

## Text rules (non-negotiable)
- Every card string is **verbatim** from the source: copy-paste, keep ’ “ ” — and punctuation. Skipped text is a
  separate `'[…]'` paragraph. Don't fix typos, don't shorten inside a sentence, don't merge paragraphs.
- Card metadata (outlet, author, date, url) as published. Dates in the source's own form ("Oct. 9, 2026").
- Korean goes only in the chip (`kr`); keep a short original phrase (`en`) under it so viewers see the real words.
- X / tweet cards only for posts fetched with the `x` tools (`search_posts_all`, `get_posts_by_id` with
  `tweet.fields: note_tweet,created_at,public_metrics,entities` — `note_tweet.text` is the full long post). Name,
  handle, text and date exactly as returned (date converted to KST and labelled). Metrics only as fetched, with
  `metricsNote` = fetch time. No avatar image (an initial is drawn), no platform logo. Nothing verified → no tweet card.
- Numbers you computed (e.g. "72 days") go in the chip, never into card text.
- Put every used sentence with its link in `facts.md`, and the sources at the top of the description.

## Cards (`kind`)
| kind | fields |
|---|---|
| `article` | url, outlet, section, headline, hsize, deck, byline, date, body[] |
| `blog` (announcement / report) | url, org, kicker, title, tsize, date, body[] |
| `statement` (press release) | org, title, date, headline, body[], via |
| `quote` (one official quote) | quote, qsize, who, role |
| `tweet` | name, handle, verified (true / 'business'), date, text (paragraphs split by blank lines), link {url, display}, metrics [[label, value]], metricsNote |
Body paragraphs: plain string; `'[…]'` = omission marker; `'> text'` = block quote with a side bar. Width: `w`
(default 900; tweet/quote 860). Cards can be tall — the camera scrolls to the mark.

## Scenes
```js
scenes: (M) => CAP.scenes(M, [
  { start: 0, source: 'Outlet · 2026.10.09', card: CARDS.inq, enter: 0,          // first card already in place
    marks: [{ text: 'exact substring', at: 'w1', kr: '번역', en: 'short phrase' }] },
  { start: 'w15', card: CARDS.ppd, cont: true, marks: [ ... ] },                  // same card: camera scrolls on, old marks stay
  { start: 'w21-0.25', source: 'Report · 2026.10.09', card: CARDS.rep, marks: [ ... ] },   // new card stacks in (0.5 s)
  { start: 'w81-0.1', source: '…', fan: [CARDS.inq, CARDS.ppd, ...], kr: '출처 5곳 · 링크는 설명란에' },   // finale
])
```
- `start` / `at`: MS.at specs ('w44', 's3' = sentence 3 0-based, '단어#1', seconds, offsets).
- mark options: `nth` (which occurrence of `text`), `dur` (swipe seconds, default 0.55), `minW` (zoom limit:
  smaller = closer, default 560 world units), `chip: false`.
- item options: `enter` (stack-in seconds; 0 = no animation), `view` (card y for the opening view), `out` + `outY`
  (pull back to an overview at a time), `label`.
- Timing per mark: camera moves over [at-0.3, at+0.3], highlighter swipes from at+0.15, chip appears at at+0.5.
  So put `at` on the word where the viewer should see the phrase; the scene `key` (sound `k:<id>`) = first mark.
- `CAP.find(card, text)` warns in the console when the text is not on the card — check the preview.
- Layout: the highlighted line is centered in stage y 30..330; the chip sits at y ≈ 350..446; a dark scrim covers
  y > 318 so the chip and subtitles never sit on card text.
- Low-level: `CAP.card(g, card, marks)`, `CAP.swipe`, `CAP.chip`, `CAP.shot`, `CAP.fan`, `CAP.layout`, `CAP.focus`.

## Sound
`paper` + short `whoosh` when a card stacks in (`s:<id>`), `scribble` (dur 0.5) at mark+0.15, a soft `pop` at
mark+0.5 (chip), impacts (`clank`/`boom`) on the hook and the strongest quote, beds as in motion. BGM: style
default mood `ainews` (tense news pulse); musical beds are muted while BGM is on (see motion NOTES "Sound").

## Pitfalls
- Highlight text must match the card exactly (curly apostrophes!). Copy from the card string, not from memory.
- Very long marks (3+ lines) zoom out to fit; split into two marks if the zoom feels weak.
- Headline-only scenes: set `hsize` smaller for long headlines so the first view shows the whole headline.
- Landscape works (same stage units); the source label moves to the bottom-left.
- Example: `examples/capture-ainews` (ai_fake_tip narration, 14 scenes, 5 sources).

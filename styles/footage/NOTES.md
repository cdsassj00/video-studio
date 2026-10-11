# Footage style notes (free stock video: Pexels + Pixabay, AI fallback = hybrid)

Example (fridge test, 8 stock + 10 AI shots): `styles/footage/example_shots.json`.
Files: `styles/footage/stock.py` (search, pick, download, manifest, credits, review sheet),
`styles/footage/render.py` (story renderer with real-time stock clips), `styles/footage/build.py`.
Layout, subtitles, title, footer, thumbnail, mux and QA are the story style's, so both formats work unchanged.

## Keys (environment only)
`PEXELS_API_KEY` (https://www.pexels.com/api/) and `PIXABAY_API_KEY` (https://pixabay.com/api/docs/). Free. Never
write them into config.json, shots.json or NOTES. One key is enough; a missing key skips that site.
Windows `setx PEXELS_API_KEY "..."` (new terminal) / macOS·Linux `export PEXELS_API_KEY=...`.
`python -m studio doctor --style footage` shows set / not set (never the value).

## Workflow
1. `new episodes/<slug> --format shorts|landscape --style footage` (or `--from <narrated episode>`), script, `tts`.
2. `shots <ep> --init` -> skeleton (one shot per sentence). Fill each shot (schema below), then `shots <ep>` times
   the cuts to the narration (also writes `gen/PROMPTS.md` with queries + AI fallback prompts).
3. `python -m studio footage <ep>` -> picks + downloads, `gen/stock_manifest.json`, credits in metadata.json,
   **`out/stock_sheet.png`** (one poster per shot, green = stock, orange = AI, with query and clip title).
4. Open the sheet. Bad pick -> add its key to that shot's `skip` (e.g. `"pexels:7801964"`), change `query`, add
   `require`, or set `source: "ai"`; rerun `footage` (only changed shots are re-picked; `--shots 3,9` forces some).
   `--dry` prints the picks without downloading. `--refresh` ignores the search cache.
5. `build <ep>` (runs `footage` again from cache, then audio, render, mux, thumb, QA). `preview <ep> --at 1,10,20`.

## shots.json (footage fields; story fields line/overlay/move/flash/reveal still apply)
```json
{"id": 1, "line": "냉장고 문, 걸쇠 없이 자석으로 쩍 붙죠.", "overlay": "지금, 우리 집 냉장고 문",
 "query": "closing refrigerator door", "alt_queries": ["fridge door close", "refrigerator door"],
 "require": ["fridge", "refrigerator"], "orientation": "landscape", "media": "any",
 "source": "auto", "fallback_image": "gen/ai/r01.jpg", "fallback_clip": "gen/ai/r01.mp4",
 "skip": ["pexels:4959734"], "pick": "", "start_at": null, "prompt": "(AI prompt for the fallback still)"}
```
| field | meaning |
|---|---|
| `query`, `alt_queries` | English keywords, tried in order. Concrete nouns + action: "closing refrigerator door", "empty swing", "typing on laptop at night". |
| `require` | the clip's title/tags/alt text must contain one of these words (cheap relevance filter — use it on every shot) |
| `orientation` | `landscape` (default; both formats show a 16:9 picture), `portrait`, `square` |
| `media` | `any` (videos, then photos), `video_only`, `photo` |
| `source` | `auto` (stock, then fallback_image), `stock` (error if nothing found), `ai` (skip stock, use the fallback) |
| `fallback_image` / `fallback_clip` | AI still (16:9) / optional image-to-video clip for scenes stock cannot show |
| `skip` / `pick` | reject / force a candidate by key `site:id` (keys are shown in the manifest) |
| `start_at` | seconds into the clip to start (default: skip ~0.8 s of head, never past the end) |
Written back by `footage` (do not edit): `file` (poster or AI still), `clip`, `type`, `src`, `clip_offset`.

## Picking rules (stock.py)
Order per shot: for each query Pexels videos -> Pixabay videos; then for each query Pexels photos -> Pixabay photos;
then `fallback_image`. A video must be landscape (w/h >= 1.3), last >= shot length + 0.6 s, not be used by another
shot of this episode, not be in `skip`, match `require`; Pixabay `isAiGenerated` / low-quality items are skipped.
Clips already used by another episode (`~/.shorts_studio/stock_used.json`) go to the back of the line.
Rendition: smallest file >= 1280 px wide for shorts (the stage is 1080 px) / >= 1920 px for landscape, never above
2560 px when a smaller one exists (no 4K downloads). Photos: Pexels `w=1920` compressed, Pixabay `largeImageURL` (1280).
Searches are cached in `~/.shorts_studio/stock_cache/` for 7 days (`config.json` `stock.cache_hours`); downloads in
`gen/stock/` are reused, and files no longer used by any shot are deleted.

## Render
Stock clips play in real time from `clip_offset` for exactly the shot length (story's AI clips are sped up 1.3x;
stock is not), scaled + center-cropped to the 16:9 stage with a gentle 5% push-in. Stock photos and AI stills get
the story Ken Burns move. Cinemascope clips (2.39:1) lose their sides — prefer 16:9 picks.
Sound: no sound block -> a light music bed (soft pad + sparse piano, reveal hit, ending, chime; no room tone);
a `sound` block in shots.json works as in story. Stock audio is never used.

## Footer, description, licensing
- Footer line 2 (from `notices`): `footage` = "※ 영상: 무료 스톡({sites})", `footage_hybrid` = "※ 스톡 영상({sites}) +
  일부 AI 생성 재구성 장면" when any shot is an AI fallback. `{sites}` = sites actually used.
- Credits: `footage` writes a block into metadata.json `description` ("영상 소스: Pexels/Pixabay ..." + one line per
  author with the page link, + an AI note when hybrid). Put `{stock_credits}` in the description to choose the spot;
  otherwise it goes before the trailing hashtag line. Rerunning replaces the old block.
- Pexels License / Pixabay Content License: free for commercial use incl. YouTube monetization, attribution not
  required (we credit anyway). Not allowed: selling unaltered copies, implying endorsement by people shown,
  showing identifiable people in a bad light, trademarks/logos in the clip used as if endorsed. Do not
  redistribute the raw clips (gen/stock is not in the zip). Pixabay asks API users to cache searches 24 h and not
  hotlink — we cache and download.
- YouTube "reused content": a video made only of stock clips can be refused for monetization. Always pair stock
  with original narration, word subtitles, fixed title, editing to the beat of the story, and mix in AI / motion
  shots. Do not let one clip run longer than its shot.
- Keep `containsSyntheticMedia: true` in metadata when AI fallback shots are used.

## Fits / does not fit
Good: modern everyday objects, kitchens, offices, desks, laptops/AI-at-work scenes, cities, roads, nature, weather,
hands doing things. Weak: specific historical events, past eras (1950s cars, old appliances), named places/people,
anything stock models would make look like an ad. For those set `source: "ai"` and give a `fallback_image`.

## Pitfalls seen in the first test (fridge episode)
- Keyword hits that are irrelevant: "vintage refrigerator" -> an alarm clock; "abandoned refrigerator" -> cats on a
  fridge; "tricycle in grass" -> an Asian street with tricycle taxis. `require` + the review sheet catch these.
- Stock people look into the camera; the hook / ending shots read badly with a model's face. Prefer hands,
  backs, objects.
- Text in frame ("Happy Mother's Day" on a chalkboard) — reject on the sheet.
- Rate limits: Pexels 200 requests/hour, 20,000/month (the headers on our key report a 25,000 quota); Pixabay 100
  requests/60 s. One 18-shot episode used ~15 requests; reruns hit the cache (0 requests).

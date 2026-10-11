# Motion piece recipe (full reference)

A lab-notebook method for short, seamless, code-rendered motion (logo stings, 3D product loops, explainer loops),
from Florence's "Opus 5.5 Motion Lab" article (docs/articles/2026-10-11-florence-motion-lab.md). Runs on the shared
core: one renderer (`core/web/render.mjs`, piece contract in `core/web/piece.mjs`), one format registry
(`core/formats.py` PIECE_FORMATS), shared rules (`core/rules/`). Skill: `motion-piece`.

## Layout
```
core/web/piece.mjs         piece renderer (Playwright Chromium, SwiftShader ok), subframe motion blur, H.264 encode, probe/audit
core/web/browser.mjs       Chromium launch profiles + offline CDN cache (core/web/vendor: three.js 0.160.0, Inter)
core/piece/cli.py          `python -m studio piece ...`
core/piece/motion.js       easing tokens, closed-form springs, stagger/hold, beat grid, loop-safe noise
core/piece/lab.py          stills | sheet | onion | speed | pair
core/piece/sound.py        numpy synthesis from META.cues + META.sound -> out/audio/<piece>.wav (hits at frame+1)
core/piece/qa.py           mux | check | gif
core/piece/log_qa.py       append final QA receipts + weak spots to LOG.md
core/rules/                prompt-template, render-contract, critique-prompts, fixes, motion-numbers, sfx-sync, banned-moves
templates/piece/index.html 2D canvas starter that already passes probe/audit
styles/piece3d/NOTES.md    3D / shader look (three.js, raymarch) and its CPU cost
examples/pieces/<name>/    prompt.md, index.html, LOG.md (full receipts) — liquid-chrome, keyboard, hop-principles
pieces/<name>/             your working pieces (gitignored; renders in out/)
```

## Workflow (one piece)
1. `python -m studio piece new pieces/<name>` — prompt.md (numeric template), LOG.md, starter index.html.
   Fill EVERY number in prompt.md. LOG.md: "Prompt 1: pasted verbatim from prompt.md".
2. Build `index.html` to `core/rules/render-contract.md`. `python -m studio piece sync` re-inlines motion.js.
   Define `window.META` (stills, cues, sound), `window.probe`, `window.audit`.
3. Audit before rendering: `python -m studio piece probe pieces/<name> [--fmt sq]` until planned == actual (log it).
4. Preview: `python -m studio piece preview pieces/<name> --fmt sq --scale 0.5 --workers 6 --tag r1` (writes contact
   sheets). 3D/raymarch: `--scale 0.25`, or `--frames 0-359 --step 6` for a sparse look first.
5. Lab views: `python -m studio piece lab sheet|stills|onion|pair pieces/<name>/out/sq_r1 ...`; `piece lab speed pieces/<name>`.
6. Critique (`core/rules/critique-prompts.md` #2): ten numbered notes with frame numbers, apply the top 5, re-render.
   2-4 rounds. Log every note list verbatim and the numeric changes.
7. Vertical (`--fmt vt`, alias `shorts`) is recomposed, not cropped. Landscape `--fmt ls` is available too.
8. Finals: `python -m studio piece render pieces/<name> --fmt sq --blur 4 --workers 6` (and vt). Lower --blur or
   --fps 30 only when CPU time forces it, and write that down in LOG.md.
9. Sound: `python -m studio piece probe pieces/<name> && python -m studio piece sound pieces/<name>`.
10. QA: `python -m studio piece qa pieces/<name> --fmt sq` (mux + check; repeat for vt), `python -m studio piece gif
    pieces/<name> --fmt sq`. Pass = frame count, -14 ± 0.5 LUFS, decoded true peak < -1 dBTP, every hit onset
    1.00 ± 0.06 frames after its visual frame, video seam <= 1.5x median step, audio seam jump <= largest interior step,
    GIF < 15 MB.
11. `python -m studio piece log pieces/<name> "weak spot 1" ...` appends QA receipts and weak spots to LOG.md.

## Honest limits
- No GPU on the box: SwiftShader (CPU). 2D canvas pieces render at ~0.01 s/frame at half size; three.js scenes
  ~2-2.5 s per 1080 frame at blur 4; raymarched SDFs ~1-2.5 s per 1080 SUBFRAME (a 6 s blur-4 final ≈ 1 h per format).
  Preview raymarch at --scale 0.25-0.5 and render finals in the background with a log; renders resume.
- Never start two renders into the same `out/<fmt>_<tag>/` (check `pgrep -af render.mjs`).
- Can't do well: realistic faces, photoreal live action (use generated video for those — story style).

## Springs, beat grid, tokens, checkpoint critique (2.1.0)
- `Motion.springAt(t, t0, 'snappy'|'gentle'|'bouncy'|{zeta, f})` and `Motion.springEase(preset)` (0→1 in [0,1], ends
  exactly at 1) from `core/web/timing.js`, inlined by `piece sync` between the `/*<timing.js>*/` markers.
- `Motion.snapBeat(t, bpm, offset)` / `Timing.beatFrame(n, bpm, fps)`: 120 BPM = 30 frames per beat at 60 fps.
- Tokens: `python -m studio tokens ref.png -o pieces/<name>/design-tokens.json`, copy the values into prompt.md LOOK.
- Checkpoint critique per round: `python -m studio critique pieces/<name> --fmt sq --at 0.5,2,4,6,7.9` → score →
  below 8 fix the top two, max two passes (the long ten-note rounds in critique-prompts.md stay for finals).

## Reference, staged brief, copy fit, range preview, cues (2.2.0)
Worked example: `examples/pieces/export-demo` (BRIEF.md, layout.json, REFERENCE.md, LOG.md, critique/).
1. Reference (optional): `python -m studio reference ref.mp4 --out pieces/<name>/ref --around 6.5,7` → fill REFERENCE.md,
   labelling every value measured / visual estimate / creative proposal (core/rules/reference-analysis.md).
2. Brief: `python -m studio brief pieces/<name>` → BRIEF.md (goal → delivery + assets → layout → scene table with
   incoming / outgoing state → staged review) + layout.json (text boxes, current + longest copy).
3. Copy fit: `python -m studio copyfit pieces/<name>` before animating; fail = shorten / widen / move (core/rules/copy-fit.md).
   Text hold counts from the first LEGIBLE frame (`Motion.holdFor`).
4. Direction stills (3): `piece preview pieces/<name> --list 30,230,320` → approve palette / layout.
5. Stage 1 (first scenes): `--list` stills + `piece preview pieces/<name> --range 0-149` → approval → the rest.
   Scene boundaries: `--range <last 15 f of A>-<first 15 f of B>` (core/rules/scene-boundaries.md).
6. Corrections: `python -m studio critique pieces/<name> --correction "[timing] f210 | observed | change | keep"`
   (info → timing → detail, max 5, fix the top two per pass; core/rules/critique-prompts.md #8).
7. Sound: META.cues may use samples `{f, kind:'sample', file:'sfx/click.wav', align:'onset'|'peak'|'start'}`; the
   tool measures the sample's onset (or peak) and places it so THAT lands 1 frame after f. `python -m studio cues
   pieces/<name>` prints the table (core/rules/sfx-sync.md). Cursor presses: `Motion.pressScale(t, tPress)`.

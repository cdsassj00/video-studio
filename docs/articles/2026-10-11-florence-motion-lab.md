# Opus 5.5 Motion Lab: Make Claude Animate Like a Studio

- Source: X article by Florence (link as sent by the user)  ·  Ingested: 2026-10-11 (first as the standalone
  `motion-lab` kit; folded into video-studio 2.0.0 the same day — recorded retroactively with this template)
- One-line takeaway: motion is directed with numbers and judged frame by frame; the first render is a draft.

## Techniques (as numbers)
| # | Technique | Decision | Layer / file |
|---|---|---|---|
| 1 | Prompt in numbers (GOAL/OUTPUT/TIME/LOOK/MODEL/LIGHT/CAMERA/MOTION/SHOTS/SOUND/BANNED/QA) | adopt | core/rules/prompt-template.md, numeric-prompt.md (also scene briefs for narrated videos) |
| 2 | Every frame a pure function of t; ?t= freeze; __ready; pinned libraries | adopt | core/rules/render-contract.md, core/web/piece.mjs |
| 3 | Subframe motion blur averaged in linear light, 180° shutter | adopt (pieces) | core/web/piece.mjs (`--blur`) — not yet for narrated episodes |
| 4 | Critique: ten frame-numbered notes, apply top 5, 2-4 rounds, logged verbatim | adopt | core/rules/critique-prompts.md (#6 for episodes) |
| 5 | Lab views: contact sheet every 12th frame, onion skin, speed graph, frame pairs | adopt | core/piece/lab.py |
| 6 | Hit lands 1 frame after the visual event, cosine-phase start | adopt | core/piece/sound.py; episodes `"hitOffsetFrames": 1` (core/rules/sfx-sync.md) |
| 7 | Exits 40-50% shorter, one hero move, secondary 50-70% travel +100-200 ms, text hold 0.3 s/word + 0.5 s | adopt | core/rules/motion-numbers.md, core/piece/motion.js |
| 8 | Banned: purple/blue gradients, glow, lens flares, decorative particles, all-at-once fades, fade-slide-up, centered-everything, moving text | adopt | core/rules/banned-moves.md |
| 9 | Measure the delivered file (decoded AAC loudness, true peak, hit offsets, seams) | adopt | core/piece/qa.py |

## What changed
- New job `motion-piece` (skills/motion-piece), examples `examples/pieces/{liquid-chrome,keyboard,hop-principles}` with full LOG.md receipts.

## Before / after
- Recorded in each example's LOG.md (r1 → final rounds, QA receipts: -14.0~-14.1 LUFS, TP -1.4~-1.5 dBTP, hits 1.00 frame late).

## Rejected / not yet
- Running the critique with the article's model: our critiques are done by this agent; method identical.
- Motion blur and hit-offset QA for narrated episodes: planned (core supports it for pieces only).

# Story and shot list

## Template (fill before any code)
```
Topic / one idea:
Viewer question (hook, on screen by 2 s):
Metaphor that carries the whole video:
Concept -> visible mapping (3-5 rows):   e.g. similarity -> closeness in 3D space
Hero moment (at ~70-75 %):
Takeaway (last narrated + drawn line):
Length target: __ s  (~7 Korean chars/s; end card +3 s)
Layers to generate (4-7): name | prompt core | cut: none/rembg/white | used in scene
```
| # | time (from words.json) | we see | technique | camera | sound cue |
|---|---|---|---|---|---|

## Worked example: "한 단어가 AI 머릿속을 여행하는 법" (48.5 s, 9:16)
Idea: a transformer guesses the next word because every word looks at every other word, layer after layer.
Metaphor: a word becomes a glowing orb that travels through a cosmos and up a glass tower.

| # | time | we see | technique | camera | sound |
|---|---|---|---|---|---|
| 1 | 0-5 | ink drop splashes on hanji paper, gold seed glows, question title brushed in | DOM drop + ripples canvas + multiply ink + per-character reveal | still, slow push | drop, brush ×3 |
| 2 | 5-9.5 | sentence written in ink; words turn gold and shrink into orbs | clip-path wipe, colour/glow, 2D orbs | still | brush ×3, shimmer |
| 3 | 8.8-9.6 | ink bleed: the paper soaks into a painted cosmos | growing ink CSS mask over WebGL | 3D starts | whoosh |
| 4 | 9.5-16 | orbs fly into a 3D cloud of meaning; neighbours (비-눈, 우산-우비) link up | point cloud + label sprites + tube links | dolly in 30→22, slight orbit | ping ×2 |
| 5 | 16-26 | the three words face each other; beams scan, then 우산→비 thickens; "어텐션" stroke title | tube beams (radius = attention) + bloom + SVG stroke | slow orbit | beam ×2, boom |
| 6 | 26-31.4 | one-take climb up a glass tower; each floor flashes; orbs sharpen | 7 floor rings + painted tower billboard + dust | spiral rise, group rotates with camera | ping per floor |
| 7 | 31.4-36.5 | candidate words glow by likelihood; one is picked and shatters in slow motion; flash | candidates, beam to pick, instanced shards, tau(t) ramp | push in, shake | shimmer, riser, shatter+boom |
| 8 | 36.5-40 | back on paper: the word stamps into the sentence; a loop arrow; next words appear | SVG stamp, dash path | still | stamp, whoosh, brush ×3 |
| 9 | 40-48.5 | brush ring reveals; takeaway calligraphy; seal; end card | conic mask reveal, stroke text | still, slow scale | brush, stamp, shimmer |

Layers used: hanji paper, ink-wash cosmos, glass tower (rembg), ink splash (white→alpha), brush ring with gold orb
(white→alpha), ornamental clouds (rembg). Everything else is code.

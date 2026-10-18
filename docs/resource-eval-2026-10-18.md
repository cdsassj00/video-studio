# Resource eval — 36 design/motion links vs. video-studio (2026-10-18)

Method: WebFetch of the home/terms pages (13+ sites) + read of repo (motion CATALOG, fx-presets README, whiteboard/scrapbook).
Caveat: licences below come from site pages where stated; MIT/CC claims for anime.js/three.js are from general knowledge
(page didn't print them) -> verify LICENSE file when vendoring. motion-primitives / smoothui / magicui pages showed no
licence text at all in the fetch. Repo NOT modified.

## Criteria
Headless render needs a pure function of t (we seek per frame). React/Tailwind/hover/scroll/IntersectionObserver
components are not that; only ideas (easing numbers, CSS) transfer.

## Ranked adopt (top 6)
1. **kitbitz.art** — 2,000+ hand-drawn vector illustrations, SVG/PNG, **CC0 (commercial OK, no attribution)**, MCP + Figma plugin.
   Fits `whiteboard`/`scrapbook`/`story` (replaces ad-hoc drawn props; SVG -> stroke-dash "draw-on" per frame).
   Effort: low (download SVGs into a local assets/ cache; don't hotlink). Risk: individual artists are credited on the site; CC0 stated for the set - keep a manifest of source URLs.
2. **3dicons.co** — 1,500+ 3D icon renders, **CC0** per site. PNG with alpha: explainer/news Shorts (AI, dollar, chip, rocket icons) as floating cards in `motion`/`chart`; parallax + contact shadow from finish pass.
   Effort: low. Risk: site mentions "free and premium" - only use the CC0 free set, save licence page screenshot.
3. **anime.js v4** (animejs.com, ~24.5 KB modular, timeline/stagger/SVG morph + createDrawable/motion path/spring) — 
   `createTimeline({autoplay:false})` then `.seek(ms)` per frame = deterministic; SVG line-draw, shape morph, grid stagger, springs.
   Adds beyond motion.js: SVG morph/motion-path/drawable + grid stagger + spring in one API. Effort: low-med (vendor one ESM file, write a thin `seek(t)` adapter; disable its main loop / engine.useDefaultMainLoop=false). Licence: MIT (verify).
4. **three.js + thebookofshaders + threejs-journey ideas** — already our core (fx-presets). Adopt as *learning source* for new GLSL fx (noise/flow-field backgrounds, halftone, aurora). Book of Shaders is free to read; copy code only with licence check. Effort: n/a. Shadertoy: see skip/caution.
5. **Spring/easing numbers from kinetics.colorion.co** (162 CSS pattern snippets, e.g. spring(320,24) = cubic-bezier(.34,1.56,.64,1), glide (.16,1,.3,1), stagger 90ms, odometer, scramble-text, draw-check, pulse ring, skeleton shimmer, typing dots, liquid-glass CTA). Not a library: lift the *parameters* into `core/rules/motion-numbers` / MS.E presets (we already have closed-form springs). Zero licence worry for bare numbers; re-implement, don't paste text/prompts. Effort: very low. Use: app-UI-mockup Shorts (button press, toast, step progress, status pill).
6. **Liquid-glass (glass.samasante.com, @samasante/liquid-glass, MIT v0.1.0, zero-dep)** — real refraction w/ dispersion, edge bend, sheen via SVG displacement/backdrop. Works in Chromium, but is DOM/backdrop-based (cost per frame, v0.1.0 young). Better: copy its *parameter set* (strength .14, depth .95, curvature .5, dispersion .2, bend .4, specular 1.6) into our GLSL `mito` refraction for title cards / lens-over-text reveals. Effort: med (GLSL port) or low-med (DOM lens as an overlay layer w/ seeked position).

## Useful as reference / design input (no code integration)
- **styles.refero.design (2,000+ site styles + DESIGN.md)**, **designmd.ai (Google DESIGN.md format, 100s of free systems, community-uploaded -> licence varies)**: palette/type tokens per brand look -> feed `core/rules/design-tokens` + daily style rotation ("Linear midnight", "Editorial magazine"). Don't clone a real brand's identity for the channel; use as mood palettes. Low effort.
- **scrolltide.co** — 122 prompts/templates (3D websites, mesh/swirl/halftone *animated backgrounds* offered as MP4/stills). Backgrounds could be drop-in loops for Shorts, but terms say "100% personal & client use" - **check the licence page before using the MP4s**; the scroll-driven web templates themselves are not usable for video. Medium-low value; try one background loop after licence check.
- **mobbin.com** (paid, screenshots copyrighted) — inspiration only; never put its screens in videos. **landing.love / godly / awwwards / land-book / minimal.gallery / hoverstat.es / kage.design / vibeprompts.dev** — inspiration galleries for look decisions, no assets.

## Skip
- Web-UI-only: navbar.gallery, footer.design, cta.gallery, supahero.io, pricingpages.design, component.gallery, shadcnblocks.com, ui.shadcn.com, uiverse.io, microkit.co, 21st.dev.
- React/Tailwind/Framer-Motion components: **magicui, ui.aceternity (free tier + paid $169-$1590, pro assets not redistributable), motion-primitives, smoothui (Motion+GSAP; GSAP has its own licence terms)** — need a React runtime and interaction/scroll state, not seekable; only borrow ideas (e.g. number ticker, orbit, aurora text) re-implemented in canvas/GLSL.
- **shadertoy.com**: great for studying, but **default licence is CC BY-NC-SA 3.0** unless the author states otherwise -> the channel is monetised, so do NOT copy shaders without an explicit MIT/CC0 header. Many shaders are fine to learn from and rewrite.

## Licence summary
| source | licence | commercial video OK? |
|---|---|---|
| kitbitz | CC0 | yes |
| 3dicons (free set) | CC0 | yes |
| anime.js, three.js, liquid-glass | MIT (liquid-glass stated on page) | yes, keep notice in vendored copy |
| kinetics snippets | not stated | numbers only |
| shadertoy | CC BY-NC-SA default | no unless author overrides |
| designmd.ai | per-upload | check each |
| scrolltide | "personal & client use" | verify for MP4 backgrounds |
| aceternity pro / mobbin / awwwards etc. | proprietary / copyrighted | no |

## Suggested next step (if approved)
Add a small `assets/vendor/` (kitbitz SVG subset + 3dicons subset + manifest.json of URL/licence/date) and one anime.js seek adapter; test one whiteboard Short and one explainer Short. ~half day.

# Design tokens from one reference (anti "brief contagion")

A brief full of adjectives ("clean, modern, premium") drifts toward the model's average look. Instead, pick ONE
reference screenshot the user likes and copy its measured values.

1. `python -m studio tokens ref.png -o episodes/<slug>/design-tokens.json` — palette (median-cut, merged near-duplicates,
   area shares) + guessed roles: bg, surface, text, muted, accent, onAccent, with contrast ratios.
2. Fix by hand what the guess got wrong, then measure on the screenshot (px at its own size) and fill in:
   `radius` (card / button / chip), `padding` (card inner, gap between items), `type_scale` (e.g. [20, 26, 34, 48]),
   `font` (family + weights). Keep `contrast.text_on_surface` >= 4.5.
3. Use it:
   - narrated canvas episodes: `episode.json` `"tokens": "design-tokens.json"` → `MS.T` in scenes.js; `K.morphCard` takes its
     colours from `MS.T.roles` automatically, and a numeric
     `MS.T.radius` replaces the corner radius of its box states (modal, chart; pills stay pills). Other components still use the style palette (`MS.C`) unless you pass
     colours from `MS.T`.
   - pieces: copy the hexes / numbers into prompt.md LOOK and into the page constants.
4. Name it `design-tokens*.json`, never `tokens*.json`: `.gitignore` drops `token*.json` (OAuth tokens), so a
   file called tokens.json would silently stay out of git.
5. Record the reference (path or URL) in facts.md / LOG.md. Never ship the screenshot itself or its logo.

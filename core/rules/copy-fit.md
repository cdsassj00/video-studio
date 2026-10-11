# Copy fit: test the layout with the LONGEST copy

Layouts are designed with the current copy and break when the real (longer) copy arrives. Every text box is checked
with the longest string it is expected to hold before motion work, and again after any copy change.

1. Each text box is described in `layout.json` (piece or episode folder; template `templates/brief/layout.json`):
   `{name, x, y, w, font, lineHeight, maxLines, current, longest: [...]}`. Fonts are the names the page loads
   (pieces: e.g. `800 76px AXI800`; narrated canvas styles: `Pret`, `BH`).
2. `python -m studio copyfit <piece|episode>` (also runs automatically in `piece preview` / `preview` when
   `layout.json` exists) wraps every string with `core/web/copyfit.js` — the SAME function the piece uses to draw
   (`CopyFit.wrap` / `CopyFit.draw`, inlined by `piece sync`) — using the page's own fonts, and writes
   `out/copyfit.png` (each box at true width, red = fail) + `out/copyfit.json`. Exit 1 on any failure.
3. A wrap beyond `maxLines` (e.g. a 3rd headline line) or an overflow is a STOP: shorten the copy, widen the box or
   move it — then re-run the check and re-render the landing frame of that text.
4. Record the layout limits in BRIEF.md §3 and `layout.json` `"limits"`: headline width and max lines with the
   longest planned copy, logo space, final positions of every element.

Reading window: a text must stay fully legible (opacity ≥ 0.9, settled within 2 px) for at least 0.3 s per word +
0.5 s (`Motion.holdFor`), counted FROM THE FIRST LEGIBLE FRAME — not from the start of its entrance. Read it aloud
at normal speed while the preview plays: if you cannot finish, the hold is too short. Pieces assert it in
`window.audit()` (see `examples/pieces/export-demo`).

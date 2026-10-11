"""Scrapbook style = the motion scene engine + scrapbook.js (paper theme, engraved cutouts, typewriter text, tape).
Same pipeline as motion (frame render, sound.json, overlay, QA), both formats."""
from pathlib import Path
from styles.motion.build import Canvas

STYLE = Canvas("scrapbook", {"scrapbook.js": Path(__file__).resolve().parent / "scrapbook.js"})
build, preview, step, prepare = STYLE.build, STYLE.preview, STYLE.step, STYLE.prepare

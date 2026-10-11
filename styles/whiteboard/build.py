"""Whiteboard style = the motion scene engine + whiteboard.js (paper theme, marker strokes, handwriting, hand cursor).
Same pipeline as motion (frame render, sound.json, overlay, QA), both formats."""
from pathlib import Path
from styles.motion.build import Canvas

STYLE = Canvas("whiteboard", {"whiteboard.js": Path(__file__).resolve().parent / "whiteboard.js"})
build, preview, step, prepare = STYLE.build, STYLE.preview, STYLE.step, STYLE.prepare

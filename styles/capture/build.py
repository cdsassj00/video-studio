"""Capture style (트윗·기사 캡처형) = the motion scene engine + capture.js (source cards re-typeset from real articles,
announcements, statements and X posts; highlighter swipe + camera zoom; stacked cards; always-visible source label).
Same pipeline as motion (frame render, sound.json, overlay, QA), both formats. No screenshots, no logos."""
from pathlib import Path
from styles.motion.build import Canvas

STYLE = Canvas("capture", {"capture.js": Path(__file__).resolve().parent / "capture.js"})
build, preview, step, prepare = STYLE.build, STYLE.preview, STYLE.step, STYLE.prepare

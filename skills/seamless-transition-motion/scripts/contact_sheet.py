#!/usr/bin/env python3
"""점검 프레임을 한 장의 컨택트 시트로 묶어요.   python contact_sheet.py renders/look/frames sheet.jpg [열 수=8] [fps=30]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 8; fps = float(sys.argv[4]) if len(sys.argv) > 4 else 30
fs = sorted(glob.glob(d + '/f_*.png')); w, h = 320, 180; rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * h)); dr = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % cols) * w, (i // cols) * h; S.paste(Image.open(f).convert('RGB').resize((w, h)), (x, y))
    dr.text((x + 6, y + 4), f"{int(os.path.basename(f)[2:-4]) / fps:.2f}s", fill=(255, 60, 60))
S.save(out, quality=85); print(out, S.size)

"""One-image storyboard: one still per cut with cut number, time range and on-screen words, on one PNG.
usage: CP_WORK=<dir> python3 storyboard.py stills_dir [--cols 8] [--out storyboard.png]
stills_dir has one image per cut named NN.jpg/png in cut order (e.g. a still at each cut's mid time). Reads <work>/plan.json for labels."""
import os, json, argparse
from PIL import Image, ImageDraw, ImageFont
from common import work, font
p = argparse.ArgumentParser(); p.add_argument('stills'); p.add_argument('--cols', type=int, default=8); p.add_argument('--out', default='')
o = p.parse_args(); W = work(); pl = os.path.join(W, 'plan.json'); CH = json.load(open(pl, encoding='utf-8'))['chunks'] if os.path.exists(pl) else []
fs = sorted(f for f in os.listdir(o.stills) if f.lower().endswith(('.jpg', '.png')))
tw, th = 270, 480; lab = 70; cols = o.cols; rows = (len(fs) + cols - 1) // cols
sheet = Image.new('RGB', (cols * tw, rows * (th + lab)), (12, 12, 14)); d = ImageDraw.Draw(sheet); f1 = ImageFont.truetype(font('bold'), 20)
for i, f in enumerate(fs):
    x, y = (i % cols) * tw, (i // cols) * (th + lab)
    sheet.paste(Image.open(os.path.join(o.stills, f)).convert('RGB').resize((tw - 6, th - 6)), (x + 3, y + 3))
    c = CH[i] if i < len(CH) else None
    t1 = f"{i + 1:02d}  {c['a']:.2f}-{c['b']:.2f}s" if c else f'{i + 1:02d}'
    t2 = ' '.join(w['w'] for w in c['words']) or ' · '.join(n['w'] for n in c.get('names', [])) if c else ''
    d.text((x + 6, y + th + 4), t1, font=f1, fill=(245, 185, 66)); d.text((x + 6, y + th + 32), t2[:16], font=f1, fill=(230, 230, 230))
out = o.out or os.path.join(W, 'storyboard.png'); sheet.save(out); print(out, sheet.size)

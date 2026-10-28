"""Search-bar ending shot: "검색하세요" -> Naver-style and Google-style generic bars, cursor types KEYWORD letter by letter
in both (key clicks), clicks the magnifier, wipe, "검색창에" + big amber KEYWORD slam + red underline + URL.
Bars are generic look-alikes: names drawn as plain text, no official logos. Magnifier icon in BOTH bars.
usage: CP_WORK=<dir> python3 end_search.py --keyword CDSA --url cdsa.kr [--voice end.wav] [--prompt 검색하세요] [--lead 검색창에]
writes <work>/endf/NNNN.jpg (30 fps, 1080x1920) and <work>/end_mix.wav; voice line should say e.g. "검색창에, CDSA." """
import os, argparse, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
from common import work, font
p = argparse.ArgumentParser(); p.add_argument('--keyword', required=True); p.add_argument('--url', default=''); p.add_argument('--voice', default='')
p.add_argument('--prompt', default='검색하세요'); p.add_argument('--lead', default='검색창에'); p.add_argument('--dur', type=float, default=4.4)
o = p.parse_args(); WK = work(); KW = o.keyword; n = len(KW)
W, H, FPS, D = 1080, 1920, 30, o.dur
FB, FK = font('bold'), font('black'); fb = lambda s: ImageFont.truetype(FB, s); fk = lambda s: ImageFont.truetype(FK, s)
AMB = (245, 185, 66); RED = (230, 57, 70)
ks = .15 if n <= 4 else .6 / n
NK = [.35 + i * ks for i in range(n)]; NC = NK[-1] + .25; GK = [NC + .2 + i * ks for i in range(n)]; GC = GK[-1] + .25; VS = GC + .35; SL = VS + .9
ez = lambda x: 1 - (1 - min(max(x, 0), 1)) ** 3
def glass(d, cx, cy, col, w):
    d.ellipse((cx - 28, cy - 28, cx + 22, cy + 22), outline=col, width=w); d.line((cx + 14, cy + 14, cx + 40, cy + 40), fill=col, width=w + 2)
def bar(d, y, t, keys, clk, kind):
    x0, x1, h = 110, 970, 150; tsz = 84 if n <= 6 else int(84 * 6 / n)
    if kind == 'n':
        d.rounded_rectangle((x0, y, x1, y + h), 12, fill=(255, 255, 255), outline=(3, 199, 90), width=8)
        bt = (x1 - 150, y + 8, x1 - 8, y + h - 8); d.rectangle(bt, fill=(40, 230, 120) if clk <= t < clk + .12 else (3, 199, 90))
        glass(d, bt[0] + 71, y + h // 2 - 8, 'white', 9); d.text((x0, y - 78), '네이버', font=fb(54), fill=(3, 199, 90)); tx = x0 + 50
    else:
        d.rounded_rectangle((x0, y, x1, y + h), h // 2, fill=(255, 255, 255), outline=(220, 220, 220), width=3)
        for i, c in enumerate([(66, 133, 244), (234, 67, 53), (251, 188, 5), (52, 168, 83)]): d.rectangle((x0 + 60 + i * 55, y + h + 14, x0 + 105 + i * 55, y + h + 22), fill=c)
        glass(d, x0 + 78, y + h // 2 - 8, (66, 133, 244), 10); d.text((x0, y - 78), 'Google', font=fb(54), fill=(230, 230, 230)); tx = x0 + 150
    k = sum(t >= q for q in keys); s = KW[:k]; d.text((tx, y + h // 2), s, font=fk(tsz), fill=(20, 20, 20), anchor='lm')
    if (k < n or t < clk) and (int(t * 4) % 2 == 0 or keys[0] <= t < clk):
        cw = d.textlength(s, font=fk(tsz)); d.rectangle((tx + cw + 6, y + 38, tx + cw + 12, y + h - 38), fill=(20, 20, 20))
def cursor(d, x, y, press):
    s = (.85 if press else 1) * 1.2; pts = [(0, 0), (0, 62), (16, 48), (28, 74), (38, 70), (26, 45), (46, 45)]
    d.polygon([(x + a * s, y + b * s) for a, b in pts], fill='white', outline='black')
os.makedirs(os.path.join(WK, 'endf'), exist_ok=True); BG = (8, 8, 10)
for f in range(int(D * FPS)):
    t = f / FPS; im = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(im)
    for r in range(6): d.ellipse((W / 2 - 500 + r * 60, H * .86 - 80 + r * 12, W / 2 + 500 - r * 60, H * .86 + 80 - r * 12), fill=(20 + r * 6, 12 + r * 4, 4))
    if t < VS + .1:
        off = int((1 - ez(t / .35)) * 60)
        d.text((W / 2, 470 + off), o.prompt, font=fk(86), fill=AMB, anchor='mm'); d.line((W / 2 - 60, 545 + off, W / 2 + 60, 545 + off), fill=RED, width=6)
        bar(d, 760 + off, t, NK, NC, 'n'); bar(d, 1180 + off, t, GK, GC, 'g')
        if t < NC: q = ez((t - .2) / .7); x, y = 600 + 245 * q, 1100 - 265 * q
        elif t < GC: q = ez((t - NC - .1) / .6); x, y = 845 - 25 * q, 835 + 420 * q
        else: x, y = 820, 1255
        cursor(d, x, y, abs(t - NC) < .08 or abs(t - GC) < .08)
        if t > VS - .15: im = Image.blend(im, Image.new('RGB', (W, H), BG), ez((t - VS + .15) / .25)); d = ImageDraw.Draw(im)
    else:
        a = ez((t - VS) / .3); d.text((W / 2, 780 - 30 * (1 - a)), o.lead, font=fk(110), fill=tuple(int(235 * a) for _ in range(3)), anchor='mm')
        if t >= SL:
            k = ez((t - SL) / .18); base = 330 if n <= 4 else int(330 * 4 / n); dx = int(np.sin(t * 90) * 14 * max(0, 1 - (t - SL) / .25))
            d.text((W / 2 + dx, 1010), KW, font=fk(int(base + 120 * (1 - k))), fill=AMB, anchor='mm')
            d.line((W / 2 - 260, 1200, W / 2 - 260 + 520 * ez((t - SL - .15) / .3), 1200), fill=RED, width=8)
            if o.url and t > SL + .3: b = ez((t - SL - .3) / .3); d.text((W / 2, 1300), o.url, font=fb(76), fill=tuple(int(220 * b) for _ in range(3)), anchor='mm')
        if SL <= t < SL + .06: im = Image.blend(im, Image.new('RGB', (W, H), (255, 230, 180)), .35)
    fo = min(1, (D - t) / .35)
    if fo < 1 and t > SL + .6: im = Image.blend(Image.new('RGB', (W, H)), im, max(fo, 0))
    if t < .12: im = Image.blend(Image.new('RGB', (W, H)), im, t / .12)
    im.save(os.path.join(WK, 'endf', f'{f:04d}.jpg'), quality=93)
SR = 48000; N = int(D * SR); A = np.zeros((N, 2)); rng = np.random.default_rng(1); T = np.arange(N) / SR
def put(t, x, g=1.): i = int(t * SR); x = x[:N - i]; A[i:i + len(x)] += g * x[:, None]
def key():
    m = int(.04 * SR); e = np.exp(-np.arange(m) / (SR * .006)); x = rng.standard_normal(m) * e
    return np.convolve(x, np.ones(6) / 6, 'same') + .5 * np.sin(2 * np.pi * 1800 * np.arange(m) / SR) * e
def clk():
    m = int(.08 * SR); e = np.exp(-np.arange(m) / (SR * .012)); return rng.standard_normal(m) * e * .8 + np.sin(2 * np.pi * 900 * np.arange(m) / SR) * e
for q in NK + GK: put(q, key(), .35)
put(NC, clk(), .5); put(GC, clk(), .5)
A += ((np.sin(2 * np.pi * 55 * T) + .4 * np.sin(2 * np.pi * 82.5 * T)) * .12 * np.clip(T / .3, 0, 1) * np.clip((D - T) / .6, 0, 1) * np.where(T > VS, 1, .6))[:, None]
m = int(2 * SR); tt = np.arange(m) / SR
put(SL, (np.sin(2 * np.pi * (45 + 60 * np.exp(-tt * 20)) * tt) * np.exp(-tt * 2.2) + rng.standard_normal(m) * np.exp(-tt * 14) * .5) * .9, .3)
if o.voice:
    v, vsr = sf.read(o.voice)
    if v.ndim > 1: v = v.mean(1)
    if vsr != SR: v = np.interp(np.arange(int(len(v) * SR / vsr)) * vsr / SR, np.arange(len(v)), v)
    pv = np.zeros(N); i = int(VS * SR); pv[i:i + len(v)] = v[:N - i]
    env = np.convolve(np.abs(pv) > .01, np.ones(SR // 10) / (SR // 10), 'same'); A *= (1 - .88 * np.clip(env * 2, 0, 1))[:, None]; A += pv[:, None] * 1.6
sf.write(os.path.join(WK, 'end_mix.wav'), A / max(1, np.abs(A).max() / .95), SR)
print(f'frames {int(D * FPS)}  typing {NK[0]:.2f}-{GC:.2f}s  voice at {VS:.2f}s  slam at {SL:.2f}s')

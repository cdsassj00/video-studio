#!/usr/bin/env python3
"""raw/*.png (AI 가 그린 원본) → layers/ (구멍 뚫기, 누끼, 일반 배경)
  python prep_layers.py chroma room cabin     # 초록(#00ff00) 칠한 자리를 투명 구멍으로. 초록 번짐 제거(despill) 포함
  python prep_layers.py cut clouds            # 배경 제거(rembg) 누끼. pip install rembg
  python prep_layers.py plain city sea        # 투명 필요 없는 배경 → jpg
실행 위치: 스타터 폴더(raw/ 와 layers/ 가 있는 곳). 구멍 위치는 출력되는 'hole bbox (norm)' 을 main.js 의 HOLE/HEX 에 옮겨 적어요."""
import sys, os, numpy as np
from PIL import Image
os.makedirs('layers', exist_ok=True)
def chroma(n):
    a = np.asarray(Image.open(f'raw/{n}.png').convert('RGB')).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    al = 1 - np.clip((g - np.maximum(r, b) - 0.15) / 0.35, 0, 1)          # '초록 정도'가 클수록 투명
    g2 = np.minimum(g, np.maximum(r, b) * 1.05)                            # despill: 가장자리 초록 번짐 제거
    Image.fromarray((np.dstack([r, g2, b, al]) * 255).astype(np.uint8), 'RGBA').save(f'layers/{n}.png')
    ys, xs = np.where(al < 0.5)
    if len(xs): print(n, 'hole bbox (norm): x0 %.4f y0 %.4f x1 %.4f y1 %.4f' % (xs.min() / a.shape[1], ys.min() / a.shape[0], xs.max() / a.shape[1], ys.max() / a.shape[0]))
    else: print(n, '!! 구멍(초록)을 못 찾았어요. 프롬프트에 순수 #00ff00 칠한 화면을 요구했는지 확인')
def cut(n):
    from rembg import remove
    im = remove(Image.open(f'raw/{n}.png').convert('RGB')); im.save(f'layers/{n}.png'); print(n, 'cut', im.size)
def plain(n):
    Image.open(f'raw/{n}.png').convert('RGB').save(f'layers/{n}.jpg', quality=92); print(n)
mode, names = sys.argv[1], sys.argv[2:]
for n in names: {'chroma': chroma, 'cut': cut, 'plain': plain}[mode](n)

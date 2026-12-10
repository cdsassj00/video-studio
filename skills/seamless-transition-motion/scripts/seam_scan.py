#!/usr/bin/env python3
"""연속 프레임 차이를 재서 '이음매가 튀는 곳'을 찾아요.
  1) node render.mjs --scale 0.25 --tag scan --workers 6 --blur 1      (전 프레임, 작게)
  2) python seam_scan.py renders/scan/frames [상위 N=12]
읽는 법: 전환 구간(와이프·구름 안개)은 원래 값이 커요. 하지만 '장면 교체 시각'(구멍이 화면을 덮는 순간, 패널이 가운데, 흰색 100%)에
값이 혼자 튀면 이음매가 보이는 거예요. 마지막→처음(loop)이 중앙값과 비슷해야 루프가 매끈해요."""
import sys, glob, numpy as np
from PIL import Image
d = sys.argv[1]; top = int(sys.argv[2]) if len(sys.argv) > 2 else 12; fps = float(sys.argv[3]) if len(sys.argv) > 3 else 30
fs = sorted(glob.glob(d + '/f_*.png'))
a = [np.asarray(Image.open(f).convert('RGB'), dtype=np.float32) for f in fs]
df = [float(np.abs(a[i + 1] - a[i]).mean()) for i in range(len(a) - 1)] + [float(np.abs(a[0] - a[-1]).mean())]
print(f'frames={len(a)} median={np.median(df):.2f}')
for i in np.argsort(df)[::-1][:top]: print(f'  {i / fps:6.2f}s -> {(i + 1) / fps:6.2f}s   diff {df[i]:.2f}')
print(f'loop (last -> first) diff {df[-1]:.2f}   (중앙값과 비슷해야 해요)')

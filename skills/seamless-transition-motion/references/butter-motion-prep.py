# raw/*.png -> layers/*.webp|png  (chroma-key holes, rembg cut-outs)
import numpy as np
from PIL import Image
from rembg import remove
def chroma(name):
    a=np.asarray(Image.open(f'raw/{name}.png').convert('RGB')).astype(np.float32)/255
    r,g,b=a[...,0],a[...,1],a[...,2]
    greenness=g-np.maximum(r,b)
    al=1-np.clip((greenness-0.15)/0.35,0,1)
    # despill
    g2=np.minimum(g,np.maximum(r,b)*1.05)
    out=np.dstack([r,g2,b,al])
    ys,xs=np.where(al<0.5)
    print(name,'hole bbox (norm):',xs.min()/a.shape[1],ys.min()/a.shape[0],xs.max()/a.shape[1],ys.max()/a.shape[0])
    Image.fromarray((out*255).astype(np.uint8),'RGBA').save(f'layers/{name}.png')
def cut(name):
    im=remove(Image.open(f'raw/{name}.png').convert('RGB'))
    im.save(f'layers/{name}.png'); print(name,'cut',im.size)
def plain(name):
    Image.open(f'raw/{name}.png').convert('RGB').save(f'layers/{name}.jpg',quality=92); print(name)
for n in ['desk','cabin']: chroma(n)
for n in ['clouds','station','wave']: cut(n)
for n in ['city','space','ocean']: plain(n)

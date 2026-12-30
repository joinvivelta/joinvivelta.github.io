# Ritaglia una foto di piatto quadrata e la salva come img/r-NOME.webp
#   python3 tools/foto.py sorgente.jpg nome x0 y0 x1 y1
import sys,os
from PIL import Image,ImageOps,ImageEnhance
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
f,n=sys.argv[1:3];x0,y0,x1,y1=map(int,sys.argv[3:7]);l=min(x1-x0,y1-y0);assert l>=420,'ritaglio troppo piccolo: servono almeno 420 punti'
im=Image.open(f).convert('RGB').crop((x0,y0,x0+l,y0+l));im=ImageOps.autocontrast(im,cutoff=(.2,.2),preserve_tone=True)
y=ImageOps.grayscale(im).resize((1,1)).getpixel((0,0));im=ImageEnhance.Brightness(im).enhance(min(1.2,115/max(y,1)) if y<115 else 1)
if l>800:im=im.resize((800,800),Image.LANCZOS)
o=f'img/r-{n}.webp';im.save(o,quality=80,method=6);print(o,im.size,os.path.getsize(o))

from PIL import Image, ImageDraw
from pathlib import Path
import numpy as np
p=Path('map-review')
seen=set(); picks=[]
for f in sorted(p.glob('k*.jpg'),key=lambda f:int(f.stem[1:])):
 size=f.stat().st_size
 if size in seen:continue
 try:a=np.asarray(Image.open(f)).reshape(10,90,10,160,3).transpose(0,2,1,3,4).reshape(100,90,160,3)
 except:continue
 for j,x in enumerate(a):
  top=x[:4].mean()
  if (410<=len(seen)*100+j<=430 or 960<=len(seen)*100+j<=985 or 1180<=len(seen)*100+j<=1225 or 1840<=len(seen)*100+j<=1860 or (len(seen)>20 and top<60 and x[15:60,40:120].mean()>40)):
   picks.append((len(seen)*100+j,x))
 seen.add(size)
print(len(seen),len(picks))
def grid(items,name):
 out=Image.new('RGB',(1200,70*((len(items)+9)//10)))
 for i,(t,x) in enumerate(items):
  l=i%10*120;h=i//10*70
  out.paste(Image.fromarray(x).resize((120,68)),(l,h))
  ImageDraw.Draw(out).text((l,h+53),str(t),fill='white',stroke_width=1,stroke_fill='black')
 out.save(p/name)
grid(picks[:180],'detail.jpg')

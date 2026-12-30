from PIL import Image
import numpy as np, json
def pixels(n):return np.asarray(Image.open('map-review/'+str(n)+'.png'))[:,:,:3].astype('int16')
bg=pixels(1189)
zones=[]
for n,name,levels in [(1197,'Нефритовый змей','35–40'),(1198,'Холмовой огр','36–42'),(1199,'Пугало','37–41'),(1200,'Глумкин','37–41'),(1212,'Бешеный вепрь','36–40')]:
 d=pixels(n)-bg
 mask=(d[:,:,0]>35)&(d[:,:,1]>10)&(d[:,:,0]>d[:,:,2]+22)
 mask[:60]=False;mask[:,0:533]=False;mask[983:]=False;mask[875:,1820:]=False
 g=mask.reshape(216,5,384,5).sum((1,3))>=13
 cells=set(zip(*np.where(g)));paths=[]
 while cells:
  stack=[cells.pop()];group=set(stack)
  while stack:
   y,x=stack.pop()
   for v in [(y,x+1),(y,x-1),(y+1,x),(y-1,x)]:
    if v in cells:cells.remove(v);stack.append(v);group.add(v)
  if len(group)<16:continue
  edges=set()
  for y,x in group:
   pts=[(x,y),(x+1,y),(x+1,y+1),(x,y+1),(x,y)]
   for a,b in zip(pts,pts[1:]):
    if (b,a) in edges:edges.remove((b,a))
    else:edges.add((a,b))
  while edges:
   a,b=edges.pop();seq=[a,b]
   while b!=a:
    for c in [(b[0]+1,b[1]),(b[0]-1,b[1]),(b[0],b[1]+1),(b[0],b[1]-1)]:
     if (b,c) in edges:
      edges.remove((b,c));seq.append(c);b=c;break
    else:break
   if len(seq)<14:continue
   poly=[[round(float((x*5*.265+24)*1024/533),1),round(float((y*5*.265+73)*1024/533),1)] for x,y in seq[:-1:2]]
   paths.append(poly)
 print(n,len(paths),sum(len(p) for p in paths))
 zones.append(dict(name=name,level=levels,frame=n,paths=paths))
open('world/zones.js','w',encoding='utf8').write('const sightings='+json.dumps(zones,ensure_ascii=False,separators=(',',':'))+';')

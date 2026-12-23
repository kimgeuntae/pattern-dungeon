"""Bake 6 columns x 5 rows from the shipping enemy art. Requires Pillow and numpy."""
from PIL import Image,ImageDraw
import numpy as np
from pathlib import Path
import os
out=Path('assets/foes')
out.mkdir(exist_ok=True)
names='slime goblin skel spider mimic ghost dmage vamp golem mino assn lich reaper'.split()
# Pivot, weapon outline and swing in a 175-unit reference box.
arms={
 'b05':((78,102),[(0,110),(49,84),(78,96),(81,120),(5,161)],-49),
 'b15':((39,76),[(0,0),(62,0),(57,51),(39,65),(54,118),(41,131),(27,91),(0,58)],34),
 'b20':((62,96),[(0,45),(48,56),(69,84),(62,113),(21,151),(0,131)],-38),
 'b30':((44,77),[(0,0),(52,0),(50,50),(40,64),(57,130),(42,132),(23,82),(0,68)],34),
 'b35':((54,87),[(0,0),(86,0),(67,24),(51,35),(42,62),(84,119),(69,130),(41,95),(0,130)],30),
 'b40':((83,109),[(0,85),(58,92),(79,82),(87,116),(38,136),(0,122)],-32),
 'skel':((57,118),[(0,55),(36,77),(58,104),(64,129),(34,140),(0,105)],40),
 'dmage':((39,86),[(0,9),(43,19),(43,59),(50,102),(32,118),(0,77)],30),
 'mino':((52,107),[(0,68),(29,70),(62,96),(51,118),(50,142),(0,146)],24),
 'assn':((47,102),[(0,93),(39,87),(61,103),(33,127),(0,142)],-27),
 'lich':((115,74),[(98,0),(166,0),(145,54),(124,85),(108,94),(96,83),(100,55)],21),
 'reaper':((94,93),[(0,0),(175,0),(175,61),(130,49),(94,107),(84,87),(112,41),(78,31),(33,50),(0,67)],14),
 'goblin':((56,113),[(0,65),(40,73),(63,110),(55,132),(0,122)],34)
}
floaters={'b15','b30','b45','ghost','dmage','reaper','lich'}
def sources():
 for i in range(12):
  src=Image.open('assets/'+('champions' if i<6 else 'lords')+'.webp')
  x=i%3*256;y=i%6//3*256
  yield 'b%02d'%((i+1)*5) if i<10 else names[i-10],src.crop((x,y,x+256,y+256)).resize((112,112),0)
 for i,k in enumerate(names[2:]):
  src=Image.open('assets/'+('beasts' if i<6 else 'depths')+'.webp')
  x=i%3*192;y=i%6//3*192
  tile=src.crop((x,y,x+192,y+192))
  # A fixed 64px pixel grid and local indexed palette keep ink edges crisp.
  tile=tile.resize((64,64),Image.Resampling.BOX)
  tile.putalpha(tile.getchannel('A').point(lambda a:255 if a>=104 else 0))
  yield k,tile.quantize(colors=96,method=2).convert('RGBA')
def pose(k,src,row,i):
 part=src.copy()
 n=part.width;size=n*2;pad=n//2
 phase=[0,.7,1,.6,0,-.4][i]
 beat=[-1,-.5,.6,1,.5,-.6][i]
 swing=[-.28,-.55,.45,1,.68,0][i]
 recoil=[.5,1,.8,.45,.2,0][i]
 # Separate jaw, hands, cloak and tentacles at their attachment points.
 if k=='mimic':
  gape=[phase*.035,abs(beat)*.07,[0,.08,.19,-.1,.02,0][i],-.09*recoil,-.04*i][row]
  jaw=part.crop((0,0,n,27))
  part.paste((0,0,0,0),(0,0,n,27))
  part.paste(jaw.resize((n,27-round(gape*28)),0),(0,0))
  if gape>0:
   ImageDraw.Draw(part).rectangle((10,27-round(gape*28),50,27),'#4a102d')
 if k in arms:
  (x,y),points,a=arms[k]
  scale=n/175
  mask=Image.new('L',part.size)
  ImageDraw.Draw(mask).polygon([(round(u*scale),round(v*scale)) for u,v in points],255)
  blade=Image.new('RGBA',part.size);blade.paste(part,mask=mask);part.paste((0,0,0,0),mask=mask)
  angle=[phase*3,beat*6,swing*a,-recoil*9,i*3][row]
  arm=Image.new('RGBA',(size,size));arm.paste(blade,(pad,pad))
  arm=arm.rotate(angle,center=(pad+x*scale,pad+y*scale))
 im=Image.new('RGBA',(size,size));im.paste(part,(pad,pad))
 if k in arms:im.alpha_composite(arm)
 # Inverse sampling with pinned feet and separate left/right strides.
 Y,X=np.indices((size,size));u=(X-pad)/n;v=(Y-pad)/n
 feet=np.clip((v-.68)*4,0,1)
 top=1-feet
 air=k in floaters
 dx=dy=0
 if row==0:
  dy=-phase*(.05 if air else .027)* (1 if air else top)
  if k in ('b25','b50','b45'):dy+=phase*.08*np.abs(u-.5)*top
 elif row==1:
  stride=np.where(u<.5,1,-1)
  if k in ('spider','b10'):stride=np.sign(np.sin(u*22))
  dx=beat*(.08*feet*stride-.022*top)
  dy=-(1-abs(beat))*(.05*top+.13*feet*(stride==(-1 if i<3 else 1)))
  if air or k=='slime':dy=-.09*(1-abs(beat));dx=.036*beat*top
 elif row==2:
  dx=-swing*top*(.18 if k in ('b25','b10','b45','slime') else .103)
  dy=top*(.06*swing if k!='b25' else -.04*swing)
  if k in ('golem','vamp','ghost'):
   dx-=.12*swing*np.clip((.47-u)*4,0,1)*np.clip(1-abs(v-.6)*4,0,1)
  if k in ('spider','b10'):dy-=.14*swing*np.clip((.48-u)*4,0,1)*feet
  if k=='b45':dx-=.09*swing*(u-.5)
 elif row==3:
  dx=.115*recoil*top;dy=-.055*recoil*top
 else:
  # Collapse around the ground line then break into square fragments.
  t=i/5
  dx=.09*t*top

 if k in ('ghost','vamp','lich','reaper','assn'):
  dy+=np.sin(u*10+i*1.047)*np.clip(u-.58,0,1)*.11
 if k=='mimic':
  dx+=np.clip(v-.52,0,.18)*np.sin(i*1.047)*.14
 ix=X-np.rint(dx*n).astype(int);iy=Y-np.rint(dy*n).astype(int)
 if row==4:
  iy=np.rint(pad+n*(.92+(v-.92)/(1-.69*t))).astype(int)
 buf=np.array(im)[iy.clip(0,size-1),ix.clip(0,size-1)]
 if row==4:
  step=3 if n==64 else 5
  rng=np.random.default_rng(53)
  noise=rng.random((size//step+1,)*2)[Y//step,X//step]
  buf[noise<t**2*.86]=0
  buf[(noise>=t*t*.86)&(noise<t*t*.86+.09*t)&(buf[:,:,3]>128)]=[255,193,93,255]
 return Image.fromarray(buf)
preview=Image.new('RGB',(720,23*86),'#32304b')
for j,(k,src) in enumerate(sources()):
 n=src.width*2
 sheet=Image.new('RGBA',(n*6,n*5))
 for r in range(5):
  for i in range(6):
   f=pose(k,src,r,i)
   b=f.getbbox()
   assert b and min(b[:2])>0 and max(b[2:])<n,(k,r,i,b)
   sheet.paste(f,(i*n,r*n))
   if (r,i) in [(0,0),(1,2),(2,1),(2,3),(3,1),(4,3)]:
    x=[0,1,2 if i==1 else 3,4,5][r]*120
    f=f.resize((150,150) if n>100 else (116,116),0);preview.paste(f,(x-15,j*86-30) if n>100 else (x,j*86-14),f)
 sheet.save(out/(k+'.webp'),lossless=True,method=1)
if os.getenv('FOE_PREVIEW'):
 preview.save(os.environ['FOE_PREVIEW'])

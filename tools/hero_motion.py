"""Run from project root with Pillow. Local joints measured on 192px party tiles."""
from PIL import Image, ImageDraw
from pathlib import Path
src=Image.open('assets/party.webp').convert('RGBA')
out=Path('assets/motion')
out.mkdir(exist_ok=True)
# ankles split, inseam, hand pivot, weapon silhouette, wind-up and release angles
rigs={
 'sword':(90,149,(116,120),[(111,117),(127,98),(183,64),(189,96),(145,126),(147,136),(112,134)],32,-52),
 'mage':(90,168,(115,120),[(119,96),(132,91),(131,66),(145,47),(147,34),(190,31),(188,103),(147,102),(122,142),(110,135)],19,-32),
 'bard':(97,154,(90,122),[(76,116),(90,100),(119,99),(133,87),(180,71),(182,110),(151,116),(122,146),(92,146),(80,134)],10,-14),
 'rogue':(95,148,(113,111),[(110,103),(120,102),(172,70),(175,106),(141,125),(120,127),(110,118)],25,-41),
 'monk':(84,158,(119,100),[(115,85),(127,81),(127,47),(164,47),(168,98),(149,114),(118,104)],-18,-37),
 'alchemist':(93,155,(121,98),[(114,90),(136,85),(144,41),(183,47),(180,103),(120,117)],25,-40)
}
def split(im,poly):
 mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon([(x+64,y+64) for x,y in poly],255)
 part=Image.new('RGBA',im.size);part.paste(im,mask=mask);im.paste((0,0,0,0),mask=mask)
 return part
def rot(im,a,x,y):
 return im.rotate(a,center=(x+64,y+64))
def pose(k,action,i):
 mid,hip,(x,y),poly,wind,strike=rigs[k]
 body=base.copy()
 arm=split(body,poly)
 rear=split(body,[(0,hip),(mid,hip),(mid,192),(0,192)])
 front=split(body,[(mid,hip),(192,hip),(192,192),(mid,192)])
 dy=lean=reach=lift=step=angle=0
 if action==0:
  dy=[0,-2,-4,-3,-1,1][i];angle=[0,2,4,2,0,-2][i]
 elif action==1:
  step=[-1,-.5,.55,1,.55,-.5][i];lift=[0,-9,-6,0,8,6][i]
  dy=[0,-4,-3,0,-4,-3][i];angle=round(-step*7);lean=-3
 elif action==2:
  angle=[wind//2,wind,strike,round(strike*.86),strike//2,0][i]
  reach=[-3,-5,17 if k=='monk' else 10,9,4,0][i]
  dy=[2,5,-4,-2,2,0][i];lean=[4,8,-12,-9,-4,0][i]
  step=[0,.25,-.55,-.5,-.2,0][i]
 elif action==3:
  lean=[9,16,13,7,3,0][i];dy=[-3,-6,0,5,2,0][i];angle=-lean
 else:
  dy=[0,6,10,8,5,3][i];lean=[8,12,10,6,2,0][i];angle=-lean
 im=Image.new('RGBA',body.size)
 for part,side in [(front,1),(rear,-1)]:
  dx=round(step*side*13)
  for h in range(8):
   strip=part.crop((0,hip+64+h,320,hip+65+h))
   im.alpha_composite(strip,(round(dx*h/8),hip+64+h+min(0,lift*side)))
  im.alpha_composite(part.crop((0,hip+72,320,320)),(dx,hip+72+min(0,lift*side)))
 # Extend the hem and sleeve under moving joints.
 top=Image.new('RGBA',body.size)
 top.alpha_composite(body)
 if reach or angle:
  d=ImageDraw.Draw(top)
  for width,color in [(20,'#1b1024'),(13,'#673349'),(6,'#ce8256')]:
   d.line((x+57,y+64,x+68+reach,y+64+(10 if k=="monk" and reach>0 else 0)),color,width)
 top.alpha_composite(rot(arm,angle,x,y),(reach,0))
 # Keep the waist planted as the shoulders move.
 for line in range(hip+64):
  t=min(1,(hip-line+64)/65)
  u=round(lean*(line-hip-64)*.0175)
  v=round(dy*t)
  band=top.crop((0,line,320,line+1))
  im.alpha_composite(band,(u,line+v))
  if dy<0:im.alpha_composite(band,(u,line+v+1))
 if action==4:
  a=[0,4,17,40,68,85][i]
  im=rot(im,a,92,101)
  im2=Image.new('RGBA',im.size)
  im2.alpha_composite(im,(0,246-im.getbbox()[3]));im=im2
 return im
for idx,k in enumerate(rigs):
 x0=idx%3*192;y0=idx//3*192
 base=Image.new('RGBA',(320,320));base.paste(src.crop((x0,y0,x0+192,y0+192)),(64,64))
 sheet=Image.new('RGBA',(1920,1600))
 for row in range(5):
  for i in range(6):
   f=pose(k,row,i)
   bounds=f.getbbox()
   assert min(bounds[:2])>0 and max(bounds[2:])<320,(k,row,i,bounds)
   sheet.paste(f,(i*320,row*320))
 # Battles draw a cell 91px wide: store that size (HERO_CELL in js/motion.js).
 sheet=sheet.resize((91*6,91*5),Image.NEAREST)
 sheet.save(out/(k+'.webp'),lossless=True,method=6)

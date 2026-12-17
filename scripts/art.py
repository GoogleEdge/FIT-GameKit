"""Original orthographic tiles. Render at 3x resolution then downsample."""
from PIL import Image,ImageDraw,ImageColor
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'games/pocket-city/entry/src/main'
out=root/'js/MainAbility/common/t'
out.mkdir(exist_ok=True)
(root/"resources/base/media").mkdir(parents=True,exist_ok=True)
def color(h,f=1):
 return tuple(min(255,int(x*f)) for x in ImageColor.getrgb('#'+h))
def poly(h,*v):
 d.polygon([(3*x,3*y) for x,y in zip(v[::2],v[1::2])],fill=color(h) if isinstance(h,str) else h)
def rect(h,x,y,w,z):
 poly(h,x,y,x+w,y,x+w,y+z,x,y+z)
def tree(x,y,h):
 rect('80593e',x-1,y-4,2,5)
 poly('267667',x-6,y-3,x,y-h,x+6,y-3)
 poly('5fba78',x-6,y-3,x,y-h,x,y-2)
def box(x,y,w,h,a,c):
 poly('658b70',x,y,x+w,y,x+w+7,y-6,x+7,y-6)
 rect(a,x,y-h,w,h)
 poly(color(a,.7),x+w,y,x+w+6,y-5,x+w+6,y-h-5,x+w,y-h)
 poly(c,x,y-h,x+6,y-h-5,x+w+6,y-h-5,x+w,y-h)
 for v in range(y-h+3,y-3,6):
  for u in range(x+2,x+w-2,5):rect('365976',u,v,3,3)
 rect('264560',x+w//2-2,y-5,4,5)
for t in range(101):
 base=['8dc579','69ad71','a7cd7f','369fcb','ebd99d','237eb3','8daa81','b9bc89'][t] if t<8 else '86bc79'
 im=Image.new('RGB',(144,144),color(base));d=ImageDraw.Draw(im)
 if t<8:
  for u in range(9):
   x=(u*17+5)%44;y=(u*11+3)%46;rect(color(base,1.13),x,y,6,1)
  if t==1:
   for x,y in [(12,29),(25,23),(36,33),(20,43)]:tree(x,y,21)
  if t in (6,7):
   for x,y,h in [(20,36,31),(33,41,23)]:
    poly('77838a',x-15,y,x,y-h,x+15,y);poly('acb9b7',x-15,y,x,y-h,x+2,y);poly('f4f6ea' if t==6 else 'ffbe61',x-5,y-h+10,x,y-h,x+6,y-h+10)
 elif t<12 or 85<=t<=100:
  rect('439dcc' if t==11 else '8fbe81',0,0,48,48)
  mask=15 if t<12 else t-85
  for bit,x,y,w,h in [(1,14,0,20,34),(2,14,14,20,34),(4,0,14,34,20),(8,14,14,34,20)]:
   if mask&bit:
    rect('545f6d',x,y,w,h)
    rect('ffe1a2',x+(w-4)//2,y+(h-4)//2,2 if w==20 else 7,7 if w==20 else 2)
  rect('545f6d',14,14,20,20)
 elif t in (12,18,24):
  rect(['45a86d','448bc1','dbad51'][(t-12)//6],3,3,42,42)
  for x in [7,35]:rect('f2efd3',x,7,6,34)
 elif 65<=t<70:
  rect('eadbaa',20,0,6,48);rect('eadbaa',0,23,48,6)
  for x,y in [(10,20),(34,23),(12,42),(36,44)]:tree(x,y,12+t%5*2)
 else:
  g=(t-12)//6 if t<30 else 3+(t-30)//5
  c='db7652 3b86aa d89b43 edbd52 57cbda 9174bc e55355 3d658e b83d36 339e93 75b676 768c86 ea7844 f4ca63'.split()[g]
  h=8+((t-12)%6 if t<30 else t%5+1)*4
  rect('cfd4bd',3,5,42,39);tree(40,40,12)
  if g in (2,3,11):box(27,30,6,22+t%5*3,'a59891',c)
  box(7,40,20+t%3*3,h,'e9e3ce' if g%2==0 else 'a8cadd',c)
  if g==0 and h<23:poly('be5843',5,40-h,18,31-h,33,40-h)
  elif g==6:rect('fffafa',16,41-h,3,9);rect('fffafa',13,44-h,9,3)
  elif g==3 and t==30:
   rect('ffffff',24,12,2,21);poly('ffffff',23,13,24,1,26,13,37,20,24,16,12,21)
  elif g==4:box(9,34,12,12,'99c7d2','238cb6')
  elif g==9:rect('323f5c',5,33,32,4)
  elif g==13:box(12,32,10,h,'c7e4e2',c)
  else:rect('f9f3db',14,36-h,9,2)
 if t==17:im.resize((96,96),Image.Resampling.LANCZOS).save(root/'resources/base/media/icon.png')
 im.resize((48,48),Image.Resampling.LANCZOS).save(out/(str(t)+'.png'),optimize=True)
# Animation variants and a separate night palette, no runtime pixel transforms.
for t in [3,5,12,18,24]+list(range(85,101)):
 im=Image.open(out/f'{t}.png').convert('RGB')
 d=ImageDraw.Draw(im)
 if t>=85:
  d.rounded_rectangle((19,20,29,25),2,fill='#f6bd53')
  d.rectangle((21,21,23,24),fill='#363f5d')
 elif t<8:
  for i in range(3):d.line((3+i*12,12+i*9,12+i*12,12+i*9),fill='#afedec',width=2)
 else:
  d.line((16,36,16,10,36,10,36,21),fill='#ffcc52',width=3)
 im.save(out/f'{t+100}.png',optimize=True)
for t in range(101):
 im=Image.open(out/f'{t}.png').convert('RGB')
 im=im.point([int(v*f) for f in (.43,.52,.73) for v in range(256)])
 d=ImageDraw.Draw(im)
 if 12<t<85 and t not in (18,24) and not 65<=t<70:
  for x in (10,15,25):d.rectangle((x,32,x+2,34),fill='#ffdf84')
 if t>=85:d.ellipse((12,12,15,15),fill='#f8dc98')
 im.save(out/f'{t+200}.png',optimize=True)
print('Max visible tiles 108, decoded RGBA estimate',108*48*48*4)

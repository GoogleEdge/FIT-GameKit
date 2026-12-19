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
 # Silhouettes for civic facilities, utilities and landmarks
 if t in (30,31,34,35,38,61,62,63,64,66,69,77,78,79,80,81,82,83,84):
  rect('85bc79',0,0,48,48)
  poly('669868',4,41,14,30,46,30,34,42)
  tree(6,40,15);tree(41,27,12)
 if t==30:
  for x,y,h in [(13,29,17),(32,40,24)]:
   rect('f0f4ec',x-1,y-h,3,h)
   poly('ffffff',x,y-h,x+3,y-h-11,x+2,y-h,x+11,y-h+6,x,y-h+3,x-9,y-h+6)
   rect('d46343',x-1,y-h,3,3)
 if t in (31,34):
  for y in (6,18,30):
   for x in (8,24):
    poly('d9f4ed',x,y+10,x+4,y,x+19,y,x+15,y+10)
    poly('38628a',x+2,y+9,x+5,y+1,x+17,y+1,x+14,y+9)
    rect('7ca5c7',x+3,y+5,12,1)
  if t==34:box(18,35,6,26,'e8e0ca','f3a82e')
 if t==35:
  for x in (14,29):rect('426072',x,19,3,21)
  box(11,25,22,12,'5dbbc9','c7ece9')
  rect('ebf6dc',11,18,22,2)
 if t==38:
  for x,y in ((7,9),(22,24)):
   d.ellipse((x*3,y*3,(x+20)*3,(y+15)*3),fill='#349ab6',outline='#f3dfc9',width=7)
   rect('f3dfc9',x+9,y,2,15)
 if t in (40,41,42,43,44):
  rect('ffffff',17,40-h,2,8);rect('ce563e',19,40-h,7,4)
 if t in (50,51,52,53,54,55,56,57,58,59):
  rect('334c68',10,28,15,11);rect('fff4dc',11,31,13,2)
  rect('d55a3d' if t>=55 else '396ac3',18,33,23,8);rect('bfe0ec',32,34,6,4)
  for u in (20,34):rect('213e57',u,39,4,4)
 if 61<=t<=64:
  box(7,24,23,7+(t-61)*3,'e9ebda','458e9b')
  for y in (31,41):rect('596573',0,y,48,2)
  rect('f3f2e6',6,26,36,12);rect('267d92',6,34,36,3)
  for x in range(9,40,7):rect('2a495d',x,28,5,4)
 if t in (66,77):
  if t==77:
   d.ellipse((5,18,138,126),fill='#a4b7c5',outline='#eff6e9',width=9)
   d.ellipse((18,29,126,110),fill='#c27456')
  rect('eef2d3',10,16,28,16);rect('43975e',11,17,26,14);rect('edf9d7',23,16,1,16)
  d.ellipse((60,60,84,84),outline='#f4f4dc',width=3)
 if t==69:
  poly('48a5c1',0,19,15,9,42,17,48,29,31,40,14,35)
  for x,y in ((10,21),(23,17),(36,35)):tree(x,y,13)
 if t==78:
  rect('368eb4',0,23,48,25);rect('977658',4,20,40,5)
  rect('f4b449',12,5,4,16);rect('f4b449',8,5,30,3);rect('4d5763',33,8,1,9)
  poly('e7eee1',7,31,44,31,37,39,14,39)
  rect('d45b47',14,27,12,5);rect('ffa846',27,27,8,5)
 if t==79:
  rect('475c6d',16,0,16,48)
  for y in range(2,47,7):rect('f4ecdc',23,y,2,4)
  poly('fff7e9',24,4,27,19,43,27,43,30,27,26,26,36,33,40,15,40,22,36,21,26,5,30,5,27,21,19)
 if t==80:
  box(16,42,14,29,'c88c65','724b4d')
  poly('395969',13,13,25,1,35,13)
  d.ellipse((51,45,84,78),fill='#f9ebbc')
  rect('354350',22,16,1,5);rect('354350',22,20,4,1)
 if t in (81,82,83):
  box(6,40,32,17,'ddd8c5','7f99a9')
  for x in range(8,38,7):rect('fff7dd',x,24,3,15)
  poly(['4e8891','c27154','596c80'][t-81],3,23,22,6+t%3*3,42,23)
 if t==84:
  poly('e1ecee',10,42,22,15,25,15,36,42,29,42,24,26,18,42)
  rect('ececd7',22,1,2,19);box(14,21,16,7,'527995','f19a53')
 if t==17:im.resize((48,48),Image.Resampling.LANCZOS).save(root/'resources/base/media/icon.png')
 im.resize((48,48),Image.Resampling.LANCZOS).save(out/('c'+str(t)+'.png'),optimize=True)
# Animation variants and a separate night palette, no runtime pixel transforms.
for t in [3,5,12,18,24]+list(range(85,101)):
 im=Image.open(out/f'c{t}.png').convert('RGB')
 d=ImageDraw.Draw(im)
 if t>=85:
  d.rounded_rectangle((19,20,29,25),2,fill='#f6bd53')
  d.rectangle((21,21,23,24),fill='#363f5d')
 elif t<8:
  for i in range(3):d.line((3+i*12,12+i*9,12+i*12,12+i*9),fill='#afedec',width=2)
 else:
  d.line((16,36,16,10,36,10,36,21),fill='#ffcc52',width=3)
 im.save(out/f'c{t+100}.png',optimize=True)
for t in range(101):
 im=Image.open(out/f'c{t}.png').convert('RGB')
 im=im.point([int(v*f) for f in (.43,.52,.73) for v in range(256)])
 d=ImageDraw.Draw(im)
 if 12<t<85 and t not in (18,24) and not 65<=t<70:
  for x in (10,15,25):d.rectangle((x,32,x+2,34),fill='#ffdf84')
 if t>=85:d.ellipse((12,12,15,15),fill='#f8dc98')
 im.save(out/f'c{t+200}.png',optimize=True)
print('Max visible tiles 108, decoded RGBA estimate',108*48*48*4)

for e in range(5):
 im=Image.new('RGB',(48,48),'#723f4e')
 d=ImageDraw.Draw(im)
 d.rounded_rectangle((2,2,45,45),radius=10,fill=['#dc5731','#4286ab','#57658c','#c34158','#b47b23'][e])
 if e==0:
  d.polygon([(9,32),(13,13),(19,23),(29,5),(38,32),(25,41)],fill='#ffca58')
  d.polygon([(16,34),(24,22),(30,35),(24,41)],fill='#fffae2')
 elif e==1:
  for y in (14,24,34):d.line([(6,y),(14,y-4),(23,y),(32,y-4),(42,y)],fill='white',width=3)
 elif e==3:
  d.rectangle((19,9,29,39),fill='white');d.rectangle((9,19,39,29),fill='white')
 else:
  d.polygon([(28,6),(11,27),(22,27),(18,42),(37,19),(25,19)],fill='#fff5c1')
 im.save(out/f'c{310+e}.png')

# Use the same PNG format and letter-led names as the working UI sprites.
for path in out.glob('c*.png'):
 with Image.open(path) as source:
  rgba=source.convert('RGBA')
 rgba.save(path,optimize=True)

# Setup icons in new-city menu order
setup=out.parent/'setup'
setup.mkdir(exist_ok=True)
for i,paths in enumerate([
 [[9,4,27,16,9,28,9,4]],
 [[4,9,28,9],[4,22,28,22],[11,4,11,14],[21,17,21,27]],
 [[2,26,13,7,24,26,2,26],[17,14,21,9,30,26,23,26],[9,15,13,17,17,15]],
 [[5,26,5,19,9,19,9,26,5,26],[14,26,14,12,18,12,18,26,14,26],[23,26,23,5,27,5,27,26,23,26]],
 [[6,29,6,4,26,4,21,10,26,17,6,17]],
 [[7,27,23,11],[13,21,13,12,18,6,28,4,26,14,20,20,13,21],[11,23,4,19,3,12,10,14,13,19]],
 [],
 [[10,9,16,16,22,9],[10,17,22,17],[10,21,22,21],[16,16,16,25]],
 [[1,17,8,17,12,5,18,27,22,13,25,17,31,17]],
 [[2,27,16,3,30,27,2,27],[16,12,16,19],[16,21,16,24]],
 [[16,7,16,16,23,20]],
 [[16,27,10,24,3,24,3,5,10,5,16,8,22,5,29,5,29,24,22,24,16,27,16,8]]
]):
 im=Image.new('RGBA',(128,128))
 d=ImageDraw.Draw(im)
 ink=['#61efd0','#83bfff','#67e7be','#ffcd79','#89c7ff','#69edcb','#8bc5ff','#ffce7b','#72dfcd','#ff938b','#7bc2ff','#64e0bd'][i]
 if i in (7,10):d.ellipse((10,10,118,118),outline=ink,width=9)
 if i==6:
  d.rounded_rectangle((12,12,116,116),22,outline=ink,width=9)
  for x,y in [(10,10),(22,22),(10,22),(22,10),(16,16)]:d.ellipse((4*x-7,4*y-7,4*x+7,4*y+7),fill=ink)
 for path in paths:d.line([v*4 for v in path],ink,9,joint='curve')
 im.resize((32,32),Image.Resampling.LANCZOS).save(setup/f's{i}.png')

# Small navigation symbols, rendered once at build time.
for i,paths in enumerate([
 [[5,4,22,4,28,10,28,28,5,28,5,4],[11,4,11,12,21,12,21,4],[10,28,10,19,23,19,23,28]],
 [[4,28,6,20,22,4,28,10,12,26,4,28],[18,8,24,14],[17,28,29,28]],
 [[11,10,28,10,28,28,11,28,11,10],[7,22,4,22,4,4,21,4,21,6]],
 [[4,8,28,8],[12,8,12,4,20,4,20,8],[7,8,9,28,23,28,25,8],[13,13,14,23],[19,13,18,23]],
 [[4,9,28,9],[4,22,28,22],[12,4,12,14],[21,17,21,27]],
 [[3,8,12,4,20,8,29,4,29,24,20,28,12,24,3,28,3,8],[12,4,12,24],[20,8,20,28]]
]):
 im=Image.new('RGBA',(128,128))
 d=ImageDraw.Draw(im)
 for path in paths:
  d.line([v*4 for v in path],['#69efcd','#85c3ff','#ffce82','#ff9088','#69efcd','#86c3ff'][i],9,joint='curve')
 im.resize((32,32),Image.Resampling.LANCZOS).save(setup/f'n{i}.png')

from PIL import Image,ImageDraw
from pathlib import Path
p=Path('capital/entry/src/main/resources/base/media')
p.mkdir(parents=True,exist_ok=True)
im=Image.new('RGB',(192,192),'#000000')
d=ImageDraw.Draw(im)
d.arc((24,24,168,168),40,320,'#70d2b2',22)
for i in range(3):
 x=78+24*i
 d.rounded_rectangle((x,96-17*i,x+14,124),5,'#f0f6ff')
im.resize((48,48),Image.Resampling.LANCZOS).save(p/'icon.png')

ui=Path('capital/entry/src/main/js/MainAbility/common/fin')
ui.mkdir(parents=True,exist_ok=True)
for path in ui.glob('*.png'):path.unlink()
palette=['#70d2b2','#70d2b2','#70d2b2','#ff8989','#70d2b2','#aaaaaa']
def glyph(name,k,lines=(),boxes=(),circles=()):
    im=Image.new('RGBA',(128,128))
    d=ImageDraw.Draw(im)
    ink=palette[k]
    def scale(v):return tuple(x*4 for x in v)
    for box in boxes:d.rounded_rectangle(scale(box),7,outline=ink,width=9)
    for cir in circles:d.ellipse(scale(cir),outline=ink,width=9)
    for line in lines:d.line(scale(line),fill=ink,width=9,joint='curve')
    im.resize((32,32),Image.Resampling.LANCZOS).save(ui/(name+'.png'))
glyph('market',0,[(3,25,3,5),(3,25,29,25),(6,20,13,13,18,17,28,6),(20,6,28,6,28,14)])
glyph('star',2,[(16,3,20,11,29,13,22,19,24,28,16,24,8,28,10,19,3,13,12,11,16,3)])
glyph('wallet',1,[(5,10,23,4,23,9)],[(3,9,27,27),(17,14,29,22)])
glyph('orders',4,[(9,13,23,13),(9,18,23,18),(9,23,18,23)],[(5,6,27,29),(11,3,21,9)])
glyph('bank',2,[(3,11,16,3,29,11,3,11),(8,14,8,24),(16,14,16,24),(24,14,24,24),(3,27,29,27)])
glyph('save',0,[(4,4,22,4,28,10,28,28,4,28,4,4),(10,4,10,13,22,13,22,5),(10,27,10,19,22,19,22,27)])
glyph('bot',4,[(16,8,16,3),(10,14,10,18),(22,14,22,18),(12,22,20,22)],[(4,8,28,27)])
glyph('book',1,[(16,8,16,28),(3,5,12,5,16,8,20,5,29,5,29,24,20,24,16,27,12,24,3,24,3,5)])
glyph('time',1,[(16,7,16,16,23,20)],circles=[(3,3,29,29)])
glyph('settings',0,[(3,8,10,8),(15,8,29,8),(3,16,20,16),(25,16,29,16),(3,24,7,24),(12,24,29,24)],circles=[(8,5,15,11),(18,13,25,19),(6,21,13,27)])
glyph('trade',0,[(3,10,27,10,21,4),(29,22,5,22,11,28)])
glyph('back',1,[(20,5,9,16,20,27)])
glyph('plus',0,[(16,8,16,24),(8,16,24,16)],circles=[(2,2,30,30)])
glyph('world',1,[(3,16,29,16)],circles=[(2,2,30,30),(10,2,22,30)])
glyph('info',1,[(16,13,16,24),(16,8,16,10)],circles=[(3,3,29,29)])
glyph('alert',3,[(16,3,30,27,2,27,16,3),(16,11,16,19),(16,21,16,24)])
glyph('bars',2,[(5,26,5,18,10,18,10,26),(14,26,14,12,19,12,19,26),(23,26,23,5,28,5,28,26)])
glyph('coin',2,[(11,11,16,16,21,11),(16,16,16,24),(10,17,22,17),(10,21,22,21)],circles=[(2,2,30,30)])
glyph('flag',3,[(6,29,6,4,27,4,23,11,27,18,6,18)])
glyph('news',1,[(9,10,23,10),(9,16,23,16),(9,22,17,22)],[(4,4,28,28)])
glyph('home',0,[(2,15,16,3,30,15),(6,12,6,28,13,28,13,19,19,19,19,28,26,28,26,12)])
glyph('ok',0,[(9,16,14,21,24,10)],circles=[(2,2,30,30)])
glyph('logo',0,[(26,8,22,5,12,5,5,12,5,20,12,27,22,27,26,23),(13,20,13,16),(18,20,18,12),(23,20,23,9)])

glyph('trend',0,[(2,19,11,10,16,15,29,2),(22,3,29,3,29,10),(5,29,5,23),(11,29,11,17),(17,29,17,21),(23,29,23,15),(29,29,29,11)])
glyph('purse',0,[(3,11,3,8,5,5,24,5,26,7,26,11),(3,10,27,10,28,12,28,16),(28,22,28,26,26,28,5,28,3,26,3,10)],[(20,16,30,22)])
from math import sin,cos,pi
gear=[]
for i in range(49):
    r=[12,14,14,12,11,11][i%6]
    gear.extend([16+r*cos(i*pi/24),16+r*sin(i*pi/24)])
glyph('gear',5,[gear],circles=[(11,11,21,21)])
for d in range(-8,9):
    h=4+6*abs(d)
    im=Image.new('RGBA',(128,h*4))
    ImageDraw.Draw(im).line((-4,8-min(d,0)*24-d*.75,132,8+max(d,0)*24+d*.75),fill=palette[0],width=14)
    im.resize((32,h),Image.Resampling.LANCZOS).save(ui/('s%d.png'%(d+8)))
im=Image.new('RGB',(1264,376),'black')
ImageDraw.Draw(im).line([(44+98*i,y) for i,y in enumerate([303,248,277,182,223,145,174,80,119,66,100,51,18])],fill=palette[0],width=13,joint='curve')
im.resize((316,94),Image.Resampling.LANCZOS).save(ui/'cover.png')
palette[0]='#ffffff'
glyph('case',0,[(10,10,10,5,22,5,22,10)],[(3,10,29,27)])
glyph('trade',0,[(3,10,27,10,21,4),(29,22,5,22,11,28)])
glyph('trend',0,[(3,21,12,12,17,17,29,5),(20,5,29,5,29,14),(5,28,5,25),(13,28,13,20),(21,28,21,23),(28,28,28,18)])
# Bounded dial atlas. Only one frame is bound at a time.
for k in range(17):
    im=Image.new('RGB',(768,384))
    d=ImageDraw.Draw(im)
    def point(t,r):return (384-r*cos(t*pi/64),378-r*sin(t*pi/64))
    for i in range(65):
        col='#39f4bc' if i<=4*k else '#535353'
        d.line([point(i,368),point(i,318 if i%8==0 else 342)],col,8 if i%8==0 else 4)
        if i<64:d.line([point(i,368),point(i+1,368)],col,5)
    x,y=point(k*4,284)
    d.line([point(k*4,378),(x,y)],'white',11)
    d.ellipse((x-12,y-12,x+12,y+12),fill='white')
    im.resize((128,64),Image.Resampling.LANCZOS).save(ui/('dial%d.png'%k))

from PIL import Image,ImageDraw
from pathlib import Path
p=Path('capital/entry/src/main/resources/base/media')
p.mkdir(parents=True,exist_ok=True)
im=Image.new('RGB',(192,192),'#091525')
d=ImageDraw.Draw(im)
d.arc((24,24,168,168),40,320,'#63f6c7',22)
for i in range(3):
 x=78+24*i
 d.rounded_rectangle((x,96-17*i,x+14,124),5,'#f0f6ff')
im.resize((48,48),Image.Resampling.LANCZOS).save(p/'icon.png')

# Static highlights keep the watch free of blur and shader work.
from math import exp
ui=Path('capital/entry/src/main/js/MainAbility/common/fin')
ui.mkdir(parents=True,exist_ok=True)
def glass(name,w,h,r,base,light):
    m=4
    canvas=Image.new('RGBA',(w*m,h*m))
    mask=Image.new('L',canvas.size)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,w*m-1,h*m-1),r*m,fill=255)
    for j in range(m*h):
        y=j/(m*h)
        for i in range(m*w):
            x=i/(m*w)
            a=.28*exp(-((x-.04)**2*6+y*y*7))+.17*exp(-((1-x)**2*7+(1-y)**2*6))
            canvas.putpixel((i,j),tuple(int(b+(l-b)*a) for b,l in zip(base,light))+(255,))
    canvas.putalpha(mask)
    d=ImageDraw.Draw(canvas)
    d.rounded_rectangle((1,1,w*m-2,h*m-2),r*m,outline=(81,110,129,255),width=3)
    d.arc((3,3,2*r*m,2*r*m),180,264,(154,184,196,255),width=2)
    canvas.resize((w,h),Image.Resampling.LANCZOS).save(ui/(name+'.png'))
glass('card',316,46,22,(11,25,43),(121,186,193))
glass('warm',316,46,22,(26,28,39),(215,160,109))
glass('focus',316,46,22,(12,52,64),(98,253,210))
glass('nav',100,46,20,(14,32,52),(126,171,214))
palette=['#5cead2','#78bfff','#ffca71','#ff8f86','#c49fff']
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

# Illustrated opening screen only. Market charts are generated from actual game samples.
def cover():
    im=Image.new('RGBA',(1264,376),'#0b1728')
    d=ImageDraw.Draw(im)
    for x in range(64,1240,96):
        d.line((x,20,x,352),fill='#172d40',width=3)
    for y in range(44,364,76):
        d.line((24,y,1236,y),fill='#172d40',width=3)
    close=[70,64,69,54,51,62,55,43,47,58,52,39,32,41,29,35,25,16,27,38,29,23,26,14]
    last=74
    for j,n in enumerate(close):
        x=45+51*j
        ink='#56e8c1' if n<last else '#ff827d'
        y,z=sorted([last*4,n*4])
        d.line((x,y-16-j%4*5,x,z+14+j%3*5),fill=ink,width=5)
        d.rounded_rectangle((x-12,y,x+12,z),radius=4,fill=ink)
        last=n
    for col,offset in [('#71adff',3),('#f6cb7a',6)]:
        points=[]
        for j in range(len(close)):
            seq=close[max(0,j-offset):j+1]
            points.append((45+51*j,int(sum(seq)*4/len(seq))+offset*8))
        d.line(points,fill=col,width=5,joint='curve')
    im.resize((316,94),Image.Resampling.LANCZOS).save(ui/'cover.png')
cover()

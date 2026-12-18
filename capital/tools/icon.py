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

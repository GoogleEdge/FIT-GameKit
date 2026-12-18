import zipfile,json,shutil
from pathlib import Path
p=Path('dist')
p.mkdir(exist_ok=True)
app=Path('out/PocketCity.app')
shutil.copy(app,p/'PocketCity-unsigned.app')
with zipfile.ZipFile(app) as z:
 hap,=[x for x in z.namelist() if x.endswith('.hap')]
 target=p/'PocketCity-unsigned.hap'
 target.write_bytes(z.read(hap))
with zipfile.ZipFile(target) as z:
 assert not z.testzip()
 cfg=json.loads(z.read('config.json'))
 assert cfg['app']['bundleName']=='com.googleedge.pocketcity' and cfg['module']['deviceType']==['liteWearable']
 from PIL import Image
 import io
 expected=set(range(101))|set(range(200,301))|set(range(310,315))|set(range(185,201))|{103,105,112,118,124}
 for t in expected:
  data=z.read(f'assets/js/MainAbility/common/t/{t}.png')
  with Image.open(io.BytesIO(data)) as img:
   assert img.size==(48,48)
   img.verify()
 assert cfg['app']['version']==json.loads(Path('games/pocket-city/entry/src/main/config.json').read_text())['app']['version']
 print(len(expected),'verified tiles')
 js=z.read('assets/js/MainAbility/pages/index/index.js')
 print('compiled page',len(js))
 assert len(js)<49152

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
  data=z.read(f'assets/js/MainAbility/common/t/c{t}.png')
  with Image.open(io.BytesIO(data)) as img:
   assert img.size==(48,48) and img.mode=='RGBA'
   raw=z.read(f'assets/js/MainAbility/common/t/c{t}.png.bin')
   assert raw==bytes.fromhex('0001000030003000')+img.tobytes('raw','BGRA')

 assert cfg['app']['version']==json.loads(Path('games/pocket-city/entry/src/main/config.json').read_text())['app']['version']
 print(len(expected),'verified tiles')
 js=z.read('assets/js/MainAbility/pages/index/index.js')
 print('compiled page',len(js))
 assert len(js)<49152
 ui=[x for x in z.namelist() if x.startswith('assets/js/MainAbility/common/ui/') and x.endswith('.png')]
 assert len(ui)==50
 for x in ui:
  with Image.open(io.BytesIO(z.read(x))) as img:
   assert img.width<=336 and img.height<=396
   img.verify()
 assert all(len(z.read(x))<49152 for x in z.namelist() if x.endswith('.js'))
 print('verified',len(ui),'UI assets, version',cfg['app']['version'])

 assert 'pack.info' not in z.namelist()
 assert cfg['app']['apiVersion']['compatible'] == 40000010
 assert cfg['app']['apiVersion']['target'] == 40000010
 assert cfg['deviceConfig'] == {}
 assert cfg['module']['package']==cfg['app']['bundleName']
 assert len(cfg['module']['abilities'][0]['label'])<=22
 icon='assets/entry/resources/base/media/icon.png'
 with Image.open(io.BytesIO(z.read(icon))) as im:
  assert im.size==(48,48)
  im.verify()
 assert len(z.read(icon+'.bin'))==48*48*4+8
 for i in range(12):
  with Image.open(io.BytesIO(z.read(f'assets/js/MainAbility/common/setup/s{i}.png'))) as im:
   assert im.size==(32,32)
   im.verify()
 for i in range(6):
  with Image.open(io.BytesIO(z.read(f'assets/js/MainAbility/common/setup/n{i}.png'))) as im:
   assert im.size==(32,32)
   im.verify()

# Keep the SDK APP for the simulator, and use the proven default entry for signing.
from fit4_pack import build_fit4
build_fit4(app, target)

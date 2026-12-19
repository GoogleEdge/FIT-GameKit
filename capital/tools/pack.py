import zipfile,json,shutil
from pathlib import Path
p=Path('dist')
p.mkdir(exist_ok=True)
app=Path('out/Capital.app')
shutil.copy(app,p/'Capital-unsigned.app')
with zipfile.ZipFile(app) as z:
 hap,=[x for x in z.namelist() if x.endswith('.hap')]
 target=p/'Capital-unsigned.hap'
 target.write_bytes(z.read(hap))
with zipfile.ZipFile(target) as z:
 assert not z.testzip()
 cfg=json.loads(z.read('config.json'))
 assert cfg['app']['bundleName']=='com.googleedge.capital' and cfg['module']['deviceType']==['liteWearable']
 from PIL import Image
 import io
 assert cfg['app']['version']==json.loads(Path('capital/entry/src/main/config.json').read_text())['app']['version']
 js=z.read('assets/js/MainAbility/pages/index/index.js')
 print('compiled page',len(js))
 assert len(js)<49152
 assert all(len(z.read(x))<49152 for x in z.namelist() if x.endswith(".js"))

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

from fit4_pack import build_fit4
build_fit4(app, target)
with zipfile.ZipFile(target) as z:
 cfg=json.loads(z.read('config.json'))
 assert cfg['app']['apiVersion']==dict(compatible=7,target=7,releaseType='Release')
 manifest=json.loads(z.read('assets/js/default/manifest.json'))
 assert manifest['pages'][0]=='pages/start/start'
 assert cfg['app']['version']==json.loads(z.read('pack.info'))['summary']['app']['version']
 assert cfg['app']['version']['code']==manifest['versionCode'] and cfg['app']['bundleName']=='com.googleedge.capital'
 assert cfg['module']['js'][0]['name']=='default' and cfg['module']['abilities'][0]['name']=='default'
 assert json.loads(z.read('pack.info'))['summary']['modules'][0]['abilities'][0]['name']=='default'
 assert json.loads(z.read('assets/js/default/manifest.json'))['minPlatformVersion']==7
 assert not any('MainAbility/' in n for n in z.namelist())
 import struct
 paths=[s for s in z.namelist() if s.endswith('.png')]
 assert len(paths)>=20
 for path in paths:
  with Image.open(io.BytesIO(z.read(path))) as image:
   assert z.read(path+'.bin')==struct.pack('<IHH',256,*image.size)+image.convert('RGBA').tobytes('raw','BGRA'),path
 print('FA7 verified',len(paths),'images and BGRA files')

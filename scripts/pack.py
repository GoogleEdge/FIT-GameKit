import zipfile,json,shutil
from pathlib import Path
p=Path('dist')
p.mkdir(exist_ok=True)
app=next(Path('games/pocket-city/build/outputs/default').glob('*.app'))
shutil.copy(app,p/'PocketCity-unsigned.app')
with zipfile.ZipFile(app) as z:
 hap,=[x for x in z.namelist() if x.endswith('.hap')]
 target=p/'PocketCity-unsigned.hap'
 target.write_bytes(z.read(hap))
with zipfile.ZipFile(target) as z:
 assert not z.testzip()
 cfg=json.loads(z.read('config.json'))
 assert cfg['app']['bundleName']=='com.googleedge.pocketcity' and cfg['module']['deviceType']==['liteWearable']
 assert sum('/common/t/' in x and x.endswith('.png') for x in z.namelist())>=101
 js=z.read('assets/js/MainAbility/pages/index/index.js')
 print('compiled page',len(js))
 assert len(js)<49152

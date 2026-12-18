"""Build the JS-only FA variant in an isolated directory, never edit loader output."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os,shutil,subprocess
src=Path('games/pocket-city')
sdk=Path(os.environ['HOS_SDK_HOME'])/'default/openharmony/js/build-tools/ace-loader'
tools=sdk/'node_modules/terser/bin/terser'
with TemporaryDirectory() as work:
 game=Path(work)/src.name
 shutil.copytree(src,game,ignore=shutil.ignore_patterns('build','oh_modules','.hvigor','node_modules','local.properties'))
 js=game/'entry/src/main/js/MainAbility'
 for module in ('vault','grid'):
  shutil.copyfile(Path('kit')/(module+'.js'),js/'common'/(module+'.js'))
 # Local variable shortening only. Preserve public names, HML bindings and ES5 output.
 for path in js.rglob('*.js'):
  if path.name=='app.js':continue
  result=subprocess.check_output(['node',str(tools),str(path),'--module','--mangle','--compress','passes=1,arrows=false,unsafe=false','--ecma','5','--format','beautify=true,ecma=5'])
  path.write_bytes(result)
 subprocess.run(['ohpm','install','--all'],cwd=game,check=True)
 subprocess.run(['hvigorw','assembleApp','--mode','project','-p','product=default','-p','buildMode=debug','--no-daemon','--accept-license'],cwd=game,check=True)
 built=game/'entry/build/default/intermediates/loader_out_lite/default/js'
 for f in built.rglob('*.js'):
  subprocess.run([str(sdk/'bin/jerry'),'--parse-only',str(f)],check=True)
 dest=Path('out')
 dest.mkdir(exist_ok=True)
 shutil.copytree(built,dest/'js',dirs_exist_ok=True)
 app,=(game/'build/outputs/default').glob('*.app')
 shutil.copy(app,dest/'PocketCity.app')

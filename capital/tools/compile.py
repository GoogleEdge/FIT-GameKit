"""Build the JS-only FA variant in an isolated directory, never edit loader output."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os,shutil,subprocess
src=Path('capital')
sdk=Path(os.environ['HOS_SDK_HOME'])/'default/openharmony/js/build-tools/ace-loader'
tools=sdk/'node_modules/terser/bin/terser'
with TemporaryDirectory() as work:
 game=Path(work)/src.name
 shutil.copytree(src,game,ignore=shutil.ignore_patterns('build','oh_modules','.hvigor','node_modules','local.properties'))
 js=game/'entry/src/main/js/MainAbility'
 # Local variable shortening only. Preserve public names, HML bindings and ES5 output.
 for path in js.rglob('*.js'):
  if path.name=='app.js':continue
  result=subprocess.check_output(['node',str(tools),str(path),'--module','--mangle','--compress','passes=1,arrows=false,unsafe=false,conditionals=false,sequences=false,if_return=false,join_vars=false,inline=false','--ecma','5','--format','beautify=false,max_line_len=240,ecma=5'])
  import re
  for stage,source in [('raw',path.read_text()),('min',result.decode())]:
   probe=Path(work)/'probe.js'
   probe.write_text(re.sub(r'import[^;\n]+;?' , '', source.replace('export default','var _result='),flags=re.M))
   if subprocess.run([str(sdk/'bin/jerry'),'--parse-only',str(probe)]).returncode:
    print('Parser issue',stage,path.name,flush=True)
    if stage=='raw':
     for chunk in re.split(r'(?=^function )',probe.read_text(),flags=re.M):
      probe.write_text(chunk)
      if subprocess.run([str(sdk/'bin/jerry'),'--parse-only',str(probe)]).returncode: print('suspect',chunk[:60],flush=True)
  path.write_bytes(result)
  print(path.name,len(result),flush=True)
 subprocess.run(['ohpm','install','--all'],cwd=game,check=True)
 subprocess.run(['hvigorw','assembleApp','--mode','project','-p','product=default','-p','buildMode=debug','--no-daemon','--accept-license'],cwd=game,check=True)
 built=game/'entry/build/default/intermediates/loader_out_lite/default/js'
 for f in built.rglob('*.js'):
  print(f.name,f.stat().st_size,'longest line',max(map(len,f.read_bytes().splitlines())),flush=True)
  subprocess.run(['node','--check',str(f)],check=True)
  status=subprocess.run([str(sdk/'bin/jerry'),'--parse-only',str(f)])
  if status.returncode:
   print('diagnostics',flush=True)
   for line in f.read_text().splitlines():
    if len(line)>500:
      probe=Path(work)/'single.js'
      probe.write_text(line)
      print('isolated line',len(line),line[:90],subprocess.run([str(sdk/'bin/jerry'),'--parse-only',str(probe)]).returncode,flush=True)
   status.check_returncode()
 dest=Path('out')
 dest.mkdir(exist_ok=True)
 shutil.copytree(built,dest/'js',dirs_exist_ok=True)
 app,=(game/'build/outputs/default').glob('*.app')
 shutil.copy(app,dest/'Capital.app')

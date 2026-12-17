from pathlib import Path
import json
p=Path('README.md')
s=p.read_text().split('<!--catalog-->')[0]
for f in sorted(Path('games').glob('*/entry/src/main/config.json')):
 cfg=json.loads(f.read_text())['app']
 name=json.loads((f.parent/'resources/base/element/string.json').read_text())['string'][-1]['value']
 slug=f.parents[3].name
 s+='<!--catalog-->\n' if '<!--catalog-->' not in s else ''
 s+=f"\n### {name} · {cfg['version']['name']}\n\n[游戏和操作指南](games/{slug}/README.md) · [构建与下载](https://github.com/GoogleEdge/FIT-GameKit/releases)\n"
p.write_text(s)

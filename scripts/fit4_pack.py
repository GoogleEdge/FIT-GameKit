"""Convert the SDK's FA output to the layout installed on FIT 4 6.1.0.117."""
import json
import os
import struct
import subprocess
import tempfile
import zipfile
from pathlib import Path
from PIL import Image


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode()


def build_fit4(app, target):
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        main = root / 'entry/src/main'
        base = main / 'resources/base'
        (base / 'media').mkdir(parents=True)
        (base / 'element').mkdir()
        res = root / 'res'
        res.mkdir()
        src = Path('games/pocket-city/entry/src/main')
        cfg = json.loads((src / 'config.json').read_bytes())
        cfg['app']['version']['code'] = 0
        cfg['app']['apiVersion'] = dict(compatible=7, target=7, releaseType='Release')
        mod = cfg['module']
        mod['abilities'] = [dict(name='default', type='page', icon='$media:icon',
                                 label='$string:title', homeAbility=False)]
        mod['js'][0]['name'] = 'default'
        (main / 'config.json').write_bytes(encode(cfg))
        labels = json.loads((src / 'resources/base/element/string.json').read_bytes())['string']
        title, = [label for label in labels if label['name'] == 'title']
        (base / 'element/string.json').write_bytes(encode({'string': [title]}))
        files = {}
        with Image.open(src / 'resources/base/media/icon.png') as icon:
            for name, size in [('icon', 114), ('icon_small', 80)]:
                im = icon.convert('RGBA').resize((size, size), Image.Resampling.LANCZOS)
                path = 'resources/base/media/' + name
                im.save(main / (path + '.png'))
                raw = struct.pack('<IHH', 256, size, size) + im.tobytes('raw', 'BGRA')
                for ext in ['.png.bin', '.bin']:
                    files['assets/entry/' + path + ext] = raw
                files['assets/entry/' + path + '.png'] = (main / (path + '.png')).read_bytes()
        tool = Path(os.environ['HOS_SDK_HOME']) / 'default/openharmony/toolchains/restool'
        subprocess.run([tool, '-i', main, '-j', main / 'config.json', '-p', cfg['app']['bundleName'],
                        '-o', res, '-r', root / 'ResourceTable.js', '-m', 'entry', '-e', '0x01000000', '-f'], check=True)
        files['config.json'] = encode(json.loads((res / 'config.json').read_bytes()))
        files['assets/entry/resources.index'] = (res / 'resources.index').read_bytes()
        with zipfile.ZipFile(app) as src_app:
            pack = json.loads(src_app.read('pack.info'))
            entry = pack['summary']['modules'][0]
            entry.pop('mainAbility', None)
            entry['abilities'][0]['name'] = 'default'
            files['pack.info'] = encode(pack)
        with zipfile.ZipFile(target) as src_hap:
            for path in src_hap.namelist():
                if not path.startswith('assets/js/MainAbility/'):
                    continue
                data = src_hap.read(path)
                if path.endswith('/manifest.json'):
                    manifest = json.loads(data)
                    manifest['minPlatformVersion'] = 7
                    data = encode(manifest)
                files[path.replace('assets/js/MainAbility/', 'assets/js/default/')] = data
        with zipfile.ZipFile(target, 'w') as hap:
            for name in sorted(files, key=lambda n: (n.count('/'), n)):
                hap.writestr(name, files[name])

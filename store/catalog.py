"""Run after build.py. Extend its manifest with individually compiled scene outputs."""
import json, os, re, shutil, subprocess, tempfile
from pathlib import Path
from native import render, digest
from audit import audit

root = Path(__file__).resolve().parent
out = root / 'generated'
# On an incremental build, existing catalog PNGs are still in generated/.
# Validate the first scene's inputs and outputs now. Audit the entire tree
# once both render passes have populated the same manifest.
report = json.loads((out/'build.json').read_text(encoding='utf8'))
for file, sha in report['sources'].items():
    if digest((root/file).read_bytes()) != sha:
        raise SystemExit('Rebuild stale source: '+file)
for file, record in report['assets'].items():
    if digest((out/file).read_bytes()) != record['sha256']:
        raise SystemExit('Rebuild stale render: '+file)
sources = report['sources']
def encode(data):
    return json.dumps(data, allow_nan=False, separators=(',', ':'))

def check_mesh(scene):
    import math
    names = set()
    for part in scene['parts']:
        assert part['id'] not in names
        names.add(part['id'])
        v, i = part['vertices'], part['indices']
        assert v and len(v)%6 == 0 and all(map(math.isfinite,v))
        assert i and len(i)%3 == 0 and min(i)>=0 and max(i)<len(v)//6
        assert all(abs(sum(x*x for x in v[j:j+3])-1)<.002 for j in range(3,len(v),6))
    assert names

views = json.loads((root/'catalog-views.json').read_text())
report['scenes'] = {}
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    cxx = os.environ.get('CXX','c++')
    def compile_cpp(source):
        exe = work / source.stem
        subprocess.run([cxx,'-std=c++17','-O2',str(source),'-o',str(exe)],check=True)
        return exe
    make = compile_cpp(root/'product.cpp')
    raster = compile_cpp(root/'engine/render.cpp')
    for name, spec in {**views,'styling':{}}.items():
        key = spec.pop('scene',name)
        color = spec.pop('color','#000000')
        env = dict(os.environ,AURA_SCENE=key,AURA_RGB=color[1:])
        scene = json.loads(subprocess.check_output([str(make)],env=env))
        check_mesh(scene)
        scene['build'] = digest(encode(scene).encode())[:16]
        report['scenes'][name] = dict(model=key,build=scene['build'],camera=spec,color=color)
        if name.startswith(('an-','rk-')) or name in ('styling','wardrobe'):
            path = out/(name+'.js')
            path.write_text('window.auraScenes['+encode(name)+']='+encode(scene)+';\n')
            sources['generated/'+path.name]=digest(path.read_bytes())
        if name=='styling':
            continue
        # The original renderer expects a hero and at least one more view.
        # Use the actual hero file from build.py, and render each additional view in isolation.
        records = render(work,raster,scene,out,views_override={name:spec})
        report['assets'].update(records)

for rel in ['catalog.py','catalog-views.json']:
    sources[rel]=digest((root/rel).read_bytes())
for rel in ['index.html','assets/studio.js','assets/styles.css']:
    target=root/rel
    target.parent.mkdir(exist_ok=True)
    shutil.copyfile(root.parent/rel,target)
    sources[rel]=digest(target.read_bytes())
html = (root/'index.html').read_text(encoding='utf8')
assert 'assets/images/' not in html
for file in re.findall(r'generated/([A-Za-z0-9_-]+\.png)',html):
    assert file in report['assets'], file
for sku in re.findall(r'"id": "([a-z]{2}-\d\d)"',html):
    assert sku+'.png' in report['assets'],sku
(out/'build.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print('Verified native renders:',len(audit()['assets']))

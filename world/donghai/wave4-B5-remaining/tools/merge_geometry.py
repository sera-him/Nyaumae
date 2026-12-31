"""Append geometry while preserving every byte and index of the original GLB's binary payload.
The supplement uses the exact same workshop, atlas rects and material names. Refuse other formats."""
import sys,struct,json,copy,hashlib
from pathlib import Path
H=lambda b:hashlib.sha256(b).hexdigest()
def read(f):
 b=Path(f).read_bytes();assert b[:4]==b'glTF';n,k=struct.unpack_from('<II',b,12);assert k==0x4E4F534A and len(b)==int.from_bytes(b[8:12],'little');j=json.loads(b[20:20+n]);return j,b[28+n:28+n+j['buffers'][0]['byteLength']]
def write(f,j,b):
 j['buffers']=[{'byteLength':len(b)}];z=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();z+=b' '*(-len(z)%4);b+=b'\x00'*(-len(b)%4);body=struct.pack('<2I',len(z),0x4E4F534A)+z+struct.pack('<2I',len(b),0x004E4942)+b;Path(f).write_bytes(b'glTF'+struct.pack('<2I',2,12+len(body))+body)
def append(base,add,dest):
 assert H(Path(base).read_bytes()) in ('67c2e7273655bc6176dfb1da5ea6754f39bb8a6bae35f7bef4a0b5fde9942de9','9e8a2ba4a1b91a56cf97fede3178ff1f8e15d0b128441f62c5ebae8913c96ba2')
 a,b=read(base);s,bb=read(add);old=copy.deepcopy(a);raw=bytearray(b)
 assert not s.get('extensionsRequired');assert all('skin' not in n and 'children' not in n for n in s['nodes'])
 names={m['name']:i for i,m in enumerate(a['materials'])}
 # Only a single purpose-built second-round readout may introduce a material.
 for m in s['materials']:
  if m['name'] not in names:
   assert m['name']=='Transit_W5B_Phosphor';m=copy.deepcopy(m)
   for o in (m,m.get('pbrMetallicRoughness',{})):
    for k,v in o.items():
     if k.endswith('Texture'):v['index']=0
   names[m['name']]=len(a['materials']);a['materials'].append(m)
 mmap={i:names[m['name']] for i,m in enumerate(s['materials'])}
 assert not {o['name'] for o in a['nodes']}&{o['name'] for o in s['nodes']}
 offset=len(a['accessors']);mo=len(a['meshes']);no=len(a['nodes']);bv={}
 for ac in s['accessors']:
  assert 'sparse' not in ac
  vi=ac['bufferView'];v=s['bufferViews'][vi];assert v['buffer']==0 and not v.get('extensions')
  if vi not in bv:
   raw.extend(b'\x00'*(-len(raw)%4));pos=len(raw);o=v.get('byteOffset',0);raw.extend(bb[o:o+v['byteLength']]);bv[vi]=len(a['bufferViews']);a['bufferViews'].append({**v,'byteOffset':pos})
  a['accessors'].append({**ac,'bufferView':bv[vi]})
 for m in s['meshes']:
  n=copy.deepcopy(m)
  for pr in n['primitives']:
   assert 'targets' not in pr and 'extensions' not in pr and 'COLOR_0' in pr['attributes']
   pr['indices']+=offset;pr['attributes']={k:v+offset for k,v in pr['attributes'].items()};pr['material']=mmap[pr['material']]
  a['meshes'].append(n)
 for n in s['nodes']:a['nodes'].append({**n,'mesh':n['mesh']+mo})
 a['scenes'][a['scene']]['nodes'] += [ix+no for ix in s['scenes'][s['scene']]['nodes']]
 # Preserve existing clips, then remap every true Blender animate sampler and target.
 for clip in s.get('animations',[]):
  c=copy.deepcopy(clip);assert c.get('name','').startswith('W5B_')
  for sampler in c['samplers']:sampler['input']+=offset;sampler['output']+=offset
  for ch in c['channels']:assert ch['target']['path'] in ('translation','rotation','scale');ch['target']['node']+=no
  a.setdefault('animations',[]).append(c)
 write(dest,a,bytes(raw));j,actual=read(dest);assert actual.startswith(b);assert j['nodes'][:no]==old['nodes'] and j['meshes'][:mo]==old['meshes'] and len(j['images'])==1
 assert a.get('animations',[])[:len(old.get('animations',[]))]==old.get('animations',[]);assert len(j.get('animations',[]))==len(old.get('animations',[]))+len(s.get('animations',[]));
 return {'animationsAdded':[c['name'] for c in s.get('animations',[])],'baseSHA':H(Path(base).read_bytes()),'mergedSHA':H(Path(dest).read_bytes()),'oldNodesUnchanged':no,'appended':[n['name'] for n in s['nodes']],'oldBINPrefixBytes':len(b),'additionalBytes':Path(dest).stat().st_size-Path(base).stat().st_size}
if __name__=='__main__':print(json.dumps(append(*sys.argv[1:4]),indent=2))

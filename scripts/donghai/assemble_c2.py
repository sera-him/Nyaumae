"""Lossless extension of the v12 GLB. Refuse changed input or in-place writes."""
from pathlib import Path
import json,struct,sys,hashlib
BASE='cd38c8a875b1b50a405c4e53da3cb440610a6e934e7213657f19dda008d2cf33'
def load(p):
 b=Path(p).read_bytes()
 assert b[:4]==b'glTF' and len(b)==struct.unpack_from('<I',b,8)[0]
 n=struct.unpack_from('<I',b,12)[0]
 return json.loads(b[20:20+n]),b[28+n:],hashlib.sha256(b).hexdigest()
def build(base,addition,dest,expected=BASE):
 assert Path(dest).resolve() not in [Path(base).resolve(),Path(addition).resolve()],'destination must not be an input'
 a,x,sha=load(base);assert sha==expected,'market baseline changed; stop and manually rebase'
 b,y,_=load(addition);assert len(a['buffers'])==len(b['buffers'])==1 and len(x)%4==0
 names={n['name'] for n in a['nodes']};assert {'C_YieldFace','OldPaver','MovingSieve'}<=names and not any(v.startswith('C2') or v.startswith('Batch_') for v in names), 'needs unbatched v12+C1 base and no prior C2'
 d={k:len(a[k]) for k in ('nodes','meshes','materials','textures','images','accessors','bufferViews')}
 for t in b['bufferViews']:t['byteOffset']=len(x)+t.get('byteOffset',0)
 for t in b['accessors']+b['images']:t['bufferView']+=d['bufferViews']
 for t in b['textures']:t['source']+=d['images']
 for m in b['materials']:
  t=m['pbrMetallicRoughness'].get('baseColorTexture')
  if t:t['index']+=d['textures']
  if 'emissiveTexture' in m:m['emissiveTexture']['index']+=d['textures']
 for m in b['meshes']:
  for p in m['primitives']:
   p['attributes']={k:v+d['accessors'] for k,v in p['attributes'].items()};p['indices']+=d['accessors'];p['material']+=d['materials']
 for t in b['nodes']:t['mesh']+=d['meshes']
 a['scenes'][a['scene']]['nodes'].extend(i+d['nodes'] for i in b['scenes'][0]['nodes'])
 for k in d:a[k].extend(b[k])
 binary=x+y;a['buffers'][0]['byteLength']=len(binary);j=json.dumps(a,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4)
 dst=Path(dest)
 with dst.open('xb') as f:f.write(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(binary),len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+binary)
if __name__=='__main__':build(*sys.argv[1:4])

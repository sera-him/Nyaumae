"""Append this candidate to exact V22 parking base without changing original BIN or any old GLTF records.
Use as an independent assembly tool, never on formal repository without its owner's guards."""
from pathlib import Path
import struct,json,hashlib,copy,sys
P=Path(__file__).resolve().parents[1]
A=P/'input/public/local-scene/donghai/parking-observation.glb'
B=P/'assets/W23P-parking-repair.glb'
O=P/'assets/W23P-parking-combined-candidate.glb'
H=lambda x:hashlib.sha256(x).hexdigest()
def read(p):
 x=p.read_bytes();magic,v,n=struct.unpack_from('<III',x);assert magic==0x46546c67 and v==2 and n==len(x)
 l,tag=struct.unpack_from('<II',x,12);assert tag==0x4e4f534a
 j=json.loads(x[20:20+l]);a=20+l;bl,tag=struct.unpack_from('<II',x,a);assert tag==0x004e4942 and a+8+bl==len(x)
 return x,j,x[a+8:]
def save(p,g,b):
 j=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*(-len(j)%4);b+=b'\0'*(-len(b)%4)
 p.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(b))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b)
baseRaw,base,oldBin=read(A);addRaw,add,newBin=read(B)
assert H(baseRaw)=='6557d7dafc6d9b2e44dda77f0192f4393c06fb69f1e1f085413eebc500e157c6'
assert not add.get('extensionsUsed') and not add.get('textures') and not add.get('images') and not add.get('skins') and not add.get('cameras')
assert all(n['name'].startswith('W23P_') for n in add['nodes'])
assert not set(n['name']for n in base['nodes'])&set(n['name']for n in add['nodes'])
g=copy.deepcopy(base);b=copy.deepcopy(add);offs={k:len(base.get(k,[]))for k in ['nodes','materials','meshes','accessors','bufferViews','animations']}
def idx(k,x):return x+offs[k]
assert len(oldBin)%4==0
for view in b['bufferViews']:
 assert view['buffer']==0 and not view.get('extensions');view['byteOffset']=view.get('byteOffset',0)+len(oldBin)
for acc in b['accessors']:
 assert not acc.get('sparse')
 acc['bufferView']=idx('bufferViews',acc['bufferView'])
for m in b['meshes']:
 for p in m['primitives']:
  assert not p.get('targets') and not p.get('extensions');p['attributes']={k:idx('accessors',v)for k,v in p['attributes'].items()}
  p['indices']=idx('accessors',p['indices']);p['material']=idx('materials',p['material'])
for node in b['nodes']:
 if 'mesh'in node:node['mesh']=idx('meshes',node['mesh'])
 if 'children'in node:node['children']=[idx('nodes',n)for n in node['children']]
for anim in b['animations']:
 for s in anim['samplers']:
  s['input']=idx('accessors',s['input']);s['output']=idx('accessors',s['output'])
 for c in anim['channels']:c['target']['node']=idx('nodes',c['target']['node'])
for k in offs:g.setdefault(k,[]).extend(b[k])
g['scenes'][base['scene']]['nodes'] += [idx('nodes',n)for n in add['scenes'][add['scene']]['nodes']]
g['buffers'][0]['byteLength']=len(oldBin)+len(newBin)
save(O,g,oldBin+newBin)
r,j,bin=read(O)
assert bin[:len(oldBin)]==oldBin and bin[len(oldBin):len(oldBin)+len(newBin)]==newBin
for k in offs:assert j[k][:len(base.get(k,[]))]==base.get(k,[])
for k in ('textures','images','samplers'):assert j[k]==base[k]
assert j['scenes'][0]['nodes'][:len(base['scenes'][0]['nodes'])]==base['scenes'][0]['nodes']
proof={'baseSHA':H(baseRaw),'additionSHA':H(addRaw),'combinedSHA':H(r),'baseBytes':len(baseRaw),'additionBytes':len(addRaw),'combinedBytes':len(r),'oldBinBytes':len(oldBin),'oldBinSHA':H(oldBin),'addedBinBytes':len(newBin),'addedBinSHA':H(newBin),'allOldRecordsExactPrefix':True,'oldSceneNodePrefixExact':True,'oldTexturesImagesSamplersExact':True,'offsets':offs}
(P/'evidence/append-proof.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof,indent=2))

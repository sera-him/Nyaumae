"""Append independent, nonextended GLB into an existing GLB without altering prior BIN prefix or any prior object/mesh/material/animation records."""
from pathlib import Path
import struct,json,hashlib,copy,sys
R=Path(__file__).resolve().parent; OUT=R/'output'
def read(p):
 b=Path(p).read_bytes();magic,ver,total=struct.unpack_from('<4sII',b);assert magic==b'glTF' and ver==2 and total==len(b);jl,jt=struct.unpack_from('<I4s',b,12);assert jt==b'JSON';g=json.loads(b[20:20+jl]);bl,bt=struct.unpack_from('<I4s',b,20+jl);assert bt==b'BIN\x00';data=b[28+jl:28+jl+bl];assert len(data)==bl and len(g['buffers'])==1;return g,data,b
def write(p,g,raw):
 j=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode();j+=b' ' *((-len(j))%4);raw+=b'\0'*((-len(raw))%4)
 b=struct.pack('<4sII',b'glTF',2,28+len(j)+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\x00')+raw;p.write_bytes(b)
def sha(b):return hashlib.sha256(b).hexdigest()
def append(base,extra,out):
 a,abin,araw=read(base);b,bbin,braw=read(extra);assert not b.get('extensionsUsed') and not b.get('extensionsRequired') and not b.get('animations') and not b.get('skins')
 assert len(a['scenes'])==len(b['scenes'])==1 and a.get('scene',0)==b.get('scene',0)==0
 c=copy.deepcopy(a); names=['bufferViews','accessors','images','samplers','textures','materials','meshes','nodes'];n={k:len(a.get(k,[]))for k in names};oldnames={x.get('name')for x in a.get('nodes',[])}
 assert all(x.get('name','').startswith('W23C_') and x.get('name') not in oldnames for x in b['nodes'])
 for k in names:
  for x in copy.deepcopy(b.get(k,[])):
   if k=='bufferViews':assert x.get('buffer',0)==0 and not x.get('extensions');x['byteOffset']=x.get('byteOffset',0)+len(abin)
   if k=='accessors':assert not x.get('sparse');x['bufferView']+=n['bufferViews']
   if k=='images':x['bufferView']+=n['bufferViews']
   if k=='textures':
    for key,arr in [('source','images'),('sampler','samplers')]:
     if key in x:x[key]+=n[arr]
   if k=='materials':
    def rewrite(q):
     if isinstance(q,dict):
      for key,val in q.items():
       if key.endswith('Texture')and isinstance(val,dict)and 'index'in val:val['index']+=n['textures']
       else:rewrite(val)
     elif isinstance(q,list):
      for z in q:rewrite(z)
    rewrite(x)
   if k=='meshes':
    for p in x['primitives']:
     assert not p.get('extensions') and not p.get('targets')
     p['attributes']={key:val+n['accessors']for key,val in p['attributes'].items()}
     if 'indices'in p:p['indices']+=n['accessors']
     if 'material'in p:p['material']+=n['materials']
   if k=='nodes':
    if 'mesh'in x:x['mesh']+=n['meshes']
    if 'children'in x:x['children']=[i+n['nodes']for i in x['children']]
   c.setdefault(k,[]).append(x)
 c['scenes'][0]['nodes']+= [i+n['nodes']for i in b['scenes'][0]['nodes']]
 c['buffers'][0]['byteLength']=len(abin)+len(bbin);write(out,c,abin+bbin)
 q,raw,whole=read(out);assert raw[:len(abin)]==abin and raw[len(abin):len(abin)+len(bbin)]==bbin
 for k in names:assert q.get(k,[])[:n[k]]==a.get(k,[])
 assert q['scenes'][0]['nodes'][:len(a['scenes'][0]['nodes'])]==a['scenes'][0]['nodes']
 proof={'baseSHA256':sha(araw),'additionSHA256':sha(braw),'combinedSHA256':sha(whole),'baseBytes':len(araw),'additionBytes':len(braw),'combinedBytes':len(whole),'additionalPhysicalBytes':len(whole)-len(araw),'baseBINExactPrefix':True,'baseBINSHA256':sha(abin),'additionBINExactSuffix':True,'priorArrayPrefixesExact':n,'oldSceneRootsUnchanged':True}
 assert proof['additionalPhysicalBytes']<=1258291
 return proof
if __name__=='__main__':
 if len(sys.argv)==4:base,extra,output=map(Path,sys.argv[1:]);receipt=output.with_suffix('.append-proof.json')
 elif len(sys.argv)==1:base=R/'input/public/local-scene/donghai/community.glb';extra=OUT/'W23C-community-additions.glb';output=OUT/'community-w23c-combined.glb';receipt=OUT/'append-proof.json'
 else:raise SystemExit('Usage: python append_exact_glb.py [BASE.glb ADDITION.glb COMBINED.glb]')
 proof=append(base,extra,output);receipt.write_text(json.dumps(proof,indent=2));print(json.dumps(proof,indent=2))

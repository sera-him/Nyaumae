from pathlib import Path
import struct,json,hashlib,sys,copy,argparse
def sha(b):return hashlib.sha256(b).hexdigest()
def unpack(p):
 b=Path(p).read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b));ln,typ=struct.unpack_from('<II',b,12);assert typ==0x4e4f534a
 j=json.loads(b[20:20+ln]); n,t=struct.unpack_from('<II',b,20+ln);assert t==0x004e4942 and len(b)==28+ln+n;return j,b[28+ln:],b
def merge(base,supp,out):
 j,b,raw=unpack(base);k,s,extra=unpack(supp)
 if sha(raw)!='351860f44e1315e5a1fd3d368dcbaa529cd24bbfca16527b80ef48f63224ed39':raise ValueError('V15 port GLB hash mismatch; stop and re-review')
 assert sha(extra)=='e429e2aaf8275f0c1bcae5cc929c2e74cce921ac6c3283deb6a6c27d852934d3', 'Supplement SHA mismatch'
 assert len(j['buffers'])==len(k['buffers'])==len(j['scenes'])==len(k['scenes'])==1
 assert not any(k.get(v) for v in ('extensionsUsed','skins','animations','cameras'))
 assert not ({n.get('name') for n in j['nodes']}&{n.get('name') for n in k['nodes']})
 data=bytearray(b);bv={};ac=[];mi=[]
 original_count=len(j['nodes']);oldmesh=len(j['meshes'])
 for m in k['materials']:
  matches=[i for i,v in enumerate(j['materials']) if v['name']==m['name']];assert len(matches)==1,m
  mi.append(matches[0])
 for a0 in k['accessors']:
  a=copy.deepcopy(a0);assert 'sparse' not in a
  n=a['bufferView'];v=copy.deepcopy(k['bufferViews'][n]);assert v['buffer']==0 and not v.get('extensions')
  if n not in bv:
   start=v.get('byteOffset',0);size=v['byteLength'];part=s[start:start+size];assert len(part)==size
   while len(data)%4:data.append(0)
   v['byteOffset']=len(data);data.extend(part);bv[n]=len(j['bufferViews']);j['bufferViews'].append(v)
  a['bufferView']=bv[n];ac.append(len(j['accessors']));j['accessors'].append(a)
 for m0 in k['meshes']:
  m=copy.deepcopy(m0)
  for p in m['primitives']:
   assert not any(p.get(kk) for kk in ('extensions','targets'));p['material']=mi[p['material']]
   if 'indices'in p:p['indices']=ac[p['indices']]
   p['attributes']={key:ac[val] for key,val in p['attributes'].items()}
  j['meshes'].append(m)
 for n0 in k['nodes']:
  n=copy.deepcopy(n0);assert not any(kk in n for kk in ('skin','camera','extensions'))
  if 'children'in n:n['children']=[i+original_count for i in n['children']]
  if 'mesh'in n:n['mesh']+=oldmesh
  j['nodes'].append(n)
 j['scenes'][0]['nodes'].extend(i+original_count for i in k['scenes'][0]['nodes'])
 j['buffers'][0]['byteLength']=len(data)
 while len(data)%4:data.append(0)
 hdr=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode();hdr+=b' '*((-len(hdr))%4)
 out=Path(out)
 if out.exists(): raise FileExistsError('Refusing overwrite; choose a fresh staging destination: '+str(out))
 with out.open('xb') as f:
  f.write(b'glTF'+struct.pack('<II',2,28+len(hdr)+len(data))+struct.pack('<I4s',len(hdr),b'JSON')+hdr+struct.pack('<I4s',len(data),b'BIN\x00')+data)
 check,bin2,res=unpack(out);old=unpack(base)[0]
 for key in ('bufferViews','meshes','accessors','nodes','materials','images','textures'):
  assert check[key][:len(old[key])]==old[key],key
 assert bin2[:len(b)]==b
 return {'v12OriginalBytes':len(raw),'unchangedOriginalNodes':original_count,'unchangedOriginalMeshes':oldmesh,'addedMeshObjects':len(k['meshes']),'addedRuntimeTextures':0,'sha256':sha(res),'byteLength':len(res)}
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('base');ap.add_argument('supplement');ap.add_argument('output');args=ap.parse_args();print(json.dumps(merge(args.base,args.supplement,args.output),indent=2))

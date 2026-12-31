"""Append one static W28S detail GLB to exact W26 without replacing/re-encoding ANY old BIN or glTF object."""
import argparse,copy,json,struct,hashlib
from pathlib import Path
BASE='f7ba2ab0f1ebbc7acf90c3f51d9102dc58884705bdad61fdf7e72ca517a854d7'
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):
 b=Path(p).read_bytes();magic,version,total=struct.unpack_from('<4sII',b);assert magic==b'glTF' and version==2 and total==len(b)
 jlen,jtype=struct.unpack_from('<II',b,12);assert jtype==0x4e4f534a
 j=json.loads(b[20:20+jlen]);n,typ=struct.unpack_from('<II',b,20+jlen);assert typ==0x004e4942
 start=28+jlen;buf=b[start:start+n];assert start+n==len(b) and len(buf)==n and len(j['buffers'])==1 and not j['buffers'][0].get('uri')
 assert j['buffers'][0]['byteLength']<=n and n%4==0
 return b,j,buf
def pack(j,buf):
 jj=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode('utf-8');jj+=b' ' *((-len(jj))%4);buf+=b'\0'*((-len(buf))%4)
 return struct.pack('<4sII',b'glTF',2,12+8+len(jj)+8+len(buf))+struct.pack('<II',len(jj),0x4e4f534a)+jj+struct.pack('<II',len(buf),0x004e4942)+buf
def stats(j):
 return {'nodes':len(j['nodes']),'meshes':len(j['meshes']),'draws':sum(len(m['primitives'])for m in j['meshes']),
 'triangles':sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives'])}
def append(base_path,add_path,out_path):
 base,bj,bb=read(base_path);addon,aj,ab=read(add_path)
 assert sha(base)==BASE,'exact W26 base SHA required'
 assert not bj.get('extensionsRequired') and not aj.get('extensionsUsed') and not aj.get('extensionsRequired')
 assert all(not aj.get(k) for k in ('animations','skins','cameras','extensions'))
 assert len(aj['scenes'])==1 and len(bj['scenes'])==1
 ast=stats(aj);assert len(addon)<=2000000 and ast['draws']<=45 and ast['triangles']<=15000
 assert all(n.get('name','').startswith('W28S_') for n in aj['nodes'])
 assert all(m.get('name','').startswith('W28S_') for m in aj['materials'])
 assert len(set(n['name'] for n in aj['nodes']))==len(aj['nodes'])
 keys=('nodes','materials','meshes','textures','images','accessors','bufferViews','samplers')
 off={k:len(bj.get(k,[])) for k in keys};out=copy.deepcopy(bj);new=copy.deepcopy(aj)
 for v in new.get('bufferViews',[]):
  assert v['buffer']==0;v['byteOffset']=v.get('byteOffset',0)+len(bb)
 for a in new.get('accessors',[]):
  if 'bufferView' in a:a['bufferView']+=off['bufferViews']
  if 'sparse' in a:
   for q in ('indices','values'):a['sparse'][q]['bufferView']+=off['bufferViews']
 for im in new.get('images',[]):
  assert not im.get('uri') and 'bufferView' in im;im['bufferView']+=off['bufferViews']
 for t in new.get('textures',[]):
  assert not t.get('extensions')
  if 'source' in t:t['source']+=off['images']
  if 'sampler' in t:t['sampler']+=off['samplers']
 for m in new.get('materials',[]):
  assert not m.get('extensions')
  for group,k in [(m.get('pbrMetallicRoughness',{}),'baseColorTexture'),(m.get('pbrMetallicRoughness',{}),'metallicRoughnessTexture'),(m,'normalTexture'),(m,'occlusionTexture'),(m,'emissiveTexture')]:
   if k in group:group[k]['index']+=off['textures']
 for m in new['meshes']:
  for p in m['primitives']:
   assert p.get('mode',4)==4 and not p.get('extensions')
   for k in p['attributes']:p['attributes'][k]+=off['accessors']
   if 'indices' in p:p['indices']+=off['accessors']
   if 'material' in p:p['material']+=off['materials']
   for t in p.get('targets',[]):
    for k in t:t[k]+=off['accessors']
 for n in new['nodes']:
  assert 'skin' not in n and 'camera' not in n and not n.get('extensions')
  if 'mesh' in n:n['mesh']+=off['meshes']
  if 'children' in n:n['children']=[x+off['nodes'] for x in n['children']]
 for k in keys:
  if k in new:out.setdefault(k,[]).extend(new[k])
 rootlen=len(out['nodes']);out['nodes'].append({'name':'W28S_DetailRoot','children':[i+off['nodes'] for i in aj['scenes'][aj.get('scene',0)]['nodes']]})
 out['scenes'][out.get('scene',0)]['nodes'].append(rootlen)
 out['buffers'][0]['byteLength']=len(bb)+len(ab)
 for k in keys:assert out.get(k,[])[:off[k]]==bj.get(k,[])
 assert out['scenes'][0]['nodes'][:-1]==bj['scenes'][0]['nodes']
 out_bytes=pack(out,bb+ab);Path(out_path).write_bytes(out_bytes)
 _,check,body=read(out_path)
 assert body[:len(bb)]==bb and body[len(bb):]==ab
 assert all(check.get(k,[])[:off[k]]==bj.get(k,[]) for k in keys)
 return {'exactOldGLBSha256':sha(base),'exactOldGLBBytes':len(base),'oldRawBINBytes':len(bb),'oldRawBINSha256':sha(bb),'oldBinPrefixUnchanged':True,'allOldArrayPrefixesUnchanged':True,'oldSceneRootPrefixUnchanged':True,'base':stats(bj),'appendGLBSha256':sha(addon),'appendGLBBytes':len(addon),'appendRawBINBytes':len(ab),'appendRawBINSha256':sha(ab),'append':ast,'combinedGLBSha256':sha(out_bytes),'combinedGLBBytes':len(out_bytes),'combined':stats(check),'combinedSingleBuffer':len(check['buffers'])==1,'noNewCacheIdentityRequired':True}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('base');p.add_argument('addon');p.add_argument('output');a=p.parse_args()
 print(json.dumps(append(a.base,a.addon,a.output),ensure_ascii=False,indent=2))

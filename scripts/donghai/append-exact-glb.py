"""Append an independent 3D source scene while preserving all previous BIN bytes and original glTF array entries.
Supports the project's ordinary and meshopt-compressed GLBs. No geometry reconstruction or texture rewrite.
"""
import argparse,copy,hashlib,json,math,struct
from pathlib import Path
H=lambda b:hashlib.sha256(b).hexdigest()
KEYS=('bufferViews','accessors','samplers','images','textures','materials','meshes','nodes','animations')
EXT={'EXT_meshopt_compression','KHR_materials_emissive_strength','KHR_texture_transform','KHR_materials_unlit','KHR_materials_transmission','KHR_materials_ior','KHR_materials_specular','KHR_materials_clearcoat','KHR_materials_sheen','KHR_materials_volume'}
def load(p,sha):
 b=p.read_bytes();assert H(b)==sha,p;assert struct.unpack_from('<III',b)==(0x46546c67,2,len(b));n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 j=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+m==len(b);data=b[28+n:]
 assert not j.get('skins') and not j.get('cameras') and not j.get('extensions'),p
 assert set(j.get('extensionsUsed',[]))|set(j.get('extensionsRequired',[]))<=EXT,p
 bs=j['buffers'];assert len(bs) in (1,2) and not any('uri'in x for x in bs) and bs[0]['byteLength']<=len(data)
 if len(bs)==2:assert bs[1].get('extensions',{}).get('EXT_meshopt_compression',{}).get('fallback') is True,p
 assert all('uri'not in x and 'bufferView'in x for x in j.get('images',[])),p
 return j,data
def append(base,bsha,extra,esha,output,report,name,at,yaw,allow_material_overlap=False):
 o,old=load(base,bsha);j,data=load(extra,esha);doc=copy.deepcopy(o);assert len(old)%4==0 and len(data)%4==0
 for k in KEYS:doc.setdefault(k,[])
 off={k:len(doc[k]) for k in KEYS}
 # New node/material/animation names cannot shadow original controller names.
 for k in ('nodes','materials','animations'):
  before={x.get('name') for x in o.get(k,[]) if x.get('name')};new=[x['name'] for x in j.get(k,[]) if x.get('name')]
  overlap=before&set(new)
  if k=='materials' and allow_material_overlap:assert overlap<={'fabric','glass','glaze','matte','metal','paint','paper','stone','wall','wood','iron','oak_edge','teal','cream','paper_edge','red','deep','blue','jade'},('unexpected shared material names',overlap)
  else:assert not overlap,(k,'new name collides with old',sorted(overlap)[:10])
  if k!='materials':assert len(new)==len(set(new)),(k,'new duplicate names')
 bo=len(old);fallbackOffset=0
 if len(j['buffers'])==2:
  if len(doc['buffers'])==1:doc['buffers'].append({'byteLength':0,'extensions':{'EXT_meshopt_compression':{'fallback':True}}})
  fallbackOffset=(doc['buffers'][1]['byteLength']+3)//4*4
  doc['buffers'][1]['byteLength']=fallbackOffset+j['buffers'][1]['byteLength']
 for k in ('extensionsUsed','extensionsRequired'):
  if j.get(k):doc[k]=list(dict.fromkeys([*doc.get(k,[]),*j[k]]))
 for k in KEYS:
  for item in j.get(k,[]):
   a=copy.deepcopy(item)
   if k=='bufferViews':
    assert a['buffer'] in (0,1);a['byteOffset']=a.get('byteOffset',0)+(bo if a['buffer']==0 else fallbackOffset)
    if 'EXT_meshopt_compression'in a.get('extensions',{}):
     z=a['extensions']['EXT_meshopt_compression'];assert z['buffer']==0;z['byteOffset']=z.get('byteOffset',0)+bo
   elif k=='accessors':
    if 'bufferView'in a:a['bufferView']+=off['bufferViews']
    if 'sparse'in a:
     a['sparse']['indices']['bufferView']+=off['bufferViews'];a['sparse']['values']['bufferView']+=off['bufferViews']
   elif k=='images':a['bufferView']+=off['bufferViews']
   elif k=='textures':
    if 'source'in a:a['source']+=off['images']
    if 'sampler'in a:a['sampler']+=off['samplers']
   elif k=='materials':
    def tex(x):
     if isinstance(x,dict):
      for key,val in x.items():
       if key.endswith('Texture') and isinstance(val,dict) and 'index'in val:val['index']+=off['textures']
       else:tex(val)
    tex(a)
   elif k=='meshes':
    for prim in a['primitives']:
     assert not prim.get('extensions')
     prim['attributes']={key:i+off['accessors'] for key,i in prim['attributes'].items()}
     if 'indices'in prim:prim['indices']+=off['accessors']
     if 'material'in prim:prim['material']+=off['materials']
     if 'targets'in prim:prim['targets']=[{key:i+off['accessors'] for key,i in target.items()} for target in prim['targets']]
   elif k=='nodes':
    if 'mesh'in a:a['mesh']+=off['meshes']
    if 'children'in a:a['children']=[n+off['nodes'] for n in a['children']]
   elif k=='animations':
    for x in a['samplers']:x['input']+=off['accessors'];x['output']+=off['accessors']
    for x in a['channels']:assert 'node'in x['target'];x['target']['node']+=off['nodes']
   doc[k].append(a)
 assert name not in {x.get('name') for x in doc['nodes']}
 node={'name':name,'children':[i+off['nodes'] for i in j['scenes'][j.get('scene',0)]['nodes']],'translation':at}
 if yaw:node['rotation']=[0,math.sin(yaw/2),0,math.cos(yaw/2)]
 doc['scenes'][doc.get('scene',0)]['nodes'].append(len(doc['nodes']));doc['nodes'].append(node)
 for k in KEYS:assert doc[k][:off[k]]==o.get(k,[]),(k,'modified original entries')
 blob=old+data;assert blob[:len(old)]==old and blob[len(old):]==data
 doc['buffers'][0]['byteLength']=len(blob)
 for k in KEYS:
  if not doc[k] and k not in o:del doc[k]
 raw=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode('utf-8');raw+=b' '*(-len(raw)%4);merged=b'glTF'+struct.pack('<II',2,12+8+len(raw)+8+len(blob))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(blob),b'BIN\x00')+blob
 assert not output.exists() and not report.exists()
 output.parent.mkdir(parents=True,exist_ok=True);output.write_bytes(merged)
 proof={'base':str(base),'baseSha':bsha,'extra':str(extra),'extraSha':esha,'baseBINbytes':len(old),'baseBINsha':H(old),'extraBINoffset':bo,'extraBINbytes':len(data),'extraBINsha':H(data),'unchangedBaseArrayEntries':off,'sameOriginalSceneRoots':True,'meshoptFallbackOffset':fallbackOffset,'placement':at,'yaw':yaw,'outputSha':H(merged),'bytes':len(merged),'preservedBothEncodedChunks':True}
 report.write_text(json.dumps(proof,indent=2,ensure_ascii=False),'utf-8');print('PASS original GLB array entries and original/addition BIN bytes unchanged',len(merged),H(merged))
 return proof
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for name in ['base','extra','output','report']:p.add_argument('--'+name,type=Path,required=True)
 for name in ['base-sha','extra-sha','name']:p.add_argument('--'+name,required=True)
 p.add_argument('--at',nargs=3,type=float,default=[0,0,0]);p.add_argument('--yaw',type=float,default=0);a=p.parse_args()
 append(a.base,a.base_sha,a.extra,a.extra_sha,a.output,a.report,a.name,a.at,a.yaw)

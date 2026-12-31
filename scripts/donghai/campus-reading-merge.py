"""Assemble exact delivered E3 host + two existing E2 GLBs, no mesh reconstruction."""
import argparse,struct,json,hashlib,math,copy
from pathlib import Path
H=lambda x:hashlib.sha256(x).hexdigest()
def load(p,expected):
 b=p.read_bytes();assert H(b)==expected,p;assert struct.unpack_from('<III',b)==(0x46546c67,2,len(b));n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 j=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+m==len(b);data=b[28+n:]
 assert len(j['buffers'])==1 and 'uri' not in j['buffers'][0] and j['buffers'][0]['byteLength']<=len(data)
 assert not any(k in j for k in ('extensionsUsed','extensionsRequired','skins','cameras')),p
 return j,data
def merge(source,output,report):
 doc={'asset':{'version':'2.0','generator':'Nyaumae E3/E2 lossless assembly'},'scene':0,'scenes':[{'nodes':[]}], 'nodes':[],'materials':[],'meshes':[],'textures':[],'images':[],'accessors':[],'bufferViews':[],'samplers':[],'animations':[],'buffers':[{'byteLength':0}]};blob=bytearray();proof=[]
 for f,sha,name,at,yaw in source:
  j,chunk=load(f,sha);off={k:len(doc[k]) for k in ['nodes','materials','meshes','textures','images','accessors','bufferViews','samplers','animations']}
  bo=len(blob);assert bo%4==0
  for k in ['bufferViews','accessors','samplers','images','textures','materials','meshes','nodes','animations']:
   for item in j.get(k,[]):
    a=copy.deepcopy(item)
    if k=='bufferViews':assert a['buffer']==0;a['byteOffset']=a.get('byteOffset',0)+bo
    elif k=='accessors':
     assert 'sparse' not in a
     if 'bufferView'in a:a['bufferView']+=off['bufferViews']
    elif k=='images':assert 'uri' not in a and 'bufferView'in a;a['bufferView']+=off['bufferViews']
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
     for p in a['primitives']:
      p['attributes']={key:i+off['accessors'] for key,i in p['attributes'].items()}
      if 'indices'in p:p['indices']+=off['accessors']
      if 'material'in p:p['material']+=off['materials']
      if 'targets'in p:p['targets']=[{key:i+off['accessors'] for key,i in target.items()} for target in p['targets']]
    elif k=='nodes':
     if 'mesh'in a:a['mesh']+=off['meshes']
     if 'children'in a:a['children']=[n+off['nodes'] for n in a['children']]
    elif k=='animations':
     for x in a['samplers']:x['input']+=off['accessors'];x['output']+=off['accessors']
     for x in a['channels']:x['target']['node']+=off['nodes']
    doc[k].append(a)
  root={'name':name,'children':[i+off['nodes'] for i in j['scenes'][j.get('scene',0)]['nodes']],'translation':at}
  if yaw:root['rotation']=[0,math.sin(yaw/2),0,math.cos(yaw/2)]
  doc['scenes'][0]['nodes'].append(len(doc['nodes']));doc['nodes'].append(root)
  blob.extend(chunk);assert bytes(blob[bo:bo+len(chunk)])==chunk
  proof.append({'file':str(f),'sourceSHA':sha,'originalBINLength':len(chunk),'originalBINsha':H(chunk),'assembledBINOffset':bo,'originalNodeCount':len(j['nodes']),'originalMeshes':len(j['meshes']),'originalImages':len(j.get('images',[])),'originalAnimations':len(j.get('animations',[])),'placement':at,'yaw':yaw})
 doc['buffers'][0]['byteLength']=len(blob)
 for key in ['textures','images','samplers','animations']:
  if not doc[key]:del doc[key]
 j=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*(-len(j)%4);data=b'glTF'+struct.pack('<II',2,12+8+len(j)+8+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\x00')+blob
 assert not output.exists();output.parent.mkdir(parents=True,exist_ok=True);output.write_bytes(data)
 report.write_text(json.dumps({'sources':proof,'assembledSHA256':H(data),'assembledBytes':len(data),'preservesOriginalBinaryChunks':True,'threeOriginalSceneRoots':True,'noNewDesign':True},indent=2,ensure_ascii=False),'utf8')
 print('PASS E3 exact source BIN assembly',len(data),H(data),'sources',len(proof))
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--host',required=True,type=Path);ap.add_argument('--table',required=True,type=Path);ap.add_argument('--return-lamp',required=True,type=Path);ap.add_argument('--config',required=True,type=Path);ap.add_argument('--output',required=True,type=Path);ap.add_argument('--report',required=True,type=Path);a=ap.parse_args();cfg=json.loads(a.config.read_text('utf8'))
 s=[(a.host,'08f859cc9442ee2b0652d01537d216e8d494abcc12d28a5553ab48c220ee13cb','E3HostSource',[0,0,0],0),(a.table,cfg['base']['e2ReadingGLBSHA256'],'E3TableSource',cfg['tablePlacement'],0),(a.return_lamp,cfg['base']['e2ReturnLampGLBSHA256'],'E3ReturnLampSource',cfg['returnPlacement'],cfg['returnYaw'])]
 assert cfg['candidateOnly'];merge(s,a.output,a.report)

"""Bit-exact vertex/static material concatenation for known reviewed mesh groups.
Preserve normal/UV/linear colors byte-for-byte, retain all original nodes as
editable source (and as empty named markers in GLB only where batched). Animated
pivots never eligible. Keep per-face source provenance. Run on unbatched GLB.
"""
import json,struct,sys,hashlib,collections,copy
from pathlib import Path
import numpy as np
# Large building shells and interiors remain separate: initial combined
# implementation increased close-up overdraw by up to ~42k triangles.
GROUPS={
 'DryLane':('Laneway','TornNotices','WasteBoard','C_RecyclingReturns'),
 'WestFrontA':('Barber','DraperyBracket'), # original braids all static, flag remains an independent pivot
 'WestDryStall':('DriedStall','DryGoods'),
 'ThreadStall':('HandworkStall','ThreadSpools'),
 'PotteryStall':('CeramicStall','Pottery'),
 'CornerRoadworks':('C_Barriers','C_WorkSpoil'),
 'CrossingTrim':('C_CatsEyes','C_CycleLine'),
 'DrainingFish':('C_FishIce',), # deliberately keep fish props and water separate
}
DYNAMIC={'BarberSpiral','LaundryFlag','StreetLamp','NoodleCart','Supper','C_RainRills','GutterDrips','RustDrips','FishingDrops','BlindSlats','BlindCord','BlindReel','MovingSieve','Vendor','Buyer','Cook','C_BlueSign','ScaleWeight','ScalePan','Steelyard'}
TYPES={5123:'<u2',5125:'<u4',5126:'<f4'};DIM={'VEC4':4,'VEC3':3,'VEC2':2,'SCALAR':1}
def load(path):
 b=Path(path).read_bytes();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:],hashlib.sha256(b).hexdigest()
def save(p,d,b):
 d['buffers'][0]['byteLength']=len(b);j=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4)
 with Path(p).open('xb') as f:f.write(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(b),len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b)
def batch(src,out,report):
 d,b,sha=load(src);orig=copy.deepcopy(d);buf=bytearray(b);proof=[]
 def read(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];c=DIM[a['type']];assert 'byteStride' not in v and 'sparse' not in a
  return np.frombuffer(buf,dtype=TYPES[a['componentType']],count=a['count']*c,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c).copy()
 def write(ar,meta,target):
  while len(buf)%4:buf.append(0)
  idx=len(d['bufferViews']);start=len(buf);buf.extend(ar.tobytes());d['bufferViews'].append(dict(buffer=0,byteOffset=start,byteLength=ar.nbytes,target=target))
  a={k:v for k,v in meta.items() if k not in ('bufferView','byteOffset','min','max','count')};a.update(bufferView=idx,count=len(ar))
  if target==34963 or 'min' in meta:a.update(min=ar.min(axis=0).tolist(),max=ar.max(axis=0).tolist())
  d['accessors'].append(a);return len(d['accessors'])-1
 nde={n['name']:n for n in d['nodes']};roots={d['nodes'][i]['name'] for i in d['scenes'][0]['nodes']}
 for label,names in GROUPS.items():
  groups=collections.defaultdict(list)
  for name in names:
   n=nde[name];assert name in roots and name not in DYNAMIC and not any(t in n for t in ('translation','rotation','scale','matrix','children','skin')),name
   for p in d['meshes'][n['mesh']]['primitives']:
    fmt=tuple((k,d['accessors'][i]['componentType'],d['accessors'][i].get('normalized',False)) for k,i in sorted(p['attributes'].items()))
    groups[(p['material'],fmt)].append((name,p))
  for (mi,fmt),members in groups.items():
   if len(members)<2 or d['materials'][mi].get('alphaMode')=='BLEND':continue
   idx=[];verts={k:[] for k,_,_ in fmt};offset=faces=0;mapping=[]
   for name,p in members:
    I=read(p['indices']).reshape(-1);a={k:read(z) for k,z in p['attributes'].items()};vc=len(a['POSITION'])
    assert all(len(v)==vc for v in a.values()) and len(I)%3==0
    idx.append(I.astype(np.uint32)+offset)
    for k in verts:verts[k].append(a[k])
    mapping.append(dict(source=name,start=faces,end=faces+len(I)//3));faces+=len(I)//3;offset+=vc
   merged={k:np.concatenate(v) for k,v in verts.items()}
   pi=members[0][1];attrs={k:write(v,d['accessors'][pi['attributes'][k]],34962) for k,v in merged.items()}
   indices=np.concatenate(idx).astype('<u2' if offset<=65535 else '<u4')
   ai=write(indices,{'type':'SCALAR','componentType':5123 if offset<=65535 else 5125},34963)
   # Verify before/after data, including exact face identity and ordering.
   off=0
   for name,p in members:
    k=len(read(p['indices']));assert np.array_equal(read(ai).reshape(-1)[off:off+k]-sum(len(a) for a in verts['POSITION'][:next(i for i,m in enumerate(members) if m[0]==name)]),read(p['indices']).reshape(-1));off+=k
   newname='Batch_'+label+'_'+str(mi);d['nodes'].append({'name':newname,'mesh':len(d['meshes']),'extras':{'sourceFaces':mapping}});d['scenes'][0]['nodes'].append(len(d['nodes'])-1);d['meshes'].append({'name':newname,'primitives':[{'attributes':attrs,'indices':ai,'material':mi}]})
   for name,p in members:d['meshes'][nde[name]['mesh']]['primitives'].remove(p)
   proof.append(dict(node=newname,material=d['materials'][mi]['name'],ranges=mapping,unchangedVertexChannels=list(verts),count=faces))
 for n in d['nodes']:
  if 'mesh' in n and not d['meshes'][n['mesh']]['primitives']:n.pop('mesh') # empty source marker retains name
 # Compact unused data, not altering any live accessor or bitmap.
 def prune(key,used,visitor):
  order=sorted(used);mp={k:i for i,k in enumerate(order)};d[key]=[d[key][i] for i in order];visitor(mp)
 prune('meshes',{n['mesh'] for n in d['nodes'] if 'mesh' in n},lambda mp:[n.update(mesh=mp[n['mesh']]) for n in d['nodes'] if 'mesh' in n])
 p=[p for m in d['meshes'] for p in m['primitives']]
 def acmap(mp):
  for a in p:a['indices']=mp[a['indices']];a['attributes']={k:mp[v] for k,v in a['attributes'].items()}
 prune('accessors',{i for a in p for i in [a['indices'],*a['attributes'].values()]},acmap)
 refs=d['accessors']+d['images'];prune('bufferViews',{a['bufferView'] for a in refs},lambda mp:[a.update(bufferView=mp[a['bufferView']]) for a in refs]);small=bytearray()
 for a in d['bufferViews']:
  while len(small)%4:small.append(0)
  o=a.get('byteOffset',0);v=buf[o:o+a['byteLength']];a['byteOffset']=len(small);small.extend(v)
 while len(small)%4:small.append(0)
 assert d['materials']==orig['materials'] and d['images'] and all(len(v['primitives'])>0 for v in d['meshes'])
 cnt=lambda q:sum(len(m['primitives']) for m in q['meshes'])
 tris=lambda q:sum(q['accessors'][p['indices']]['count']//3 for m in q['meshes'] for p in m['primitives'])
 assert tris(orig)==tris(d);save(out,d,small)
 Path(report).write_text(json.dumps({'sourceSHA256':sha,'outputSHA256':hashlib.sha256(Path(out).read_bytes()).hexdigest(),'beforeDraws':cnt(orig),'afterDraws':cnt(d),'trianglesPreserved':tris(d),'batches':proof,'imageRecords':len(d['images'])},indent=2))
if __name__=='__main__':batch(*sys.argv[1:4])

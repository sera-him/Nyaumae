"""Normalize Blender frame-one exporter timestamps to zero while preserving all geometry and authored track values exactly."""
from pathlib import Path
import json,struct,hashlib
p=Path(__file__).resolve().parents[1]/'assets/W23P-parking-repair.glb'
b=p.read_bytes();_,_,total=struct.unpack_from('<III',b);assert total==len(b)
jl,jt=struct.unpack_from('<II',b,12);assert jt==0x4e4f534a
g=json.loads(b[20:20+jl]);n=20+jl;bl,bt=struct.unpack_from('<II',b,n);assert bt==0x004e4942
raw=bytearray(b[n+8:]);assert len(raw)==bl
assert len(g['animations'])==1 and g['animations'][0]['name']=='W23P_RepairRoutine'
idx={s['input'] for s in g['animations'][0]['samplers']}
for i in sorted(idx):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
 assert a['componentType']==5126 and a['type']=='SCALAR' and a['count']==241 and v.get('byteStride',4)==4 and v['buffer']==0
 start=v.get('byteOffset',0)+a.get('byteOffset',0);x=struct.unpack_from('<241f',raw,start)
 assert abs(x[0]-1/24)<1e-6 and abs(x[-1]-(10+1/24))<1e-5
 y=[round((t-x[0])*24)/24 for t in x]
 assert all(abs(y[j]-j/24)<1e-6 for j in range(241))
 struct.pack_into('<241f',raw,start,*y);a['min']=[0];a['max']=[10]
j=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
p.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(raw))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(raw),0x004e4942)+raw)
print('normalized',len(idx),'timestamp accessors, exact 0..10 seconds; SHA',hashlib.sha256(p.read_bytes()).hexdigest())

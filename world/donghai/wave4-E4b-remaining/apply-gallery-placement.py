
"""Reproduce the sole placement reconciliation in the combined E4b/E4c campus GLB.
The original editable Blender source remains untouched. Usage: python apply-gallery-placement.py input.glb output.glb
The input is the exact pre-reconciliation stage GLB built from the original five append inputs.
"""
import sys,json,hashlib,struct,copy
from pathlib import Path
H=lambda b:hashlib.sha256(b).hexdigest()
src,out=map(Path,sys.argv[1:]);assert not out.exists()
b=src.read_bytes();assert H(b)=='2ec929b67f839cfe7f2fc8c923746f67b6aca16dde173a11183b5ff713aba570'
n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;j=json.loads(b[20:20+n]);l,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942
raw=b[28+n:];assert len(raw)==l and H(raw)=='0d45edddb1fac8ee9f497599f78ed781bb177fadd37fa0b1e75fbf998ef2c2ee'
doc=copy.deepcopy(j);node=doc['nodes'][131];assert node['name']=='W4E2_GalleryFrame0';node['translation'][0]+=2.78
back=copy.deepcopy(doc);back['nodes'][131]['translation']=j['nodes'][131]['translation'];assert back==j
hdr=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode();hdr+=b' '*(-len(hdr)%4)
result=b'glTF'+struct.pack('<II',2,28+len(hdr)+len(raw))+struct.pack('<I4s',len(hdr),b'JSON')+hdr+struct.pack('<I4s',len(raw),b'BIN\x00')+raw
assert H(result)=='6e39991dadd89fd997189856d524659a57de1f16224ebec0bf290ae9f8d43456'
with out.open('xb') as f:f.write(result)
print('exact result',H(result))


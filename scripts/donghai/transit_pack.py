"""Share one atlas sampler across enamel, fabric, varnish and paper.

The glTF IO plug-in emits a sampler reference per participating material. Keep
all editor objects and pivot names, but remove these redundant texture records.
"""
from pathlib import Path
import json
import struct

def compact(path:Path):
    data=path.read_bytes()
    length,kind=struct.unpack_from('<II',data,12)
    if data[:4]!=b'glTF' or kind!=0x4E4F534A:raise ValueError('Unexpected export format')
    doc=json.loads(data[20:20+length])
    keys={};unique=[];idx={}
    for i,t in enumerate(doc.get('textures',[])):
        k=json.dumps(t,sort_keys=True)
        if k not in keys:
            keys[k]=len(unique)
            unique.append(t)
        idx[i]=keys[k]
    if not unique:return
    for m in doc['materials']:
        for part in (m,m.get('pbrMetallicRoughness',{})):
            for key, info in part.items():
                if key.endswith('Texture') and isinstance(info,dict):
                    info['index']=idx[info['index']]
    doc['textures']=unique
    encoded=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode('utf8')
    encoded+=b' '*((-len(encoded))%4)
    chunks=struct.pack('<II',len(encoded),kind)+encoded+data[20+length:]
    stage=path.with_suffix('.tmp')
    stage.write_bytes(data[:8]+struct.pack('<I',12+len(chunks))+chunks)
    stage.replace(path)

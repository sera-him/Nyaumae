"""Append data-only exact source objects while retaining old raw official target prefix, old 28 unchanged."""
import json,hashlib,argparse
from pathlib import Path
BASE='f5c70bf8dbae0923676d5e818f3cbc36c7b2d31e0608aa262470a5513c7e3cf0'
def sha(b):return hashlib.sha256(b).hexdigest()
def append(base,new,out):
 b=Path(base).read_bytes();assert sha(b)==BASE
 old=json.loads(b);n=json.loads(Path(new).read_bytes());assert len(old['targets'])==28 and len(n)==20
 assert len(set(q['id']for q in old['targets']+n))==48
 close=b.rfind(b']');assert b[close:]==b']}\n'
 nb=b[:close]+b','+json.dumps(n,separators=(',',':'),ensure_ascii=False).encode()[1:-1]+b[close:]
 check=json.loads(nb);assert check['targets'][:28]==old['targets'] and check['targets'][28:]==n and nb[:close]==b[:close]
 Path(out).write_bytes(nb)
 return {'oldExactTargetSHA':sha(b),'oldExactTargetBytes':len(b),'oldRawPrefixBytesUnchanged':close,'oldTargetObjectsUnchanged':28,'newTargetObjects':len(n),'combinedTargetSHA':sha(nb),'combinedTargetBytes':len(nb),'combinedTargetCount':len(check['targets'])}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('base');p.add_argument('new');p.add_argument('out');a=p.parse_args()
 print(json.dumps(append(a.base,a.new,a.out),indent=2))

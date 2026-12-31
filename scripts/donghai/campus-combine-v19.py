"""Rebuild the verified campus runtime GLB from its ten preserved exact source GLBs.
No re-export, fitting, simplification or deletion. Output must be a new project tmp folder."""
from pathlib import Path
import sys,json,hashlib,re
if len(sys.argv)!=3:raise SystemExit('usage: python -B scripts/donghai/campus-combine-v19.py PROJECT NEW_PROJECT_TMP_FOLDER')
project=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();assert project.drive.upper()=='E:' and out.is_relative_to(project/'tmp') and not out.exists()
pub=project/'public/local-scene/donghai';manifest=json.loads((project/'world/donghai/campus-combined-v19/manifest.json').read_bytes());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
helper=project/'scripts/donghai/append-exact-glb.py';assert H(helper)==manifest['appendHelperSHA256']
s=helper.read_text('utf8');a='allow_material_overlap=False):';assert s.count(a)==1;s=s.replace(a,'allow_material_overlap=False,clip_name=None):')
a='o,old=load(base,bsha);j,data=load(extra,esha);doc=copy.deepcopy(o);';assert s.count(a)==1
s=s.replace(a,"""o,old=load(base,bsha);j,data=load(extra,esha)
 if clip_name is not None:
  assert len(j['animations'])==1 and j['animations'][0]['name']=='Animation'
  j['animations'][0]['name']=clip_name
 doc=copy.deepcopy(o);""")
a=r"if k=='materials' and allow_material_overlap:assert overlap<=\{[^\n]+\},\('unexpected shared material names',overlap\)"
s,n=re.subn(a,"if k=='materials' and allow_material_overlap:assert overlap==set(allow_material_overlap),('unexpected shared material names',overlap)",s);assert n==1
ns={'__name__':'campus_append'};exec(compile(s,str(helper),'exec'),ns);append=ns['append'];load=ns['load']
originals=manifest['originals'];wrappers=manifest['wrappers'];assert len(originals)==10 and len(wrappers)==9
for r in originals:assert H(pub/r['file'])==r['sha256'],r['file']
out.mkdir();prev=pub/originals[0]['file'];sha=originals[0]['sha256']
for i,(row,r) in enumerate(zip(wrappers,originals[1:])):
 assert row['file']==r['file'];dst=out/(manifest['output']if i==len(wrappers)-1 else 'part-'+str(i)+'.glb')
 append(prev,sha,pub/r['file'],r['sha256'],dst,out/('part-'+str(i)+'.json'),row['wrapper'],row['at'],row['yaw'],row['materialsIndependentSameNames'],row['clip'])
 prev=dst;sha=H(dst)
 assert sha==H(dst)
assert sha==manifest['sha256'] and prev.stat().st_size==manifest['bytes']
j,blob=load(prev,sha)
assert all(hashlib.sha256(blob[r['binOffset']:r['binOffset']+r['binBytes']]).hexdigest()==r['binSHA256']for r in originals)
assert len(j['nodes'])==sum(r['nodes']for r in originals)+len(wrappers) and len(j['animations'])==sum(r['animations']for r in originals)
print('Exact reproducible combined campus',sha,prev.stat().st_size)


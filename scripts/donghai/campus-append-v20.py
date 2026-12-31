"""Reproduce V20's appended, previously unused source sign; no geometry re-export."""
from pathlib import Path
import json,hashlib,re,sys
if len(sys.argv)!=3:raise SystemExit('usage: python -B scripts/donghai/campus-append-v20.py PROJECT NEW_PROJECT_TMP_FOLDER')
project=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();assert project.drive.upper()=='E:'and out.is_relative_to(project/'tmp')and not out.exists()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();m=json.loads((project/'world/donghai/campus-combined-v20/manifest.json').read_bytes());base=project/m['base']['file'];extra=project/m['source']['file'];helper=project/'scripts/donghai/append-exact-glb.py'
assert H(base)==m['base']['sha256'] and H(extra)==m['source']['sha256'] and H(helper)==m['appendHelperSHA256']
s=helper.read_text('utf8');s,n=re.subn(r"if k=='materials' and allow_material_overlap:assert overlap<=\{[^\n]+\},\('unexpected shared material names',overlap\)","if k=='materials' and allow_material_overlap:assert overlap==set(allow_material_overlap),('unexpected shared material names',overlap)",s);assert n==1
ns={'__name__':'campus_append'};exec(compile(s,str(helper),'exec'),ns);out.mkdir();p=out/m['output'];ns['append'](base,m['base']['sha256'],extra,m['source']['sha256'],p,out/'proof.json',m['wrapper'],m['placement'],m['yaw'],m['materialOverlap'])
assert H(p)==m['sha256'] and p.stat().st_size==m['bytes']
j,b=ns['load'](p,m['sha256']);assert hashlib.sha256(b[:m['base']['binBytes']]).hexdigest()==m['base']['binSHA256'] and hashlib.sha256(b[m['base']['binBytes']:]).hexdigest()==m['source']['binSHA256'] and len(j['animations'])==23
print('Exact existing source append reproduced',m['sha256'])


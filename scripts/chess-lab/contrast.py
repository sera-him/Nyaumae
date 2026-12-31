"""Summarize verified trials. Resample entire boards, never individual moves."""
from pathlib import Path
from collections import defaultdict, Counter
import numpy as np
import sys, json, hashlib, csv


def data(filename, expected):
    raw = Path(filename)
    check = json.loads(Path(filename + '.checked.json').read_text())
    assert check['which'] == expected
    blocks = defaultdict(dict)
    starts = set()
    endings = Counter()
    plies = 0
    with raw.open(encoding='utf8') as f:
        for line in f:
            game = json.loads(line)
            key = game['block']
            label = game['label']
            assert label not in blocks[key]
            blocks[key][label] = (game['family'], game['owner'], game['mover'], game['pressure'], game['score'])
            if label in ['P', '00']:
                starts.add(game['first'])
            endings[game['reason']] += 1
            plies += len(game['moves'])
    assert check['games'] == sum(endings.values()) and check['plies'] == plies
    assert check['blocks'] == len(blocks) and len(starts) == len(blocks)
    for b in blocks.values():
        assert len(set(v[:4] for v in b.values())) == 1
        assert len(b) == (21 if expected == 'pieces' else 4)
    meta = dict(**check, distinct_baselines=len(starts), endings=dict(endings),
                sha256=hashlib.sha256(raw.read_bytes()).hexdigest())
    return meta, list(blocks.values())


def delta(values):
    v = np.asarray(values, dtype=float)
    rng = np.random.default_rng(231210)
    means = rng.choice(v, (10000,len(v))).mean(axis=1)
    bounds = np.quantile(means, [.025,.975])
    return dict(n=len(v), difference=round(float(v.mean()),6), interval95=bounds.round(6).tolist(),
                positive=int((v>0).sum()), same=int((v==0).sum()), negative=int((v<0).sum()))


def main():
    singles, a = data(sys.argv[1],'pieces')
    doubles, b = data(sys.argv[2],'pairs')
    pieces = {}
    for label in a[0]:
        by = {}
        for fam in ('all','sparse','middle','dense','sample','pressure','moves_first','moves_second'):
            trials = [g for g in a if fam in ('all',g[label][0], 'pressure' if g[label][3] else 'sample',
                                             'moves_first' if g[label][1] == g[label][2] else 'moves_second')]
            by[fam] = delta([g[label][-1]-g['P'][-1] for g in trials])
            by[fam]['score'] = round(float(np.mean([g[label][-1] for g in trials])),6)
        pieces[label] = by
        print(label, *(by[f]['difference'] for f in ['all','sparse','middle','dense']), by['all']['interval95'])
    synergies = {}
    for factor in sorted({g['00'][0] for g in b}):
        by = {}
        for fam in ('all','moves_first','moves_second'):
            games = [g for g in b if g['00'][0]==factor and
                     fam in ('all','moves_first' if g['00'][1] == g['00'][2] else 'moves_second')]
            scores = {label:np.array([g[label][-1] for g in games]) for label in ('00','01','10','11')}
            by[fam] = delta(scores['11']-scores['10']-scores['01']+scores['00'])
            by[fam]['scores'] = {k:round(float(v.mean()),6) for k,v in scores.items()}
        synergies[factor]=by
        print(factor,by['all'])
    out = Path(sys.argv[3])
    out.write_text(json.dumps(dict(substitution=singles,factorial=doubles,pieces=pieces,synergies=synergies),
                             indent=2)+'\n', encoding='utf8')
    with out.with_suffix('.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(['棋子替换或组合','分组','局面数','相对得分差','区间下界','区间上界','改善','不变','下降'])
        for group in (pieces,synergies):
            for key,rows in group.items():
                for fam,v in rows.items():
                    writer.writerow([key,fam,v['n'],v['difference'],*v['interval95'],v['positive'],v['same'],v['negative']])


if __name__=='__main__':
    main()

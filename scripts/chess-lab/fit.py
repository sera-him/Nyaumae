"""Fit and check game-level outcome models. Requires Python 3 and numpy only.

python scripts/chess-lab/fit.py samples.csv [--test] [--write report.json]
The final 20% of IDs within each 2400-game block stay blind until --test.
No result in this report is a causal effect, or a calibrated human win rate.
"""
import os
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
import argparse
import csv
import json
import numpy as np

PRIOR = dict(Q=890, R=505, B=315, N=255, P=100, T=105, Y=125, M=1050, RB=1050,
             E=125, L=250, A=230, C=320, W=215, Z=85, IW=215, IZ=85, J=340, H=470, X=70, O=715)
# Same locomotion for transformed pieces. Share the prior and correction where
# the rarer transformed variant cannot be measured independently.
POOL = dict(RB="M", IW="W", IZ="Z")
ACTIVITY = dict(immediate=.65, latent=.22, check=120, mobility=6, pairs=75)


def read(file, test):
    with open(file, encoding='utf-8') as f:
        rows = [r for r in csv.DictReader(f) if test or int(r['id']) % 30000 < 1920]
    d = {k: np.array([r[k] for r in rows], dtype=str if k in ('family', 'policy') else float) for k in rows[0]}
    ids, inverse, counts = np.unique(d['id'], return_inverse=True, return_counts=True)
    d['weight'] = 1 / counts[inverse]
    split = (ids % 30000 >= (1920 if test else 1560))
    # Pilot runs shorter than a full block have their own development split.
    if not np.any(split):
        if test:
            raise ValueError('No held-out games')
        split = ids % 5 == 0
    d['train'] = ~split[inverse]
    d['stage'] = np.clip((d['count'] - 26) / 22, -1, 1)
    return d


def logistic(x):
    return 1 / (1 + np.exp(-np.clip(x, -35, 35)))


def scale_for(d, values):
    t = d['train']
    x, y, w = values[t], d['outcome'][t], d['weight'][t]
    scale = 0.
    for _ in range(20):
        p = logistic(x * scale)
        delta = np.dot(w * x, y - p) / (np.dot(w * x * x, p * (1 - p)) + 1e-12)
        scale = max(1e-8, scale + delta)
        if abs(delta) < 1e-12:
            break
    return scale


def fit(d, penalty):
    # Regularized logistic fit to expected points, not just decisive games.
    # Each game has total weight one, even when its history is short.
    train = d['train']
    scale = scale_for(d, d['prior'])
    design = {}
    for key, prior in PRIOR.items():
        if key in POOL or key == 'P':
            continue
        difference = sum(d[k] for k in PRIOR if POOL.get(k, k) == key)
        design[key] = (difference, prior * .50)
        design[key + '_slope'] = (difference * d['stage'], prior * .22)
    for k, mult in ACTIVITY.items():
        design[k] = (d[k], mult)
    x = np.column_stack([v * mult for v, mult in design.values()])[train] * scale
    w, y, offset = d['weight'][train], d['outcome'][train], d['prior'][train] * scale
    beta = np.zeros(x.shape[1])
    for _ in range(30):
        p = logistic(offset + x @ beta)
        grad = x.T @ (w * (p - y)) + penalty * beta
        h = (x.T * (w * p * (1-p))) @ x + penalty * np.eye(len(beta))
        step = np.linalg.solve(h, grad)
        beta -= step
        if np.linalg.norm(step) < 1e-7:
            break
    weights = {k: float(v * mult) for (k, (_, mult)), v in zip(design.items(), beta)}
    raw = {k: [round(prior + weights.get(POOL.get(k,k), 0)), round(weights.get(POOL.get(k,k) + '_slope', 0))]
           for k, prior in PRIOR.items()}
    # Avoid unbounded extrapolation for rare editor positions and preserve promotion costs.
    model = {}
    for k, (mid, slope) in raw.items():
        base = PRIOR[k]
        mid = round(np.clip(mid, .5 * base, 1.6 * base))
        slope = round(np.clip(slope, -.28 * mid, .28 * mid))
        model[k] = [mid, slope]
    context = {k: round(float(np.clip(weights[k], 0, mult)), 3) for k, mult in ACTIVITY.items()}
    return dict(raw=raw, material=model, context=context, penalty=penalty)


def conservative(model, fraction=.55):
    # Draw-heavy, short games undervalue slow conversions. Keep the known rule
    # prior and interpolate. A queen can transform, gaining the catgirl bonus.
    # Do not let this create a guaranteed material profit just by changing form.
    material = {}
    for key, (mid, slope) in model['material'].items():
        material[key] = [round(PRIOR[key] + fraction * (mid - PRIOR[key])), round(fraction * slope)]
    # E has diagonal captures and lateral moves, with a
    # strictly wider promotion set. A survival correlation must not invert this.
    mid, slope = material['E']
    material['E'] = [max(PRIOR['P'] + abs(slope), mid), slope]
    q, slope = material['Q']
    material['O'] = [q - (PRIOR['Q'] - PRIOR['O']), slope]
    # Limit extrapolation of raw (possibly pinned) attacks in deeper search.
    context = {k: round(v * fraction, 3) for k, v in model['context'].items()}
    return dict(material=material, context=context, fraction=fraction)


def export_model(model, path):
    parts = ["// Generated from self-play with scripts/chess-lab/fit.py. See docs/chess-lab.md.",
             "// Midgame exchange units and the slope toward a crowded board. One pawn = 100.",
             "import type { PieceType } from './types';", "",
             "export const values: Record<PieceType, readonly [number, number]> = {"]
    for k, (mid, slope) in model['material'].items():
        parts.append(f"  {k}: [{mid}, {slope}],")
    parts.extend(["  K: [0, 0], G: [105, 0], U: [145, 0], S: [1320, 0],", "};", "",
                  "export const activityWeights = {"])
    for k, v in model['context'].items():
        parts.append(f"  {k}: {v:g},")
    parts.extend(["} as const;", ""])
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(parts))


def predict(d, model):
    values = d['prior'].copy()
    for k, (mid, slope) in model['material'].items():
        values += d[k] * (mid - PRIOR[k] + slope * d['stage'])
    for k, weight in model['context'].items():
        values += d[k] * weight
    return values


def report(d, values):
    scale = scale_for(d, values)
    p = logistic(values * scale)
    y = d['outcome']
    metrics = {}
    for key, mask in [('all', np.ones(len(p), bool)), ('standard', d['family'] == 'standard'),
                      ('sample', np.char.startswith(d['policy'], 'sample')),
                      ('pressure', np.char.startswith(d['policy'], 'pressure')),
                      ('crowded', d['count'] >= 40), ('middle', (d['count'] >= 15) & (d['count'] < 40)),
                      ('sparse', d['count'] < 15), ('decisive', y != .5)]:
        valid = mask & ~d['train']
        if not np.any(valid):
            continue
        err = (p[valid] - y[valid]) ** 2
        ids, inverse, counts = np.unique(d['id'][valid], return_inverse=True, return_counts=True)
        weight = 1 / counts[inverse]
        loss = np.logaddexp(0, values[valid]*scale) - y[valid]*values[valid]*scale
        metrics[key] = dict(games=len(ids), mse=float(np.average(err, weights=weight)),
                            logloss=float(np.average(loss, weights=weight)))
    return dict(scale=scale, metrics=metrics)


def paired(d, a, b):
    # Resample entire game trajectories, not correlated individual positions.
    valid = ~d['train']
    def error(values):
        return (logistic(values[valid] * scale_for(d, values)) - d['outcome'][valid]) ** 2
    _, inverse = np.unique(d['id'][valid], return_inverse=True)
    diff = np.bincount(inverse, weights=d['weight'][valid] * (error(b) - error(a)))
    rng = np.random.default_rng(1230)
    boot = np.concatenate([rng.choice(diff, size=(250,len(diff))).mean(axis=1) for _ in range(40)])
    return {'difference': float(diff.mean()), 'ci95': np.quantile(boot, [.025,.975]).tolist()}


def main():
    arg = argparse.ArgumentParser()
    arg.add_argument('csv')
    arg.add_argument('--test', action='store_true')
    arg.add_argument('--write')
    arg.add_argument('--export')
    arg.add_argument('--fraction', type=float, default=.75)
    arg.add_argument('--penalty', type=float, default=1.)
    args = arg.parse_args()
    d = read(args.csv, args.test)
    report_data = dict(training_games=int(round(d['weight'][d['train']].sum())),
                       holdout_games=int(round(d['weight'][~d['train']].sum())), positions=len(d['id']))
    print(report_data)
    for key in ['prior', 'candidate']:
        report_data[key] = report(d, d[key])
        print(key, report_data[key]['metrics']['all'], round(report_data[key]['scale'], 7))
    report_data['paired'] = paired(d, d['prior'], d['candidate'])
    print('Actual candidate minus baseline:', report_data['paired'])
    if not args.test:
        for penalty in (.1, .3, 1, 3, 10):
            model = fit(d, penalty)
            estimate = report(d, predict(d, model))
            print(penalty, {k: round(v['mse'], 6) for k, v in estimate['metrics'].items()})
        model = fit(d, args.penalty)
        for fraction in [.35, .55, .75, 1.0]:
            mixed = conservative(model, fraction)
            print('blend', fraction, report(d, predict(d, mixed))['metrics']['all'])
        model = conservative(model, args.fraction)
        print(json.dumps(model))
        if args.export:
            export_model(model, args.export)
        report_data.update(model=model, estimated=report(d, predict(d, model)))
    coverage = {}
    for k in PRIOR:
        mask = d['train'] & (np.abs(d[k]) > .01)
        coverage[k] = len(np.unique(d['id'][mask]))
    report_data['imbalanced_games'] = coverage
    print('Material imbalances by type:', coverage)
    if args.write:
        with open(args.write, 'w', encoding='utf-8') as f:
            json.dump(report_data, f, indent=2, ensure_ascii=False)


if __name__ == '__main__':
    main()


import type { Question } from './questions.ts';
type Rat = { n: bigint; d: bigint };
type Poly = Rat[];
type Integral = string | bigint | number;
class InvalidAnswer extends Error {}
function ensure(ok: unknown): asserts ok {
  if (!ok) throw new InvalidAnswer();
}
function norm(s: string) {
  return s
    .normalize('NFKC')
    .replace(/[−–—﹣]/g, '-')
    .replace(/[⁄∕]/g, '/')
    .trim();
}
function tokens(s: string) {
  return norm(s)
    .replace(/[{}()[\]]/g, ' ')
    .replace(/\s*\/\s*/g, '/')
    .trim()
    .split(/[\s,、;]+/)
    .filter(Boolean);
}
function gcd(a: bigint, b: bigint) {
  a = a < 0n ? -a : a;
  while (b) {
    const c = a % b;
    a = b;
    b = c;
  }
  return a;
}
function frac(n: Integral, d: Integral = 1n) {
  n = BigInt(n);
  d = BigInt(d);
  ensure(d !== 0n);
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
const zero = frac(0),
  one = frac(1);
function read(x: string) {
  const t = norm(x);
  ensure(t.length <= 55);
  if (/^[+-]?\d+\/[+-]?\d+$/.test(t)) {
    const [n, d] = t.split('/');
    return frac(n, d);
  }
  ensure(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t));
  if (!t.includes('.')) return frac(t);
  const [a, b] = t.split('.');
  return frac(a + b, 10n ** BigInt(b.length));
}
function show(x: Rat) {
  return x.d === 1n ? String(x.n) : x.n + '/' + x.d;
}
function plus(x: Rat, y: Rat) {
  return frac(x.n * y.d + x.d * y.n, x.d * y.d);
}
function neg(x: Rat) {
  return frac(-x.n, x.d);
}
function minus(x: Rat, y: Rat) {
  return plus(x, neg(y));
}
function mul(x: Rat, y: Rat) {
  return frac(x.n * y.n, x.d * y.d);
}
function div(x: Rat, y: Rat) {
  return frac(x.n * y.d, x.d * y.n);
}
function eq(x: Rat, y: Rat) {
  return x.n === y.n && x.d === y.d;
}
function cmp(x: Rat, y: Rat) {
  const n = x.n * y.d - x.d * y.n;
  return n < 0n ? -1 : n > 0n ? 1 : 0;
}
function sum(a: Rat[]) {
  return a.reduce(plus, zero);
}
function dot(a: Poly, b: Poly) {
  return sum(a.map((x, i) => mul(x, b[i])));
}
function vec(a: number[]) {
  return a.map((x) => frac(x));
}
function pad(a: Poly, n: number) {
  return Array.from({ length: n }, (_, i) => a[i] || zero);
}
function combine(a: Poly, b: Poly) {
  return pad(a, Math.max(a.length, b.length)).map((x, i) => plus(x, b[i] || zero));
}
function scale(a: Poly, x: Rat) {
  return a.map((y) => mul(x, y));
}
function subpoly(a: Poly, b: Poly) {
  return combine(a, b.map(neg));
}
function product(a: Poly, b: Poly) {
  const c = Array<Rat>(a.length + b.length - 1).fill(zero);
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b.length; j++) c[i + j] = plus(c[i + j], mul(a[i], b[j]));
  return c;
}
function factored(roots: Rat[]) {
  return roots.reduce((p, r) => product(p, [neg(r), one]), [one]);
}
function value(a: Poly, t: Rat) {
  return a.reduceRight((v, c) => plus(mul(v, t), c), zero);
}
// Monic Gegenbauer coefficients, in increasing degree. Arithmetic stays exact.
function zonal(a: Poly, d: number) {
  const alpha = d / 2 - 1,
    P = [[one], [zero, one]],
    c = Array<Rat>(a.length).fill(zero);
  for (let k = 1; k < a.length - 1; k++) {
    const z = frac(k * (k + 2 * alpha - 1), 4 * (k + alpha) * (k + alpha - 1));
    P.push(subpoly([zero, ...P[k]], scale(P[k - 1], z)));
  }
  for (let k = a.length - 1; k >= 0; k--) {
    c[k] = a[k];
    a = subpoly(a, scale(P[k], c[k]));
  }
  return c;
}
function quadratic(v: Rat[]) {
  const [x, y, z] = v;
  return z
    ? [mul(x, x), mul(y, y), mul(z, z), mul(x, y), mul(x, z), mul(y, z)]
    : [mul(x, x), mul(y, y), mul(x, y)];
}
function squares(lines: string[][], sharp: boolean) {
  let goal = vec([5, 5, -8]);
  let vector: Rat[] = [];
  if (sharp) {
    const [a, k, ...extra] = lines.shift() || [];
    ensure(a === '下界' && k && !extra.length);
    const [b, ...v] = lines.pop() || [];
    ensure(b === '取等' && v.length === 3);
    vector = v.map(read);
    ensure(vector.some((x) => x.n !== 0n));
    goal = subpoly(vec([11, 19, 21, 9, -16, -7]), scale(vec([3, 6, 6, 3, 0, -3]), read(k)));
  }
  ensure(lines.length > 0);
  let acc = Array<Rat>(goal.length).fill(zero);
  for (const [cmd, w, ...v] of lines) {
    ensure(cmd === '平方' && v.length === (sharp ? 3 : 2));
    const s = read(w);
    ensure(s.n > 0n);
    const m = quadratic(v.map(read));
    acc = combine(
      acc,
      m.map((r, i) => mul(s, i >= (sharp ? 3 : 2) ? mul(frac(2), r) : r)),
    );
  }
  const i = goal.findIndex((x, j) => !eq(x, acc[j]));
  ensure(i < 0);
  if (sharp) ensure(dot(goal, quadratic(vector)).n === 0n);
}
// All real roots are submitted with multiplicities. One test per sign interval suffices.
function sphere(lines: string[][]) {
  const [cmd, ...rr] = lines[0] || [],
    [end, n, ...rest] = lines[1] || [];
  ensure(lines.length === 2 && cmd === '根' && end === '界' && n && !rest.length);
  ensure(rr.length >= 1 && rr.length <= 12);
  const roots = rr.map(read),
    f = factored(roots),
    l = frac(-1),
    r = frac(1, 2);
  const cuts = [l, ...roots.filter((x) => cmp(l, x) < 0 && cmp(x, r) < 0).sort(cmp), r];
  for (let i = 1; i < cuts.length; i++) {
    const t = div(plus(cuts[i - 1], cuts[i]), frac(2));
    ensure(value(f, t).n <= 0n);
  }
  const c = zonal(f, 8);
  ensure(c[0].n > 0n);
  const bad = c.findIndex((x) => x.n < 0n);
  ensure(bad < 0);
  const bound = div(value(f, one), c[0]);
  ensure(eq(read(n), bound));
  ensure(eq(bound, frac(240)));
}
let inequalities: { rows: Record<string, Poly>; basis: Poly[] } | undefined;
// The interpolation conditions reduce the last floor to a linear combination
// of H, R, (t²−t)R, (t⁴−t³)R, −t⁸. Columns correspond to 1, a, b, c, λ.
// Only the verifier and the post-submission solution use this reduction.
function dualRows() {
  if (inequalities) return inequalities;
  const R = factored('-1 -1/2 -1/2 -1/4 -1/4 0 0 1/4 1/4 1/2 1/2'.split(' ').map(read));
  const H = Array<Rat>(11).fill(zero);
  for (let i = 10; i >= 0; i--) H[i] = plus(R[i + 1], mul(frac(2), H[i + 1] || zero));
  const E = vec([0, 0, 0, 0, 0, 0, 0, 0, -1]);
  const basis = [H, R, product(R, vec([0, -1, 1])), product(R, vec([0, 0, 0, -1, 1])), E].map((x) =>
    pad(x, 16),
  );
  const Z = basis.map((x) => zonal(x, 24));
  const rows: Record<string, Poly> = { 端: [frac(1, 3), ...vec([-1, -2, -2, 0])] };
  for (let k = 1; k <= 15; k++) rows[k] = Z.map((p) => p[k]);
  inequalities = { rows, basis };
  return inequalities;
}
// Check the full candidate polynomial, then check the independent upper-bound
// certificate. Nonnegative weights must eliminate every free parameter.
function dual(lines: string[][]) {
  const [cmd, L, ...more] = lines[0] || [],
    [construct, ...v] = lines[1] || [],
    [sumRule, ...terms] = lines[2] || [];
  ensure(
    lines.length === 3 &&
      cmd === '极值' &&
      L &&
      !more.length &&
      construct === '多项式' &&
      v.length > 0 &&
      v.length <= 16 &&
      sumRule === '合并' &&
      terms.length,
  );
  const lambda = read(L),
    f = pad(v.map(read), 16),
    { rows, basis } = dualRows();
  const c = f[15],
    b = minus(f[13], mul(c, basis[3][13])),
    a = minus(minus(f[11], mul(b, basis[2][11])), mul(c, basis[3][11]));
  const trial = [one, a, b, c, lambda];
  const represented = basis.reduce((p, vec, i) => combine(p, scale(vec, trial[i])), []);
  ensure(represented.every((q, i) => eq(q, f[i])));
  ensure(b.n >= 0n && c.n >= 0n);
  ensure(dot(rows['端'], trial).n >= 0n);
  for (let k = 1; k <= 15; k++) {
    const coeff = dot(rows[k], trial);
    ensure(k === 12 || k === 14 ? coeff.n === 0n : coeff.n >= 0n);
  }
  let acc = vec([0, 0, 0, 0, 0]);
  for (const t of terms) {
    const pair = t.split('=');
    const row = rows[pair[0]];
    ensure(pair.length === 2 && /^([1-9]|1[0-5])$/.test(pair[0]) && row);
    const w = read(pair[1]);
    ensure(w.n >= 0n);
    acc = combine(acc, scale(row, w));
  }
  ensure(acc[1].n >= 0n);
  acc = combine(acc, scale(rows['端'], acc[1]));
  for (let i = 1; i <= 3; i++) ensure(acc[i].n === 0n);
  ensure(acc[4].n < 0n);
  ensure(eq(acc[0], mul(lambda, neg(acc[4]))));
}
function checkChoice(type: string, s: string) {
  if (type === 'bag' || type === 'split') {
    const ids = norm(s)
      .toUpperCase()
      .replace(/[\s,、+]/g, '');
    ensure(/^[A-F]+$/.test(ids) && new Set(ids).size === ids.length);
    const chosen = Array.from(ids).reduce((m, c) => m | (1 << (c.charCodeAt(0) - 65)), 0);
    function score(m: number) {
      const count = (a: number[]) => a.reduce((total, x, i) => total + ((m >> i) & 1) * x, 0);
      if (type === 'bag') return count([2, 3, 5, 6, 7, 9]) > 12 ? -1 : count([4, 7, 10, 13, 15, 19]);
      return count([1, 1, 1, 1, 1, 1]) !== 3
        ? -1
        : Math.min(count([9, 8, 7, 6, 4, 2]), 36 - count([8, 7, 2, 9, 6, 4]));
    }
    const actual = score(chosen);
    ensure(actual >= 0);
    ensure(actual === Math.max(...Array.from({ length: 64 }, (_, i) => score(i))));
    return;
  }
  const nums = tokens(s.replace(/(?:->|→|⇒|⟶)/g, ' ')).map((x) => {
    const n = read(x);
    ensure(n.d === 1n && n.n > 0n && n.n < 100000n);
    return Number(n.n);
  });
  if (type === 'counter') {
    const [n, d] = nums,
      p = n * n + n + 41;
    ensure(nums.length === 2 && n <= 100);
    ensure(d > 1 && d < p && p % d === 0);
  } else if (type === 'lights') {
    const start = [1, 0, 1, 0, 0, 1, 1];
    function flip(arr: number[]) {
      const x = start.slice();
      for (const i of arr) for (let j = i - 2; j <= i; j++) if (j >= 0 && j < x.length) x[j] ^= 1;
      return x.every((v) => !v);
    }
    ensure(nums.every((n) => n <= 7));
    ensure(flip(nums));
    for (let m = 0; m < 128; m++) {
      const alt = start.map((_, i) => i + 1).filter((i) => (m >> (i - 1)) & 1);
      ensure(alt.length >= nums.length || !flip(alt));
    }
  } else if (type === 'path') {
    const next = (n: number) => [n * 2, n - 1, n + 1].filter((x) => x > 0 && x <= 60);
    ensure(nums[0] === 1 && nums.at(-1) === 43);
    for (let i = 1; i < nums.length; i++) ensure(next(nums[i - 1]).includes(nums[i]));
    const todo = [1],
      dist = new Map([[1, 0]]);
    for (const u of todo)
      for (const v of next(u))
        if (!dist.has(v)) {
          dist.set(v, dist.get(u)! + 1);
          todo.push(v);
        }
    ensure(nums.length - 1 === dist.get(43));
  } else throw new InvalidAnswer();
}
export const proofTypes = ['sq2', 'sq3', 'sphere', 'dual'];
function verifyRaw(item: Question, s: string) {
  ensure(norm(s) !== '');
  const t = item.type;
  if (proofTypes.includes(t)) {
    const lines = norm(s)
      .split(/[\r\n;|]+/)
      .map((line) => tokens(line.replace(/\s*=\s*/g, '=')))
      .filter((r) => r.length);
    ensure(lines.length <= 28);
    if (t === 'sphere') sphere(lines);
    else if (t === 'dual') dual(lines);
    else squares(lines, t === 'sq3');
  } else if (['rat', 'tuple', 'set'].includes(t)) {
    let got = tokens(s).map(read);
    const wanted = tokens(item.key).map(read);
    if (t === 'set') {
      got = Array.from(new Set(got.map(show)))
        .map(read)
        .sort(cmp);
      wanted.sort(cmp);
    }
    ensure(got.length === wanted.length);
    ensure(got.every((x, i) => eq(x, wanted[i])));
  } else checkChoice(t, s);
}
export function passed(item: Question, s: string) {
  if (!s || s.length > 1200) return false;
  try {
    verifyRaw(item, s);
    return true;
  } catch (e) {
    if (e instanceof InvalidAnswer) return false;
    throw e;
  }
}

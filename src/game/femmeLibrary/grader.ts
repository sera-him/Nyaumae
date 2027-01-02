import type { Question } from './questions.ts';
import {
  InvalidAnswer,
  cmp,
  div,
  eq,
  ensure,
  expression,
  frac,
  minus,
  mul,
  neg,
  norm,
  one,
  plus,
  proofStatements,
  read,
  scalar,
  show,
  tokens,
  zero,
  type Expression,
  type Poly,
  type Rat,
} from './math.ts';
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
function vectorOf(line: string) {
  const values = line.replace(/^\(\s*x\s*,\s*y\s*,\s*z\s*\)\s*=\s*/, '').trim();
  ensure(!/[≥≤]/.test(values));
  const components = values
    .replace(/^\((.+)\)$/, '$1')
    .replace(/^\[(.+)\]$/, '$1')
    .split(',');
  ensure(components.length === 3);
  return components.map((v) => scalar(expression(v)));
}
function squares(statements: string[], sharp: boolean, m = 2) {
  let witness: Expression | undefined;
  let vector: Rat[] | undefined;
  let minimum: Rat | undefined;
  const coordinates = new Map<string, Rat>();
  for (const line of statements) {
    if (line.includes(',')) {
      ensure(sharp && !vector);
      vector = vectorOf(line);
      continue;
    }
    const coord = /^([xyz])\s*=\s*(.*)$/.exec(line);
    if (coord) {
      ensure(sharp && !coordinates.has(coord[1]) && !/[≥≤]/.test(line));
      coordinates.set(coord[1], scalar(expression(coord[2])));
      continue;
    }
    const e = expression(line.replace(/^(?:q|min|m)\s*=\s*/, ''));
    if (e.terms.size === 1 && e.terms.has('')) {
      ensure(sharp && !minimum && !/[≥≤]/.test(line));
      minimum = scalar(e);
    } else {
      ensure(!witness && e.sign === 1);
      witness = e;
    }
  }
  ensure(witness);
  let goal = vec([m * m + 1, m * m + 1, -4 * m]);
  if (sharp) {
    if (coordinates.size) {
      ensure(!vector && coordinates.size === 3);
      vector = ['x', 'y', 'z'].map((name) => coordinates.get(name)!);
    }
    ensure(minimum && vector && vector.some((r) => r.n !== 0n));
    goal = subpoly(vec([11, 19, 21, 9, -16, -7]), scale(vec([3, 6, 6, 3, 0, -3]), minimum));
    ensure(dot(goal, quadratic(vector)).n === 0n);
  }
  const keys = sharp ? ['xx', 'yy', 'zz', 'xy', 'xz', 'yz'] : ['xx', 'yy', 'xy'];
  ensure([...witness.terms.keys()].every((k) => keys.includes(k)));
  ensure(goal.every((r, i) => eq(r, witness.terms.get(keys[i]) ?? zero)));
}
function univariate(e: Expression, maxDegree: number) {
  ensure([...e.terms.keys()].every((k) => /^t*$/.test(k) && k.length <= maxDegree));
  const degree = Math.max(0, ...[...e.terms.keys()].map((k) => k.length));
  ensure(degree > 0);
  return Array.from({ length: degree + 1 }, (_, i) => e.terms.get('t'.repeat(i)) ?? zero);
}
function trim(p: Poly) {
  while (p.length && p.at(-1)!.n === 0n) p.pop();
  return p;
}
function removeRoot(p: Poly, root: Rat) {
  const quotient = p.slice(1);
  for (let i = quotient.length - 2; i >= 0; i--) quotient[i] = plus(quotient[i], mul(root, quotient[i + 1]));
  return quotient;
}
// Sturm's theorem counts distinct roots. Repeating it on each final gcd
// and alternating the counts counts exactly the roots of odd multiplicity.
// This works for expanded inputs as well as factored polynomials.
function nonpositive(p: Poly, left: Rat, right: Rat) {
  while (p.length > 1 && !value(p, left).n) p = removeRoot(p, left);
  while (p.length > 1 && !value(p, right).n) p = removeRoot(p, right).map(neg);
  ensure(value(p, left).n < 0n && value(p, right).n < 0n);
  let odd = 0,
    sign = 1;
  while (p.length > 1) {
    const seq = [p, p.slice(1).map((r, i) => mul(r, frac(i + 1)))];
    while (seq.at(-1)!.length > 1) {
      const divisor = seq.at(-1)!;
      const rem = seq.at(-2)!.slice();
      while (rem.length >= divisor.length) {
        const shift = rem.length - divisor.length;
        const factor = div(rem.at(-1)!, divisor.at(-1)!);
        divisor.forEach((r, i) => {
          rem[i + shift] = minus(rem[i + shift], mul(r, factor));
        });
        trim(rem);
      }
      if (!rem.length) break;
      const lead = rem.at(-1)!;
      seq.push(scale(rem, div(one, lead.n > 0n ? neg(lead) : lead)));
    }
    function variations(x: Rat) {
      const signs = seq.map((q) => cmp(value(q, x), zero)).filter(Boolean);
      return signs.filter((v, i) => i && v !== signs[i - 1]).length;
    }
    odd += sign * (variations(left) - variations(right));
    sign = -sign;
    p = seq.at(-1)!;
  }
  ensure(!odd);
}
function sphere(statements: string[]) {
  let f: Poly | undefined;
  let n: Rat | undefined;
  for (const line of statements) {
    const bound = /^[Nn]\s*[=≤]\s*(.+)$/.exec(line) ?? /^(.+?)\s*[=≥]\s*[Nn]$/.exec(line);
    if (bound || !/[a-zA-Z]/.test(line)) {
      const number = bound?.[1] ?? line;
      ensure(!n && !/[≥≤]/.test(number));
      n = scalar(expression(number));
      continue;
    }
    // No indeterminate is prescribed in the question. A single letter may
    // be renamed freely, but a mixture of distinct indeterminates may not.
    const declaration = /^[a-zA-Z]\s*\(\s*([a-zA-Z])\s*\)\s*=\s*/.exec(line);
    const body = line.slice(declaration?.[0].length ?? 0);
    const variable = declaration?.[1] ?? /[a-zA-Z]/.exec(body)?.[0];
    ensure(variable && !f && !/[≥≤]/.test(body));
    ensure(!/[a-zA-Z]/.test(body.replaceAll(variable, '')));
    f = univariate(expression(body.replaceAll(variable, 't')), 12);
  }
  ensure(f);
  const c = zonal(f, 8);
  ensure(c[0].n > 0n && c.every((v) => v.n >= 0n));
  const bound = div(value(f, one), c[0]);
  ensure(eq(bound, frac(240)) && (!n || eq(n, bound)));
  nonpositive(f, frac(-1), frac(1, 2));
}
let inequalities: { pole: number; rows: Record<string, Poly>; basis: Poly[] } | undefined;
// The interpolation conditions reduce the last floor to a linear combination
// of H, R, (t²−t)R, (t⁴−t³)R, −t⁸. Columns correspond to 1, a, b, c, λ.
// Only the verifier and the post-submission solution use this reduction.
function dualRows(pole: number) {
  if (inequalities?.pole === pole) return inequalities;
  const R = factored('-1 -1/2 -1/2 -1/4 -1/4 0 0 1/4 1/4 1/2 1/2'.split(' ').map(read));
  const H = Array<Rat>(11).fill(zero);
  for (let i = 10; i >= 0; i--) H[i] = plus(R[i + 1], mul(frac(pole), H[i + 1] || zero));
  const E = vec([0, 0, 0, 0, 0, 0, 0, 0, -1]);
  const basis = [H, R, product(R, vec([0, -1, 1])), product(R, vec([0, 0, 0, -1, 1])), E].map((x) =>
    pad(x, 16),
  );
  const Z = basis.map((x) => zonal(x, 24));
  const rows: Record<string, Poly> = { 端: [frac(1, pole + 1), ...vec([-1, -2, -2, 0])] };
  for (let k = 1; k <= 15; k++) rows[k] = Z.map((p) => p[k]);
  inequalities = { pole, rows, basis };
  return inequalities;
}
// Check the full candidate polynomial, then check the independent upper-bound
// certificate. Nonnegative weights must eliminate every free parameter.
function dual(statements: string[], pole = 2) {
  let lambda: Rat | undefined;
  let f: Poly | undefined;
  let terms: Map<string, Rat> | undefined;
  for (const line of statements) {
    const e = expression(line.replace(/^(?:λ|lambda|f\s*\(\s*t\s*\))\s*=\s*/, ''));
    if ([...e.terms.keys()].some((k) => /^[A-O]$/.test(k))) {
      ensure(!terms && !/^(?:λ|lambda|f)/.test(line));
      terms = e.terms;
    } else if ([...e.terms.keys()].some((k) => k.includes('t'))) {
      ensure(!f && !/[≥≤]/.test(line) && !/^(?:λ|lambda)/.test(line));
      f = pad(univariate(e, 15), 16);
    } else {
      ensure(!lambda && !/[≥≤]/.test(line) && !/^f/.test(line));
      lambda = scalar(e);
    }
  }
  ensure(lambda && f && terms);
  const { rows, basis } = dualRows(pole);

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
  for (const [key, w] of terms) {
    ensure(/^[A-O]$/.test(key) && w.n >= 0n);
    acc = combine(acc, scale(rows[key.charCodeAt(0) - 64], w));
  }
  ensure(acc[1].n >= 0n);
  acc = combine(acc, scale(rows['端'], acc[1]));
  for (let i = 1; i <= 3; i++) ensure(acc[i].n === 0n);
  ensure(acc[4].n < 0n);
  ensure(eq(acc[0], mul(lambda, neg(acc[4]))));
}
// Search over G entry by entry: the nearest allowed multiple minimizes
// the squared residual. Work with BZ so the budget and determinant stay integral.
function matrix(text: string, base?: number) {
  ensure(base === 2 || base === 4);
  const B = BigInt(base),
    step = B ** 4n;
  const entries = tokens(text);
  ensure(entries.length === 16);
  let error = 0n;
  const scaled = entries.map((token, i) => {
    const { n, d } = read(token);
    ensure((n * B) % d === 0n);
    const z = (n * B) / d;
    const residue = ((((i % 5 === 0 ? B : 0n) - z) % step) + step) % step;
    const distance = residue < step - residue ? residue : step - residue;
    error += distance * distance;
    return z;
  });
  ensure(error <= 3n);
  function determinant(columns: number[]): bigint {
    if (columns.length === 0) return 1n;
    const row = 4 - columns.length;
    return columns.reduce((sum, column, j) => {
      const minor = determinant(columns.filter((k) => k !== column));
      return sum + (j % 2 ? -minor : minor) * scaled[row * 4 + column];
    }, 0n);
  }
  ensure(determinant([0, 1, 2, 3]) === 0n);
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
    const lines = proofStatements(s);
    if (t === 'sphere') sphere(lines);
    else if (t === 'dual') dual(lines, item.parameter);
    else squares(lines, t === 'sq3', item.parameter);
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
  } else if (t === 'matrix') matrix(s, item.parameter);
  else checkChoice(t, s);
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

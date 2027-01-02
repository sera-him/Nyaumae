export type Rat = { n: bigint; d: bigint };
export type Poly = Rat[];
export type Integral = string | bigint | number;
export class InvalidAnswer extends Error {}
export function ensure(ok: unknown): asserts ok {
  if (!ok) throw new InvalidAnswer();
}
export function norm(s: string) {
  return s
    .normalize('NFKC')
    .replace(/[−–—﹣]/g, '-')
    .replace(/[⁄∕]/g, '/')
    .trim();
}
export function tokens(s: string) {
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
export function frac(n: Integral, d: Integral = 1n) {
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
export const zero = frac(0),
  one = frac(1);
export function read(x: string) {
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
export function show(x: Rat) {
  return x.d === 1n ? String(x.n) : x.n + '/' + x.d;
}
export function plus(x: Rat, y: Rat) {
  return frac(x.n * y.d + x.d * y.n, x.d * y.d);
}
export function neg(x: Rat) {
  return frac(-x.n, x.d);
}
export function minus(x: Rat, y: Rat) {
  return plus(x, neg(y));
}
export function mul(x: Rat, y: Rat) {
  return frac(x.n * y.n, x.d * y.d);
}
export function div(x: Rat, y: Rat) {
  return frac(x.n * y.d, x.d * y.n);
}
export function eq(x: Rat, y: Rat) {
  return x.n === y.n && x.d === y.d;
}
export function cmp(x: Rat, y: Rat) {
  const n = x.n * y.d - x.d * y.n;
  return n < 0n ? -1 : n > 0n ? 1 : 0;
}

// A tiny expression language, with no executable code or rule selection.
// A monomial is the sorted string of its variables. Upper-case letters
// represent indexed scalars. Track the sign justified by the written
// expression *before* expansion, separately from its exact coefficients.
type Terms = Map<string, Rat>;
export type Expression = { terms: Terms; sign: number };
function make(terms: Terms, sign = 0): Expression {
  if (!terms.size) return { terms, sign: 1 };
  if (terms.size === 1 && terms.has('')) sign = cmp(terms.get('')!, zero);
  return { terms, sign };
}
function insert(terms: Terms, key: string, r: Rat) {
  ensure(key.length <= 16 && terms.size < 100);
  const v = plus(terms.get(key) ?? zero, r);
  ensure(v.n.toString().length <= 128 && v.d.toString().length <= 128);
  if (v.n === 0n) terms.delete(key);
  else terms.set(key, v);
}
function constant(r: Rat) {
  return make(r.n === 0n ? new Map() : new Map([['', r]]));
}
export function scalar(e: Expression) {
  ensure(!e.terms.size || (e.terms.size === 1 && e.terms.has('')));
  return e.terms.get('') ?? zero;
}
function add(a: Expression, b: Expression) {
  const terms = new Map(a.terms);
  for (const [k, v] of b.terms) insert(terms, k, v);
  return make(terms, a.sign === b.sign ? a.sign : 0);
}
function equal(a: Expression, b: Expression) {
  return a.terms.size === b.terms.size && [...a.terms].every(([k, v]) => eq(b.terms.get(k) ?? zero, v));
}
function multiply(a: Expression, b: Expression) {
  ensure(a.terms.size * b.terms.size <= 512);
  const terms: Terms = new Map();
  for (const [x, r] of a.terms)
    for (const [y, s] of b.terms) insert(terms, (x + y).split('').sort().join(''), mul(r, s));
  return make(terms, equal(a, b) ? 1 : a.sign * b.sign);
}
function negative(a: Expression) {
  return multiply(constant(neg(one)), a);
}
export function proofStatements(input: string) {
  // Mark super/subscripts before Unicode normalization turns them into ordinary digits.
  const marked = input
    .replace(/a([₀₁₂₃₄₅₆₇₈₉]+)/gu, 'a[$1]')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu, (s) => '^' + s.normalize('NFKC'));
  const text = norm(marked)
    .replace(/a\s*_\s*(?:\{\s*(\d+)\s*\}|(\d+))/g, 'a[$1$2]')
    .replace(/a\s*\[\s*(\d+)\s*\]/g, 'a[$1]')
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/>=/g, '≥')
    .replace(/<=/g, '≤');
  const statements = text
    .split(/[\r\n;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  ensure(statements.length > 0 && statements.length <= 28);
  return statements;
}
function parse(text: string): Expression {
  const parts = text.match(/a\[\d+\]|\d+(?:\.\d*)?|\.\d+|[^\s]/g) ?? [];
  let at = 0;
  function accept(t: string) {
    if (parts[at] !== t) return false;
    at++;
    return true;
  }
  function atom(depth: number): Expression {
    ensure(depth < 32);
    if (accept('(')) {
      const interior = sumExpr(depth + 1);
      ensure(accept(')'));
      return interior;
    }
    const token = parts[at++];
    ensure(token);
    if (/^[xyzt]$/.test(token)) return make(new Map([[token, one]]));
    const index = /^a\[([1-9]|1[0-5])\]$/.exec(token);
    if (index) return make(new Map([[String.fromCharCode(64 + Number(index[1])), one]]));
    return constant(read(token));
  }
  function factor(depth: number) {
    const minus = accept('-');
    if (!minus) accept('+');
    const base = atom(depth);
    let result = base;
    if (accept('^')) {
      const token = parts[at++];
      ensure(/^(?:[0-9]|1[0-6])$/.test(token));
      const exponent = Number(token);
      ensure(exponent > 0 || base.terms.size > 0);
      result = constant(one);
      for (let i = 0; i < exponent; i++) result = multiply(result, base);
      if (exponent % 2 === 0) result.sign = 1;
    }
    return minus ? negative(result) : result;
  }
  function term(depth: number) {
    let result = factor(depth);
    while (at < parts.length) {
      if (accept('/')) result = multiply(result, constant(div(one, scalar(factor(depth)))));
      else if (accept('*') || /^(?:[xyzt(]|a\[)/.test(parts[at])) result = multiply(result, factor(depth));
      else break;
    }
    return result;
  }
  function sumExpr(depth: number) {
    let result = term(depth);
    while (at < parts.length && (parts[at] === '+' || parts[at] === '-')) {
      const subtract = parts[at++] === '-';
      const next = term(depth);
      result = add(result, subtract ? negative(next) : next);
    }
    return result;
  }
  const result = sumExpr(0);
  ensure(at === parts.length);
  return result;
}
// Check every equality before using it as a witness. A bare restatement
// of the desired inequality supplies no independent sign justification.
export function expression(line: string) {
  const parts = line.split(/([≥≤])/);
  ensure(parts.length === 1 || parts.length === 3);
  function chain(source: string) {
    const values = source.split('=').map(parse);
    const first = values[0];
    ensure(values.every((v) => equal(v, first)));
    return values.find((v) => v.sign !== 0) ?? first;
  }
  const left = chain(parts[0]);
  if (parts.length === 1) return left;
  const right = chain(parts[2]);
  return parts[1] === '≥' ? add(left, negative(right)) : add(right, negative(left));
}

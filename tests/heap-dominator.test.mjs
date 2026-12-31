import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHeapSnapshot, computeDominatorsAndRetained, retainerPathToRoot } from '../scripts/lib/heap-dominator.mjs';

function makeV8Snapshot(nodeSpecs, edgeSpecs, rootIndex = 0) {
  const strings = [];
  const strId = (s) => { strings.push(s); return strings.length - 1; };
  const nodeTypes = ['synthetic', 'object', 'array', 'hidden', 'closure', 'native'];
  const edgeTypes = ['element', 'property', 'internal', 'context', 'weak'];
  const orderedEdges = edgeSpecs.slice().sort((a, b) => a.from - b.from);
  const nodes = [];
  nodeSpecs.forEach((n, idx) => {
    nodes.push(nodeTypes.indexOf(n.type ?? 'object'), strId(n.name ?? 'Object'), n.id ?? idx * 2 + 1, n.size ?? 100, orderedEdges.filter((e) => e.from === idx).length, 0);
  });
  const edges = [];
  for (const e of orderedEdges) {
    const et = e.type ?? 'property';
    edges.push(edgeTypes.indexOf(et), et === 'element' ? (e.label ?? 0) : strId(String(e.label ?? 'x')), e.to * 6);
  }
  return {
    snapshot: {
      meta: {
        node_fields: ['type', 'name', 'id', 'self_size', 'edge_count', 'trace_node_id'],
        node_types: [nodeTypes, 'string', 'number', 'number', 'number', 'number'],
        edge_fields: ['type', 'name_or_index', 'to_node'],
        edge_types: [edgeTypes, 'string_or_number', 'node'],
      },
      root_node_index: rootIndex,
    },
    nodes,
    edges,
    strings,
  };
}

function bruteDom(graph, root) {
  const N = graph.nodeCount;
  const reach = new Set([root]);
  const q = [root];
  for (let i = 0; i < q.length; i += 1) for (const v of graph.outAdj[q[i]]) if (!reach.has(v)) { reach.add(v); q.push(v); }
  const dom = Array.from({ length: N }, (_, i) => (reach.has(i) ? (i === root ? new Set([root]) : new Set(reach)) : new Set()));
  let changed = true;
  while (changed) {
    changed = false;
    for (const n of reach) {
      if (n === root) continue;
      const reachablePreds = graph.predAdj[n].filter((p) => reach.has(p));
      let nd = new Set([n]);
      if (reachablePreds.length) {
        let inter = new Set(dom[reachablePreds[0]]);
        for (const p of reachablePreds.slice(1)) inter = new Set([...inter].filter((x) => dom[p].has(x)));
        nd = new Set([...inter, n]);
      }
      const key = (s) => [...s].sort((a, b) => a - b).join(',');
      if (key(nd) !== key(dom[n])) { dom[n] = nd; changed = true; }
    }
  }
  return dom;
}

test('CHK dominator tree matches brute-force dominator sets on 300 random directed graphs', () => {
  for (let seed = 1; seed <= 300; seed += 1) {
    let s = seed * 1103515245 + 12345;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const N = 3 + Math.floor(rnd() * 14);
    const nodeSpecs = Array.from({ length: N }, (_, i) => ({ type: i === 0 ? 'synthetic' : 'object', name: 'n' + i, size: 10 * (i + 1) }));
    const edgeSpecs = [];
    for (let u = 0; u < N; u += 1) for (let v = 0; v < N; v += 1) if (u !== v && rnd() < 0.16) edgeSpecs.push({ from: u, to: v, label: 'p' });
    const parsed = parseHeapSnapshot(makeV8Snapshot(nodeSpecs, edgeSpecs));
    const r = computeDominatorsAndRetained(parsed);
    const bd = bruteDom(parsed, 0);
    assert.equal(r.reachableCount, bd.filter((s) => s.size > 0).length);
    for (let n = 0; n < N; n += 1) {
      if (!bd[n].size) continue;
      const domSet = new Set();
      let cur = n;
      while (cur !== -1 && cur !== 0) { domSet.add(cur); cur = r.idom[cur]; }
      domSet.add(0);
      const expected = [...bd[n]].sort((a, b) => a - b);
      assert.deepEqual([...domSet].sort((a, b) => a - b), expected, `graph seed ${seed} node ${n}`);
    }
  }
});

test('retained size excludes shared children and weak references', () => {
  // root(1000) -> A(100), B(50); A->C(200); B->C (shared, so C belongs to root's retained directly); root-weak->W(400)
  const nodeSpecs = [
    { type: 'synthetic', name: 'root', size: 1000 },
    { type: 'object', name: 'A', size: 100 },
    { type: 'object', name: 'B', size: 50 },
    { type: 'object', name: 'C', size: 200 },
    { type: 'object', name: 'W', size: 400 },
    { type: 'object', name: 'OnlyA', size: 70 },
  ];
  const edgeSpecs = [
    { from: 0, to: 1, label: 'a' }, { from: 0, to: 2, label: 'b' }, { from: 0, to: 4, type: 'weak', label: 'w' },
    { from: 1, to: 3, label: 'c' }, { from: 2, to: 3, label: 'c' },
    { from: 1, to: 5, label: 'onlyA' },
  ];
  const parsed = parseHeapSnapshot(makeV8Snapshot(nodeSpecs, edgeSpecs));
  const r = computeDominatorsAndRetained(parsed);
  const iA = parsed.names.indexOf('A'), iB = parsed.names.indexOf('B'), iC = parsed.names.indexOf('C'), iW = parsed.names.indexOf('W'), iO = parsed.names.indexOf('OnlyA');
  assert.equal(r.retainedSize[iA], 170, 'A retains its 100 + OnlyA 70, not shared C');
  assert.equal(r.retainedSize[iB], 50);
  assert.equal(r.retainedSize[iC], 200);
  assert.equal(r.retainedSize[iO], 70);
  assert.equal(r.retainedCount[parsed.names.indexOf('root')], 5, 'weak W is not reachable from root via strong edges');
  assert.equal(r.retainedSize[iW] > 0 && r.idom[iW], -1);
  assert.equal(r.retainedSize[0], 1000 + 170 + 50 + 200, 'root retains everything reachable (1420)');
  const pRootToOnly = retainerPathToRoot(parsed, iO).map((s) => s.name);
  assert.deepEqual(pRootToOnly, ['root', 'A', 'OnlyA']);
  const pRootToC = retainerPathToRoot(parsed, iC).map((s) => s.name);
  assert.ok(pRootToC.length === 3 && pRootToC[0] === 'root' && pRootToC[2] === 'C', JSON.stringify(pRootToC));
});

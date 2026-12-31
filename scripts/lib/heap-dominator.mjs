// V8 .heapsnapshot graph parser and exact dominator-tree retained-size computation.
// Weak edges are excluded from GC retention. Uses Cooper-Harvey-Kennedy iterative dominators.

export function parseHeapSnapshot(input) {
  const data = typeof input === 'string' ? JSON.parse(input) : input;
  const meta = data.snapshot.meta;
  const nodeFields = meta.node_fields;
  const nodeStride = nodeFields.length;
  const edgeFields = meta.edge_fields;
  const edgeStride = edgeFields.length;
  const strings = data.strings;
  const nodesArr = data.nodes;
  const edgesArr = data.edges;

  const nameIdx = nodeFields.indexOf('name');
  const sizeIdx = nodeFields.indexOf('self_size');
  const typeIdx = nodeFields.indexOf('type');
  const idIdx = nodeFields.indexOf('id');
  const ecIdx = nodeFields.indexOf('edge_count');
  if (ecIdx < 0) throw new Error('snapshot meta lacks edge_count field');

  const eTypeIdx = edgeFields.indexOf('type');
  const eNameIdx = edgeFields.indexOf('name_or_index');
  const eToIdx = edgeFields.indexOf('to_node');
  const nodeTypes = meta.node_types[typeIdx];
  const edgeTypes = meta.edge_types[eTypeIdx];

  const nodeCount = nodesArr.length / nodeStride;
  const names = new Array(nodeCount);
  const types = new Array(nodeCount);
  const selfSize = new Float64Array(nodeCount);
  const nodeIds = new Float64Array(nodeCount);
  for (let i = 0, n = 0; i < nodesArr.length; i += nodeStride, n += 1) {
    names[n] = strings[nodesArr[i + nameIdx]];
    types[n] = nodeTypes[nodesArr[i + typeIdx]];
    selfSize[n] = nodesArr[i + sizeIdx] || 0;
    nodeIds[n] = nodesArr[i + idIdx];
  }

  const outAdj = Array.from({ length: nodeCount }, () => []);
  const outLabel = Array.from({ length: nodeCount }, () => []);
  const predAdj = Array.from({ length: nodeCount }, () => []);

  let ep = 0;
  for (let n = 0; n < nodeCount; n += 1) {
    const count = nodesArr[n * nodeStride + ecIdx];
    for (let k = 0; k < count; k += 1, ep += edgeStride) {
      const eType = edgeTypes[edgesArr[ep + eTypeIdx]];
      const rawName = edgesArr[ep + eNameIdx];
      const to = edgesArr[ep + eToIdx] / nodeStride;
      if (to < 0 || to >= nodeCount) throw new Error(`edge target out of range ${to} at node ${n}`);
      if (eType === 'weak') continue;
      const label = eType === 'element' ? `[${rawName}]` : strings[rawName];
      outAdj[n].push(to);
      outLabel[n].push(label ?? eType);
      predAdj[to].push(n);
    }
  }
  if (ep !== edgesArr.length) throw new Error(`edge cursor mismatch: consumed ${ep}, total ${edgesArr.length}`);

  // True V8 GC root is synthetic node with id === 1 (points to "(GC roots)" category node).
  const namedRoot = names.findIndex((nm, i) => types[i] === 'synthetic' && (nm === '(GC roots)' || nm === 'GC roots'));
  let rootIndex = 0;
  for (let i = 0; i < nodeCount; i += 1) {
    if (types[i] === 'synthetic' && nodeIds[i] === 1) { rootIndex = i; break; }
  }
  if (!(types[rootIndex] === 'synthetic' && nodeIds[rootIndex] === 1) && namedRoot >= 0) rootIndex = namedRoot;
  return { nodeCount, names, types, selfSize, nodeIds, outAdj, outLabel, predAdj, rootIndex };
}

export function computeDominatorsAndRetained(graph, rootIndex = graph.rootIndex) {
  const { nodeCount, outAdj, predAdj, selfSize } = graph;
  // Iterative DFS over strong outgoing edges, collecting reverse postorder and 1-based postorder numbers.
  const visited = new Uint8Array(nodeCount);
  const poNum = new Int32Array(nodeCount).fill(-1);
  const postorder = [];
  visited[rootIndex] = 1;
  const stackNode = [rootIndex];
  const stackIdx = [0];
  while (stackNode.length) {
    const top = stackNode.length - 1;
    const n = stackNode[top];
    const edges = outAdj[n];
    let i = stackIdx[top];
    while (i < edges.length && visited[edges[i]]) i += 1;
    if (i < edges.length) {
      stackIdx[top] = i + 1;
      const next = edges[i];
      visited[next] = 1;
      stackNode.push(next);
      stackIdx.push(0);
    } else {
      stackNode.pop();
      stackIdx.pop();
      poNum[n] = postorder.length + 1;
      postorder.push(n);
    }
  }
  const rpo = postorder.slice().reverse();
  const rpoPos = new Int32Array(nodeCount).fill(-1);
  for (let i = 0; i < rpo.length; i += 1) rpoPos[rpo[i]] = i;
  const idom = new Int32Array(nodeCount).fill(-1);
  idom[rootIndex] = rootIndex;

  function intersect(a, b) {
    while (a !== b) {
      while (rpoPos[b] > rpoPos[a]) b = idom[b];
      while (rpoPos[a] > rpoPos[b]) a = idom[a];
    }
    return a;
  }

  let changed = true;
  let passes = 0;
  while (changed) {
    changed = false;
    passes += 1;
    if (passes > 500) throw new Error('dominator convergence exceeded 500 passes');
    for (const n of rpo) {
      if (n === rootIndex) continue;
      const preds = predAdj[n];
      let newIdom = -1;
      for (const p of preds) {
        if (idom[p] !== -1) {
          newIdom = p;
          break;
        }
      }
      if (newIdom === -1) continue;
      for (let k = 0; k < preds.length; k += 1) {
        const p = preds[k];
        if (idom[p] !== -1) newIdom = intersect(newIdom, p);
      }
      if (idom[n] !== newIdom) {
        idom[n] = newIdom;
        changed = true;
      }
    }
  }

  const children = Array.from({ length: nodeCount }, () => []);
  for (const n of rpo) {
    if (n !== rootIndex && idom[n] >= 0) children[idom[n]].push(n);
  }
  const retainedSize = new Float64Array(selfSize);
  const retainedCount = new Float64Array(nodeCount).fill(1);
  for (let i = rpo.length - 1; i >= 0; i -= 1) {
    const n = rpo[i];
    if (n === rootIndex) continue;
    const p = idom[n];
    retainedSize[p] += retainedSize[n];
    retainedCount[p] += retainedCount[n];
  }

  return { reachableCount: rpo.length, rpo, postorder, idom, children, retainedSize, retainedCount };
}

export function retainerPathToRoot(graph, target, rootIndex = graph.rootIndex) {
  const { predAdj, names } = graph;
  const prev = new Int32Array(graph.nodeCount).fill(-1);
  const seen = new Uint8Array(graph.nodeCount);
  seen[target] = 1;
  const queue = [target];
  for (let head = 0; head < queue.length; head += 1) {
    const n = queue[head];
    if (n === rootIndex) break;
    for (const p of predAdj[n]) {
      if (!seen[p]) {
        seen[p] = 1;
        prev[p] = n; // prev[p] holds next node on path from p toward target
        queue.push(p);
      }
    }
  }
  if (!seen[rootIndex]) return [{ index: target, name: names[target] }];
  const steps = [];
  let c = rootIndex;
  while (c !== -1 && steps.length <= graph.nodeCount) {
    steps.push({ index: c, name: names[c] });
    if (c === target) break;
    c = prev[c];
  }
  return steps;
}

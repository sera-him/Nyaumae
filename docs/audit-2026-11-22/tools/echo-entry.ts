import {
  createBoardStore, broadcast, analyzeBoard, applyAiTerrain,
  type Board,
} from '@/game/recursiveEcho/engine';

function popcount(v: number) { let n = 0; while (v) { n += v & 1; v >>>= 1; } return n; }
const actionPlayer = (i: number) => (popcount(i) % 2 === 0 ? 'blue' : 'orange');

// 1. 序列对半
console.log('== 1. Thue-Morse 序列对半 ==');
for (const turns of [8, 16, 32, 64]) {
  let b = 0, o = 0;
  for (let i = 0; i < turns; i++) {
    if (actionPlayer(i) === 'blue') b++;
    else o++;
  }
  console.log(`turns=${turns} blue=${b} orange=${o} ${b === o ? 'OK' : 'FAIL'}`);
}

const store = createBoardStore();
let root = store.empty;

// 2. 新子盘创建时机：同一行动内不回灌新子盘
console.log('\n== 2. 新子盘不同步回灌 ==');
root = broadcast(root, 0, 'blue', store);            // #1 blue @0
root = broadcast(root, 0, 'orange', store);          // #2 orange 入侵 root[0]
const cell0 = root.cells[0];
if (cell0.kind !== 'board') throw new Error('root[0] 应为子盘');
const childAfterInvade = cell0.board;
console.log('入侵后子盘 coord0 =', childAfterInvade.cells[0].kind, '(应为 empty)');
root = broadcast(root, 0, 'blue', store);             // #3 blue 递回
const child2 = (root.cells[0] as { kind: 'board'; board: Board }).board;
console.log('第三次行动后子盘 coord0 =', child2.cells[0].kind, child2.cells[0].kind === 'token' ? (child2.cells[0] as { color: string }).color : '', '(应为 blue token)');

// 3. 构造多层树，验证广播落到所有已存在子盘同坐标
console.log('\n== 3. 广播覆盖所有已存在子盘 ==');
const s2 = createBoardStore();
let r = s2.empty;
r = broadcast(r, 4, 'blue', s2);   // root[4] blue
r = broadcast(r, 4, 'orange', s2); // 入侵 → child 盘
r = broadcast(r, 4, 'blue', s2);   // 递回 child[4] blue
// 再造第二个子盘：coord 0
r = broadcast(r, 0, 'orange', s2);
r = broadcast(r, 0, 'blue', s2);   // 入侵 coord0
const stats = analyzeBoard(r);
console.log('盘数:', stats.boardCount.toString(), 'votes:', JSON.stringify({ b: stats.votes.blue.toString(), o: stats.votes.orange.toString(), a: stats.votes.ai.toString() }), 'controller:', stats.controller);

// 4. ownedChild / invadedChild 控制权
console.log('\n== 4. 子盘模板控制权 ==');
const owned = s2.ownedChild('blue');
const inv = s2.invadedChild('orange', 'blue');
console.log('ownedChild controller:', analyzeBoard(owned).controller, 'votes blue:', analyzeBoard(owned).votes.blue.toString());
console.log('invadedChild controller:', analyzeBoard(inv).controller, 'votes:', JSON.stringify({ a: analyzeBoard(inv).votes.orange.toString(), d: analyzeBoard(inv).votes.blue.toString() }));

// 5. 完整一局 8 步，固定坐标轮换
console.log('\n== 5. 完整模拟 8 步 ==');
const s3 = createBoardStore();
let g = s3.empty;
const coords = [0, 4, 8, 2, 6, 1, 7, 3];
for (let t = 0; t < 8; t++) {
  const actor = actionPlayer(t);
  g = broadcast(g, coords[t], actor, s3);
  const st = analyzeBoard(g);
  console.log(`#${t + 1} ${actor} @${coords[t]} 盘数=${st.boardCount} 票 B=${st.votes.blue} O=${st.votes.orange} 控制=${st.controller}`);
}
const final = analyzeBoard(g);
console.log('终局 controlledBoards:', JSON.stringify({ b: final.controlledBoards.blue.toString(), o: final.controlledBoards.orange.toString(), a: final.controlledBoards.ai.toString() }));

// 6. AI 地形不计入蓝橙
console.log('\n== 6. AI 地形 ==');
const s4 = createBoardStore();
const terr = applyAiTerrain(s4.empty, 4, 1234567, s4);
const ts = analyzeBoard(terr.root);
console.log('AI 票数:', ts.votes.ai.toString(), '蓝票:', ts.votes.blue.toString(), '橙票:', ts.votes.orange.toString(), 'AI 受控子盘:', ts.controlledBoards.ai.toString());

// 7. 平局场景：直接构造 root 上蓝橙各 4 票、1 空，受控子盘相等 → draw
console.log('\n== 7. 结算函数抽查 ==');
// 复刻 resolveWinner（与 FractalEcho.tsx 同源逻辑）
function resolveWinner(st: ReturnType<typeof analyzeBoard>) {
  if (st.controller === 'blue') return 'blue';
  if (st.controller === 'orange') return 'orange';
  if (st.votes.blue !== st.votes.orange) return st.votes.blue > st.votes.orange ? 'blue' : 'orange';
  if (st.controlledBoards.blue !== st.controlledBoards.orange) return st.controlledBoards.blue > st.controlledBoards.orange ? 'blue' : 'orange';
  return 'draw';
}
console.log('终局 8 步胜者:', resolveWinner(final));

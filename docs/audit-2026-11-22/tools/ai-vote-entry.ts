import { createBoardStore, applyAiTerrain, analyzeBoard } from '@/game/recursiveEcho/engine';

for (const moves of [4, 8]) {
  let maxAi = 0, aiControlRoot = 0;
  const dist: Record<number, number> = {};
  for (let seed = 1; seed <= 2000; seed++) {
    const s = createBoardStore();
    const t = applyAiTerrain(s.empty, moves, seed, s);
    const st = analyzeBoard(t.root);
    const ai = Number(st.votes.ai);
    dist[ai] = (dist[ai] ?? 0) + 1;
    maxAi = Math.max(maxAi, ai);
    if (st.controller === 'ai') aiControlRoot++;
  }
  console.log(`AI moves=${moves} maxAiRootVotes=${maxAi} rootControlledByAI=${aiControlRoot}/2000 dist=`, JSON.stringify(dist));
}

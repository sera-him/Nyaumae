// Nyau-GPT 浏览器权重的 Node 冒烟测试：解包 → 前向 → 生成。
// 同时覆盖旧的 0.94M（无偏置）和新的 5.0M（含 Linear 偏置）检查点。
// 用法：node --experimental-strip-types scripts/nyaugpt-smoke.mjs
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const { parseNyauGptNpz } = await import('../src/conversation/nyauGptRuntime.ts');
const MODELS = ['nyaumae-gpt-storyteller-0.94m', 'nyaumae-gpt-storyteller-5m'];

for (const name of MODELS) {
  const NPZ = resolve(import.meta.dirname, '..', 'public/models/nyaumae-gpt', `${name}.npz`);
  if (!existsSync(NPZ)) {
    console.error(`[nyaugpt-smoke] 缺少权重：${NPZ}`);
    process.exit(1);
  }

  const buffer = readFileSync(NPZ);
  const model = await parseNyauGptNpz(
    name,
    buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
  );

  const started = Date.now();
  const greedy = await model.generate('米娅', { maxChars: 40, temperature: 0.01, topP: 0.9 });
  const sample = await model.generate('下午，', { maxChars: 80, temperature: 0.8, topP: 0.9 });
  const elapsed = Date.now() - started;

  console.log(`[nyaugpt-smoke] ${name} params=${(model.parameters / 1e6).toFixed(3)}M vocab=${model.vocab.length} bytes=${buffer.byteLength}`);
  console.log(`[nyaugpt-smoke] greedy: ${JSON.stringify(greedy)}`);
  console.log(`[nyaugpt-smoke] sample: ${JSON.stringify(sample)}`);
  console.log(`[nyaugpt-smoke] 120 chars in ${elapsed}ms`);
}

// 字节级下载进度冒烟测试：用可控的 ReadableStream 验证回调单调递增并最终到达 100%。
// 用法：node --experimental-strip-types scripts/model-download-smoke.mjs
import { fetchArrayBufferWithProgress } from '../src/conversation/modelDownload.ts';

const total = 64 * 1024;
const chunks = 16;
const chunkSize = total / chunks;

function stubFetch(withContentLength) {
  return async () => {
    let sent = 0;
    let timer;
    const stream = new ReadableStream({
      start(controller) {
        timer = setInterval(() => {
          if (sent >= total) {
            clearInterval(timer);
            controller.close();
            return;
          }
          controller.enqueue(new Uint8Array(chunkSize).fill(sent % 251));
          sent += chunkSize;
        }, 8);
      },
      cancel() {
        clearInterval(timer);
      },
    });
    const headers = { 'content-type': 'application/octet-stream' };
    if (withContentLength) headers['content-length'] = String(total);
    return new Response(stream, { status: 200, headers });
  };
}

async function run(label, withContentLength, expectedBytes) {
  const events = [];
  globalThis.fetch = stubFetch(withContentLength);
  const buffer = await fetchArrayBufferWithProgress(
    'https://example.test/model.npz',
    (progress) => events.push(progress),
    expectedBytes,
  );
  if (buffer.byteLength !== total) throw new Error(`${label}: expected ${total} bytes, received ${buffer.byteLength}`);
  if (events.length < 3) throw new Error(`${label}: expected multiple progress events, received ${events.length}`);
  for (let index = 1; index < events.length; index += 1) {
    if (events[index].loadedBytes < events[index - 1].loadedBytes) throw new Error(`${label}: progress went backwards`);
  }
  const last = events.at(-1);
  if (last.loadedBytes !== total) throw new Error(`${label}: bad final byte count`);
  if (expectedBytes !== undefined && (last.totalBytes !== total || last.ratio !== 1)) {
    throw new Error(`${label}: bad final ratio ${JSON.stringify(last)}`);
  }
  console.log(`${label}: events=${events.length} first=${JSON.stringify(events[0])} last=${JSON.stringify(last)}`);
}

await run('content-length', true, undefined);
await run('size-fallback', false, total);

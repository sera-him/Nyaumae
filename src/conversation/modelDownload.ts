/**
 * 浏览器模型权重的流式下载工具。
 * 进度按实际收到的字节计算，不依赖假定时器；服务端未给 Content-Length 时用模型目录里的精确大小兜底。
 */

export type ModelDownloadStage = 'fetch' | 'parse' | 'ready';

export interface ModelDownloadProgress {
  loadedBytes: number;
  totalBytes: number | null;
  ratio: number | null;
  stage?: ModelDownloadStage;
}

export type ModelDownloadProgressHandler = (progress: ModelDownloadProgress) => void;

export function formatModelBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1_000) return `${Math.round(bytes)} B`;
  if (bytes < 1_000_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

const DEFAULT_DOWNLOAD_TIMEOUT_MS = 120_000;

/** 比对实际字节数与登记大小；截断响应在这里直接失败，不进入解析阶段。 */
function verifyDownloadBytes(
  loaded: number,
  headerLength: number,
  expectedBytes?: number | null,
  errorPrefix = '权重下载失败',
): void {
  if (Number.isFinite(headerLength) && headerLength > 0 && loaded !== headerLength) {
    throw new Error(`${errorPrefix}：文件不完整（已收到 ${loaded} / ${headerLength} 字节），请重新下载。`);
  }
  if ((!Number.isFinite(headerLength) || headerLength <= 0) && expectedBytes && expectedBytes > 0 && loaded !== expectedBytes) {
    throw new Error(`${errorPrefix}：文件不完整（已收到 ${loaded} / ${expectedBytes} 字节），请重新下载。`);
  }
}

export async function fetchArrayBufferWithProgress(
  url: string,
  onProgress?: ModelDownloadProgressHandler,
  expectedBytes?: number | null,
  errorPrefix = '权重下载失败',
  signal?: AbortSignal,
  timeoutMs?: number,
): Promise<ArrayBuffer> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const controller = new AbortController();
  let timedOut = false;
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort, { once: true });
  const timeout = typeof timeoutMs === 'number' && timeoutMs > 0 ? timeoutMs : DEFAULT_DOWNLOAD_TIMEOUT_MS;
  const timer = globalThis.setTimeout(() => { timedOut = true; controller.abort(); }, timeout);
  const cleanup = () => {
    globalThis.clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  };

  try {
    const response = await fetch(url, { cache: 'force-cache', signal: controller.signal });
    if (!response.ok) throw new Error(`${errorPrefix}（HTTP ${response.status}）。`);

    const headerLength = Number(response.headers.get('content-length'));
    const totalBytes = Number.isFinite(headerLength) && headerLength > 0
      ? headerLength
      : (expectedBytes && expectedBytes > 0 ? expectedBytes : null);
    onProgress?.({ loadedBytes: 0, totalBytes, ratio: totalBytes ? 0 : null });

    if (!response.body) {
      const buffer = await response.arrayBuffer();
      verifyDownloadBytes(buffer.byteLength, headerLength, expectedBytes, errorPrefix);
      onProgress?.({ loadedBytes: buffer.byteLength, totalBytes, ratio: totalBytes ? Math.min(1, buffer.byteLength / totalBytes) : 1 });
      return buffer;
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let loadedBytes = 0;
    let lastReportedAt = -Infinity;
    let lastReportedRatio = -1;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loadedBytes += value.byteLength;
      const ratio = totalBytes ? Math.min(1, loadedBytes / totalBytes) : null;
      const now = Date.now();
      if (now - lastReportedAt >= 100 || (ratio !== null && ratio >= 1) || (ratio !== null && ratio - lastReportedRatio >= 0.01)) {
        onProgress?.({ loadedBytes, totalBytes, ratio });
        lastReportedAt = now;
        lastReportedRatio = ratio ?? -1;
      }
    }

    const buffer = new Uint8Array(loadedBytes);
    let offset = 0;
    for (const chunk of chunks) {
      buffer.set(chunk, offset);
      offset += chunk.byteLength;
    }
    verifyDownloadBytes(loadedBytes, headerLength, expectedBytes, errorPrefix);
    const finalRatio = totalBytes ? Math.min(1, loadedBytes / totalBytes) : 1;
    onProgress?.({ loadedBytes, totalBytes, ratio: finalRatio });
    return buffer.buffer;
  } catch (error) {
    if (timedOut) throw new Error(`${errorPrefix}（下载超时，请检查网络后重试）。`);
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    throw error;
  } finally {
    cleanup();
  }
}

/** 把权重先流式读进内存，显示真实进度后再交给浏览器的“保存文件”流程。 */
export async function downloadArrayBufferWithProgress(
  url: string,
  fileName: string,
  onProgress?: ModelDownloadProgressHandler,
  expectedBytes?: number | null,
  signal?: AbortSignal,
  timeoutMs?: number,
): Promise<void> {
  const buffer = await fetchArrayBufferWithProgress(url, onProgress, expectedBytes, '权重下载失败', signal, timeoutMs);
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { L } from '@/lib/translations/manual';
import { useLocale } from '@/hooks/useLocale';
import { darkMask, hasTwoHorizontalStrokes, otsuThreshold, stripBorderLines } from '@/lib/ocrPreprocess';
import './HandwritingOcrPage.css';

/* ── 采集纸常量（与训练脚本一致） ───────────────────────── */

const CHARS = Array.from('一二三四五六七八九十人工天日月年点号组班');
const REF_W = 4960;
const REF_H = 7014;
const TEMPLATE_X = [292, 572, 1092, 1328, 1564, 1800, 2036, 2272, 2508, 2744, 2980, 3216, 3448, 3684, 3924, 4160, 4392, 4628];
const TEMPLATE_Y = [740, 944, 1180, 1420, 1656, 1892, 2132, 2368, 2600, 2840, 3080, 3316, 3552, 3792, 4024, 4268, 4500, 4740, 4980, 5212, 5448, 5684];
const PAD = 0.06;
const GLYPH = 64;
const LOW_CONF = 0.75;
const MAX_SIDE = 2400;

const ORT_LOCAL_BASE = `${import.meta.env.BASE_URL}ocr/ort/`;
const MODEL_URL = `${import.meta.env.BASE_URL}ocr/model.onnx`;

/* ── ONNX Runtime 的最小类型 ─────────────────────────────── */

interface OrtSession {
  release(): Promise<void>;
  run(feeds: Record<string, unknown>): Promise<Record<string, { data: Float32Array; dims: number[] }>>;
}

interface OrtApi {
  Tensor: new (type: 'float32', data: Float32Array, dims: number[]) => unknown;
  InferenceSession: { create(path: string, options?: unknown): Promise<OrtSession> };
  env: { wasm: { wasmPaths?: string; numThreads?: number; simd?: boolean } };
}

let ortPromise: Promise<OrtApi> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-ort="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') resolve();
      else {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('运行时脚本加载失败')), { once: true });
      }
      return;
    }
    const el = document.createElement('script');
    el.src = src;
    el.async = true;
    el.dataset.ort = src;
    el.onload = () => {
      el.dataset.loaded = '1';
      resolve();
    };
    el.onerror = () => { el.remove(); reject(new Error('运行时脚本加载失败')); };
    document.head.appendChild(el);
  });
}

async function loadOrt(): Promise<OrtApi> {
  if (!ortPromise) {
    ortPromise = (async () => {
      await loadScript(`${ORT_LOCAL_BASE}ort.min.js`);
      const api = (window as unknown as { ort?: OrtApi }).ort;
      if (!api) throw new Error('没能初始化推理运行时');
      api.env.wasm.wasmPaths = ORT_LOCAL_BASE;
      api.env.wasm.numThreads = 1;
      return api;
    })().catch((error) => {
      ortPromise = null;
      throw error;
    });
  }
  return ortPromise;
}

/* ── 图像处理 ────────────────────────────────────────────── */

function refineLines(
  inkMask: Uint8Array,
  width: number,
  height: number,
  template: number[],
  axis: 'x' | 'y',
  win: number,
): number[] {
  const bandY0 = Math.floor(height * 0.12);
  const bandY1 = Math.ceil(height * 0.96);
  const bandX0 = Math.floor(width * 0.04);
  const bandX1 = Math.ceil(width * 0.96);
  const length = axis === 'y' ? height : width;
  const profile = new Float32Array(length);

  if (axis === 'y') {
    for (let y = bandY0; y < bandY1; y += 1) {
      let s = 0;
      for (let x = bandX0; x < bandX1; x += 2) s += inkMask[y * width + x];
      profile[y] = s;
    }
  } else {
    for (let x = bandX0; x < bandX1; x += 1) {
      let s = 0;
      for (let y = bandY0; y < bandY1; y += 2) s += inkMask[y * width + x];
      profile[x] = s;
    }
  }

  let sum = 0;
  for (let i = 0; i < length; i += 1) sum += profile[i];
  const mean = sum / length;

  return template.map((target) => {
    const lo = Math.max(0, Math.round(target - win));
    const hi = Math.min(length - 1, Math.round(target + win));
    let bestIdx = -1;
    let bestVal = -1;
    for (let i = lo; i <= hi; i += 1) {
      if (profile[i] > bestVal) {
        bestVal = profile[i];
        bestIdx = i;
      }
    }
    if (bestIdx < 0 || bestVal <= mean * 1.2) return target;
    const a = Math.max(0, bestIdx - 4);
    const b = Math.min(length - 1, bestIdx + 4);
    let wsum = 0;
    let acc = 0;
    const floor = profile[bestIdx] * 0.6;
    for (let i = a; i <= b; i += 1) {
      const w = profile[i] - floor;
      if (w > 0) {
        wsum += w;
        acc += w * i;
      }
    }
    return wsum > 0 ? acc / wsum : bestIdx;
  });
}

function normalizeCell(
  gray: Float32Array,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Uint8Array | null {
  const cw = Math.max(1, Math.round(x1 - x0));
  const ch = Math.max(1, Math.round(y1 - y0));
  const cell = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y += 1) {
    const sy = Math.min(height - 1, Math.max(0, Math.round(y0) + y));
    for (let x = 0; x < cw; x += 1) {
      const sx = Math.min(width - 1, Math.max(0, Math.round(x0) + x));
      cell[y * cw + x] = gray[sy * width + sx];
    }
  }

  // 背景归一：取 90 分位亮度做白化
  const samples: number[] = [];
  for (let i = 0; i < cell.length; i += 7) samples.push(cell[i]);
  samples.sort((a, b) => a - b);
  const bg = samples[Math.floor(samples.length * 0.9)] || 255;
  const scale = 255 / Math.max(bg, 1);
  const norm = new Uint8ClampedArray(cell.length);
  for (let i = 0; i < cell.length; i += 1) norm[i] = Math.min(255, cell[i] * scale);

  const th = otsuThreshold(norm, 3);
  const ink = stripBorderLines(darkMask(norm, th), cw, ch);

  let minX = cw;
  let minY = ch;
  let maxX = -1;
  let maxY = -1;
  let count = 0;
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (ink[y * cw + x]) {
        count += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (count < 12 || maxX < 0) return null;

  const gw = maxX - minX + 1;
  const gh = maxY - minY + 1;
  const inner = Math.round(GLYPH * 0.8);
  const s = inner / Math.max(gw, gh);
  const dw = Math.max(1, Math.min(GLYPH, Math.round(gw * s)));
  const dh = Math.max(1, Math.min(GLYPH, Math.round(gh * s)));

  // 把字迹画进 64×64 白底画布（居中）
  const src = document.createElement('canvas');
  src.width = gw;
  src.height = gh;
  const sctx = src.getContext('2d');
  if (!sctx) return null;
  const img = sctx.createImageData(gw, gh);
  for (let y = 0; y < gh; y += 1) {
    for (let x = 0; x < gw; x += 1) {
      const v = ink[(minY + y) * cw + minX + x] ? 0 : 255;
      const p = (y * gw + x) * 4;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
  }
  sctx.putImageData(img, 0, 0);

  const out = document.createElement('canvas');
  out.width = GLYPH;
  out.height = GLYPH;
  const octx = out.getContext('2d');
  if (!octx) return null;
  octx.fillStyle = '#fff';
  octx.fillRect(0, 0, GLYPH, GLYPH);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(src, Math.round((GLYPH - dw) / 2), Math.round((GLYPH - dh) / 2), dw, dh);

  const outData = octx.getImageData(0, 0, GLYPH, GLYPH).data;
  const result = new Uint8Array(GLYPH * GLYPH);
  for (let i = 0; i < GLYPH * GLYPH; i += 1) result[i] = outData[i * 4];
  return result;
}

/* ── 识别流程 ────────────────────────────────────────────── */

interface CellHit {
  row: number;
  col: number;
  char: string;
  conf: number;
  box: [number, number, number, number];
}

interface OcrResult {
  cells: number;
  gridOk: boolean;
  meanConf: number;
  rows: { char: string; pred: (string | null)[]; conf: (number | null)[] }[];
  low: { row: string; col: number; char: string; conf: number }[];
  hits: CellHit[];
}

async function recognizeSheet(
  bitmap: ImageBitmap,
  ort: OrtApi,
  session: OrtSession,
): Promise<{ result: OcrResult; draw: HTMLCanvasElement }> {
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * ratio));
  const height = Math.max(1, Math.round(bitmap.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('画布初始化失败');
  ctx.drawImage(bitmap, 0, 0, width, height);

  const pixels = ctx.getImageData(0, 0, width, height).data;
  const gray = new Float32Array(width * height);
  for (let i = 0, p = 0; i < gray.length; i += 1, p += 4) {
    gray[i] = pixels[p] * 0.299 + pixels[p + 1] * 0.587 + pixels[p + 2] * 0.114;
  }

  const th = otsuThreshold(gray, 5);
  const inkMask = darkMask(gray, th);

  const sx = width / REF_W;
  const sy = height / REF_H;
  const win = Math.max(8, Math.min(28 * ((sx + sy) / 2) * 1.2, 120));

  const xs = refineLines(inkMask, width, height, TEMPLATE_X.map((v) => v * sx), 'x', win);
  const ys = refineLines(inkMask, width, height, TEMPLATE_Y.map((v) => v * sy), 'y', win);

  const step = 236 * ((sx + sy) / 2);
  let gridOk = true;
  for (const arr of [xs.slice(2), ys.slice(1)]) {
    const gaps: number[] = [];
    for (let i = 1; i < arr.length; i += 1) gaps.push(arr[i] - arr[i - 1]);
    gaps.sort((a, b) => a - b);
    const median = gaps[Math.floor(gaps.length / 2)] ?? 0;
    if (!median || Math.abs(median - step) > step * 0.06) gridOk = false;
  }

  const tiles: Float32Array[] = [];
  const meta: { row: number; col: number; box: [number, number, number, number] }[] = [];

  for (let r = 0; r < 20; r += 1) {
    const y0 = ys[r + 1];
    const y1 = ys[r + 2];
    if (y0 === undefined || y1 === undefined) continue;
    for (let c = 0; c < 15; c += 1) {
      const x0 = xs[2 + c];
      const x1 = xs[3 + c];
      if (x0 === undefined || x1 === undefined) continue;
      const dy = (y1 - y0) * PAD;
      const dx = (x1 - x0) * PAD;
      const glyph = normalizeCell(gray, width, height, x0 + dx, y0 + dy, x1 - dx, y1 - dy);
      if (!glyph) continue;
      const input = new Float32Array(GLYPH * GLYPH);
      for (let i = 0; i < glyph.length; i += 1) input[i] = 1 - glyph[i] / 255;
      tiles.push(input);
      meta.push({ row: r, col: c, box: [x0, y0, x1, y1] });
    }
  }

  if (!tiles.length) throw new Error('没有切出任何字格，请确认是标准采集纸');

  const batch = new Float32Array(tiles.length * GLYPH * GLYPH);
  tiles.forEach((tile, i) => batch.set(tile, i * GLYPH * GLYPH));
  const tensor = new ort.Tensor('float32', batch, [tiles.length, 1, GLYPH, GLYPH]);
  const output = await session.run({ glyph: tensor });
  const logits = Object.values(output)[0].data;
  const classes = CHARS.length;

  const hits: CellHit[] = [];
  let confSum = 0;
  for (let i = 0; i < tiles.length; i += 1) {
    let best = -Infinity;
    let bestIdx = 0;
    let denom = 0;
    for (let k = 0; k < classes; k += 1) {
      if (logits[i * classes + k] > best) {
        best = logits[i * classes + k];
        bestIdx = k;
      }
    }
    // A thin pair of separate strokes can be misclassified as 一. Keep the
    // model's actual score for the selected character so corrections are
    // flagged for review, never borrowing confidence from a different class.
    if (CHARS[bestIdx] === '一' && hasTwoHorizontalStrokes(tiles[i], GLYPH)) {
      bestIdx = CHARS.indexOf('二');
    }
    for (let k = 0; k < classes; k += 1) {
      denom += Math.exp(logits[i * classes + k] - best);
    }
    const confidence = Math.exp(logits[i * classes + bestIdx] - best) / denom;
    confSum += confidence;
    hits.push({ ...meta[i], char: CHARS[bestIdx], conf: confidence });
  }

  const rows = CHARS.map((char, r) => {
    const pred: (string | null)[] = Array(15).fill(null);
    const conf: (number | null)[] = Array(15).fill(null);
    for (const hit of hits) {
      if (hit.row !== r || hit.col < 0 || hit.col >= 15) continue;
      pred[hit.col] = hit.char;
      conf[hit.col] = hit.conf;
    }
    return { char, pred, conf };
  });

  const low = hits
    .filter((h) => h.conf < LOW_CONF)
    .map((h) => ({ row: CHARS[h.row], col: h.col + 1, char: h.char, conf: h.conf }));

  // 标注图
  const draw = document.createElement('canvas');
  draw.width = width;
  draw.height = height;
  const dctx = draw.getContext('2d');
  if (dctx) {
    dctx.drawImage(bitmap, 0, 0, width, height);
    const lw = Math.max(2, Math.round(width / 600));
    const fs = Math.max(12, Math.round(width / 110));
    dctx.font = `${fs}px "Noto Sans SC", system-ui, sans-serif`;
    dctx.textBaseline = 'top';
    for (const hit of hits) {
      const [x0, y0, x1, y1] = hit.box;
      dctx.strokeStyle = hit.conf >= LOW_CONF ? 'rgba(56,178,110,0.95)' : 'rgba(230,140,60,0.95)';
      dctx.lineWidth = lw;
      dctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      dctx.fillStyle = 'rgba(255,255,255,0.86)';
      const tw = dctx.measureText(hit.char).width + fs * 0.5;
      dctx.fillRect(x0 + lw, y0 + lw, tw, fs * 1.25);
      dctx.fillStyle = '#1b1f24';
      dctx.fillText(hit.char, x0 + lw + fs * 0.25, y0 + lw + fs * 0.1);
    }
  }

  return {
    result: {
      cells: hits.length,
      gridOk,
      meanConf: confSum / hits.length,
      rows,
      low,
      hits,
    },
    draw,
  };
}

/* ── 页面 ────────────────────────────────────────────────── */

export default function HandwritingOcrPage() {
  const en = useLocale() === 'en';
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<OcrResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<OrtSession | null>(null);
  const drawRef = useRef<HTMLCanvasElement | null>(null);
  const disposed = useRef(false);
  const working = useRef(false);
  const previewRef = useRef<string | null>(null);

  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      if (!working.current && sessionRef.current) void sessionRef.current.release();
      drawRef.current = null;
    };
  }, []);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const source = drawRef.current;
    if (!canvas || !source) return;
    canvas.width = source.width;
    canvas.height = source.height;
    canvas.getContext('2d')?.drawImage(source, 0, 0);
  }, []);

  useEffect(() => {
    paint();
  }, [paint, result]);

  const handleFile = useCallback(
    async (file: File) => {
      if (working.current) return;
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
      drawRef.current = null;
      setPreview(null);
      setError('');
      setResult(null);
      setStatus('');
      if (!file.type.startsWith('image/')) {
        setError(en ? 'Please upload an image (JPG / PNG). Export the PDF page as an image first.' : '请上传图片（JPG / PNG）。PDF 请先导出成图片再上传。');
        return;
      }
      working.current = true;
      setBusy(true);
      let bitmap: ImageBitmap | undefined;
      const t0 = performance.now();
      try {
        setStatus(en ? 'Loading model…' : '正在加载模型…');
        const ort = await loadOrt();
        if (disposed.current) return;
        if (!sessionRef.current) {
          sessionRef.current = await ort.InferenceSession.create(MODEL_URL, {
            executionProviders: ['wasm'],
            graphOptimizationLevel: 'all',
          });
        }
        if (disposed.current) return;
        setStatus(en ? 'Locating the grid and reading cells…' : '正在定位网格、切格识别…');
        bitmap = await createImageBitmap(file);
        if (disposed.current) return;
        const { result: res, draw } = await recognizeSheet(bitmap, ort, sessionRef.current);
        if (disposed.current) return;
        drawRef.current = draw;
        setResult(res);
        previewRef.current = URL.createObjectURL(file);
        setPreview(previewRef.current);
        const sec = ((performance.now() - t0) / 1000).toFixed(1);
        setStatus(
          en
            ? `Done in ${sec}s · ${res.cells} cells · mean confidence ${(res.meanConf * 100).toFixed(1)}%`
            : `完成，用时 ${sec} 秒 · ${res.cells} 个字格 · 平均置信度 ${(res.meanConf * 100).toFixed(1)}%`,
        );
        paint();
      } catch (e) {
        if (!disposed.current) {
          setStatus('');
          setError(e instanceof Error ? e.message : String(e));
        }
      } finally {
        bitmap?.close();
        working.current = false;
        if (disposed.current) {
          if (sessionRef.current) void sessionRef.current.release();
        } else setBusy(false);
      }
    },
    [en, paint],
  );

  return (
    <div className="aurora-ui aurora-generic-page ocr-page">
      <div className="aurora-container aurora-generic-inner max-w-[1000px]">
        <p className="aurora-eyebrow">HANDWRITING / 手写识别</p>
        <h1 className="aurora-title">{L('采集纸文字识别')}</h1>
        <p className="aurora-lead">
          {en
            ? 'Upload a handwriting collection sheet and the browser reads all 20×15 cells locally — the model runs on your device, nothing is uploaded to a server.'
            : '上传一张手写汉字采集纸，浏览器本地把 20×15 个字格全部读出来。模型在本机运行，图片不会上传到任何服务器。'}
        </p>

        <div
          className={`ocr-drop ${busy ? 'is-busy' : ''}`}
          onClick={() => !busy && inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          role="button"
          aria-disabled={busy}
          tabIndex={busy ? -1 : 0}
          onKeyDown={(e) => {
            if (!busy && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
        >
          <ScanLine size={26} aria-hidden />
          <div className="ocr-drop-main">
            {busy ? (en ? 'Working…' : '识别中…') : en ? 'Drop a sheet here, or click to choose a file' : '把采集纸拖到这里，或点击选择图片'}
          </div>
          <div className="ocr-drop-sub">JPG / PNG · 20 字 × 15 遍 · 采集纸模板</div>
          <input
            ref={inputRef}
            type="file"
            disabled={busy}
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
        </div>

        {status && <p className="ocr-status">{status}</p>}
        {error && <p className="ocr-error">{error}</p>}

        {result && (
          <>
            <div className="ocr-facts">
              <span>字格 <b>{result.cells}</b></span>
              <span>平均置信度 <b>{(result.meanConf * 100).toFixed(1)}%</b></span>
              <span>低置信格 <b>{result.low.length}</b></span>
              <span>网格定位 <b>{result.gridOk ? '正常' : '已回退模板'}</b></span>
            </div>

            <div className="ocr-table-wrap">
              <table className="ocr-table">
                <thead>
                  <tr>
                    <th scope="col">字</th>
                    {Array.from({ length: 15 }, (_, i) => (
                      <th key={i} scope="col">{String(i + 1).padStart(2, '0')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.char}>
                      <th scope="row">{row.char}</th>
                      {Array.from({ length: 15 }, (_, i) => {
                        const ch = row.pred[i];
                        const conf = row.conf[i];
                        return (
                          <td key={i} className={conf !== null && conf < LOW_CONF ? 'is-low' : ''} title={conf === null ? '空字格' : `置信度 ${(conf * 100).toFixed(1)}%`}>
                            {ch ?? '—'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ocr-anno">
              <div className="ocr-anno-head">
                <span>{L('标注图')}</span>
                {preview && <a href={preview} target="_blank" rel="noreferrer">{en ? 'Open original' : '查看原图'}</a>}
              </div>
              <canvas ref={canvasRef} />
            </div>

            {result.low.length > 0 && (
              <div className="ocr-low">
                <p>{en ? 'Low-confidence cells (worth a human check):' : '这些格子把握不大，建议人工看一眼：'}</p>
                <ul>
                  {result.low.slice(0, 24).map((item) => (
                    <li key={`${item.row}-${item.col}`}>
                      {item.row} 第 {item.col} 遍 → {item.char}（{(item.conf * 100).toFixed(0)}%）
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        <div className="ocr-note">
          <p>
            <strong>这套模型只认采集纸上的 20 个字</strong>：{CHARS.join(' ')}。
            {en
              ? ' It is a fixed-template sheet reader, not a general handwriting OCR.'
              : '属于固定版式的采集纸识别，不是通用手写 OCR；换字或换版式需要重新训练。'}
          </p>
          <p>
            {en
              ? 'Model: 1.9 MB ONNX, one sheet of 300 cells takes about a minute on a single-threaded WebAssembly backend. Runs fully in the browser, no server.'
              : '模型是 1.9MB 的 ONNX，一张采集纸 300 个字格大约要跑一分钟（浏览器单线程 WebAssembly）。全程在浏览器里，不需要后端。'}
          </p>
        </div>
      </div>
    </div>
  );
}

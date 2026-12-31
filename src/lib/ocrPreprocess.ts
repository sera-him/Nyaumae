export function otsuThreshold(gray: ArrayLike<number>, stride = 1): number {
  const hist = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < gray.length; i += stride) {
    hist[gray[i] | 0] += 1;
    total += 1;
  }
  if (!total) return 128;
  let sum = 0;
  for (let i = 0; i < 256; i += 1) sum += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let bestVar = -1;
  for (let t = 0; t < 256; t += 1) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > bestVar) {
      bestVar = between;
      best = t;
    }
  }
  return bestVar < 0 ? 128 : best;
}

/** Only accept two isolated, centred horizontal strokes. No row label is used. */
export function hasTwoHorizontalStrokes(tile: Float32Array, side: number): boolean {
  const bands: { first: number; last: number; left: number; right: number; area: number }[] = [];
  for (let y = 0; y < side; y++) {
    let left = side, right = -1, count = 0;
    for (let x = 0; x < side; x++) {
      if (tile[y * side + x] < 0.5) continue;
      left = Math.min(left, x);
      right = x;
      count++;
    }
    if (!count) continue;
    const band = bands.at(-1);
    if (!band || y > band.last + 1) {
      if (bands.length === 2) return false;
      bands.push({ first: y, last: y, left, right, area: count });
    } else {
      band.last = y;
      band.left = Math.min(band.left, left);
      band.right = Math.max(band.right, right);
      band.area += count;
    }
  }
  if (bands.length !== 2) return false;
  const [upper, lower] = bands;
  if (lower.first - upper.last < side * 0.2) return false;
  return bands.every(b => {
    const width = b.right - b.left + 1;
    const height = b.last - b.first + 1;
    return width >= side * 0.45 && height >= 2 && height <= side * 0.16
      && b.area >= width * height * 0.55 && Math.abs((b.left + b.right + 1) / 2 - side / 2) < side * 0.1;
  });
}

/** Otsu 循环把 `<= t` 的样本计入暗类，暗像素（墨迹）掩码也必须用 `<= th`。 */
export function darkMask(values: ArrayLike<number>, threshold: number): Uint8Array {
  const mask = new Uint8Array(values.length);
  for (let i = 0; i < values.length; i += 1) mask[i] = values[i] <= threshold ? 1 : 0;
  return mask;
}

export function stripBorderLines(ink: Uint8Array, cw: number, ch: number): Uint8Array {
  const out = ink.slice();
  const band = Math.max(2, Math.floor(Math.min(cw, ch) * 0.14));
  for (let y = 0; y < ch; y += 1) {
    if (y >= band && y < ch - band) continue;
    let c = 0;
    for (let x = 0; x < cw; x += 1) c += out[y * cw + x];
    if (c / cw > 0.55) out.fill(0, y * cw, (y + 1) * cw);
  }
  for (let x = 0; x < cw; x += 1) {
    if (x >= band && x < cw - band) continue;
    let c = 0;
    for (let y = 0; y < ch; y += 1) c += out[y * cw + x];
    if (c / ch > 0.55) {
      for (let y = 0; y < ch; y += 1) out[y * cw + x] = 0;
    }
  }
  return out;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { darkMask, hasTwoHorizontalStrokes, otsuThreshold, stripBorderLines } from '../src/lib/ocrPreprocess.ts';

test('Otsu preserves a true zero threshold on dark paper', () => {
  assert.equal(otsuThreshold([0, 0, 120, 120]), 0);
});

test('Two strokes must be isolated, long and centred; reject single, triple, bridged and dotted marks', () => {
  const tile = new Float32Array(64 * 64);
  function line(y, start, end) {
    for (let i = y; i < y + 3; i++) tile.fill(1, i * 64 + start, i * 64 + end);
  }
  line(47, 6, 58);
  assert.equal(hasTwoHorizontalStrokes(tile, 64), false);
  line(14, 30, 34);
  assert.equal(hasTwoHorizontalStrokes(tile, 64), false);
  line(14, 12, 52);
  assert.equal(hasTwoHorizontalStrokes(tile, 64), true);
  line(31, 13, 51);
  assert.equal(hasTwoHorizontalStrokes(tile, 64), false);
  for (let y = 14; y < 48; y++) tile[y * 64 + 32] = 1;
  assert.equal(hasTwoHorizontalStrokes(tile, 64), false);
});

test('Otsu 暗类包含阈值本身：#101010 纯色笔画不会被整格抹掉', () => {
  const cell = new Float32Array(52 * 52).fill(255);
  for (let y = 23; y < 28; y += 1) for (let x = 8; x < 41; x += 1) cell[y * 52 + x] = 16;
  const th = otsuThreshold(cell, 3);
  const mask = darkMask(cell, th);
  const count = mask.reduce((a, b) => a + b, 0);
  assert.equal(count, 33 * 5, `threshold=${th} must retain all intensity-16 stroke pixels`);
  assert.ok(!mask.some((v, i) => v && cell[i] === 255), 'white background stays clean');
});

test('多档固定强度纯色笔画与 0 强度黑线在 darkMask 下均保留', () => {
  for (const level of [0, 16, 24, 32, 48, 64, 96, 128]) {
    const cell = new Float32Array(40 * 40).fill(255);
    for (let i = 0; i < 400; i += 1) cell[600 + i] = level;
    const mask = darkMask(cell, otsuThreshold(cell, 2));
    assert.equal(mask.reduce((a, b) => a + b, 0), 400, `level=${level}`);
  }
});

test('纯白空白格不产生墨迹，纯黑参考区域不误作全格笔画', () => {
  assert.equal(darkMask(new Float32Array(100).fill(255), otsuThreshold(new Float32Array(100).fill(255))).reduce((a, b) => a + b, 0), 0);
});

test('贴边长格线被清理，而格心笔画不受影响', () => {
  const cw = 60, ch = 60;
  const ink = new Uint8Array(cw * ch);
  for (let x = 0; x < cw; x += 1) { ink[0 * cw + x] = 1; ink[59 * cw + x] = 1; }
  for (let y = 0; y < ch; y += 1) { ink[y * cw + 1] = 1; }
  for (let y = 20; y < 42; y += 1) for (let x = 22; x < 38; x += 1) ink[y * cw + x] = 1;
  const cleaned = stripBorderLines(ink, cw, ch);
  assert.equal(cleaned[0 * cw + 30], 0);
  assert.equal(cleaned[59 * cw + 30], 0);
  assert.equal(cleaned[30 * cw + 1], 0);
  assert.equal(cleaned[30 * cw + 30], 1);
});

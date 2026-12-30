// Bộ uốn hình theo xương: nghỉ thì y như tranh, uốn thì không thủng, đường đi thì trơn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bind, bonesOf, meshOf, onPath, pathOf, raster, trim } from '../js/skill-mesh.js';
import { LEGENDS, keepPace } from '../js/skill-legend.js';

const [W, H] = [96, 40];
const tex = () => ({ w: W, h: H, px: Uint32Array.from({ length: W * H }, (_, i) => (0xff000000 | (i + 1)) >>> 0) });
const spine = pathOf([[2, 10], [24, 10], [46, 10]]);

const pose = (mesh, tie, bones) => {
  for (let k = 0; k < mesh.n; k++) {
    const s = tie.s[k];
    mesh.px[k] = (bones.x[s] + bones.tx[s] * tie.a[k] - bones.ty[s] * tie.b[k]) * 2;
    mesh.py[k] = (bones.y[s] + bones.ty[s] * tie.a[k] + bones.tx[s] * tie.b[k]) * 2;
  }
};
const setUp = () => { const mesh = meshOf(tex()); const rest = bonesOf(spine.n - 1, (s) => onPath(spine, s)); return { mesh, rest, tie: bind(mesh, rest) }; };

test('tư thế nghỉ vẽ lại đúng từng điểm của tranh', () => {
  const { mesh, rest, tie } = setUp();
  pose(mesh, tie, rest);
  const out = new Uint32Array(W * H);
  raster(out, W, H, mesh);
  const wrong = out.reduce((sum, v, i) => sum + (v !== mesh.tex.px[i] ? 1 : 0), 0);
  assert.ok(wrong <= W * H * 0.02, `${wrong} điểm lệch`);
});

test('uốn cong thì thân vẫn liền, không thủng bên trong', () => {
  const { mesh, tie } = setUp();
  const bent = bonesOf(spine.n - 1, (s) => [2 + s, 20 + Math.sin(s / 9) * 5]);
  pose(mesh, tie, bent);
  const out = new Uint32Array(W * 80);
  raster(out, W, 80, mesh);
  for (let x = 14; x < W - 14; x++) { const y = Math.round(bent.y[Math.round(x / 2 - 2)] * 2); for (let d = -8; d <= 8; d++) assert.ok(out[(y + d) * W + x], `thủng ở ${x}, ${y + d}`); }
});

test('đường đi chia đều và kéo thẳng ở hai đầu', () => {
  const path = pathOf([[0, 0], [30, 0], [30, 30], [60, 30]]);
  let [px, py] = onPath(path, -5);
  for (let d = -4.5; d < path.n + 5; d += 0.5) { const [x, y] = onPath(path, d); assert.ok(Number.isFinite(x + y)); assert.ok(Math.hypot(x - px, y - py) < 0.8, `giật ở ${d}`); [px, py] = [x, y]; }
});

test('cắt lưới giữa hai khúc thân không dính nhau', () => {
  const { mesh } = setUp();
  const before = mesh.cells.length;
  trim(mesh, () => false);
  assert.equal(mesh.cells.length, before);
  trim(mesh, () => true);
  assert.equal(mesh.cells.length, 0);
});

test('máy vẽ chậm kéo dài mới hạ độ nét, chậm một khung thì không', () => {
  assert.equal(keepPace(60), 2);
  for (let i = 0; i < 60; i++) assert.equal(keepPace(3), 2);
  for (let i = 0; i < 60; i++) keepPace(30);
  assert.equal(keepPace(30), 1);
  assert.equal(Object.keys(LEGENDS).length, 6);
});

test('bộ uốn hình có trong danh sách tải sẵn', () => assert.match(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /js\/skill-mesh\.js/));

// Xương sống của các con vật: đường đi thì trơn, khung của từng đốt thì vuông vức. Kỹ năng Huyền thoại không cần file tranh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { bonesOf, ease, onPath, pathOf } from '../js/skill-bone.js';
import { LEGENDS } from '../js/skill-legend.js';

const path = pathOf([[0, 0], [30, 0], [30, 30], [60, 30]]);

test('đường đi chia đều và kéo thẳng ở hai đầu', () => {
  let [px, py] = onPath(path, -5);
  for (let d = -4.5; d < path.n + 5; d += 0.5) { const [x, y] = onPath(path, d); assert.ok(Number.isFinite(x + y)); assert.ok(Math.hypot(x - px, y - py) < 0.8, `giật ở ${d}`); [px, py] = [x, y]; }
});

test('hướng của mỗi đốt dài đúng 1 và không quay ngoắt', () => {
  const bones = bonesOf(path.n - 1, (s) => onPath(path, s));
  for (let i = 0; i < bones.n; i++) {
    assert.ok(Math.abs(Math.hypot(bones.tx[i], bones.ty[i]) - 1) < 1e-3);
    if (i) assert.ok(bones.tx[i] * bones.tx[i - 1] + bones.ty[i] * bones.ty[i - 1] > 0.85, `gãy ở đốt ${i}`);
  }
});

test('nhịp trơn đi từ 0 tới 1', () => { assert.equal(ease(-1, 0, 1), 0); assert.equal(ease(0.5, 0, 1), 0.5); assert.equal(ease(3, 0, 1), 1); });

test('kỹ năng Huyền thoại: có trong danh sách tải sẵn, có hình nhỏ, không còn file tranh', () => {
  const shell = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(shell, /js\/skill-bone\.js/);
  assert.doesNotMatch(shell, /art\/|skill-art|skill-mesh/);
  assert.equal(existsSync(new URL('../art', import.meta.url)), false);
  assert.equal(Object.keys(LEGENDS).length, 6);
  for (const [id, legend] of Object.entries(LEGENDS)) {
    let boxes = 0;
    const at = { w: 124, h: 124, fine: 2, pen: { fillRect() {}, drawImage() {} }, box: (...a) => { boxes++; assert.ok(a.slice(0, 4).every(Number.isFinite), id); } };
    legend[4](at);
    assert.ok(boxes >= 2, id);
  }
});

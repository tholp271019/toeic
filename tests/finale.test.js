// Cảnh quay chiêu cuối: lùi xa rồi lướt về phải khớp đúng chỗ nhân vật đang đứng, và hiệu ứng vẽ được trên mọi cỡ màn hình.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ZOOM, lensOf } from '../js/finale.js';
import { drawSkill } from '../js/skill-fx.js';

test('ống kính đưa cảnh lùi xa về khớp với sân đấu', () => {
  for (const [w, h, floor] of [[390, 844, 235], [320, 568, 190], [844, 390, 200]]) {
    const { pivot, place, near } = lensOf({ w, h, floor });
    const [, down, scale] = /translate\(0px, (.+)px\) scale\((.+)\)/.exec(near).map(Number);
    assert.equal(scale, ZOOM);
    for (const point of [[60, floor - 12], [280, floor - 90], [w, floor]]) {
      const [x, y] = place(point);
      assert.ok(y > 0 && y <= h, 'vẫn nằm trong màn hình');
      assert.ok(Math.abs(pivot[0] + (x - pivot[0]) * scale - point[0]) < 1e-6);
      assert.ok(Math.abs(pivot[1] + (y - pivot[1]) * scale + down - point[1]) < 1e-6);
    }
  }
});

test('chiêu cuối vẽ được khi quay lùi xa, số đo luôn hợp lệ', () => {
  const pen = { fillRect() {}, set globalAlpha(v) { assert.ok(v >= 0 && v <= 1); }, fillStyle: '' };
  for (const [w, h] of [[260, 564], [214, 380], [564, 260], [860, 480]]) {
    const floor = h * 0.74;
    let drawn = 0;
    const box = (...a) => { const [x, y, wide, tall, color] = a; assert.ok([x, y, wide, tall].every(Number.isFinite), a.join()); assert.match(color, /^#[0-9a-f]{6}$/i); drawn++; };
    for (let t = 0; t < 1; t += 0.02) drawSkill('cosmos-myriad', { w, h, fine: 2, wide: ZOOM, floor, pen, box, power: 5, colors: ['#ffd24a'], from: [w * 0.3, floor - 20], to: [w * 0.62, floor - 32] }, t);
    assert.ok(drawn > 500);
  }
});

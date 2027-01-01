// iPhone chép canvas chậm một nhịp: tấm nguồn bị viết đè ngay sau khi chép thì hình trước hiện nội dung của hình sau.
import test from 'node:test';
import assert from 'node:assert/strict';

const puts = new Map(); // tấm canvas → số lần bị viết
const pen = (el) => ({ el, putImageData() { puts.set(el, (puts.get(el) ?? 0) + 1); }, drawImage() {}, fillRect() {} });
globalThis.ImageData = class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } };
globalThis.document = { createElement: () => { const el = {}; el.getContext = () => pen(el); return el; } };
const { begin, dot, lay } = await import('../js/skill-soft.js');

const layer = (drawn, still) => { const at = { w: 80, h: 80, still, pen: { drawImage: (el) => drawn.push(el) } }; begin(at); dot(40, 40, 20, '#ff0000'); lay(at); };

test('mỗi lớp vẽ trong cùng lúc nằm trên một tấm canvas riêng, không tấm nào bị viết đè', () => {
  for (const still of [true, false]) {
    const drawn = [];
    for (let i = 0; i < 12; i++) layer(drawn, still);
    assert.equal(new Set(drawn).size, 12);
    assert.ok(drawn.every((el) => puts.get(el) === 1));
  }
});

test('khi diễn, tấm đã nghỉ đủ lâu thì được dùng lại để không tốn bộ nhớ', async () => {
  const first = []; layer(first, false);
  const seen = new Set(first);
  for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 20)); const one = []; layer(one, false); seen.add(one[0]); }
  assert.ok(seen.size < 18, `${seen.size} tấm`);
});

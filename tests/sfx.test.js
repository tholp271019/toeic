// Âm thanh hiệu ứng: bảng tiếng, công tắc, và luật nhường phần nghe. Tiếng nghe ra sao thì phải nghe bằng tai.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { STRIKE_KINDS } from '../js/boss-fx.js';
import { SOUNDS, lengthOf, play, setSound, silence, soundOn, wake, yieldTo } from '../js/sfx.js';

const saved = new Map();
globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
globalThis.document = { hidden: false };

// AudioContext giả: đếm số nốt được xếp lịch và ghi lại độ lớn của từng đường tiếng.
let started = 0;
const rooms = [];
const param = () => ({ value: 1, setValueAtTime() {}, cancelScheduledValues() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime(value) { this.value = value; } });
const node = (more) => ({ connect() {}, ...more });
globalThis.AudioContext = class {
  state = 'suspended';
  currentTime = 0;
  sampleRate = 100;
  destination = {};
  constructor() { AudioContext.last = this; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  createBuffer() { return { getChannelData: () => new Float32Array(100) }; }
  createGain() { const made = node({ gain: param() }); rooms.push(made); return made; }
  createBiquadFilter() { return node({ frequency: param() }); }
  createDynamicsCompressor() { return node(); }
  createOscillator() { return node({ frequency: param(), start() { started++; }, stop() {} }); }
  createBufferSource() { return node({ start() { started++; }, stop() {} }); }
};
const sounded = (run) => { const before = started; run(); return started - before; };

test('tiếng nào cũng dựng được, ngắn, và không nốt nào quá to', () => {
  const kinds = { right: [{ run: 1 }, { run: 3 }, { run: 5 }, { run: 40 }], tick: [{ left: 5 }, { left: 1 }], slash: [{ power: 1 }, { power: 9 }], finish: [{ share: 0 }, { share: 0.5 }, { share: 1 }] };
  for (const [name, make] of Object.entries(SOUNDS)) {
    for (const options of [undefined, ...(kinds[name] ?? [])]) {
      const notes = make(options);
      assert.ok(notes.length, `${name} không có nốt nào`);
      for (const { at, dur, from, to, vol } of notes) {
        for (const value of [at, dur, from, to, vol]) assert.ok(Number.isFinite(value), `${name} có số hỏng`);
        assert.ok(at >= 0 && dur > 0 && vol > 0 && vol <= 0.75, `${name}: at ${at}, dur ${dur}, vol ${vol}`);
        assert.ok(from >= 40 && to >= 40 && from < 12000 && to < 12000, `${name}: tần số ${from} → ${to}`);
      }
      assert.ok(lengthOf(notes) <= 2.6, `${name} dài ${lengthOf(notes)} giây`);
    }
  }
  assert.ok(lengthOf(SOUNDS.right()) < 0.5 && lengthOf(SOUNDS.wrong()) < 0.5, 'tiếng đúng, sai phải ngắn để kịp nghe giọng đọc');
});

test('đúng liên tiếp thì tiếng cao dần', () => {
  const pitch = (run) => SOUNDS.right({ run })[0].from;
  for (let run = 2; run <= 9; run++) assert.ok(pitch(run) > pitch(run - 1), `lần ${run} chưa cao hơn`);
  assert.equal(pitch(30), pitch(9));
});

test('đòn nào của boss cũng có tiếng riêng', () => {
  for (const kind of STRIKE_KINDS) assert.ok(SOUNDS[kind], `đòn "${kind}" chưa có tiếng`);
});

test('mọi tiếng được gọi trong app đều có trong bảng, và không tiếng nào bị bỏ quên', () => {
  const dir = new URL('../js/', import.meta.url);
  const names = new Set();
  for (const file of readdirSync(dir)) {
    const text = readFileSync(new URL(file, dir), 'utf8');
    if (!text.includes("'./sfx.js'")) continue;
    for (const [, first] of text.matchAll(/\b(?:play|sound)\(([^,()]*'[^,()]*)/g)) for (const [, name] of first.matchAll(/'(\w+)'/g)) names.add(name);
  }
  for (const name of names) assert.ok(SOUNDS[name], `thiếu tiếng "${name}"`);
  for (const name of Object.keys(SOUNDS)) assert.ok(names.has(name) || STRIKE_KINDS.includes(name), `không nơi nào dùng tiếng "${name}"`);
});

test('mặc định là bật, tắt thì nhớ và im hẳn', () => {
  assert.equal(soundOn(), true);
  assert.equal(play('right'), false, 'chưa chạm lần nào thì chưa được phát');
  wake();
  assert.ok(sounded(() => assert.equal(play('right'), true)) > 0);
  setSound(false);
  assert.equal(soundOn(), false);
  assert.equal(sounded(() => assert.equal(play('right'), false)), 0);
  setSound(true);
  assert.equal(soundOn(), true);
  assert.ok(sounded(() => play('right')) > 0);
  silence();
});

test('bài nghe đang phát thì hiệu ứng im, giọng đọc đang nói thì hiệu ứng nhỏ lại', async () => {
  let level = 1;
  yieldTo(() => level);
  const room = () => rooms.filter((r) => r.gain.value === level).length;
  level = 0;
  assert.equal(sounded(() => assert.equal(play('victory'), false)), 0, 'không được phát khi bài nghe đang chạy');
  level = 0.3;
  const before = room();
  assert.equal(play('victory'), true);
  assert.ok(room() > before, 'đường tiếng phải nhỏ theo');
  level = 1;
  rooms.length = 0;
  silence();
  play('victory');
  const own = rooms[0]; // đường tiếng vừa tạo cho lần phát này
  assert.equal(own.gain.value, 1);
  level = 0; // phần nghe bắt đầu giữa chừng
  await new Promise((resolve) => { setTimeout(resolve, 120); });
  assert.equal(own.gain.value, 0, 'tiếng đang vang phải tắt khi phần nghe bắt đầu');
  level = 1;
});

test('máy phát tiếng ngủ quên thì được gọi dậy ở lần chạm kế tiếp', async () => {
  AudioContext.last.state = 'interrupted'; // iPhone vừa có cuộc gọi
  const before = started;
  assert.equal(play('right'), false);
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  assert.ok(started > before, 'dậy kịp thì vẫn phát tiếng đó');
  silence();
});

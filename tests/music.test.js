// Nhạc nền khi đánh boss: bản nhạc viết đúng dạng, nhịp nối nhau khít, và luật nhường giọng đọc.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { TUNES, barLength, barOf, startMusic, stopMusic } from '../js/music.js';
import { hz, musicOn, setMusic, setSound, soundOn, wake, yieldTo } from '../js/sfx.js';

const saved = new Map();
globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
globalThis.document = { hidden: false };

let started = 0;
const gains = [];
const param = () => ({ value: 1, setValueAtTime() {}, cancelScheduledValues() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime(value) { this.value = value; } });
globalThis.AudioContext = class {
  state = 'running';
  sampleRate = 100;
  begin = performance.now();
  get currentTime() { return (performance.now() - this.begin) / 1000; }
  resume() { return Promise.resolve(); }
  createBuffer() { return { getChannelData: () => new Float32Array(100) }; }
  createGain() { const made = { gain: param(), connect() {} }; gains.push(made); return made; }
  createBiquadFilter() { return { frequency: param(), connect() {} }; }
  createDynamicsCompressor() { return { connect() {} }; }
  createOscillator() { return { frequency: param(), connect() {}, start() { started++; }, stop() {} }; }
  createBufferSource() { return { connect() {}, start() { started++; }, stop() {} }; }
};
const nap = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

test('mỗi bản nhạc có 16 nhịp, giai điệu đủ tám ô và rơi đúng hợp âm ở đầu nhịp', () => {
  for (const [name, tune] of Object.entries(TUNES)) {
    assert.equal(tune.chords.length, 16, name);
    assert.equal(tune.lead.length, 16, name);
    tune.lead.forEach((line, i) => {
      if (!line) return;
      const marks = line.split(' ');
      assert.equal(marks.length, 8, `${name}, nhịp ${i + 1}: ${marks.length} ô`);
      for (const mark of marks) assert.match(mark, /^(\d+|-|\.)$/);
      const [root, third] = tune.chords[i];
      const fits = (mark) => [0, third, 7].includes((Number(mark) - root + 24) % 12);
      const second = marks.slice(1).find((mark) => /\d/.test(mark)); // Jingle Bells có chỗ nốt đầu lơ lửng rồi về hợp âm ở nốt sau
      assert.ok(!/\d/.test(marks[0]) || fits(marks[0]) || (tune.soft && fits(second)), `${name}, nhịp ${i + 1}: nốt đầu lạc hợp âm`);
    });
  }
});

test('nốt nào cũng hợp lệ và nằm gọn trong nhịp, boss nổi giận thì nhanh và cao hơn', () => {
  for (const [name, tune] of Object.entries(TUNES)) {
    for (const rage of [false, true]) for (const shift of [0, 3, -2]) for (let i = 0; i < 16; i++) {
      for (const { at, dur, from, to, vol } of barOf(tune, i, { rage, shift })) {
        for (const value of [at, dur, from, to, vol]) assert.ok(Number.isFinite(value) && value >= 0, `${name}, nhịp ${i + 1} có số hỏng`);
        assert.ok(from >= 40 && to >= 40 && dur > 0 && vol <= 0.3);
        assert.ok(at + dur <= barLength(tune, rage) + 0.05, `${name}, nhịp ${i + 1}: nốt lấn sang nhịp sau`);
      }
    }
    assert.ok(barLength(tune, true) < barLength(tune, false));
    assert.ok(barOf(tune, 0, { rage: true })[0].from > barOf(tune, 0)[0].from);
    assert.deepEqual(barOf(tune, 16), barOf(tune, 0), 'hết bản thì lặp lại từ đầu');
  }
  assert.equal(Math.round(hz(69)), 440);
});

test('chỉ boss phần đọc và boss ngữ pháp có nhạc', () => {
  const text = readFileSync(new URL('../js/view-boss.js', import.meta.url), 'utf8');
  const parts = [...(/const TUNE = \{(.*)\};/.exec(text)[1]).matchAll(/(part\d|week)/g)].map(([part]) => part);
  assert.deepEqual(parts, ['part5', 'part6', 'part7']);
});

test('công tắc nhạc tách với công tắc hiệu ứng, giọng đọc cất lên thì nhạc im rồi trở lại', async () => {
  assert.equal(musicOn(), true);
  setSound(false);
  assert.equal(musicOn(), true, 'tắt hiệu ứng không được tắt nhạc');
  setMusic(false);
  setSound(true);
  assert.equal(musicOn(), false);
  assert.equal(soundOn(), true);

  let level = 1;
  yieldTo(() => level);
  wake();
  const el = { isConnected: true };
  startMusic('fight', { el });
  assert.equal(started, 0, 'đang tắt thì không xếp nốt nào');
  const { gain } = gains.at(-1);
  setMusic(true);
  await nap(100);
  assert.ok(started > 0 && gain.value > 0, 'bật giữa trận thì có nhạc');
  level = 0.3; // máy đang đọc một câu
  await nap(100);
  assert.equal(gain.value, 0, 'có giọng đọc thì nhạc phải im hẳn');
  level = 1;
  await nap(100);
  assert.ok(gain.value > 0, 'đọc xong thì nhạc trở lại');

  el.isConnected = false; // rời trận
  await nap(100);
  assert.equal(gain.value, 0);
  const before = started;
  await nap(150);
  assert.equal(started, before, 'rời trận rồi thì không xếp thêm nốt');
  stopMusic();
});

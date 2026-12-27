// Nhạc nền khi đánh boss phần đọc và boss ngữ pháp. Cũng tạo ngay trên máy như js/sfx.js: mỗi bản là 16 nhịp, chơi lặp lại, boss nổi giận thì nhanh hơn.
// Boss phần nghe không có nhạc. Có giọng đọc hay bài nghe cất lên thì nhạc im hẳn, đọc xong mới trở lại.
import { alone, hiss, hz, musicOn, output, perform, tone } from './sfx.js';

const LEVEL = 0.4; // nhỏ hơn hẳn hiệu ứng, để còn đọc được bài
const [DOWN, UP, STOP] = [0.08, 0.9, 0.3]; // giây để nhạc tắt khi phải nhường, trở lại, và dừng hẳn
const [TICK, AHEAD] = [60, 0.3]; // mili giây giữa hai lần dò, giây xếp lịch trước

const [MINOR, MAJOR] = [3, 4];
/**
 * `key`: nốt gốc. `chords`: mỗi nhịp một hợp âm [cách nốt gốc mấy nửa cung, thứ hay trưởng].
 * `lead`: giai điệu, mỗi nhịp tám ô; số là cách nốt gốc mấy nửa cung, `-` là ngân tiếp, `.` là nghỉ.
 */
export const TUNES = {
  fight: {
    beat: 132, key: 57,
    chords: [[0, MINOR], [0, MINOR], [-4, MAJOR], [-2, MAJOR], [0, MINOR], [0, MINOR], [-4, MAJOR], [-5, MAJOR], [5, MINOR], [0, MINOR], [-4, MAJOR], [3, MAJOR], [5, MINOR], [0, MINOR], [-5, MAJOR], [-5, MAJOR]],
    lead: ['', '', '', '', '12 . 15 . 14 12 . 10', '12 - - . . . . .', '15 . 12 . 8 . 12 .', '11 - - . 14 - - .',
      '17 - 15 17 20 - 17 .', '15 - 12 . 12 - - .', '15 - 14 12 8 - 12 .', '15 - - . 10 - 15 .', '17 - 15 17 20 - 17 .', '19 - 15 . 12 - - .', '11 - 14 . 19 - 14 .', '11 - - - . . . .'],
  },
  tower: {
    beat: 116, key: 52,
    chords: [[0, MINOR], [-4, MAJOR], [-2, MAJOR], [0, MINOR], [0, MINOR], [0, MINOR], [5, MINOR], [-5, MAJOR], [3, MAJOR], [-2, MAJOR], [5, MINOR], [0, MINOR], [-4, MAJOR], [-2, MAJOR], [-5, MAJOR], [-5, MAJOR]],
    lead: ['', '', '', '', '12 - . 14 15 - . .', '19 - - . 14 - . .', '17 - 20 . 17 - 12 .', '14 - - . 11 - - .',
      '19 - . 15 19 - . .', '17 - . 14 17 - . .', '20 - 17 . 12 - 17 .', '15 - - . 12 - - .', '15 - . 12 15 - . .', '14 - . 10 14 - 17 .', '19 - - . 14 - 11 .', '11 - - - . . . .'],
  },
};
const RAGE = { beat: 1.2, up: 2 }; // boss nổi giận: nhanh hơn 20%, cao hơn hai nửa cung, trống dày hơn

/** Độ dài một nhịp, tính bằng giây. */
export const barLength = ({ beat }, rage) => 240 / (beat * (rage ? RAGE.beat : 1));

/** Các nốt của nhịp thứ `index`, theo dạng của `perform`. `shift`: dời cả bản lên mấy nửa cung. */
export function barOf(tune, index, { rage = false, shift = 0 } = {}) {
  const at = index % tune.chords.length;
  const step = barLength(tune, rage) / 8;
  const base = tune.key + shift + (rage ? RAGE.up : 0);
  const [root, third] = tune.chords[at];
  const notes = [];
  for (let i = 0; i < 8; i++) { // trầm
    const note = base + root - 12 + [0, 0, 12, 0, 0, 0, 12, 7][i];
    notes.push(tone(i * step, step * 0.9, hz(note), { vol: 0.2, type: 'triangle' }), tone(i * step, step * 0.6, hz(note), { vol: 0.035 }));
  }
  const chord = [0, third, 7, 12, 7, third, 7, 12];
  const beats = rage ? 16 : 8;
  for (let i = 0; i < beats; i++) notes.push(tone((i * step * 8) / beats, (step * 5) / beats, hz(base + root + 12 + chord[i % 8]), { vol: 0.03 })); // rải hợp âm
  const line = tune.lead[at].split(' ');
  line.forEach((mark, i) => {
    if (!/\d/.test(mark)) return;
    let held = 1;
    while (line[i + held] === '-') held++;
    notes.push(tone(i * step, held * step * 0.95, hz(base + Number(mark)), { vol: 0.055 }), tone(i * step, held * step, hz(base + Number(mark)), { vol: 0.1, type: 'triangle' }));
  });
  for (const i of rage ? [0, 2, 4, 6] : [0, 4]) notes.push(tone(i * step, 0.12, 160, { to: 60, vol: 0.26, type: 'triangle' }), hiss(i * step, 0.03, 900, { vol: 0.12, type: 'lowpass' }));
  for (const i of [2, 6]) notes.push(hiss(i * step, 0.09, 1900, { vol: 0.16 }));
  for (let i = 0; i < beats; i++) if (rage || i % 2) notes.push(hiss((i * step * 8) / beats, 0.025, 7500, { vol: 0.07, type: 'highpass' }));
  return notes;
}

/* ---------- Phát lặp ---------- */

let now; // bản đang chơi

/**
 * Chơi bản `name` cho tới khi gọi stopMusic, hoặc khi `el` không còn trên màn hình. `bars`: chỉ chơi chừng ấy nhịp, để nghe thử.
 * Công tắc đang tắt thì vẫn giữ chỗ: bật lên giữa trận là có nhạc.
 */
export function startMusic(name, { rage = false, shift = 0, el, bars = Infinity }) {
  stopMusic();
  now = { tune: TUNES[name], rage, shift, el, bars, bar: 0, next: 0, level: 0 };
  now.timer = setInterval(tick, TICK);
  tick();
}

export function stopMusic() {
  if (!now) return;
  clearInterval(now.timer);
  fade(0, STOP);
  now = undefined;
}

function fade(level, seconds) {
  if (!now.gain || level === now.level) return;
  const { gain } = now.gain;
  const at = now.ctx.currentTime;
  gain.cancelScheduledValues(at);
  gain.setValueAtTime(gain.value, at);
  gain.linearRampToValueAtTime(level, at + seconds);
  now.level = level;
}

function tick() {
  if (!now.el.isConnected || (now.bar >= now.bars && now.next < now.ctx.currentTime)) return stopMusic();
  const line = output();
  if (!line) return; // máy phát tiếng chưa dậy, hoặc app đang bị che
  const { ctx, out } = line;
  if (!now.gain) {
    now.ctx = ctx;
    now.gain = ctx.createGain();
    now.gain.gain.value = 0;
    now.gain.connect(out);
  }
  const on = musicOn();
  fade(on && alone() ? LEVEL : 0, on && alone() ? (now.bar ? UP : STOP) : DOWN);
  if (!on) { now.next = 0; return; }
  if (now.next < ctx.currentTime) now.next = ctx.currentTime + 0.05;
  while (now.bar < now.bars && now.next - ctx.currentTime < AHEAD) {
    perform(ctx, now.gain, barOf(now.tune, now.bar++, now), now.next);
    now.next += barLength(now.tune, now.rage);
  }
}

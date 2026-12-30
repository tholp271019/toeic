// Âm thanh hiệu ứng: tạo ngay trên máy bằng Web Audio, không tải tệp nào. Mỗi tiếng là một danh sách nốt và tiếng rè, xem SOUNDS.
// Phần nghe luôn được nhường: bài nghe đang phát thì tắt hẳn hiệu ứng, giọng đọc đang nói thì hạ nhỏ. Xem yieldTo.
const [KEY, MUSIC] = ['toeic.sound', 'toeic.music'];
const VOLUME = 0.55;
const [FADE, WATCH] = [0.05, 40]; // giây để tắt dần khi phải nhường, mili giây giữa hai lần dò
const LATE = 250; // máy phát tiếng dậy chậm hơn chừng này mili giây thì bỏ tiếng đó

export const soundOn = () => localStorage.getItem(KEY) !== 'off';
/** Nhạc nền có công tắc riêng, xem js/music.js. */
export const musicOn = () => localStorage.getItem(MUSIC) !== 'off';

/* ---------- Bảng tiếng ---------- */

export const hz = (note) => 440 * 2 ** ((note - 69) / 12); // 60 là nốt đô giữa
/** Một nốt: bắt đầu ở giây `at`, dài `dur`, trượt từ tần số `from` tới `to`. */
export const tone = (at, dur, from, { to = from, vol = 0.2, type = 'square' } = {}) => ({ at, dur, from, to, vol, type });
/** Tiếng rè: gió, lửa, va đập. `type`: kiểu lọc. */
export const hiss = (at, dur, from, { to = from, vol = 0.3, type = 'bandpass' } = {}) => ({ at, dur, from, to, vol, type, noise: true });
/** Các nốt nối nhau, cách nhau `gap` giây. Nốt cuối ngân `last`. */
const tune = (at, gap, notes, { last = gap, ...how } = {}) => notes.map((note, i) => tone(at + i * gap, i === notes.length - 1 ? last : gap * 1.15, hz(note), how));
// Loa điện thoại không phát được tiếng quá trầm, nên cú nện luôn kèm một tiếng rè ở tầm giữa.
const thud = (at, vol = 0.4, from = 210) => [tone(at, 0.17, from, { to: 70, vol, type: 'triangle' }), hiss(at, 0.07, 700, { vol: vol * 0.9, type: 'lowpass' })];
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // thang năm cung: đúng càng dài thì tiếng càng cao, nốt nào đi với nhau cũng thuận tai

/** Tên tiếng → hàm trả về các nốt. */
export const SOUNDS = {
  /* Làm bài. `run`: số câu đúng liên tiếp. */
  right({ run = 1 } = {}) {
    const base = 72 + LADDER[Math.min(run, LADDER.length) - 1];
    const bright = run >= 3 ? [tone(0.15, 0.2, hz(base + 12), { vol: 0.09 })] : [];
    const party = run > 0 && run % 5 === 0 ? tune(0.22, 0.05, [base + 12, base + 16, base + 19, base + 24], { vol: 0.1, type: 'triangle', last: 0.25 }) : [];
    return [tone(0, 0.08, hz(base), { vol: 0.1 }), tone(0.075, 0.2, hz(base + 7), { vol: 0.1 }), tone(0.075, 0.24, hz(base + 7), { vol: 0.16, type: 'triangle' }), ...bright, ...party];
  },
  wrong: () => [tone(0, 0.12, hz(62), { to: hz(60), vol: 0.14 }), tone(0.11, 0.26, hz(57), { to: hz(50), vol: 0.15 }), tone(0.11, 0.26, hz(57), { to: hz(50), vol: 0.22, type: 'triangle' })],
  pair: () => [tone(0, 0.05, hz(79), { vol: 0.15 }), tone(0.05, 0.12, hz(84), { vol: 0.16 })],
  tick: ({ left = 5 } = {}) => [0, ...(left <= 3 ? [0.5] : [])].flatMap((at) => [tone(at, 0.035, left <= 3 ? 1650 : 1250, { vol: 0.2 }), hiss(at, 0.02, 3200, { vol: 0.25 })]),
  finish: ({ share = 1 } = {}) => (share >= 0.8 ? [...tune(0, 0.1, [72, 76, 79, 84], { vol: 0.13, last: 0.45 }), ...tune(0.3, 0.1, [64, 67], { vol: 0.2, type: 'triangle', last: 0.45 })]
    : share >= 0.5 ? tune(0, 0.13, [72, 76, 79], { vol: 0.2, type: 'triangle', last: 0.35 }) : tune(0, 0.15, [67, 64, 67], { vol: 0.2, type: 'triangle', last: 0.35 })),
  medal: () => [...tune(0, 0.07, [79, 83, 86, 91], { vol: 0.13, last: 0.4 }), ...tune(0.04, 0.07, [67, 71, 74, 79], { vol: 0.18, type: 'triangle', last: 0.45 })],

  /* Trận đánh boss */
  versus: () => [hiss(0, 0.3, 500, { to: 4200, vol: 0.3 }), ...thud(0.28, 0.5, 240), ...tune(0.3, 0.13, [48, 48, 55], { vol: 0.13, type: 'sawtooth', last: 0.5 })],
  enter: () => [...thud(0, 0.6, 190), hiss(0.02, 0.35, 420, { to: 120, vol: 0.5, type: 'lowpass' })],
  slash({ power = 1 } = {}) {
    const more = power > 3 ? [hiss(0.1, 0.1, 5200, { to: 1500, vol: 0.32 }), tone(0.12, 0.2, 700, { to: 110, vol: 0.12, type: 'sawtooth' })] : [];
    return [hiss(0, 0.11, 6000, { to: 1300, vol: 0.36 }), ...thud(0.06, 0.42 + Math.min(power, 5) * 0.03, 260), ...more];
  },
  hurt: () => [tone(0, 0.24, 520, { to: 110, vol: 0.26 }), hiss(0, 0.2, 2200, { to: 400, vol: 0.6, type: 'lowpass' }), ...thud(0, 0.3, 240)],
  guard: () => [tone(0, 0.4, 1568, { vol: 0.13, type: 'triangle' }), tone(0, 0.3, 2349, { vol: 0.09, type: 'triangle' }), tone(0.03, 0.22, 3136, { vol: 0.05 }), hiss(0, 0.04, 4200, { vol: 0.3 })],
  spell: () => tune(0, 0.055, [57, 61, 65, 69, 73, 77, 81], { vol: 0.19, type: 'sawtooth', last: 0.3 }),
  rage: () => [tone(0, 0.55, 82, { to: 168, vol: 0.36, type: 'sawtooth' }), tone(0.55, 0.45, 168, { to: 70, vol: 0.36, type: 'sawtooth' }), hiss(0, 1, 350, { to: 900, vol: 0.51, type: 'lowpass' }), ...tune(0.08, 0.14, [69, 75, 69, 75, 69, 75], { vol: 0.14 })],
  heart: () => [0, 0.85].flatMap((at) => [[at, 1], [at + 0.2, 0.7]]).flatMap(([at, part]) => [...thud(at, 0.4 * part, 190), hiss(at, 0.09, 420, { vol: 0.6 * part })]),
  burst: () => [hiss(0, 0.3, 2600, { to: 180, vol: 0.5, type: 'lowpass' }), tone(0, 0.24, 190, { to: 60, vol: 0.32, type: 'triangle' })],
  fall: () => [tone(0, 1.35, 620, { to: 70, vol: 0.13 }), ...thud(1.45, 0.65, 200), hiss(1.45, 0.35, 500, { to: 120, vol: 0.45, type: 'lowpass' })],
  victory: () => [...tune(0, 0.11, [67, 72, 76, 79], { vol: 0.18 }), tone(0.46, 0.2, hz(76), { vol: 0.18 }), tone(0.66, 0.11, hz(79), { vol: 0.18 }), tone(0.79, 0.95, hz(84), { vol: 0.2 }),
    ...tune(0, 0.23, [48, 55, 52], { vol: 0.36, type: 'triangle', last: 0.3 }), ...[60, 64, 67].map((note) => tone(0.79, 0.95, hz(note), { vol: 0.18, type: 'triangle' })), ...tune(1.05, 0.06, [88, 91, 96, 100], { vol: 0.07, last: 0.4 })],
  // Tám chữ GAME OVER rơi xuống từng chữ, rồi tới các nốt đi xuống.
  over: () => [...Array.from({ length: 8 }, (_, i) => thud(0.62 + i * 0.1, 0.24, 180)).flat(), ...tune(0, 0.2, [69, 67, 65, 64], { vol: 0.16, last: 0.4 }), ...[45, 52, 60].map((note) => tone(1.5, 1, hz(note), { to: hz(note - 0.4), vol: 0.21, type: 'triangle' }))],

  /* Đòn của boss: phần bay tới, còn lúc trúng thì tới tiếng hurt hoặc guard. Độ dài khớp với js/boss-fx.js. */
  beam: () => [tone(0, 0.3, 320, { to: 1500, vol: 0.1, type: 'sawtooth' }), tone(0.3, 0.34, 1500, { to: 260, vol: 0.15, type: 'sawtooth' }), hiss(0.3, 0.3, 3200, { to: 900, vol: 0.2 })],
  feathers: () => Array.from({ length: 9 }, (_, i) => hiss(i * 0.045, 0.06, 2600 + (i % 3) * 900, { to: 1700, vol: 0.55 })),
  fire: () => [hiss(0, 0.5, 350, { to: 1500, vol: 0.55, type: 'lowpass' }), tone(0, 0.48, 110, { to: 220, vol: 0.13, type: 'sawtooth' }), hiss(0.12, 0.3, 2400, { to: 1200, vol: 0.14 })],
  rings: () => [0, 0.11, 0.22, 0.33].map((at, i) => tone(at, 0.15, 640 - i * 60, { to: 300 - i * 30, vol: 0.22, type: 'triangle' })),
  bite: () => [hiss(0, 0.26, 300, { to: 1900, vol: 0.34 }), ...thud(0.27, 0.6, 250), ...[0.27, 0.31, 0.35].map((at) => hiss(at, 0.03, 2600, { vol: 0.42 }))],
  paper: () => Array.from({ length: 11 }, (_, i) => hiss(i * 0.042, 0.035, 3400 + ((i * 7) % 5) * 700, { vol: 0.32, type: 'highpass' })),
  books: () => [0, 0.13, 0.26].flatMap((at, i) => [hiss(at, 0.13, 700, { to: 1700, vol: 0.24 }), ...thud(at + 0.17, 0.3, 230 - i * 25)]),
  claws: () => [0, 0.07, 0.14].map((at) => hiss(at, 0.12, 6500, { to: 1400, vol: 0.55 })),
  words: () => [76, 72, 74, 69, 71, 67].map((note, i) => tone(i * 0.075, 0.06, hz(note), { to: hz(note - 5), vol: 0.2 })),
  // Kỹ năng của người chơi: mỗi hệ một tiếng bay tới, `late` giây sau thì tiếng trúng đích. Xem js/skill-fx.js.
  skill({ set = 'blaze', late = 0.3, power = 1 } = {}) {
    const fly = {
      blaze: [hiss(0, late + 0.1, 500, { to: 1900, vol: 0.42, type: 'lowpass' }), tone(0, late + 0.06, 130, { to: 330, vol: 0.1, type: 'sawtooth' })],
      tide: [hiss(0, late + 0.12, 900, { to: 2600, vol: 0.34 }), ...[0, 1, 2].map((i) => tone((late * i) / 3, 0.09, 420 + i * 130, { to: 760 + i * 160, vol: 0.14, type: 'triangle' }))],
      storm: [hiss(0, late + 0.05, 5200, { to: 2200, vol: 0.24 }), ...[0, 1, 2, 3].map((i) => tone((late * i) / 4, 0.04, 1300 - (i % 2) * 500, { to: 300, vol: 0.1, type: 'sawtooth' }))],
      grove: [hiss(0, late + 0.08, 380, { to: 900, vol: 0.5, type: 'lowpass' }), ...[0, 1, 2].map((i) => hiss((late * i) / 3, 0.06, 2300 - i * 350, { vol: 0.26 }))],
      cosmos: tune(0, Math.max(0.035, late / 6), [72, 76, 79, 83, 86, 91], { vol: 0.12, type: 'triangle', last: 0.24 }),
    }[set];
    return [...fly, ...thud(late, 0.44 + Math.min(power, 5) * 0.03, 250), hiss(late, 0.26, { blaze: 1500, tide: 3000, storm: 6000, grove: 800, cosmos: 4200 }[set], { to: 220, vol: 0.42 })];
  },

  // Vạn Kiếm Quy Tông: kiếm rút khỏi vỏ hàng loạt, vun vút bay đi, rồi cự kiếm giáng xuống ở giây `late`.
  ult: ({ late = 1.7 } = {}) => [
    ...tune(0.05, late / 13, [62, 69, 74, 77, 81, 86], { vol: 0.1, type: 'triangle', last: 0.5 }), ...Array.from({ length: 6 }, (_, i) => tone(0.1 + i * 0.07, 0.16, 2100 + (i % 3) * 420, { to: 2600 + (i % 3) * 420, vol: 0.06 })),
    ...Array.from({ length: 11 }, (_, i) => hiss(late * 0.5 + i * late * 0.04, 0.09, 5200 - (i % 4) * 700, { to: 1500, vol: 0.32 })), tone(late * 0.82, late * 0.18, 1500, { to: 180, vol: 0.14, type: 'sawtooth' }),
    ...thud(late, 0.6, 190), hiss(late, 0.7, 5200, { to: 160, vol: 0.55 }), ...[50, 57, 62, 69].map((note) => tone(late + 0.03, 0.8, hz(note), { vol: 0.13, type: 'triangle' }))],

  /* Mở rương */
  shake: () => Array.from({ length: 9 }, (_, i) => [hiss(i * 0.11, 0.045, 1500 + (i % 2) * 700, { vol: 0.42 }), tone(i * 0.11, 0.05, 200 + i * 28, { vol: 0.13 })]).flat(),
  open: () => [...thud(0, 0.3, 260), ...tune(0.04, 0.055, [72, 76, 79, 84, 88, 91], { vol: 0.09, last: 0.5 }), ...tune(0.04, 0.055, [60, 64, 67, 72, 76, 79], { vol: 0.15, type: 'triangle', last: 0.6 })],
  coin: () => [tone(0, 0.05, hz(86), { vol: 0.14 }), tone(0.05, 0.22, hz(93), { vol: 0.15 })],
};

/** Một tiếng dài mấy giây. */
export const lengthOf = (notes) => Math.max(...notes.map(({ at, dur }) => at + dur));

/* ---------- Phát ---------- */

const breaths = new WeakMap(); // mỗi AudioContext một đoạn rè, dùng lại cho mọi tiếng
function breath(ctx) {
  if (!breaths.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    breaths.set(ctx, buffer);
  }
  return breaths.get(ctx);
}

/** Xếp lịch phát các nốt vào `out`, bắt đầu từ giây `when` của `ctx`. */
export function perform(ctx, out, notes, when = ctx.currentTime) {
  for (const { at, dur, from, to, vol, type, noise } of notes) {
    const [begin, end] = [when + at, when + at + dur];
    const source = noise ? ctx.createBufferSource() : ctx.createOscillator();
    const pitch = noise ? ctx.createBiquadFilter() : source;
    const gain = ctx.createGain();
    if (noise) { source.buffer = breath(ctx); source.loop = true; source.connect(pitch); }
    pitch.type = type;
    pitch.frequency.setValueAtTime(from, begin);
    pitch.frequency.exponentialRampToValueAtTime(to, end);
    // Lên nhanh, xuống dần về 0, để không có tiếng lách tách ở hai đầu.
    gain.gain.setValueAtTime(0, begin);
    gain.gain.linearRampToValueAtTime(vol, begin + 0.005);
    gain.gain.setValueAtTime(vol, begin + Math.max(0.006, dur * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0008, end);
    pitch.connect(gain);
    gain.connect(out);
    source.start(begin);
    source.stop(end + 0.01);
  }
}

const others = []; // những thứ được nhường, xem yieldTo
/** `level()`: trả về 0 khi phải im hẳn, một số nhỏ khi phải nói khẽ, 1 khi không vướng gì. */
export const yieldTo = (level) => others.push(level);
const levelNow = () => Math.min(1, ...others.map((level) => level()));
/** Không có bài nghe hay giọng đọc nào đang cất lên. */
export const alone = () => levelNow() === 1;

let ctx;
let master;
let room; // các tiếng đang vang đi chung một đường, để hạ xuống cùng lúc
let loud = 0; // độ lớn hiện tại của `room`
let until = 0; // giây mà tiếng cuối cùng tắt
let watcher;

function setLevel(level) {
  if (level === loud) return;
  const now = ctx.currentTime;
  if (!room) {
    room = ctx.createGain();
    room.gain.value = level;
    room.connect(master);
  } else {
    room.gain.cancelScheduledValues(now);
    room.gain.setValueAtTime(loud, now);
    room.gain.linearRampToValueAtTime(level, now + FADE);
  }
  loud = level;
  if (!level) { room = undefined; until = 0; } // bỏ luôn đường này: các nốt còn xếp lịch ở đó không vang lại nữa
}
/** Tắt dần mọi tiếng đang vang, ví dụ khi người học bỏ qua màn diễn. */
export const silence = () => setLevel(0);

/** Còn tiếng đang vang thì cứ dò xem phần nghe đã bắt đầu hay đã xong chưa. */
function watch() {
  watcher ??= setInterval(() => {
    if (room) setLevel(levelNow());
    if (!room || ctx.currentTime > until) { clearInterval(watcher); watcher = undefined; }
  }, WATCH);
}

/** Phát một tiếng trong SOUNDS. Trả về false khi không phát: đã tắt, chưa chạm lần nào, đang ở app khác, hoặc bài nghe đang phát. */
export function play(name, options) {
  if (!ctx || !soundOn() || document.hidden) return false;
  if (ctx.state !== 'running') { // vừa được đánh thức ở lần chạm này: chờ một nhịp, muộn quá thì thôi
    const asked = performance.now();
    ctx.resume().then(() => { if (ctx.state === 'running' && performance.now() - asked < LATE) play(name, options); }).catch(() => {});
    return false;
  }
  const level = levelNow();
  if (!level) return false;
  setLevel(level);
  const notes = SOUNDS[name](options);
  perform(ctx, room, notes);
  until = Math.max(until, ctx.currentTime + lengthOf(notes));
  watch();
  return true;
}

/** Đường tiếng chung cho nhạc nền: { ctx, out }, hoặc undefined khi máy phát tiếng chưa chạy. */
export const output = () => (ctx?.state === 'running' && !document.hidden ? { ctx, out: master } : undefined);

/** Còn bao nhiêu mili giây nữa thì các tiếng đang vang dứt hẳn. */
export const ringing = () => (ctx ? Math.max(0, until - ctx.currentTime) * 1000 : 0);

/** Trình duyệt chỉ cho phát tiếng sau một lần chạm, và iPhone có thể ngắt giữa chừng khi có cuộc gọi. Nên lần chạm nào cũng đánh thức lại. */
export function wake() {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Context || !(soundOn() || musicOn())) return;
  if (!ctx) {
    ctx = new Context();
    const guard = ctx.createDynamicsCompressor(); // nhiều tiếng chồng nhau thì nén lại, không bị vỡ
    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(guard);
    guard.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function setSound(on) {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) wake(); else silence();
}
export function setMusic(on) {
  localStorage.setItem(MUSIC, on ? 'on' : 'off');
  if (on) wake();
}
/** Gọi một lần lúc mở app. */
export function startSounds() {
  for (const type of ['click', 'touchend', 'keydown']) addEventListener(type, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
}

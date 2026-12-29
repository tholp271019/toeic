// Phần nghe và hình của một câu hỏi. Bài nghe không có file thì máy đọc lời thoại thay.
import * as store from './store.js';
import { yieldTo } from './sfx.js';
import { canSpeak, hush, speakScript, speed, speedPicker } from './speech.js';
import { h, icon, toast } from './ui.js';

// Part 1 và 2: đề chỉ phát tiếng, không in câu hỏi và đáp án. Part 3 và 4: có in câu hỏi, lời thoại thì không.
const PROMPTS = { part1: 'Nghe rồi chọn câu tả đúng hình.', part2: 'Nghe câu hỏi rồi chọn câu đáp.' };
const TALKS = ['part3', 'part4'];
const ONCE = 'Chỉ phát một lần.';
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';

// Dùng chung một thẻ audio: iOS chỉ cho phát tự động trên thẻ đã được phát trong một lần chạm.
const audio = globalThis.Audio && new Audio();
// Trình phát đang hiện: { key, el, free, ended, onended }, giữ lại giữa các câu chung một đoạn nghe. `free()`: bỏ giới hạn phát một lần.
let current = {};
const finished = () => { current.ended = true; const run = current.onended; current.onended = null; run?.(); };
/** Trả lời xong thì được nghe lại thoải mái, dù câu đó chỉ phát một lần. */
export const freeListening = () => { current.answered = true; current.free?.(); };
/** Chạy `run` khi đoạn đang phát được nghe hết, hoặc ngay lập tức khi đã nghe hết từ trước. */
export const whenHeard = (run) => { if (current.ended) run(); else current.onended = run; };
let url;
let reading = false; // máy đang đọc lời thoại thay cho file nghe
// Đang phát, hoặc sắp phát mà chưa trả lời, thì hiệu ứng im hẳn để không lấn phần nghe.
yieldTo(() => (reading || (url && !audio.paused && !audio.ended) || (current.key && !current.ended && !current.answered) ? 0 : 1));

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function stopListening() {
  hush();
  current = {};
  reading = false;
  if (!audio) return;
  audio.pause();
  if (url) URL.revokeObjectURL(url);
  url = undefined;
}

/** Gọi trong lúc người dùng chạm vào nút mở bài, để câu đầu tự phát được trên iOS. */
export function unlockAudio() {
  audio.src = SILENCE;
  audio.play().catch(() => {});
}

function shell(kind, note, onplay, ...middle) {
  const play = h('button', { type: 'button', class: 'play', 'aria-label': 'Phát', onclick: onplay }, icon('play'));
  const el = h('div', { class: `player ${kind}` }, play, ...middle, note && h('p', { class: 'muted small' }, note));
  const show = (on) => {
    play.replaceChildren(icon(on ? 'pause' : 'play'));
    play.setAttribute('aria-label', on ? 'Dừng' : 'Phát');
  };
  return { el, show, lock: (on) => { play.disabled = Boolean(on); } };
}

/** `once`: chỉ phát một lần, không tua, không chỉnh tốc độ, như trong phòng thi. `fixed`: tốc độ bắt buộc. */
function filePlayer(name, once, fixed) {
  const time = h('span', { class: 'time' }, '0:00');
  const rate = () => fixed ?? (once ? 1 : speed());
  let single = once;
  const bar = h('input', { type: 'range', inert: once, min: 0, max: 100, step: 0.1, value: 0, 'aria-label': 'Vị trí đang nghe', oninput: () => { audio.currentTime = Number(bar.value); draw(); } });
  const start = () => { hush(); return audio.play(); };
  const { el, show, lock } = shell('', once && ONCE, () => {
    if (audio.paused) start().catch(() => toast('Không phát được file nghe này.'));
    else audio.pause();
  }, h('div', { class: 'track' }, bar, time), !once && !fixed && speedPicker(() => { audio.defaultPlaybackRate = audio.playbackRate = rate(); }));

  function draw() {
    const length = Number.isFinite(audio.duration) ? audio.duration : 0;
    bar.max = length || 100;
    bar.value = audio.currentTime;
    bar.setAttribute('aria-valuetext', `${clock(audio.currentTime)} trên ${clock(length)}`);
    time.textContent = `${clock(audio.currentTime)} / ${clock(length)}`;
  }

  (async () => {
    const blob = await store.readMedia(name);
    if (current.el !== el) return; // đã sang câu khác
    url = URL.createObjectURL(blob);
    audio.ontimeupdate = audio.onloadedmetadata = audio.ondurationchange = draw;
    audio.onplay = () => { show(true); lock(single); };
    audio.onpause = () => { show(false); lock(single && audio.ended); }; // bị ngắt giữa chừng thì vẫn bấm nghe tiếp được
    audio.onended = () => { lock(single); finished(); };
    audio.src = url;
    audio.defaultPlaybackRate = audio.playbackRate = rate();
    await start().catch(() => {}); // máy không cho tự phát thì còn nút Phát
  })().catch(() => toast('Không mở được file nghe này.'));
  return { el, free: () => { single = false; lock(false); bar.inert = false; } };
}

function voicePlayer(text, note, once, fixed) {
  let playing = false;
  let single = once;
  const mark = (on) => { playing = on; show(on); lock(single); if (current.el === el) reading = on; };
  const read = () => { mark(true); speakScript(text, () => { mark(false); if (current.el === el) finished(); }, fixed); };
  const { el, show, lock } = shell('voice', once ? `${ONCE} ${note}` : note, () => {
    if (!playing) return read();
    hush();
    mark(false);
  }, h('span', { class: 'track' }, 'Máy đọc'), !once && !fixed && speedPicker(read));
  // Đọc sau khi trình phát này đã thành `current`, vì máy không có giọng thì báo xong ngay.
  queueMicrotask(read);
  return { el, free: () => { single = false; lock(false); } };
}

/* ---------- Băng nghe của bài thi thật ---------- */

/** Part 1 và 2: đề không in câu hỏi và đáp án, chỉ có lời nhắc này. */
export const promptOf = (q) => PROMPTS[q.type];
/** Chữ để máy đọc khi không có file nghe. */
const linesOf = (q) => (PROMPTS[q.type] ? [q.type === 'part2' && q.question, ...q.choices.map((text, i) => `${'ABCD'[i]}. ${text}`)].filter(Boolean).join('\n') : q.passage);
/** File của băng đang bị ngắt giữa chừng, vì có cuộc gọi hay app vừa bị ẩn. */
export const tapeCut = () => Boolean(url) && audio.paused && !audio.ended;

/**
 * Phát một bước của băng, xem runTape trong js/tape.js: một file, hoặc đoạn nghe của câu `main`. `late`: vào muộn mấy giây thì bỏ qua chừng ấy.
 * Không có trình phát để bấm: băng chạy một mạch như trong phòng thi.
 */
export function playStep({ file, main }, late, { started, ended, blocked }) {
  stopListening();
  const turn = { key: 'tape' };
  current = turn; // hiệu ứng im hẳn suốt bài nghe
  const mine = () => current === turn;
  const name = file ?? main.audio;
  if (!name || !store.media.has(name)) {
    const lines = main && linesOf(main);
    if (!lines || !canSpeak()) { queueMicrotask(() => mine() && ended()); return; }
    reading = true;
    started();
    speakScript(lines, () => { if (mine()) { reading = false; ended(); } }, 1);
    return;
  }
  audio.ontimeupdate = audio.onloadedmetadata = audio.ondurationchange = audio.onplay = audio.onpause = null;
  (async () => {
    const blob = await store.readMedia(name);
    if (!mine()) return;
    url = URL.createObjectURL(blob);
    audio.onended = () => { if (mine()) ended(); };
    audio.src = url;
    audio.defaultPlaybackRate = audio.playbackRate = 1;
    try {
      await audio.play();
    } catch (error) {
      if (!mine()) return;
      if (error.name === 'NotAllowedError') { blocked(); return; }
      throw error;
    }
    if (!mine()) return;
    const over = late - audio.duration;
    if (over >= 0) { audio.pause(); ended(over); return; }
    if (late > 0.5) audio.currentTime = late; // chênh vài phần mười giây thì khỏi tua
    started(audio.duration);
  })().catch(() => { if (mine()) ended(); }); // file hỏng thì băng vẫn đi tiếp
}

function keep(key, make) {
  if (current.key !== key) {
    stopListening();
    current = { key, ...make() };
  }
  return current.el;
}

/**
 * Phần nghe của một câu: { player, prompt }. `prompt` có khi đề không in câu hỏi và đáp án.
 * Trả về null khi câu này để đọc, hoặc máy không có cách nào phát tiếng. `once`: chỉ phát một lần, `rate`: tốc độ bắt buộc.
 */
export function listening(q, { once = false, rate } = {}) {
  const prompt = PROMPTS[q.type];
  const talk = TALKS.includes(q.type) && (q.passage || q.audio);
  if (!prompt && !talk) return null;
  if (q.audio && store.media.has(q.audio)) return { prompt, player: keep(`${once}:${rate}:${q.audio}`, () => filePlayer(q.audio, once, rate)) };
  const lines = linesOf(q);
  if (!lines || !canSpeak()) return null;
  const note = q.audio ? 'Máy này chưa có file nghe của câu này nên máy đọc thay. Vào Dữ liệu để tải hoặc nạp gói ZIP.' : 'Sách không có file nghe cho câu này nên máy đọc thay.';
  return { prompt, player: keep(`${once}:${rate}:${lines}`, () => voicePlayer(lines, note, once, rate)) };
}

/* ---------- Hình ---------- */

let shown = {}; // hình đang hiện, giữ lại để không nháy khi vẽ lại câu

export function picture(name) {
  if (shown.name === name) return shown.el;
  if (!store.media.has(name)) return h('p', { class: 'note bad' }, 'Máy này chưa có hình của câu này. Vào Dữ liệu để tải hoặc nạp gói ZIP.');
  const el = h('img', { class: 'picture', alt: 'Hình của câu hỏi', draggable: 'false' });
  shown = { name, el };
  loadPicture(el, name);
  return el;
}

export function loadPicture(el, name) {
  store.readMedia(name).then((blob) => {
    const address = URL.createObjectURL(blob);
    el.onload = el.onerror = () => URL.revokeObjectURL(address);
    el.src = address;
  }).catch(() => { el.alt = 'Không mở được hình này'; });
}

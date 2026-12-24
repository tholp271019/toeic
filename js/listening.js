// Phần nghe và hình của một câu hỏi. Bài nghe không có file thì máy đọc lời thoại thay.
import * as store from './store.js';
import { canSpeak, hush, speakScript, speed, speedPicker } from './speech.js';
import { h, icon, toast } from './ui.js';

// Part 1 và 2: đề chỉ phát tiếng, không in câu hỏi và đáp án. Part 3 và 4: có in câu hỏi, lời thoại thì không.
const PROMPTS = { part1: 'Nghe rồi chọn câu tả đúng hình.', part2: 'Nghe câu hỏi rồi chọn câu đáp.' };
const TALKS = ['part3', 'part4'];
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';

// Dùng chung một thẻ audio: iOS chỉ cho phát tự động trên thẻ đã được phát trong một lần chạm.
const audio = globalThis.Audio && new Audio();
let current = {}; // trình phát đang hiện: { key, el }, giữ lại giữa các câu chung một đoạn nghe
let url;

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function stopListening() {
  hush();
  current = {};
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
  return { el, show };
}

function filePlayer(name) {
  const time = h('span', { class: 'time' }, '0:00');
  const bar = h('input', { type: 'range', min: 0, max: 100, step: 0.1, value: 0, 'aria-label': 'Vị trí đang nghe', oninput: () => { audio.currentTime = Number(bar.value); draw(); } });
  const start = () => { hush(); return audio.play(); };
  const { el, show } = shell('', '', () => {
    if (audio.paused) start().catch(() => toast('Không phát được file nghe này.'));
    else audio.pause();
  }, h('div', { class: 'track' }, bar, time), speedPicker(() => { audio.defaultPlaybackRate = audio.playbackRate = speed(); }));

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
    audio.onplay = () => show(true);
    audio.onpause = () => show(false);
    audio.src = url;
    audio.defaultPlaybackRate = audio.playbackRate = speed();
    await start().catch(() => {}); // máy không cho tự phát thì còn nút Phát
  })().catch(() => toast('Không mở được file nghe này.'));
  return el;
}

function voicePlayer(text, note) {
  let playing = false;
  const mark = (on) => { playing = on; show(on); };
  const read = () => { mark(true); speakScript(text, () => mark(false)); };
  const { el, show } = shell('voice', note, () => {
    if (!playing) return read();
    hush();
    mark(false);
  }, h('span', { class: 'track' }, 'Máy đọc'), speedPicker(read));
  read();
  return el;
}

function keep(key, make) {
  if (current.key !== key) {
    stopListening();
    current.key = key;
    current.el = make();
  }
  return current.el;
}

/**
 * Phần nghe của một câu: { player, prompt }. `prompt` có khi đề không in câu hỏi và đáp án.
 * Trả về null khi câu này để đọc, hoặc máy không có cách nào phát tiếng.
 */
export function listening(q) {
  const prompt = PROMPTS[q.type];
  const talk = TALKS.includes(q.type) && (q.passage || q.audio);
  if (!prompt && !talk) return null;
  if (q.audio && store.media.has(q.audio)) return { prompt, player: keep(q.audio, () => filePlayer(q.audio)) };
  const lines = prompt
    ? [q.type === 'part2' && q.question, ...q.choices.map((text, i) => `${'ABCD'[i]}. ${text}`)].filter(Boolean).join('\n')
    : q.passage;
  if (!lines || !canSpeak()) return null;
  const note = q.audio ? 'Máy này chưa có file nghe của câu này. Nạp gói ZIP của sách để nghe bản gốc.' : 'Câu này không kèm file nghe.';
  return { prompt, player: keep(lines, () => voicePlayer(lines, note)) };
}

/* ---------- Hình ---------- */

let shown = {}; // hình đang hiện, giữ lại để không nháy khi vẽ lại câu

export function picture(name) {
  if (shown.name === name) return shown.el;
  if (!store.media.has(name)) return h('p', { class: 'note bad' }, 'Máy này chưa có hình của câu này. Hãy nạp gói ZIP của sách.');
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

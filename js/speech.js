// Đọc tiếng Anh bằng giọng có sẵn trong máy (Web Speech API): không cần mạng, không cần tài khoản.
import { yieldTo } from './sfx.js';
import { h, icon, toast } from './ui.js';

const KEY_ACCENT = 'toeic.accent';
const KEY_AUTO = 'toeic.autoSpeak';
const KEY_TALK = 'toeic.autoTalk';
const KEY_SPEED = 'toeic.speed';
const SLOW = 0.6; // nút Nghe chậm
const CLEAR = 0.85; // bài phát âm: đọc chậm hơn một chút, luôn giọng Mỹ cho khớp phiên âm
/** Các tốc độ đọc: [số lần so với bình thường, tên]. */
export const SPEEDS = [[0.5, 'Rất chậm'], [0.75, 'Chậm'], [1, 'Bình thường'], [1.25, 'Nhanh'], [1.5, 'Rất nhanh']];
const ACCENTS = { 'en-US': 'Mỹ', 'en-GB': 'Anh', 'en-AU': 'Úc', 'en-CA': 'Canada' }; // bốn giọng trong đề TOEIC
const synth = globalThis.speechSynthesis;
const SOFT = 0.3; // máy đang đọc thì hiệu ứng nhỏ lại còn chừng này
yieldTo(() => (synth?.speaking ? SOFT : 1));

// iOS và macOS liệt kê cả giọng đùa vui lẫn giọng máy cũ, nghe rất khó hiểu.
const POOR = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const NATURAL = /natural|premium|enhanced|siri/i;
const KNOWN = /^(samantha|ava|allison|susan|zoe|evan|nathan|joelle|noelle|tom|daniel|kate|serena|stephanie|jamie|arthur|martha|oliver|karen|lee|matilda|catherine|gordon|google|microsoft)\b/i;

const langOf = (voice) => voice.lang.replace('_', '-');
const usable = (voices, online) => voices.filter((v) => /^en\b/i.test(langOf(v)) && !POOR.test(v.name) && (v.localService || online));

/** Giọng tốt nhất cho một vùng, hoặc undefined nếu máy không có. */
export function pickVoice(voices, lang, online = true) {
  // Giọng đa ngôn ngữ tự đoán tiếng, nên dễ đọc nhầm một từ đứng riêng.
  const score = (v) => (/multilingual/i.test(v.name) ? -3 : 0) + (NATURAL.test(v.name) ? 4 : 0) + (KNOWN.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
  return usable(voices, online).filter((v) => langOf(v) === lang).sort((a, b) => score(b) - score(a))[0];
}

const voicesNow = () => usable(synth?.getVoices() ?? [], navigator.onLine);
/** Các vùng có giọng trên máy này: [['en-US', 'Mỹ'], …]. */
export const accents = () => Object.entries(ACCENTS).filter(([lang]) => voicesNow().some((v) => langOf(v) === lang));
/** Danh sách giọng có thể tới muộn, nên khi còn trống thì cứ coi như đọc được. */
export const canSpeak = () => Boolean(synth) && (!synth.getVoices().length || voicesNow().length > 0);
/** Trên iPhone là true. Edge và Chrome trên máy tính thường chỉ có giọng qua mạng. */
export const speaksOffline = () => voicesNow().some((v) => v.localService);
export const onVoicesReady = (run) => synth?.addEventListener?.('voiceschanged', run, { once: true });

export const accent = () => localStorage.getItem(KEY_ACCENT) ?? 'en-US';
export const autoSpeak = () => localStorage.getItem(KEY_AUTO) !== 'off';
export const setAutoSpeak = (on) => localStorage.setItem(KEY_AUTO, on ? 'on' : 'off');
/** Nhân vật ở TOEIC Town có tự đọc lời thoại không. */
export const autoTalk = () => localStorage.getItem(KEY_TALK) !== 'off';
export const setAutoTalk = (on) => localStorage.setItem(KEY_TALK, on ? 'on' : 'off');
export const speed = () => {
  const saved = Number(localStorage.getItem(KEY_SPEED));
  return SPEEDS.some(([value]) => value === saved) ? saved : 1;
};
export const setSpeed = (value) => localStorage.setItem(KEY_SPEED, value);
export const speedText = (value) => `${String(value).replace('.', ',')}×`;
export function setAccent(value) {
  localStorage.setItem(KEY_ACCENT, value);
  newVoice();
}

let lang = 'en-US';
/** Gọi khi sang từ mới. Ở chế độ trộn giọng, mỗi từ một giọng, còn nghe lại thì vẫn giọng cũ. */
export function newVoice() {
  const all = accents().map(([code]) => code);
  lang = accent() === 'mix' ? all[Math.floor(Math.random() * all.length)] ?? 'en-US' : accent();
}

let timer;
let watchdog;
let quietUntil = 0;
let current; // giữ tham chiếu, nếu không một số trình duyệt dọn mất câu đang đọc và không báo kết thúc
let warned = false;

export function hush() {
  clearTimeout(timer);
  clearTimeout(watchdog);
  if (synth?.speaking || synth?.pending) {
    synth.cancel(); // hàng đợi có thể kẹt trên iOS, nên luôn xóa trước khi đọc câu mới
    quietUntil = Date.now() + 90; // đọc ngay sau khi hủy thì có trình duyệt bỏ qua
  }
}

function help() {
  if (warned) return;
  warned = true;
  toast('Không nghe thấy? Tăng âm lượng và thử tắt chế độ im lặng.');
}

/** `asked`: người dùng vừa bấm nút nghe, nên cần báo khi không phát được. `clear`: đọc rõ từng âm, dùng ở bài phát âm. */
export function speak(text, { slow = false, asked = false, clear = false, el } = {}) {
  if (!synth) return;
  hush();
  const voices = synth.getVoices();
  const accentNow = clear ? 'en-US' : lang;
  const voice = pickVoice(voices, accentNow, navigator.onLine) ?? voicesNow()[0];
  const utterance = new SpeechSynthesisUtterance(text);
  if (voice) utterance.voice = voice;
  utterance.lang = voice ? langOf(voice) : accentNow;
  utterance.rate = Math.min(speed(), slow ? SLOW : clear ? CLEAR : Infinity);
  const mark = (on) => el?.classList.toggle('playing', on);
  utterance.onstart = () => { clearTimeout(watchdog); mark(true); };
  utterance.onend = () => mark(false);
  utterance.onerror = (e) => {
    clearTimeout(watchdog);
    mark(false);
    if (asked && !['interrupted', 'canceled'].includes(e.error)) help();
  };
  current = utterance;
  const wait = quietUntil - Date.now();
  const play = () => {
    synth.speak(current);
    if (asked) watchdog = setTimeout(help, 3000);
  };
  if (wait > 0) timer = setTimeout(play, wait);
  else play(); // gọi thẳng trong lượt chạm: iOS chỉ cho phát lần đầu như vậy
}

/** Chia một đoạn dài thành các câu: có trình duyệt tự ngắt khi một lượt đọc kéo quá 15 giây. */
export function sentences(text) {
  const out = [];
  for (const piece of text.match(/[^.!?]+[.!?]*["”’']?\s*|[.!?]+\s*/g) ?? []) {
    // "Mr." hay "A." không phải hết câu, nên đoạn quá ngắn thì nối với đoạn sau.
    if (out.length && out.at(-1).length < 40) out[out.length - 1] += piece;
    else out.push(piece);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

/** Đọc cả đoạn thoại. "M:" và "W:" đầu dòng là người nói: không đọc ra, chỉ đổi giọng trầm hay cao. */
export function speakScript(text, ondone, rate = speed()) {
  if (!synth) return ondone();
  hush();
  const voice = pickVoice(synth.getVoices(), lang, navigator.onLine) ?? voicesNow()[0];
  let pitch = 1;
  const queue = text.split('\n').flatMap((line) => {
    const who = /^([MW])\d?\s*:\s*/.exec(line);
    if (who) pitch = who[1] === 'M' ? 0.8 : 1.15;
    return sentences(line.slice(who?.[0].length ?? 0)).map((sentence) => {
      const u = new SpeechSynthesisUtterance(sentence);
      if (voice) u.voice = voice;
      u.lang = voice ? langOf(voice) : lang;
      u.rate = rate;
      u.pitch = pitch;
      return u;
    });
  });
  if (!queue.length) return ondone();
  let over = false;
  const done = () => { if (!over) { over = true; ondone(); } };
  for (const u of queue) u.onerror = done;
  queue.at(-1).onend = done;
  current = queue;
  const play = () => queue.forEach((u) => synth.speak(u));
  const wait = quietUntil - Date.now();
  if (wait > 0) timer = setTimeout(play, wait);
  else play();
}

/** iOS chỉ cho phát tiếng sau một lần chạm. Đọc một câu câm lúc bấm vào lượt học để các từ sau tự đọc được. */
export function unlockOnTap() {
  if (!synth) return;
  const unlock = (event) => {
    if (!event.target.closest?.('a[href^="#/cards"], a[href^="#/drill"], a[href^="#/quiz"], a[href="#/town"], .town')) return;
    removeEventListener('click', unlock, true);
    const silent = new SpeechSynthesisUtterance('a');
    silent.volume = 0;
    silent.lang = 'en-US';
    synth.speak(silent);
  };
  addEventListener('click', unlock, true);
}

/** Nút loa. Không có `label` thì chỉ hiện biểu tượng. */
export function sayButton(text, { label, kind = '', slow = false, clear = false } = {}) {
  if (!canSpeak()) return null;
  const el = h('button', {
    type: 'button', class: `say ${kind} ${label ? 'wide' : ''}`, 'aria-label': label ? undefined : `Nghe ${text}`,
    onclick: () => speak(text, { slow, clear, asked: true, el }),
  }, icon('sound'), label);
  return el;
}

/** Nút chọn tốc độ. Chọn xong thì đọc lại `text` để nghe thử ngay, hoặc gọi `text` nếu đó là một hàm. */
export function speedPicker(text) {
  if (typeof text !== 'function' && !canSpeak()) return null;
  const shown = h('span', { 'aria-hidden': 'true' }, speedText(speed()));
  return h('label', { class: 'speed' }, icon('speed'), shown, h('select', {
    'aria-label': 'Tốc độ nghe',
    onchange: (e) => {
      setSpeed(e.target.value);
      shown.textContent = speedText(speed());
      e.target.blur(); // trả phím mũi tên lại cho lượt học
      if (typeof text === 'function') text();
      else speak(text, { asked: true });
    },
  }, SPEEDS.map(([value, name]) => h('option', { value, selected: value === speed() }, `${speedText(value)} ${name}`))));
}

// Các mảnh của bài phát âm: thẻ từng âm, cặp từ dễ lẫn, nút nghe của câu hỏi và nhấn giữ đáp án để nghe.
import { ipaIn, slashed } from './phonics.js';
import { canSpeak, sayButton, speak } from './speech.js';
import { talkButton } from './view-say.js';
import { h, icon } from './ui.js';

const KINDS = { vowel: 'Nguyên âm', diphthong: 'Nguyên âm đôi', consonant: 'Phụ âm' };
const HOLD = 350; // giữ một đáp án lâu chừng này (mili giây) thì đọc thay vì chọn
const SLIP = 10;  // ngón tay trượt quá chừng này thì là đang cuộn trang

/** Một từ kèm phiên âm, bấm vào là nghe. Máy không có giọng đọc thì chỉ hiện chữ. */
function hearWord({ word, ipa, vi, tag }) {
  const body = [tag && h('i', { class: 'pair-tag' }, tag), h('span', null, h('b', { lang: 'en' }, word), ipa && h('span', { class: 'ipa' }, slashed(ipa)), vi && h('small', null, vi))];
  if (!canSpeak()) return h('div', { class: 'hear-word mute' }, body);
  const el = h('button', { type: 'button', class: 'hear-word', onclick: () => speak(word, { clear: true, asked: true, el }) }, body, icon('sound'));
  return el;
}

const line = (name, text) => text && h('div', null, h('dt', null, name), h('dd', null, text));
const soundCard = ({ ipa, name_vi: name, kind, voiced, mouth_vi: mouth, vn_hint_vi: hint, examples = [] }) => h('li', { class: 'panel sound-card', 'data-kind': kind },
  h('div', { class: 'sound-head' }, h('b', { class: 'sound-ipa' }, slashed(ipa)),
    h('div', null, h('h3', null, name), h('span', { class: 'muted small' }, [KINDS[kind], kind === 'consonant' && typeof voiced === 'boolean' && (voiced ? 'hữu thanh, cổ họng rung' : 'vô thanh, cổ họng không rung')].filter(Boolean).join(', ')))),
  (mouth || hint) && h('dl', { class: 'sound-how' }, line('Khẩu hình', mouth), line('So với tiếng Việt', hint)),
  examples.length > 0 && h('div', { class: 'hear-words' }, examples.map(hearWord)),
  talkButton(examples.map(({ word, ipa: said, vi }) => ({ text: word, ipa: said, vi })), { label: 'Nói thử' }));

/** Phần riêng của bài phát âm: thẻ từng âm và các cặp từ dễ lẫn. */
export const soundTheory = ({ sounds = [], minimal_pairs: pairs = [] }) => [
  sounds.length > 0 && h('section', null, h('h2', null, `${sounds.length} âm của bài`), h('ul', { class: 'sound-cards' }, sounds.map(soundCard))),
  pairs.length > 0 && h('section', null, h('h2', null, 'Cặp từ dễ lẫn'), canSpeak() && h('p', { class: 'muted small' }, 'Bấm A rồi bấm B, nghe xem khác nhau ở đâu.'),
    h('ul', { class: 'list' }, pairs.map((p) => h('li', { class: 'item sound-pair' },
      h('div', { class: 'hear-words' }, hearWord({ tag: 'A', word: p.a, ipa: p.a_ipa }), hearWord({ tag: 'B', word: p.b, ipa: p.b_ipa })), p.note_vi && h('p', { class: 'muted small' }, p.note_vi),
      talkButton([{ text: p.a, ipa: p.a_ipa, rival: p.b }, { text: p.b, ipa: p.b_ipa, rival: p.a }], { label: 'Nói thử cặp này' }))))),
];

/* ---------- Câu hỏi của bài phát âm ---------- */

/** Nút nghe dưới đề bài. Không nghe được thì vẫn làm được bằng chữ. */
export function promptSound(q, lesson) {
  if (!q.tts_text) return null;
  const spelled = () => h('p', { class: 'spelled' }, 'Máy đọc: ', h('b', null, (lesson && ipaIn(lesson, q.tts_text)) || q.tts_text));
  if (!canSpeak()) return spelled();
  const show = h('button', { type: 'button', class: 'quiet', onclick: () => show.replaceWith(spelled()) }, 'Không nghe được?');
  return h('div', { class: 'row says' }, sayButton(q.tts_text, { label: 'Nghe', clear: true }), sayButton(q.tts_text, { label: 'Nghe chậm', clear: true, slow: true }), show);
}
/** Các nút nghe lại sau khi đã trả lời: từng đáp án, hoặc chữ mà đề đã đọc. */
export function replay(q) {
  const list = q.tts_choices ? q.choices : q.tts_text ? [q.tts_text] : [];
  return list.length > 0 && canSpeak() && h('div', { class: 'row says' }, list.map((text) => sayButton(text, { label: q.tts_choices ? text : 'Nghe lại', clear: true })));
}

/** Nhấn giữ một đáp án thì nghe đáp án đó mà không chọn. `list`: khung chứa các nút .choice. */
export const holdToHear = (list, choices) => onHold(list, (el) => speak(choices[[...list.children].indexOf(el)], { clear: true, asked: true, el }));

/** Nhấn giữ một đáp án trong `list` thì gọi `run(đáp án, sự kiện chạm)`, không tính là chọn. */
export function onHold(list, run) {
  let timer;
  let from;
  let held = false;
  const stop = () => clearTimeout(timer);
  list.classList.add('can-hold');
  list.addEventListener('pointerdown', (e) => {
    stop();
    held = false;
    const el = e.target.closest('.choice');
    if (!el || el.disabled) return;
    from = e;
    timer = setTimeout(() => { held = true; run(el, e); }, HOLD);
  });
  list.addEventListener('pointermove', (e) => { if (from && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > SLIP) stop(); });
  for (const name of ['pointerup', 'pointercancel', 'pointerleave']) list.addEventListener(name, stop);
  // Nhấc tay sau khi giữ vẫn sinh ra một cú bấm: chặn lại, nếu không thì vừa nghe đã bị tính là chọn.
  list.addEventListener('click', (e) => { if (held && e.detail) { held = false; e.preventDefault(); e.stopPropagation(); } }, true);
  list.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Chạm vào một từ tiếng Anh trong câu để xem nghĩa, nối thêm từ bên cạnh thành cụm, và lưu vào sổ từ vựng.
import { COMMON_WORDS } from './common-words.js';
import { lookPhrase, makeIndex, reachOf, sentenceAt, wordsAt } from './lookup.js';
import { makeNote, noteId } from './notes.js';
import { onHold } from './sound-parts.js';
import * as store from './store.js';
import { sayButton } from './speech.js';
import { h, icon, ipa, posName, toast } from './ui.js';

const KEY_KNOWN = 'toeic.lookup'; // đã tra lần nào chưa, để thôi nhắc cách dùng
const NEAR = 5; // chạm lệch ra ngoài chữ chừng này điểm ảnh vẫn tính là trúng

let made = { units: [] };
/** Mục lục từ, dựng ở lần tra đầu tiên và dựng lại khi dữ liệu trên máy đổi. */
function index() {
  const units = [...store.units.values()];
  if (!made.index || made.units.length !== units.length || units.some((unit, i) => unit !== made.units[i])) {
    made = { units, index: makeIndex(units.flatMap((unit) => unit.vocabulary), COMMON_WORDS) };
  }
  return made.index;
}

/** Từ nằm dưới điểm (x, y) trong `box`: { tokens, at, text, start }, không có thì null. Đo từng từ, vì Safari không cho hỏi vị trí chữ trong nút bấm. */
function wordUnder(box, x, y) {
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let text = '';
  while (walker.nextNode()) { nodes.push([walker.currentNode, text.length]); text += walker.currentNode.data; }
  const spot = (pos) => { const [node, from] = nodes.findLast(([, begin]) => begin <= pos); return [node, Math.min(pos - from, node.length)]; };
  const words = wordsAt(text);
  const range = document.createRange();
  const at = words.findIndex(({ start, end }) => {
    range.setStart(...spot(start));
    const [node, offset] = spot(end - 1);
    range.setEnd(node, offset + 1);
    return [...range.getClientRects()].some((r) => x >= r.left - NEAR && x <= r.right + NEAR && y >= r.top - NEAR && y <= r.bottom + NEAR);
  });
  return at < 0 ? null : { words, at, text };
}

function saveButton(entry, seen) {
  const el = h('button', { type: 'button', class: 'btn compact' });
  const paint = () => {
    const saved = store.notes.has(noteId(entry));
    el.replaceChildren(icon(saved ? 'check' : 'plus'), saved ? 'Đã lưu, bấm để bỏ' : 'Lưu vào sổ');
    el.classList.toggle('primary', !saved);
  };
  el.addEventListener('click', async () => {
    el.disabled = true;
    try {
      await (store.notes.has(noteId(entry)) ? store.dropNote(noteId(entry)) : store.saveNote(makeNote(entry, seen)));
    } catch {
      toast('Chưa lưu được từ này. Hãy thử lại.');
    }
    el.disabled = false;
    paint();
  });
  paint();
  return el;
}

/** `asked`: từ vừa chạm, đã ghi ở đầu hộp nên không ghi lại. */
const senseRow = (entry, seen, asked) => h('li', null,
  h('p', { class: 'look-word' }, entry.word.toLowerCase() !== asked.toLowerCase() && h('b', { class: 'en', lang: 'en' }, entry.word), ipa(entry), h('span', { class: 'muted small' }, posName(entry.pos))),
  h('p', null, entry.meaning_vi),
  h('div', { class: 'row' }, sayButton(entry.word, { label: 'Nghe' }), saveButton(entry, seen)));

/** Từ hoặc cụm từ chưa có nghĩa: nói rõ, cho tự ghi nghĩa rồi lưu, và mở từ điển trên mạng. */
function unknown(word, seen, dialog) {
  const input = h('input', { type: 'text', id: 'own-meaning', maxlength: 80, autocomplete: 'off', placeholder: 'Nghĩa tiếng Việt' });
  const mine = [...store.notes.values()].find((note) => note.word.toLowerCase() === word.toLowerCase());
  if (mine) return h('ul', { class: 'senses' }, senseRow(mine, seen, word));
  return h('form', {
    class: 'stack',
    onsubmit: async (event) => {
      event.preventDefault();
      const meaning = input.value.trim();
      if (!meaning) return input.focus();
      try {
        await store.saveNote(makeNote({ word: word.toLowerCase(), pos: 'nghĩa tự ghi', meaning_vi: meaning }, seen));
        dialog.close();
        toast(`Đã lưu "${word.toLowerCase()}" vào sổ từ vựng.`);
      } catch {
        toast('Chưa lưu được từ này. Hãy thử lại.');
      }
    },
  },
  h('p', null, `App chưa có nghĩa của ${/[\s-]/.test(word) ? 'cụm từ' : 'từ'} này.`),
  h('div', { class: 'row' }, sayButton(word, { label: 'Nghe' }),
    h('a', { class: 'btn compact', href: `https://dictionary.cambridge.org/search/direct/?datasetsearch=english-vietnamese&q=${encodeURIComponent(word.toLowerCase())}`, target: '_blank', rel: 'noopener noreferrer' }, 'Tra trên Cambridge')),
  h('label', { for: 'own-meaning', class: 'small' }, 'Biết nghĩa rồi thì ghi vào đây để lưu:'), input,
  h('button', { class: 'btn primary' }, 'Lưu vào sổ'));
}

/** Hàng chữ quanh từ vừa chạm. Chạm từ chưa chọn thì nối tới từ đó, chạm từ ở đầu hoặc cuối cụm thì bỏ từ đó ra. */
function joiner(words, at, [first, last], pick) {
  if (first === last) return null;
  let [from, to] = [at, at];
  const chips = [];
  const paint = () => chips.forEach((chip, i) => chip.setAttribute('aria-pressed', first + i >= from && first + i <= to));
  for (let i = first; i <= last; i += 1) {
    chips.push(h('button', {
      type: 'button', class: 'join-word', lang: 'en',
      onclick: () => {
        if (i < from) from = i;
        else if (i > to) to = i;
        else if (from === to) return;
        else if (i === from) from += 1;
        else if (i === to) to -= 1;
        else [from, to] = [i, i];
        paint();
        pick(from, to);
      },
    }, words[i].text));
  }
  paint();
  return h('div', { class: 'join' }, h('p', { class: 'muted small', id: 'join-hint' }, 'Muốn tra hoặc lưu cả cụm thì chạm thêm từ bên cạnh:'),
    h('div', { class: 'join-words', role: 'group', 'aria-labelledby': 'join-hint' }, chips));
}

function openLook({ words, at, text }, { fill, context }) {
  localStorage.setItem(KEY_KNOWN, 'yes');
  const tokens = words.map((word) => word.text);
  // Đáp án chỉ gồm vài chữ thì câu gốc là câu hỏi, đã điền đáp án đúng.
  const seen = context && tokens.length < 5 ? sentenceAt(context, 0, fill) : sentenceAt(text, words[at].start, fill);
  const dialog = h('dialog', { class: 'look-up' });
  const title = h('h2', { class: 'en', lang: 'en', tabindex: '-1' });
  const body = h('div', { 'aria-live': 'polite' });
  const show = (from, to) => {
    const asked = text.slice(words[from].start, words[to].end).replace(/\s+/g, ' ');
    const senses = lookPhrase(index(), tokens, from, to);
    title.textContent = asked;
    dialog.setAttribute('aria-label', `Nghĩa của ${asked}`);
    body.replaceChildren(senses.length ? h('ul', { class: 'senses' }, senses.map((entry) => senseRow(entry, seen, asked))) : unknown(asked, seen, dialog));
  };
  show(at, at);
  dialog.append(...[
    h('div', { class: 'item-head' }, title, h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: () => dialog.close() }, icon('close'))),
    joiner(words, at, reachOf(text, words, at), show), body].filter(Boolean));
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); }); // chạm ra ngoài thì đóng
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  title.focus();
}

const BLOCK = 'p, h2, li, .passage, .choice > span[lang]';
function lookAt(el, target, x, y, how) {
  const box = target.closest(BLOCK);
  if (!box || !el.contains(box)) return;
  const hit = wordUnder(box, x, y);
  if (hit && hit.words[hit.at].text.length > 1) openLook(hit, how); // chữ cái A, B, C, D đầu đáp án thì bỏ qua
}

/** Cho chạm vào từ trong `el` để tra. Khi lưu vào sổ thì `fill` điền vào chỗ trống của câu, còn `context` là câu hỏi, dùng cho đáp án ngắn. Trả về chính `el`. */
export function lookable(el, how = {}) {
  if (!el) return el;
  el.classList.add('lookable');
  el.addEventListener('click', (event) => { if (!event.target.closest('button, a, summary')) lookAt(el, event.target, event.clientX, event.clientY, how); });
  return el;
}

/** Đáp án chưa chọn: chạm là chọn, nên phải nhấn giữ mới tra. */
export const holdToLook = (choices, how = {}) => onHold(choices, (el, event) => lookAt(el, event.target, event.clientX, event.clientY, how));

/** Một dòng nhắc cách tra, thôi hiện khi đã tra lần đầu. `hold`: câu đang có đáp án để nhấn giữ. */
export const lookHint = (hold) => !localStorage.getItem(KEY_KNOWN)
  && h('p', { class: 'muted small look-hint' }, `Chạm vào một từ tiếng Anh để xem nghĩa.${hold ? ' Với đáp án thì nhấn giữ.' : ''}`);

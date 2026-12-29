// Sổ từ vựng: xem, xóa và ôn các từ đã lưu khi tra trong câu hỏi.
import { NOTES, wordsIn } from './scope.js';
import { deck } from './pieces.js';
import * as store from './store.js';
import { findWord } from './study.js';
import { sayButton } from './speech.js';
import { ask, band, backLink, h, heading, icon, ipa, linkButton, page, posName, toast } from './ui.js';

/** Một câu ngắn để ghi ở các trang khác. */
export const notesText = () => (store.notes.size ? `${store.notes.size} từ đã lưu` : 'Lưu từ mới khi làm bài');

const seenLine = ({ seen, word }) => {
  const found = findWord(seen, word);
  return seen && h('p', { class: 'en small', lang: 'en' }, found ? [found[0], h('mark', null, found[1]), found[2]] : seen);
};

export function notesScreen() {
  const root = h('div');
  function show() {
    const rows = [...store.notes.values()].sort((a, b) => b.at - a.at);
    const remove = async (note) => {
      if (!await ask({ title: `Xóa "${note.word}"?`, body: 'Từ này sẽ ra khỏi sổ từ vựng.', action: 'Xóa', danger: true })) return;
      try {
        await store.dropNote(note.id);
        show();
      } catch {
        toast('Chưa xóa được. Hãy thử lại.');
      }
    };
    root.replaceChildren(
      band('under', backLink('Về Luyện tập', '#/practice'), heading('Sổ từ vựng'), h('p', null, 'Các từ bạn lưu khi tra nghĩa trong câu hỏi.')),
      page(rows.length ? [
        deck(NOTES),
        h('section', null, h('h2', null, `${rows.length} từ đã lưu`), h('ul', { class: 'list' }, rows.map((note) => h('li', { class: 'item' },
          h('div', { class: 'item-head' }, h('h3', { class: 'en', lang: 'en' }, note.word),
            h('button', { type: 'button', class: 'quiet', 'aria-label': `Xóa ${note.word}`, onclick: () => remove(note) }, icon('trash'))),
          h('p', { class: 'small' }, ipa(note), h('span', { class: 'muted' }, `${posName(note.pos)}. `), note.meaning_vi),
          seenLine(note),
          h('div', { class: 'item-head' }, h('span', { class: 'muted small' }, `Lưu ngày ${new Date(note.at).toLocaleDateString('vi-VN')}`), sayButton(note.word, { label: 'Nghe' }))))))]
        : [h('div', { class: 'card' }, h('div', { class: 'stack' },
          h('p', { class: 'meaning' }, 'Sổ còn trống'),
          h('p', { class: 'muted' }, 'Khi làm bài, chạm vào một từ tiếng Anh để xem nghĩa, rồi bấm Lưu vào sổ. Từ trong sổ sẽ được học trước và có lịch ôn riêng.'),
          linkButton('Làm quiz', '#/quiz/*', 'primary')))]));
  }
  show();
  return [root];
}

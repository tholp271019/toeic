// Câu hỏi nào dính tới nội dung đã học: từ đã có thẻ, bài ngữ pháp đã làm, phần sách đã học quá nửa. Không đụng tới DOM hay bộ nhớ.
import { LESSON_BOSS } from './config.js';
import { topicFor, topicOf } from './grammar.js';

const NEED = 3; // đoạn văn, đoạn nghe dài thì phải có chừng này từ đã học mới tính, vì từ nào cũng dễ gặp
/** Bỏ đuôi, để reports, reported và report tính là một từ. */
const stem = (word) => (word.length > 4 ? word.replace(/(?:ies|ied)$/, 'y').replace(/(?:ing|ed|es|s|e)$/, '') : word);
const wordsOf = (text) => text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
const half = (list, test) => list.length > 0 && list.filter(test).length * 2 >= list.length;

/**
 * Trả về hàm tính số dấu hiệu "đã học" của một câu, từ 0 tới 3: có từ đã học, đúng chủ đề ngữ pháp đã làm bài, nằm trong phần sách đã học quá nửa.
 * `units`, `cards`, `answers`: dữ liệu và tiến độ, xem js/store.js.
 */
export function learnedIn({ units, cards, answers }) {
  const single = new Set();
  const phrases = [];
  const inside = new Set(); // các câu của những phần đã học quá nửa
  const topics = new Set();
  for (const unit of units) {
    const done = (q) => answers.has(q.id);
    for (const word of unit.vocabulary) {
      if (!cards.has(word.id)) continue;
      const parts = wordsOf(word.word);
      if (parts.length === 1) single.add(stem(parts[0]));
      else if (parts.length) phrases.push(` ${parts.join(' ')} `);
    }
    if (unit.grammar) { if (unit.questions.filter(done).length >= LESSON_BOSS.open) topics.add(topicOf(unit.grammar)?.key); }
    else if (half(unit.questions, done) || half(unit.vocabulary, (word) => cards.has(word.id))) for (const q of unit.questions) inside.add(q.id);
  }
  topics.delete(undefined);
  return (q) => {
    const words = wordsOf([q.question, ...q.choices, q.passage ?? ''].join(' '));
    const text = ` ${words.join(' ')} `;
    const met = new Set(words.map(stem).filter((word) => single.has(word))).size + phrases.filter((phrase) => text.includes(phrase)).length;
    return (met >= (q.passage ? NEED : 1) ? 1 : 0) + (topics.has(topicFor(q)) ? 1 : 0) + (inside.has(q.id) ? 1 : 0);
  };
}

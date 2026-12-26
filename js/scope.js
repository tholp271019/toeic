// Dữ liệu của một phạm vi học: một phần (unit_id), một bộ sách ("b:Tên bộ"),
// các bài tập cùng part của một bộ ("p:part5:Tên bộ"), mọi câu cùng dạng ("f:part5:tense", bỏ trống dạng là cả part), hoặc tất cả ("*").
import { groupBooks, partOf } from './books.js';
import { LISTENING } from './exam.js';
import { formOf } from './forms.js';
import { OTHER, partKey } from './notebook.js';
import { canSpeak } from './speech.js';
import * as store from './store.js';
import { isDue, isMastered, isWrong } from './study.js';

const { units, cards, answers } = store;
const enc = encodeURIComponent;
const BOOK = 'b:';

const PART = /^p:(\w+):(.*)$/s;
const FORM = /^f:(\w+):(\w*)$/;

export const bookScope = (name) => BOOK + name;
export const partScope = (part, name) => `p:${part}:${name}`;
/** Mọi câu cùng part, hoặc cùng dạng, trong tất cả các bộ sách. */
export const formScope = (part, form = '') => `f:${part}:${form}`;
export const books = () => groupBooks(store.sortedUnits());
const bookName = (scope) => (scope.startsWith(BOOK) ? scope.slice(BOOK.length) : PART.exec(scope)?.[2]);

export function unitsIn(scope) {
  if (scope === '*') return store.sortedUnits();
  if (units.has(scope)) return [units.get(scope)];
  const list = books().get(bookName(scope)) ?? [];
  const part = PART.exec(scope)?.[1];
  return part ? list.filter((u) => u.questions.length && partOf(u) === part) : list;
}
export const wordsIn = (scope) => unitsIn(scope).flatMap((u) => u.vocabulary);
/** Câu hỏi kèm đoạn văn của nó, nếu có. */
export function questionsIn(scope) {
  const [, part, form] = FORM.exec(scope) ?? [];
  if (part) return questionsIn('*').filter((q) => partKey(q) === part && (!form || (formOf(q) ?? OTHER) === form));
  return unitsIn(scope).flatMap((u) => u.questions.map((q) => (q.passage_index === undefined ? q : { ...q, passage: u.passages[q.passage_index] })));
}

/** Máy này ra được câu đó không: 2 là có đủ file nghe và hình, 1 là máy đọc thay file nghe, 0 là không. */
export function quality(q) {
  if (q.type === 'part1' && !store.media.has(q.image)) return 0;
  if (!LISTENING.includes(q.type) || store.media.has(q.audio)) return 2;
  return canSpeak() && (q.passage || !['part3', 'part4'].includes(q.type)) ? 1 : 0;
}

export const scopeTitle = (scope) => units.get(scope)?.title ?? bookName(scope) ?? '';
export const bookLink = (name, side) => `#/book/${enc(name)}${side ? `/${side}` : ''}`;
export function homeOf(scope, side) {
  if (scope === '*') return '#/';
  if (FORM.test(scope)) return '#/errors';
  return units.has(scope) ? `#/unit/${enc(scope)}${side ? `/${side}` : ''}` : bookLink(scopeTitle(scope), PART.exec(scope)?.[1] ?? side);
}

export function summarize(scope) {
  const words = wordsIn(scope);
  const questions = questionsIn(scope);
  const done = questions.map((q) => answers.get(q.id)).filter(Boolean);
  const attempts = done.reduce((n, a) => n + a.attempts, 0);
  const correct = done.reduce((n, a) => n + a.correct, 0);
  const seen = words.filter((w) => cards.has(w.id)).length;
  const mastered = words.filter((w) => isMastered(cards.get(w.id))).length;
  const wrong = done.filter(isWrong).length;
  return {
    words: words.length,
    questions: questions.length,
    due: words.filter((w) => isDue(cards.get(w.id))).length,
    seen,
    fresh: words.length - seen,
    mastered,
    learning: seen - mastered,
    answered: done.length,
    right: done.filter((a) => a.last_correct).length, // theo lần làm gần nhất
    wrong, // còn trong sổ lỗi sai
    attempts,
    correct,
    percent: attempts ? Math.round((correct / attempts) * 100) : null,
  };
}

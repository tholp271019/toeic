// Dữ liệu của một phạm vi học: một phần (unit_id), một bộ sách ("b:Tên bộ"),
// các bài tập cùng part của một bộ ("p:part5:Tên bộ"), hoặc tất cả ("*").
import { groupBooks, partOf } from './books.js';
import * as store from './store.js';
import { isDue, isMastered, isWrong } from './study.js';

const { units, cards, answers } = store;
const enc = encodeURIComponent;
const BOOK = 'b:';

const PART = /^p:(\w+):(.*)$/s;

export const bookScope = (name) => BOOK + name;
export const partScope = (part, name) => `p:${part}:${name}`;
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
export const questionsIn = (scope) => unitsIn(scope).flatMap((u) => u.questions.map((q) =>
  (q.passage_index === undefined ? q : { ...q, passage: u.passages[q.passage_index] })));

export const scopeTitle = (scope) => units.get(scope)?.title ?? bookName(scope) ?? '';
export const bookLink = (name, side) => `#/book/${enc(name)}${side ? `/${side}` : ''}`;
export function homeOf(scope, side) {
  if (scope === '*') return '#/';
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
    right: done.length - wrong, // theo lần làm gần nhất
    wrong,
    attempts,
    correct,
    percent: attempts ? Math.round((correct / attempts) * 100) : null,
  };
}

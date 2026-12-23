// Dữ liệu của một phạm vi học: một phần (unit_id), một bộ sách ("b:Tên bộ"), hoặc tất cả ("*").
import { groupBooks } from './books.js';
import * as store from './store.js';
import { isDue, isMastered, isWrong } from './study.js';

const { units, cards, answers } = store;
const enc = encodeURIComponent;
const BOOK = 'b:';

export const bookScope = (name) => BOOK + name;
export const books = () => groupBooks(store.sortedUnits());

export function unitsIn(scope) {
  if (scope === '*') return store.sortedUnits();
  if (units.has(scope)) return [units.get(scope)];
  return scope.startsWith(BOOK) ? books().get(scope.slice(BOOK.length)) ?? [] : [];
}
export const wordsIn = (scope) => unitsIn(scope).flatMap((u) => u.vocabulary);
/** Câu hỏi kèm đoạn văn của nó, nếu có. */
export const questionsIn = (scope) => unitsIn(scope).flatMap((u) => u.questions.map((q) =>
  (q.passage_index === undefined ? q : { ...q, passage: u.passages[q.passage_index] })));

export const scopeTitle = (scope) => (scope.startsWith(BOOK) && !units.has(scope) ? scope.slice(BOOK.length) : units.get(scope)?.title ?? '');
export const bookLink = (name, side) => `#/book/${enc(name)}${side ? `/${side}` : ''}`;
export function homeOf(scope, side) {
  if (scope === '*') return '#/';
  return units.has(scope) ? `#/unit/${enc(scope)}${side ? `/${side}` : ''}` : bookLink(scopeTitle(scope), side);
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

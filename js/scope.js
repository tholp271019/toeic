// Dữ liệu của một phạm vi học: một phần, hoặc tất cả ("*").
import * as store from './store.js';
import { isDue, isMastered, isWrong } from './study.js';

const { units, cards, answers } = store;

const unitsIn = (scope) => (scope === '*' ? store.sortedUnits() : units.has(scope) ? [units.get(scope)] : []);
export const wordsIn = (scope) => unitsIn(scope).flatMap((u) => u.vocabulary);
export const questionsIn = (scope) => unitsIn(scope).flatMap((u) => u.questions);
export const homeOf = (scope) => (scope === '*' ? '#/' : `#/unit/${encodeURIComponent(scope)}`);

export function summarize(scope) {
  const words = wordsIn(scope);
  const questions = questionsIn(scope);
  const done = questions.map((q) => answers.get(q.id)).filter(Boolean);
  const attempts = done.reduce((n, a) => n + a.attempts, 0);
  const correct = done.reduce((n, a) => n + a.correct, 0);
  const seen = words.filter((w) => cards.has(w.id)).length;
  const mastered = words.filter((w) => isMastered(cards.get(w.id))).length;
  return {
    words: words.length,
    questions: questions.length,
    due: words.filter((w) => isDue(cards.get(w.id))).length,
    seen,
    fresh: words.length - seen,
    mastered,
    learning: seen - mastered,
    wrong: done.filter(isWrong).length,
    attempts,
    correct,
    percent: attempts ? Math.round((correct / attempts) * 100) : null,
  };
}

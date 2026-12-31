// Dữ liệu của một phạm vi học: một phần (unit_id), một bộ sách ("b:Tên bộ"),
// các bài tập cùng part của một bộ ("p:part5:Tên bộ"), một việc của lộ trình ("r:s3-1:0"), mọi câu cùng dạng ("f:part5:verb", bỏ trống dạng là cả part, "f:grammar:<mã bài>" là câu của một bài ngữ pháp), hoặc tất cả ("*").
import { bookOf, groupBooks, mediaCheck, partOf } from './books.js';
import { QUESTIONS_PER_SESSION, TOEIC } from './config.js';
import { LISTENING, isLost, papersIn } from './exam.js';
import { inOrder, isLessonOnly } from './grammar.js';
import { formKey, partKey } from './notebook.js';
import { noteWords } from './notes.js';
import { PHONICS, inSoundOrder } from './phonics.js';
import { deal, levelOf, plainWord } from './road.js';
import { packOfFile, packsFor } from './packs.js';
import { canSpeak } from './speech.js';
import * as store from './store.js';
import { isDue, isMastered, isWrong } from './study.js';

const { units, cards, answers } = store;
const enc = encodeURIComponent;
const BOOK = 'b:';

const PART = /^p:(\w+):(.*)$/s;
const FORM = /^f:(\w+):(.*)$/s;
const ROAD = /^r:([^:]+):\d+$/;
export const isRoad = (scope) => ROAD.test(scope);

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
/** Sổ từ vựng, cũng là một phạm vi học. */
export const NOTES = 'notes';
/** Từ trong một phạm vi. Từ đã lưu vào sổ đứng đầu lượt học chung, vì người học tự chọn chúng. */
export function wordsIn(scope) {
  if (isRoad(scope)) return roadShare().dealt.get(scope)?.words ?? [];
  if (scope === NOTES) return noteWords(store.notes, unitsIn('*').flatMap((u) => u.vocabulary));
  const words = unitsIn(scope).flatMap((u) => u.vocabulary);
  return scope === '*' && store.notes.size ? [...noteWords(store.notes, words), ...words.filter((word) => !store.notes.has(word.id))] : words;
}
/** Các bài ngữ pháp, theo thứ tự bài. */
export const lessons = () => inOrder([...units.values()]);
/** Các bài phát âm, theo thứ tự bài. */
export const soundLessons = () => inSoundOrder([...units.values()]);
/** Sách ngữ pháp hay in chỗ trống dính vào chữ, như "We enjoy____.", nên tách ra cho dễ đọc. */
const spaced = (text) => text.replace(/([a-z0-9,;:])(_{2,})/gi, '$1 $2').replace(/(_{2,})([a-z0-9])/gi, '$1 $2').replace(/(_{2,})\s+([.,?!])/g, '$1$2');
/** Câu của một phần, kèm đoạn văn của nó nếu có. Câu của bài ngữ pháp hay phát âm thì kèm mã bài, tên bài và các mẹo của bài. */
function questionsOf({ unit_id: lesson, grammar, phonics, passages, questions }) {
  if (phonics) return questions.map((q) => ({ ...q, type: PHONICS, lesson, topic: phonics.title_vi, tips: phonics.tips_vi ?? [] }));
  if (grammar) return questions.map((q) => ({ ...q, question: spaced(q.question), lesson, topic: grammar.title_vi, tips: grammar.tips_vi }));
  return questions.map((q) => (q.passage_index === undefined ? q : { ...q, passage: passages[q.passage_index] }));
}
/** Câu hỏi trong một phạm vi. Câu chỉ hợp với bài của nó thì chỉ có khi học đúng bài đó. */
export function questionsIn(scope) {
  if (isRoad(scope)) return roadShare().dealt.get(scope)?.questions ?? [];
  const [, part, form] = FORM.exec(scope) ?? [];
  if (part) return questionsIn('*').filter((q) => partKey(q) === part && (!form || formKey(q) === form));
  const list = unitsIn(scope).flatMap(questionsOf);
  return units.has(scope) ? list : list.filter((q) => !isLessonOnly(q));
}

/** Máy này ra được câu đó không: 2 là có đủ file nghe và hình, 1 là máy đọc thay file nghe, 0 là không. Câu mất đoạn văn thì không ra. */
export function quality(q) {
  if (isLost(q)) return 0;
  if (q.type === 'part1' && !store.media.has(q.image)) return 0;
  if (!LISTENING.includes(q.type) || store.media.has(q.audio)) return 2;
  return canSpeak() && (q.passage || !['part3', 'part4'].includes(q.type)) ? 1 : 0;
}
/** Câu chia được cho lộ trình, kể cả câu mà app sẽ tải phần nghe và hình khi mở bài. Câu mất đoạn văn vẫn giữ chỗ, để màn đã học không bị chia lại. */
const reachable = (q) => quality(q) > 0 || isLost(q) || Boolean(packOfFile(q.image ?? q.audio ?? ''));
let share = { list: [], key: '' };
/** Từ và câu chia cho các màn của lộ trình: { dealt, twins }, xem deal và statusOf trong js/road.js. Chỉ chia lại khi dữ liệu trên máy đổi. */
export function roadShare() {
  const list = [...units.values()];
  const key = `${store.media.size} ${canSpeak()}`;
  if (share.key === key && share.list.length === list.length && list.every((unit, i) => unit === share.list[i])) return share;
  const twins = new Map();
  for (const word of list.flatMap((unit) => unit.vocabulary)) twins.set(plainWord(word), [...(twins.get(plainWord(word)) ?? []), word.id]);
  share = { list, key, twins, dealt: deal(store.sortedUnits().map((unit) => ({ unit, questions: questionsOf(unit) })), reachable) };
  return share;
}

/** Các bộ sách và những file còn thiếu mà app không tự tải được, xem mediaCheck. */
export const mediaByBook = () => mediaCheck(books(), (name) => store.media.has(name) || packOfFile(name));

/** Các đề trọn vẹn mà máy này ra được cả 200 câu, kể cả đề chưa tải phần nghe. Tên gồm tên sách và tên đề. */
export const papers = () => papersIn(store.sortedUnits().map((unit) => ({ unit, questions: questionsOf(unit) })), TOEIC)
  .filter(({ questions }) => questions.every(reachable)).map((paper) => ({ ...paper, name: `${bookOf(paper.unit)}, ${paper.title}` }));

const lacksFile = (q) => [q.audio, q.image].some((name) => name && !store.media.has(name));
/**
 * Câu nào app được tự đưa ra. Câu có file nghe mà máy chưa nạp thì để dành tới khi nạp gói ZIP;
 * máy chưa nạp gói nào thì vẫn ra, và máy đọc thay.
 */
export const usable = (q) => quality(q) > 0 && !(store.media.size && lacksFile(q));
/** Các câu cho một lượt trộn trong `questions`. Không đủ một lượt thì lấy cả câu do máy đọc thay file nghe. */
export function mixable(questions) {
  const ready = questions.filter(usable);
  if (ready.length >= Math.min(QUESTIONS_PER_SESSION, questions.length)) return ready;
  const heard = questions.filter((q) => quality(q) > 0);
  return heard.length ? heard : questions;
}

/** Lượt trộn mà phải tải nhiều gói thì chỉ giữ các câu dùng được ngay và các câu của gói đầu tiên, để không phải chờ lâu. */
export function oneDownload(questions) {
  const later = packsFor(questions).slice(1);
  return later.length ? questions.filter((q) => !later.includes(packOfFile(q.audio ?? q.image ?? ''))) : questions;
}

export const scopeTitle = (scope) => (scope === NOTES ? 'Sổ từ vựng' : null) ?? levelOf(ROAD.exec(scope)?.[1])?.focus ?? units.get(scope)?.title ?? bookName(scope) ?? '';
export const bookLink = (name, side) => `#/book/${enc(name)}${side ? `/${side}` : ''}`;
export function homeOf(scope, side) {
  if (scope === '*') return '#/';
  if (FORM.test(scope)) return '#/errors';
  if (scope === NOTES) return '#/notes';
  if (isRoad(scope)) return `#/road/${ROAD.exec(scope)[1]}`;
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

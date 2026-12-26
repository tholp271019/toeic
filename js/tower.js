// Tháp Ngữ pháp trong TOEIC Town: mỗi bài ngữ pháp là một tầng, có một boss canh. Không đụng tới DOM hay bộ nhớ.
import { BOSS, LESSON_BOSS } from './config.js';
import { isLessonOnly, topicOf } from './grammar.js';
import { isWrong, shuffle } from './study.js';

/** Chiêu chung của các boss ngữ pháp, dùng khi còn nửa máu. */
const TRICK = { kind: 'clock', seconds: LESSON_BOSS.seconds, title: 'Giục giờ', detail: `Mỗi câu chỉ có ${LESSON_BOSS.seconds} giây, hết giờ là sai.` };
/** Boss của một bài: { name, sign, habit, trick }. Bài có chủ đề lạ thì dùng tên chung và mẹo của bài. */
export function foeOf({ grammar }) {
  const { boss: name = `Quái Bài ${grammar.lesson}`, sign = `NO. ${grammar.lesson}`, habit = grammar.tips_vi[0] ?? grammar.title_vi } = topicOf(grammar) ?? {};
  return { name, sign, habit, trick: TRICK };
}

const askable = (unit) => unit.questions.filter((q) => !isLessonOnly(q));

/**
 * Tầng của một bài: { unit, id, number, foe, state, left }. `state`: 'done', 'open', 'locked' là chưa làm đủ câu của bài, 'lack' là bài có quá ít câu.
 * `left`: còn phải làm mấy câu nữa thì cửa mở.
 */
export function floorOf(unit, answers, bosses) {
  const questions = askable(unit);
  const left = Math.max(0, LESSON_BOSS.open - unit.questions.filter((q) => answers.has(q.id)).length);
  const state = questions.length < BOSS.size ? 'lack' : bosses[unit.unit_id]?.wins ? 'done' : left ? 'locked' : 'open';
  return { unit, id: unit.unit_id, number: unit.grammar.lesson, foe: foeOf(unit), state, left };
}
export const floorsOf = (units, answers, bosses) => units.map((unit) => floorOf(unit, answers, bosses));

/** Đề của một trận: câu còn nằm trong sổ lỗi sai trước, rồi câu chưa làm hoặc làm lâu nhất, xáo trộn. `questions`: câu của bài. */
export function floorList(questions, answers, size) {
  const usable = shuffle(questions.filter((q) => !isLessonOnly(q)));
  const lastAt = (q) => answers.get(q.id)?.last_at ?? 0;
  return shuffle(usable.sort((a, b) => isWrong(answers.get(b.id)) - isWrong(answers.get(a.id)) || lastAt(a) - lastAt(b)).slice(0, size));
}

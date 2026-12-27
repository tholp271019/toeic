// Sổ lỗi sai: gom câu làm sai theo part và dạng, chọn câu làm lại mỗi ngày. Không đụng tới DOM hay bộ nhớ.
import { PARTS } from './books.js';
import { HITS, REDO_DAILY, REDO_HURT } from './config.js';
import { EXAM_PARTS, fill, groupsOf } from './exam.js';
import { formOf } from './forms.js';
import { dayKey } from './game.js';
import { PHONICS } from './phonics.js';
import { isWrong, leftOf, shuffle } from './study.js';

export const OTHER = 'other';
export const GRAMMAR = 'grammar'; // câu trong các bài ngữ pháp, gom theo từng bài
/** Part của một câu; câu của bài ngữ pháp là 'grammar', câu của bài phát âm là 'phonics', câu không theo dạng đề TOEIC là 'other'. */
export const partKey = (q) => (q.type === PHONICS ? PHONICS : q.lesson ? GRAMMAR : EXAM_PARTS.includes(q.type) ? q.type : OTHER);
/** Dạng của một câu. Câu của bài ngữ pháp hay phát âm thì dạng là chính bài đó. */
export const formKey = (q) => q.lesson ?? formOf(q) ?? OTHER;
/** Tên mục trong sổ lỗi sai. */
export const partName = (part) => ({ [GRAMMAR]: 'Ngữ pháp', [PHONICS]: 'Phát âm' }[part] ?? PARTS[part]);

/** [{ part, wrong, forms: [{ form, name, wrong, right, done }] }] theo thứ tự part, dạng sai nhiều đứng trước. Chỉ gồm những gì đang có câu sai. `name`: tên bài, chỉ có ở câu của bài ngữ pháp. */
export function notebook(questions, answers) {
  const parts = new Map();
  for (const q of questions) {
    const answer = answers.get(q.id);
    if (!answer) continue;
    const forms = parts.get(partKey(q)) ?? new Map();
    const row = forms.get(formKey(q)) ?? { form: formKey(q), ...(q.lesson && { name: q.topic }), wrong: 0, right: 0, done: 0 };
    row.done++;
    row[isWrong(answer) ? 'wrong' : 'right']++;
    parts.set(partKey(q), forms.set(row.form, row));
  }
  return [PHONICS, GRAMMAR, ...EXAM_PARTS, OTHER].filter((part) => parts.has(part)).map((part) => {
    const forms = [...parts.get(part).values()].filter((row) => row.wrong).sort((a, b) => b.wrong - a.wrong || a.right / a.done - b.right / b.done);
    return { part, forms, wrong: forms.reduce((n, row) => n + row.wrong, 0) };
  }).filter((row) => row.wrong);
}

/** Câu trong sổ đang chờ làm lại. Câu đã làm hôm nay để tới mai, vì còn nhớ đáp án. */
const waiting = (questions, answers, today) => questions.filter((q) => isWrong(answers.get(q.id)) && dayKey(answers.get(q.id).last_at) !== today);
/** Các câu đã chọn, xếp theo thứ tự trong sách để những câu chung đoạn văn đứng cạnh nhau. */
const inPlace = (questions, picked) => questions.filter((q) => picked.has(q));
const misses = (answer) => answer.attempts - answer.correct;

/** Các câu làm lại hôm nay: vài câu sắp diệt xong, rồi tới câu sai nhiều lần và câu để lâu nhất. Xếp theo part. */
export function redoToday(questions, answers, day) {
  const size = Math.max(0, REDO_DAILY - (day.redo ?? 0));
  const list = waiting(questions, answers, day.day).map((q) => [q, answers.get(q.id)]);
  const hurt = list.filter(([, a]) => leftOf(a) < HITS).sort(([, a], [, b]) => leftOf(a) - leftOf(b) || a.last_at - b.last_at).slice(0, REDO_HURT);
  const rest = list.filter((row) => !hurt.includes(row)).sort(([, a], [, b]) => misses(b) - misses(a) || a.last_at - b.last_at);
  const picked = new Set([...hurt, ...rest].slice(0, size).map(([q]) => q));
  return inPlace(questions, picked).sort((a, b) => EXAM_PARTS.indexOf(a.type) - EXAM_PARTS.indexOf(b.type));
}
/** Việc làm lại hôm nay: { done, target }. */
export function redoGoal(questions, answers, day) {
  const done = Math.min(REDO_DAILY, day.redo ?? 0);
  return { done, target: done + redoToday(questions, answers, day).length };
}

/**
 * Một lượt luyện part yếu: vài câu đã sai từ trước, còn lại là câu chưa làm, nghiêng về các dạng đang sai nhiều.
 * Câu chung một đoạn văn hoặc đoạn nghe thì đi cùng nhau.
 */
export function focusOn(questions, answers, size, today) {
  const old = new Set(shuffle(waiting(questions, answers, today)).sort((a, b) => answers.get(a.id).last_at - answers.get(b.id).last_at).slice(0, Math.floor(size / 4)));
  const hard = new Set(notebook(questions, answers).flatMap((row) => row.forms.slice(0, 2).map((x) => x.form)));
  const lastAt = (group) => Math.max(...group.map((q) => answers.get(q.id)?.last_at ?? 0));
  const groups = groupsOf(questions.filter((q) => !old.has(q)))
    .map((group) => ({ group, at: lastAt(group), luck: Math.random() + (group.some((q) => hard.has(formKey(q))) ? 0.5 : 0) }))
    .sort((a, b) => a.at - b.at || b.luck - a.luck);
  return [...inPlace(questions, old), ...fill(groups.map((x) => x.group), size - old.size)];
}

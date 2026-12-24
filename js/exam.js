// Ra đề kiểm tra cuối tháng. Không đụng tới DOM hay bộ nhớ.
import { EXAM } from './config.js';
import { shuffle } from './study.js';

export const EXAM_PARTS = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'];
export const LISTENING = ['part1', 'part2', 'part3', 'part4'];
const GROUPED = ['part3', 'part4', 'part6', 'part7']; // nhiều câu chung một đoạn nghe hoặc đoạn văn
const CHOICES = { part2: 3 }; // các part khác có bốn đáp án

/** Các câu chung một đoạn. Câu lẻ thì đứng một mình. */
export function groupsOf(questions) {
  const groups = new Map();
  for (const q of questions) {
    const key = (GROUPED.includes(q.type) && (q.passage ?? q.audio)) || q.id;
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  return [...groups.values()];
}

/**
 * Đề gồm EXAM.each câu cho mỗi part, theo thứ tự của đề thật: { questions, missing }. `missing`: các part không đủ câu.
 * Ưu tiên câu có file nghe thật, rồi tới câu chưa làm hoặc làm lâu nhất.
 * `quality(q)`: 0 là máy này không ra được câu đó, số càng lớn càng tốt.
 */
export function buildExam(questions, answers, quality = () => 1) {
  const missing = [];
  const picked = EXAM_PARTS.flatMap((part) => {
    const usable = questions.filter((q) => q.type === part && q.choices.length === (CHOICES[part] ?? 4) && quality(q) > 0);
    const best = (group) => Math.min(...group.map(quality));
    const lastAt = (group) => Math.max(...group.map((q) => answers.get(q.id)?.last_at ?? 0));
    const list = shuffle(groupsOf(usable)).sort((a, b) => best(b) - best(a) || lastAt(a) - lastAt(b)).flat().slice(0, EXAM.each);
    if (list.length < EXAM.each) missing.push(part);
    return list;
  });
  return { questions: picked, missing };
}

/** Các trang của đề: Part 3 và 4 hiện cả nhóm câu của một đoạn nghe, vì đoạn đó chỉ phát một lần. Các part khác mỗi trang một câu. */
export const pagesOf = (questions) => groupsOf(questions).flatMap((group) => (['part3', 'part4'].includes(group[0].type) ? [group] : group.map((q) => [q])));

// Ra đề kiểm tra và đề thi thử. Không đụng tới DOM hay bộ nhớ.
import { EXAM, SHORT_REST } from './config.js';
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

/** Câu có đủ số đáp án như trong đề thật. Bài luyện trong sách ngữ pháp (có `format`) không vào đề thi, để điểm ước tính sát với đề TOEIC. */
export const isReal = (q) => !q.format && EXAM_PARTS.includes(q.type) && q.choices.length === (CHOICES[q.type] ?? 4);

/** Câu đọc hiểu kiểu đề thật mà dữ liệu sách bị thiếu mất đoạn văn, nên không ai trả lời được. Bài chọn câu cùng nghĩa chỉ có hai đáp án thì vốn không cần đoạn văn. */
export const isLost = (q) => ['part6', 'part7'].includes(q.type) && isReal(q) && q.passage === undefined && q.passage_index === undefined && !q.image;

/** Ghép các nhóm câu, theo thứ tự ưu tiên, cho vừa đúng `size` câu. Nhóm không còn vừa thì bỏ qua; vẫn thiếu thì cắt bớt một nhóm. */
export function fill(groups, size) {
  const out = [];
  const passed = [];
  for (const group of groups) {
    if (out.length + group.length <= size) out.push(...group);
    else passed.push(group);
  }
  return out.length < size && passed.length ? [...out, ...passed[0].slice(0, size - out.length)] : out;
}

const MONTHLY = Object.fromEntries(EXAM_PARTS.map((part) => [part, EXAM.each]));
/**
 * Đề gồm `sizes[part]` câu cho mỗi part, theo thứ tự của đề thật: { questions, missing }. `missing`: các part không đủ câu.
 * Ưu tiên câu có file nghe thật, rồi tới câu chưa làm hoặc làm lâu nhất.
 * `quality(q)`: 0 là máy này không ra được câu đó, số càng lớn càng tốt.
 */
export function buildExam(questions, answers, quality = () => 1, sizes = MONTHLY) {
  const missing = [];
  const picked = EXAM_PARTS.filter((part) => sizes[part]).flatMap((part) => {
    const usable = questions.filter((q) => q.type === part && isReal(q) && quality(q) > 0);
    const best = (group) => Math.min(...group.map(quality));
    const lastAt = (group) => Math.max(...group.map((q) => answers.get(q.id)?.last_at ?? 0));
    const list = fill(shuffle(groupsOf(usable)).sort((a, b) => best(b) - best(a) || lastAt(a) - lastAt(b)), sizes[part]);
    if (list.length < sizes[part]) missing.push(part);
    return list;
  });
  return { questions: picked, missing };
}

/**
 * Các đề trọn vẹn trong sách: đủ bảy part, đúng số câu của `sizes`: [{ id, unit, title, questions }].
 * `rows`: [{ unit, questions }] theo thứ tự trong sách. Các phần của một đề có mã chỉ khác nhau ở đuôi "-part1"… "-part7".
 */
export function papersIn(rows, sizes) {
  const found = new Map();
  for (const { unit, questions } of rows) {
    const [, id, part] = /^(.+)-(part[1-7])$/.exec(unit.unit_id) ?? [];
    if (!id || questions.length !== sizes[part] || !questions.every((q) => q.type === part && isReal(q))) continue;
    if (!found.has(id)) found.set(id, {});
    found.get(id)[part] = { unit, questions };
  }
  return [...found].filter(([, parts]) => EXAM_PARTS.every((part) => parts[part])).map(([id, parts]) => ({
    id, unit: parts.part1.unit, title: parts.part1.unit.title.split(/\s+-\s+Part\b/i)[0].trim(), questions: EXAM_PARTS.flatMap((part) => parts[part].questions),
  }));
}

const DAY = 24 * 60 * 60 * 1000;
/**
 * Đề ngắn đủ các part, xem MOCKS.short trong js/config.js: { questions, missing }. Không cắt dở đoạn nghe hay đoạn văn nào.
 * Ưu tiên câu có file nghe thật, chưa làm trong SHORT_REST ngày qua, thuộc nội dung đã học (`learned(q)` lớn hơn 0), rồi tới câu chưa làm hoặc làm lâu nhất.
 */
export function buildShort(questions, answers, { parts, filler, total }, { quality = () => 1, learned = () => 0, now = Date.now() } = {}) {
  const pick = (part, size) => {
    const rows = groupsOf(questions.filter((q) => q.type === part && isReal(q) && quality(q) > 0)).map((group) => {
      const last = Math.max(...group.map((q) => answers.get(q.id)?.last_at ?? 0));
      const signs = Math.max(...group.map(learned));
      return { group, last, signs, rank: [-Math.min(...group.map(quality)), last > now - SHORT_REST * DAY ? 1 : 0, signs ? 0 : 1, last, -signs] };
    });
    const out = [];
    const order = (a, b) => { const i = a.rank.findIndex((x, n) => x !== b.rank[n]); return i < 0 ? 0 : a.rank[i] - b.rank[i]; };
    for (const { group } of shuffle(rows).sort(order)) if (out.length + group.length <= size) out.push(...group);
    return out;
  };
  const found = Object.fromEntries(Object.entries(parts).map(([part, size]) => [part, pick(part, size)]));
  const left = total - Object.values(found).flat().length;
  found[filler] = pick(filler, left);
  const missing = EXAM_PARTS.filter((part) => (part === filler ? found[part].length < left : part in found && !found[part].length));
  return { questions: EXAM_PARTS.flatMap((part) => found[part] ?? []), missing };
}

/** Các trang của đề: Part 3 và 4 hiện cả nhóm câu của một đoạn nghe, vì đoạn đó chỉ phát một lần. Các part khác mỗi trang một câu. */
export const pagesOf = (questions) => groupsOf(questions).flatMap((group) => (['part3', 'part4'].includes(group[0].type) ? [group] : group.map((q) => [q])));

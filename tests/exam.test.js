import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_PARTS, buildExam, groupsOf, isLost, pagesOf } from '../js/exam.js';

const four = ['a', 'b', 'c', 'd'];
const one = (type, n, extra = {}) => ({ id: `${type}-${n}`, type, question: 'Q', choices: type === 'part2' ? ['a', 'b', 'c'] : four, answer_index: 0, ...extra });
const talk = (type, n, size) => Array.from({ length: size }, (_, i) => one(type, `${n}-${i}`, { passage: `${type} đoạn ${n}` }));
const bank = [
  ...['part1', 'part2', 'part5'].flatMap((type) => Array.from({ length: 9 }, (_, i) => one(type, i))),
  ...['part3', 'part4', 'part6'].flatMap((type) => [0, 1, 2, 3].flatMap((n) => talk(type, n, 3))),
  ...talk('part7', 0, 2), ...talk('part7', 1, 5), ...talk('part7', 2, 4),
];
const repeat = (run) => { for (let i = 0; i < 40; i++) run(); };

test('đề có 35 câu, mỗi part 5 câu, đúng thứ tự', () => repeat(() => {
  const { questions, missing } = buildExam(bank, new Map());
  assert.deepEqual(missing, []);
  assert.equal(new Set(questions.map((q) => q.id)).size, 35);
  assert.deepEqual(questions.map((q) => q.type), EXAM_PARTS.flatMap((part) => Array(5).fill(part)));
  // Câu chung một đoạn luôn đứng liền nhau và bắt đầu từ câu đầu của đoạn.
  for (const group of groupsOf(questions).filter((g) => g[0].passage)) assert.ok(group[0].id.endsWith('-0'));
  const pages = pagesOf(questions);
  assert.deepEqual(pages.flat(), questions);
  assert.deepEqual(pages.filter((p) => p.length > 1).map((p) => [p[0].type, p.length]), [['part3', 3], ['part3', 2], ['part4', 3], ['part4', 2]]);
}));

test('bỏ câu thiếu đáp án hoặc máy không phát được, và báo part không đủ câu', () => {
  const short = bank.map((q) => (q.type === 'part5' && Number(q.id.at(-1)) > 3 ? { ...q, choices: ['a', 'b'] } : q));
  const { questions, missing } = buildExam(short, new Map(), (q) => (q.type === 'part1' ? 0 : 1));
  assert.deepEqual(missing, ['part1', 'part5']);
  assert.ok(questions.every((q) => q.type !== 'part1' && q.choices.length > 2));
  assert.deepEqual(buildExam([], new Map()).missing, EXAM_PARTS);
});

test('ưu tiên câu có file nghe, rồi câu chưa làm', () => repeat(() => {
  const answers = new Map(['part5-0', 'part5-1', 'part5-2', 'part5-3'].map((id, i) => [id, { last_at: 100 + i }]));
  const { questions } = buildExam(bank, answers, (q) => (q.type === 'part2' && Number(q.id.at(-1)) < 4 ? 1 : 2));
  const ids = (part) => questions.filter((q) => q.type === part).map((q) => Number(q.id.at(-1))).sort();
  assert.deepEqual([ids('part2'), ids('part5')], [[4, 5, 6, 7, 8], [4, 5, 6, 7, 8]]);
}));

test('câu đọc hiểu mất đoạn văn không vào đề, dù nó vừa khít chỗ trống cuối cùng', () => repeat(() => {
  const lost = one('part7', 'lost');
  const pair = { ...one('part7', 'pair'), choices: ['a', 'b'] }; // chọn câu cùng nghĩa, vốn không có đoạn văn
  assert.deepEqual([lost, pair, bank.at(-1), { ...lost, passage_index: 0 }, { ...lost, image: 'a.jpg' }, one('part5', 1)].map(isLost), [true, false, false, false, false, false]);
  const { questions, missing } = buildExam([...bank.filter((q) => q.type !== 'part7'), ...talk('part7', 2, 4), ...talk('part7', 3, 4), lost], new Map(), (q) => (isLost(q) ? 0 : 1));
  assert.deepEqual(missing, []);
  assert.ok(questions.filter((q) => q.type === 'part7').every((q) => q.passage));
}));

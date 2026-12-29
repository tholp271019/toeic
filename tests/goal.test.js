// Dạng câu, mẹo, sổ lỗi sai, điểm ước tính và kế hoạch trong ngày. Các câu dưới đây đều tự soạn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOCKS, PLAN, REDO_DAILY, REDO_HURT, SCORE_MIN, TARGET, TOEIC } from '../js/config.js';
import { buildExam, fill } from '../js/exam.js';
import { FORMS, formOf } from '../js/forms.js';
import { addDays, newDay, newWallet, openWallet } from '../js/game.js';
import { focusOn, notebook, redoGoal, redoToday } from '../js/notebook.js';
import { blocksOf, choosePlan } from '../js/plan.js';
import { estimate, isCounted, missingFor, neededFor, oldTallies, recentParts, scaled, scoreOf, tally, weakest, weekScores } from '../js/score.js';
import { noteOf } from '../js/tips.js';
import { validateBackup } from '../js/validate.js';

const DAY = 86_400_000;
const TODAY = '2026-12-25';
const at = (key) => new Date(`${key}T12:00`).getTime();
const q = (type, question, choices, answer_index = 0, extra = {}) => ({ id: `${type}:${question}`, type, question, choices, answer_index, ...extra });
const fake = (type, n, extra = {}) => ({ id: `${type}-${n}`, type, question: 'Q', choices: type === 'part2' ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'], answer_index: 0, ...extra });
const wrong = (id, day, misses = 1) => [id, { id, attempts: misses, correct: 0, last_correct: false, last_at: at(day) }];

test('nhận ra dạng của câu', () => {
  const cases = [
    ['verb', q('part5', 'The team ____ the plan last week.', ['approved', 'approves', 'approving', 'to approve'])],
    ['family', q('part5', 'They made a quick ____.', ['decision', 'decide', 'decisive', 'decisively'])],
    ['preposition', q('part5', 'The shop closes ____ nine.', ['at', 'on', 'in', 'to'])],
    ['linker', q('part5', '____ it rained, we walked.', ['Although', 'Because', 'Unless', 'Therefore'])],
    ['pronoun', q('part5', 'Anna took ____ bag.', ['her', 'she', 'hers', 'herself'])],
    ['compare', q('part5', 'This road is the ____ in town.', ['longest', 'longer', 'long', 'more long'])],
    ['meaning', q('part5', 'Please ____ the lights.', ['dim', 'eat', 'write', 'invite'])],
    ['where', q('part2', 'Where is the printer?', ['Next to the door.', 'At nine.', 'Yes, it is.'])],
    ['yesno', q('part2', 'Did you call Tom?', ['Not yet.', 'A phone.', 'He is tall.'])],
    ['next', q('part3', 'What will the man do next?', ['Call a taxi', 'Eat', 'Sleep', 'Read'])],
    ['except', q('part7', 'What is NOT mentioned?', ['Price', 'Color', 'Size', 'Weight'])],
  ];
  for (const [form, question] of cases) {
    assert.equal(formOf(question), form, question.question);
    assert.ok(FORMS[question.type][form]);
  }
  assert.equal(formOf(fake('vocab', 1)), undefined);
});

test('chỉ nêu bẫy thấy được trong chính câu đó', () => {
  for (const [type, forms] of Object.entries(FORMS)) assert.ok(Object.keys(forms).length, type);
  const yes = noteOf(q('part2', 'Where is the printer?', ['Next to the door.', 'At nine.', 'Yes, it is.']));
  assert.match(yes.trap, /^C mở đầu bằng Yes\. Hỏi Where/);
  const echo = noteOf(q('part2', 'Did you order the printer?', ['Not yet.', 'Put them in order.', 'He is tall.']));
  assert.equal(echo.trap, 'B lặp lại từ "order" của câu hỏi nhưng trả lời sang chuyện khác.');
  // Câu đúng cũng lặp từ thì không nêu bẫy này.
  assert.equal(noteOf(q('part2', 'Did you order the printer?', ['I will order it now.', 'Put them in order.', 'He is tall.'])).trap, undefined);
  // Lời giải đã nói tới bẫy thì không nêu lần nữa. Các part khác không có mẹo chung chung.
  assert.equal(noteOf(q('part2', 'Did you order the printer?', ['Not yet.', 'Put them in order.', 'He is tall.'], 0, { explanation_vi: 'Bẫy: "order" là thứ tự.' })).trap, undefined);
  assert.deepEqual(noteOf(q('part5', 'We open ____ Monday.', ['on', 'at', 'in', 'to'])), { form: 'Giới từ', trap: undefined });
  assert.equal(noteOf(fake('vocab', 1)), null);
});

test('sổ lỗi sai gom theo part và dạng, câu làm đúng thì ra khỏi sổ', () => {
  const list = [
    q('part5', 'We ____ it last week.', ['sold', 'sells', 'selling', 'to sell']), q('part5', 'She ____ now.', ['is working', 'worked', 'work', 'to work']),
    q('part5', 'The shop closes ____ nine.', ['at', 'on', 'in', 'to']), q('part2', 'Why are you late?', ['Traffic.', 'At six.', 'By bus.']), fake('vocab', 1),
  ];
  const answers = new Map(list.map((x) => wrong(x.id, '2026-12-20')));
  assert.deepEqual(notebook(list, answers).map((row) => [row.part, row.wrong, row.forms.map((f) => [f.form, f.wrong])]),
    [['part2', 1, [['why', 1]]], ['part5', 3, [['verb', 2], ['preposition', 1]]], ['other', 1, [['other', 1]]]]);
  answers.set(list[3].id, { ...answers.get(list[3].id), attempts: 2, correct: 1, last_correct: true });
  assert.deepEqual(notebook(list, answers).map((row) => row.part), ['part5', 'other']);
});

test('mỗi ngày làm lại mười câu, câu sai hôm nay để tới mai', () => {
  const list = Array.from({ length: 30 }, (_, i) => fake(i % 2 ? 'part5' : 'part2', i));
  const answers = new Map(list.map((x, i) => wrong(x.id, i < 5 ? TODAY : addDays(TODAY, -i), i === 20 ? 4 : 1)));
  const picked = redoToday(list, answers, newDay(TODAY));
  assert.equal(picked.length, REDO_DAILY);
  assert.ok(picked.some((x) => x.id === 'part2-20'), 'câu sai nhiều lần được chọn trước');
  assert.ok(picked.every((x) => Number(x.id.split('-')[1]) >= 5));
  assert.deepEqual(picked.map((x) => x.type), [...picked.map((x) => x.type)].sort());
  assert.deepEqual(redoGoal(list, answers, { ...newDay(TODAY), redo: 4 }), { done: 4, target: 10 });
  assert.deepEqual(redoGoal(list.slice(0, 8), answers, newDay(TODAY)), { done: 0, target: 3 });
  assert.equal(redoToday(list, answers, { ...newDay(TODAY), redo: 12 }).length, 0);
});

test('câu sắp diệt xong được hỏi lại trước, nhưng vẫn chừa chỗ cho câu khác', () => {
  const list = Array.from({ length: 30 }, (_, i) => fake('part5', i));
  const hurt = (id, left) => ({ id, attempts: 2, correct: 1, last_correct: true, last_at: at('2026-12-24'), left });
  const answers = new Map(list.map((x, i) => (i < 9 ? [x.id, hurt(x.id, i < 2 ? 1 : 2)] : wrong(x.id, addDays(TODAY, -i)))));
  const picked = redoToday(list, answers, newDay(TODAY)).map((x) => Number(x.id.split('-')[1]));
  assert.equal(picked.length, REDO_DAILY);
  assert.ok(picked.includes(0) && picked.includes(1));
  assert.equal(picked.filter((i) => i < 9).length, REDO_HURT);
  assert.deepEqual(picked.filter((i) => i >= 9), [27, 28, 29]); // câu để lâu nhất
  // Không còn câu nào khác thì các câu đã trúng đòn lấp cho đủ.
  assert.equal(redoToday(list.slice(0, 9), answers, newDay(TODAY)).length, 9);
});

test('một lượt luyện part: vài câu từng sai, còn lại là câu mới, giữ nguyên nhóm chung đoạn', () => {
  const list = Array.from({ length: 60 }, (_, i) => fake('part3', i, { passage: `đoạn ${Math.floor(i / 3)}` }));
  const answers = new Map(list.slice(0, 9).map((x) => wrong(x.id, '2026-12-01')));
  for (let i = 0; i < 20; i++) {
    const round = focusOn(list, answers, 20, TODAY);
    assert.equal(round.length, 20);
    assert.equal(new Set(round).size, 20);
    assert.equal(round.filter((x) => answers.has(x.id)).length, 5);
    assert.ok(round.slice(5).every((x) => !answers.has(x.id)));
  }
});

test('ghép nhóm cho vừa số câu, và ra đề đủ 200 câu', () => {
  assert.deepEqual(fill([[1, 2, 3], [4, 5, 6], [7, 8]], 5), [1, 2, 3, 7, 8]);
  assert.deepEqual(fill([[1, 2, 3], [4, 5, 6]], 5), [1, 2, 3, 4, 5]);
  const talks = (type, n) => Array.from({ length: n * 3 }, (_, i) => fake(type, i, { passage: `${type} ${Math.floor(i / 3)}` }));
  const bank = [...['part1', 'part2', 'part5'].flatMap((type) => Array.from({ length: 40 }, (_, i) => fake(type, i))), ...['part3', 'part4', 'part6', 'part7'].flatMap((type) => talks(type, 20))];
  const { questions, missing } = buildExam(bank, new Map(), () => 1, TOEIC);
  assert.deepEqual([questions.length, missing], [200, []]);
  const counts = Object.fromEntries(Object.keys(TOEIC).map((part) => [part, questions.filter((x) => x.type === part).length]));
  assert.deepEqual(counts, TOEIC);
  assert.deepEqual(buildExam(bank.filter((x) => x.type !== 'part7'), new Map(), () => 1, TOEIC).missing, ['part7']);
  assert.deepEqual(buildExam(bank, new Map(), () => 1, MOCKS.part5.parts).questions.map((x) => x.type), Array(30).fill('part5'));
});

test('quy đổi điểm: tăng dần, trong thang 10 đến 990, ít câu thì khoảng rộng hơn', () => {
  let before = 0;
  for (let i = 0; i <= 100; i++) { assert.ok(scaled(i) > before); before = scaled(i); }
  assert.deepEqual([scoreOf(0, 0).total, scoreOf(100, 100).total, scoreOf(0, 0).low, scoreOf(100, 100).high], [10, 990, 10, 990]);
  const need = neededFor(TARGET);
  assert.ok(scoreOf(need, need).total >= TARGET && scoreOf(need - 2, need - 2).total < TARGET);
  assert.deepEqual(missingFor({ part2: [SCORE_MIN, 9], part5: [5, 5] }), { listening: 0, reading: SCORE_MIN - 5 });
  assert.equal(estimate({ part2: [50, 40] }), null);
  const width = (n) => { const s = estimate({ part2: [n, n * 0.7], part5: [n, n * 0.7] }); assert.ok(s.low < s.total && s.total < s.high); return s.high - s.low; };
  assert.ok(width(20) > width(200));
  // Một part làm ít câu không kéo lệch cả phần.
  const steady = estimate({ part2: [60, 42], part5: [60, 42] }).total;
  assert.ok(Math.abs(estimate({ part2: [60, 42], part3: [1, 0], part5: [60, 42] }).total - steady) <= 40);
});

test('số liệu theo ngày: chỉ tính câu mới hoặc đã lâu, gom được theo tuần', () => {
  const now = at(TODAY);
  assert.ok(isCounted(fake('part5', 1), undefined, now));
  assert.ok(!isCounted(fake('part5', 1), { last_at: now - 5 * DAY }, now));
  assert.ok(isCounted(fake('part5', 1), { last_at: now - 40 * DAY }, now));
  assert.ok(!isCounted(fake('part5', 1, { choices: ['a', 'b'] }), undefined, now));
  assert.deepEqual(tally(tally({}, 'part5', true), 'part5', false), { part5: [2, 1] });

  const list = [fake('part5', 1), fake('part5', 2), fake('part2', 1)];
  const answers = new Map([wrong('part5-1', '2026-12-22'), wrong('part5-2', '2026-12-22', 2), ['part2-1', { id: 'part2-1', attempts: 1, correct: 1, last_correct: true, last_at: at('2026-12-15') }]]);
  const old = oldTallies(list, answers);
  assert.deepEqual([...old], [['2026-12-22', { part5: [1, 0] }], ['2026-12-15', { part2: [1, 1] }]]);
  const weeks = weekScores((key) => old.get(key), TODAY, 3);
  assert.deepEqual(weeks.map((w) => [w.start, w.parts, w.score]), [['2026-12-07', {}, null], ['2026-12-14', { part2: [1, 1] }, null], ['2026-12-21', { part5: [1, 0] }, null]]);
  assert.deepEqual(recentParts((key) => old.get(key), TODAY), { part5: [1, 0], part2: [1, 1] });
});

test('kế hoạch: part yếu nhất, một part nghe khác, và giờ học của từng phần', () => {
  const all = Object.keys(TOEIC);
  assert.deepEqual(choosePlan({}, all), { weak: 'part5', listen: 'part2' });
  const parts = Object.fromEntries(all.map((part) => [part, [40, 32]]));
  assert.deepEqual(choosePlan({ ...parts, part3: [40, 12], part4: [40, 20] }, all), { weak: 'part3', listen: 'part4' });
  assert.equal(weakest({ ...parts, part7: [2, 0] }, all), 'part7', 'part làm ít câu được thử sớm');
  assert.deepEqual(choosePlan({}, ['part1']), { weak: 'part1', listen: 'part1' });
  assert.deepEqual(choosePlan({}, []), {});

  const day = { ...newDay(TODAY), plan: { weak: 'part3', listen: 'part4' }, time: { words: 610, part3: 1500, part2: 300, part5: 900 } };
  assert.deepEqual(blocksOf(day, true).map((b) => [b.key, b.part, b.minutes, b.done]),
    [['words', undefined, 10, false], ['weak', 'part3', PLAN.weak, true], ['listen', 'part4', 10, false]]);
  assert.deepEqual(blocksOf(newDay(TODAY), false), []);
});

test('bản sao lưu nhận các mục mới và báo mục hỏng', () => {
  const { mocks, ...older } = newWallet();
  assert.deepEqual(openWallet(older).mocks, mocks);
  const day = { ...newDay(TODAY), parts: { part5: [3, 2] }, time: { words: 12.5 }, plan: { weak: 'part5' }, redo: 2 };
  const wallet = { ...newWallet(), mocks: [{ at: 1, kind: 'full', right: 150, total: 200, score: scoreOf(75, 75) }] };
  const file = (d, w = wallet) => ({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], days: [d], wallet: [w] });
  assert.deepEqual(validateBackup(file(day)), []);
  for (const bad of [{ parts: { part5: [1, 2] } }, { time: { words: -1 } }, { plan: 'part5' }, { redo: -1 }]) assert.equal(validateBackup(file({ ...day, ...bad })).length, 1, JSON.stringify(bad));
  assert.equal(validateBackup(file(day, { ...wallet, mocks: [{ kind: 'full' }] })).length, 1);
});

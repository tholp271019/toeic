// Nhiệm vụ ngày và chuỗi nhiệm vụ tuần.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAIN_CHEST, FRESH_QUEST_MAX, REVIEW_QUEST_MAX, STEP_GOLD } from '../js/config.js';
import { xpGain, xpOf } from '../js/feats.js';
import { addDays, newDay, newWallet, play, weekOf } from '../js/game.js';
import { TYPES } from '../js/practice.js';
import { chainOf, kindOf, minutesOf, payChain, planChain, planQuests, swapChoices, weekTotals } from '../js/quests.js';
import { recordAnswer } from '../js/study.js';
import { validateBackup } from '../js/validate.js';

const s = { due: 12, fresh: 900, seen: 55, words: 955, wrong: 8 };
const can = { audio: true, fight: true, errand: true, race: true, fresh: true, kinds: Object.keys(TYPES) };
const DAYS = Array.from({ length: 60 }, (_, i) => addDays('2026-12-21', i));
const keys = (day, x = {}, more = can, goal = 10) => planQuests(day, { ...s, ...x }, goal, more).map((q) => q.key);

test('mỗi ngày ba nhiệm vụ khác nhau, khoảng mười phút, và khác ngày hôm trước', () => {
  const met = new Set();
  for (const [i, day] of DAYS.entries()) {
    const quests = planQuests(day, s, 10, can);
    const now = quests.map((q) => q.key);
    assert.deepEqual([now.length, new Set(now).size], [3, 3], day);
    assert.ok(minutesOf(quests) >= 5 && minutesOf(quests) <= 12, `${day}: ${now} ${minutesOf(quests)} phút`);
    assert.ok(quests.every((q) => q.gold > 0 && q.target > 0));
    if (i) assert.notDeepEqual(new Set(now), new Set(keys(DAYS[i - 1])), day);
    now.forEach((key) => met.add(key));
  }
  for (const key of ['review', 'fresh', 'quiz', 'hear', 'fixed', 'combo', 'errand', 'race', 'fight']) assert.ok(met.has(key), key);
  assert.ok([...met].filter(kindOf).length >= 8, 'đổi nhiều dạng bài luyện tập');
  assert.deepEqual(planQuests('2026-12-25', s, 10, can), planQuests('2026-12-25', s, 10, can));
});

test('nhiệm vụ chỉ gồm những việc làm được', () => {
  assert.deepEqual(keys('2026-12-25', { due: 0, fresh: 0, seen: 0, words: 0, wrong: 0 }, {}), []);
  const target = (key, x, goal = 10) => DAYS.map((day) => planQuests(day, { ...s, ...x }, goal, can).find((q) => q.key === key)?.target).filter(Boolean);
  assert.deepEqual([new Set(target('review', { due: 300 })), new Set(target('review', { due: 7 }))], [new Set([REVIEW_QUEST_MAX]), new Set([7])]);
  assert.deepEqual([new Set(target('fresh', {}, 30)), new Set(target('fresh', { fresh: 4 }))], [new Set([FRESH_QUEST_MAX]), new Set([4])]);
  const all = (x, more) => new Set(DAYS.flatMap((day) => keys(day, x, more)));
  assert.ok(!all({ wrong: 0 }).has('fixed') && !all({ due: 0 }).has('review'));
  assert.ok(!all({ seen: 4, fresh: 0 }).has('quiz') && all({ seen: 5, fresh: 0 }).has('quiz') && all({ seen: 0 }).has('quiz'));
  const quiet = all({}, { kinds: ['spell'] });
  assert.ok(['hear', 'fight', 'errand', 'race'].every((key) => !quiet.has(key)));
  for (const day of DAYS) assert.equal(keys(day, {}, {}).length, 3); // không có gì ngoài từ vựng vẫn đủ ba việc
  assert.deepEqual(keys('2026-12-25', { due: 0, fresh: 0, seen: 0, words: 0, wrong: 0 }, { race: true, fight: true }).sort(), ['fight', 'race']); // chỉ có sách câu hỏi
});

test('đổi nhiệm vụ: có việc khác để chọn, đích cao hơn chỗ đang đứng', () => {
  const day = { ...newDay('2026-12-25'), quiz: 12, review: 9, moves: 21, quests: planQuests('2026-12-25', s, 10, can) };
  const list = swapChoices(day, s, 10, can);
  assert.equal(new Set(list.map((q) => q.key)).size, list.length);
  assert.ok(list.length >= 5 && list.every((q) => q.target > (day[q.key] ?? 0) && !day.quests.some((x) => x.key === q.key)));
  assert.ok(!list.some((q) => q.key === 'quiz'));
});

test('chuỗi tuần: năm bước, trả thưởng theo thứ tự, xong hết được rương lớn một lần', () => {
  const today = '2026-12-23';
  const seen = new Set(Array.from({ length: 4 }, (_, i) => JSON.stringify(planChain(addDays(today, 7 * i), can))));
  assert.equal(seen.size, 4);
  for (let i = 0; i < 4; i++) {
    assert.equal(planChain(addDays(today, 7 * i), can).length, 5);
    const none = planChain(addDays(today, 7 * i), {}).map((step) => step.key);
    assert.ok(!['fight', 'errand', 'hear', 'fresh'].some((key) => none.includes(key)));
  }
  const steps = [{ key: 'days', target: 2 }, { key: 'drill', target: 5 }, { key: 'full', target: 1 }];
  const week = weekOf(today)[0];
  let wallet = { ...newWallet(), chain: { week, steps, paid: 0 } };
  const log = (...rows) => new Map(rows.map(([key, more]) => [key, { ...newDay(key), ...more }]));
  let days = log(['2026-12-20', { done: true, drill: 50, bonus: true }], ['2026-12-21', { done: true, drill: 9, bonus: true }]);
  assert.equal(payChain(wallet, days, today, can), wallet); // bước 2, 3 đã đủ nhưng bước 1 thì chưa
  days = new Map([...days, ...log(['2026-12-22', { done: true }])]);
  wallet = payChain(wallet, days, today, can);
  assert.deepEqual([wallet.chain.paid, wallet.gold, wallet.chests], [3, 3 * STEP_GOLD, [{ id: `chain:${week}`, title: 'Xong chuỗi nhiệm vụ tuần', ...CHAIN_CHEST }]]);
  assert.equal(payChain(wallet, days, today, can), wallet);
  assert.deepEqual([chainOf(wallet, '2026-12-28', can).week, chainOf(wallet, '2026-12-28', can).paid], ['2026-12-28', 0]); // tuần mới, chuỗi mới
  assert.deepEqual([weekTotals(days, today)('days'), weekTotals(days, today)('drill'), weekTotals(days, today)('fight')], [2, 9, 0]);
  const save = (w) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], days: [...days.values()], wallet: [w] });
  assert.deepEqual([save(wallet).length, save({ ...wallet, chain: { week, steps: 3, paid: 0 } }).length], [0, 1]);
});

test('số đếm mới của ngày cũ bắt đầu từ 0, không tự trả thưởng', () => {
  const day = { ...newDay('2026-12-25'), quests: [{ key: 'fight', target: 1, gold: 40, paid: false }] };
  const one = play(new Map(), newWallet(), day, { add: { moves: 1 }, gold: 0 });
  assert.equal(one.day.quests[0].paid, false);
  assert.equal(play(new Map(), one.wallet, one.day, { add: { fight: 1 }, gold: 0 }).day.quests[0].paid, true);
});

test('điểm kinh nghiệm của một lần ghi bằng đúng phần tăng thêm', () => {
  const answers = new Map([['q1', recordAnswer(undefined, 'q1', true)], ['quest:a', { id: 'quest:a', attempts: 1, correct: 1 }]]);
  const days = new Map([['2026-12-25', { ...newDay('2026-12-25'), time: { words: 50 } }]]);
  const change = {
    answers: [recordAnswer(answers.get('q1'), 'q1', true), { id: 'practice:spell', attempts: 1, correct: 1 }, { id: 'quest:a', attempts: 2, correct: 2 }],
    days: [{ ...days.get('2026-12-25'), time: { words: 130 } }],
  };
  const after = xpOf(new Map([...answers, ...change.answers.map((a) => [a.id, a])]).values(), change.days);
  assert.equal(xpGain(change, answers, days), after - xpOf(answers.values(), days.values()));
  assert.equal(xpGain({}, answers, days), 0);
});

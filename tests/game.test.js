// Đường cong quên, chuỗi ngày, nhiệm vụ và ví.
import test from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil, firstMemory, memoryOf, nextMemory, recallAfter, recallOf } from '../js/memory.js';
import { addDays, buy, dayKey, daysToFreeze, doneInWeek, newDay, newWallet, planQuests, play, streakOf, unplay, weekOf } from '../js/game.js';
import { DAY_GOLD, DAY_MOVES, FREEZE, WEEK_GEMS } from '../js/config.js';
import { validateBackup } from '../js/validate.js';

const DAY = 86_400_000;
const near = (a, b, gap = 1e-3) => assert.ok(Math.abs(a - b) <= gap, `${a} khác ${b}`);
const done = (...keys) => new Map(keys.map((k) => [k, { ...newDay(k), done: true }]));
const step = (add = { moves: 1 }, gold = 0) => ({ add, gold });

test('đường cong quên: 90% đúng vào ngày bằng độ bền, rồi giảm chậm dần', () => {
  for (const s of [0.5, 2.3, 30]) near(recallAfter(s, s), 0.9);
  assert.equal(recallAfter(5, 0), 1);
  const lost = [1, 2, 3].map((d) => recallAfter(3, d - 1) - recallAfter(3, d));
  assert.ok(lost[0] > lost[1] && lost[1] > lost[2]);
  near(daysUntil(12, 0.9), 12);
});

test('trí nhớ sau mỗi lần ôn, số mẫu tính từ mã gốc py-fsrs', () => {
  const first = firstMemory(true);
  near(first.stability, 2.3065);
  const second = nextMemory(first, true, 2);
  near(second.stability, 10.9, 0.1);
  assert.ok(nextMemory(first, true, 4).stability > second.stability); // nhớ được khi đã sắp quên thì bền hơn
  const slip = nextMemory(second, false, 11);
  assert.ok(slip.stability < second.stability && slip.difficulty > second.difficulty);
  assert.ok(nextMemory(first, true, 0).stability < 1.2 * first.stability); // ôn lại ngay trong ngày hầu như không thêm gì
});

test('thẻ của bản cũ vẫn dùng được', () => {
  const now = Date.now();
  const old = { id: 'a', box: 3, due: now };
  assert.equal(memoryOf(old).stability, 4);
  near(recallOf(old, now), 0.9);
  near(recallOf({ id: 'a', box: 1, due: now + 600_000 }, now), 1);
});

test('ngày và tuần theo giờ của máy, kể cả lúc đổi tháng, đổi năm', () => {
  assert.equal(dayKey(new Date(2026, 11, 31, 23, 59).getTime()), '2026-12-31');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  const week = weekOf('2026-12-27'); // Chủ nhật
  assert.deepEqual([week[0], week[6]], ['2026-12-21', '2026-12-27']);
  assert.equal(weekOf('2026-12-21')[0], '2026-12-21');
});

test('chuỗi: hôm nay chưa học vẫn còn, lỡ một ngày thì đứt', () => {
  assert.equal(streakOf(new Map(), '2026-12-25'), 0);
  assert.equal(streakOf(done('2026-12-23', '2026-12-24'), '2026-12-25'), 2);
  assert.equal(streakOf(done('2026-12-23', '2026-12-24', '2026-12-25'), '2026-12-25'), 3);
  assert.equal(streakOf(done('2026-12-22', '2026-12-23'), '2026-12-25'), 0);
});

test('thẻ giữ chuỗi: chỉ dùng khi cứu được cả quãng nghỉ', () => {
  const days = done('2026-12-21', '2026-12-22');
  assert.deepEqual(daysToFreeze(days, 2, '2026-12-23'), []);
  assert.deepEqual(daysToFreeze(days, 1, '2026-12-24'), ['2026-12-23']);
  assert.deepEqual(daysToFreeze(days, 1, '2026-12-25'), []);
  assert.deepEqual(daysToFreeze(days, 2, '2026-12-25'), ['2026-12-24', '2026-12-23']);
  assert.deepEqual(daysToFreeze(new Map(), 2, '2026-12-25'), []);
  days.set('2026-12-23', { ...newDay('2026-12-23'), frozen: true });
  assert.equal(streakOf(days, '2026-12-24'), 2); // ngày nghỉ giữ chuỗi nhưng không cộng thêm
  assert.deepEqual(daysToFreeze(days, 1, '2026-12-25'), ['2026-12-24']);
});

test('nhiệm vụ trong ngày hợp với những gì đang có', () => {
  const s = { due: 12, fresh: 900, questions: 500, words: 955, wrong: 0 };
  const plan = (x, goal = 10, day = '2026-12-25') => planQuests(day, { ...s, ...x }, goal).map((q) => `${q.key} ${q.target}`);
  assert.deepEqual(plan().slice(0, 2), ['review 12', 'fresh 10']);
  assert.equal(plan().length, 3);
  assert.equal(plan({ due: 300 })[0], 'review 40');
  assert.deepEqual(plan({ due: 0, fresh: 4 })[0], 'fresh 4');
  assert.notEqual(plan()[2], plan({}, 10, '2026-12-26')[2]); // mỗi ngày một khác
  assert.deepEqual(plan({ due: 0, fresh: 0, questions: 0, words: 0 }), []);
  assert.deepEqual(planQuests('2026-12-25', s, 10), planQuests('2026-12-25', s, 10));
});

function study(count, { days = new Map(), wallet = newWallet(), key = '2026-12-25', quests = [], move = step({ moves: 1, fresh: 1 }, 1) } = {}) {
  let day = days.get(key) ?? { ...newDay(key), quests };
  for (let i = 0; i < count; i++) ({ day, wallet } = play(days, wallet, day, move));
  return { day, wallet };
}

test('nhiệm vụ trả thưởng đúng một lần, xong hết thì có kim cương', () => {
  const quests = [{ key: 'fresh', target: 3, gold: 30, paid: false }, { key: 'moves', target: 5, gold: 20, paid: false }];
  const two = study(2, { quests });
  assert.deepEqual([two.wallet.gold, two.wallet.gems], [2, 0]);
  const five = study(5, { quests });
  assert.deepEqual([five.wallet.gold, five.wallet.gems, five.day.bonus], [55, 1, true]);
  assert.deepEqual([study(6, { quests }).wallet.gold, study(6, { quests }).wallet.gems], [56, 1]);
});

test('hoàn tác rồi làm lại không nhận thêm thưởng', () => {
  const quests = [{ key: 'fresh', target: 3, gold: 30, paid: false }];
  let { day, wallet } = study(2, { quests });
  const move = step({ moves: 1, fresh: 1 }, 1);
  for (let i = 0; i < 4; i++) {
    const made = play(new Map(), wallet, day, move);
    ({ day, wallet } = unplay(made.wallet, made.day, made.undo));
  }
  assert.deepEqual([day.fresh, day.moves, day.gold, wallet.gold, wallet.gems], [2, 2, 2, 32, 1]);
});

test('vàng từ lượt học có mức tối đa mỗi ngày', () => {
  const { day, wallet } = study(80, { move: step({ moves: 1 }, 2) });
  assert.deepEqual([day.gold, wallet.gold, day.moves], [DAY_GOLD, DAY_GOLD, 80]);
  const last = play(new Map(), wallet, day, step({ moves: 1 }, 2));
  assert.equal(unplay(last.wallet, last.day, last.undo).wallet.gold, DAY_GOLD); // hoàn tác lượt không có vàng
});

test('đủ lượt thì tính ngày; cột mốc chuỗi và mốc tuần trả kim cương một lần', () => {
  assert.equal(study(DAY_MOVES - 1).day.done, false);
  assert.equal(study(DAY_MOVES).day.done, true);
  const three = study(DAY_MOVES + 5, { days: done('2026-12-23', '2026-12-24') });
  assert.deepEqual([three.wallet.gems, three.wallet.best], [3, 3]);
  const week = done('2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24');
  assert.equal(study(DAY_MOVES, { days: week }).wallet.gems, WEEK_GEMS);
  assert.equal(doneInWeek(week, '2026-12-25'), 4);
});

test('đổi thưởng: trừ đúng ví, không đủ thì không đổi', () => {
  const wallet = { ...newWallet(), gold: 500, gems: 30 };
  const freeze = { kind: 'freeze', title: 'Thẻ', ...FREEZE };
  const one = buy(wallet, freeze);
  assert.deepEqual([one.gold, one.freezes, one.spent.length], [300, 1, 1]);
  assert.equal(buy(buy(one, freeze), { ...freeze, price: 1 }), null); // đã đủ số thẻ được giữ
  assert.equal(buy(wallet, { kind: 'wish', title: 'Sách', price: 501, coin: 'gold' }), null);
  const look = { kind: 'look', id: 'plum', title: 'Mận chín', price: 25, coin: 'gem' };
  const owned = buy(wallet, look);
  assert.deepEqual([owned.gems, owned.gold, owned.looks], [5, 500, ['plum']]);
  assert.equal(buy({ ...owned, gems: 99 }, look), null);
  assert.equal(wallet.gold, 500);
});

test('bản sao lưu: có nhật ký và ví thì kiểm tra, bản cũ không có vẫn nhận', () => {
  const base = { app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [] };
  assert.deepEqual(validateBackup(base), []);
  const { day, wallet } = study(12, { quests: planQuests('2026-12-25', { due: 0, fresh: 9, questions: 0, words: 0, wrong: 0 }, 5) });
  const card = { id: 'a', box: 2, due: DAY, stability: 2.3, difficulty: 2.1, last_at: 0 };
  assert.deepEqual(validateBackup({ ...base, cards: [card], days: [day], wallet: [wallet] }), []);
  assert.equal(validateBackup({ ...base, cards: [{ ...card, stability: -1 }] }).length, 1);
  assert.equal(validateBackup({ ...base, days: [{ ...day, moves: -1 }] }).length, 1);
  assert.equal(validateBackup({ ...base, days: {} }).length, 1);
  assert.equal(validateBackup({ ...base, wallet: [{ ...wallet, gold: 1.5 }] }).length, 1);
});

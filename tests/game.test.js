// Đường cong quên, chuỗi ngày, nhiệm vụ và ví.
import test from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil, firstMemory, memoryOf, nextMemory, recallAfter, recallOf } from '../js/memory.js';
import { buildCrossword, cellsOf, crosswordWords } from '../js/crossword.js';
import {
  addDays, brokenStreak, buy, chooseSeeds, dayKey, daysTo, daysToFreeze, doneInWeek, examDay, forestOf, goldOf, gradeExam, isDouble, isPass, leaveFrom,
  newDay, newWallet, nextSaturday, nextSunday, openChest, openWallet, planExtra, planQuests, play, questGold, streakOf, swapChoices, unplay, weekOf,
} from '../js/game.js';
import { DAY_GOLD, DAY_MOVES, FREEZE, SUNDAY_CHEST, WEEK_CHEST } from '../js/config.js';
import { validateBackup } from '../js/validate.js';
import { BADGES, CROSS, FIRST_SEEDS, FONTS, FRAMES, HINT, PARTY, PATTERNS, SEEDS, SPRINT, SWAP } from '../js/wares.js';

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
  const s = { due: 12, fresh: 900, seen: 55, words: 955, wrong: 0 };
  const plan = (x, goal = 10, day = '2026-12-25') => planQuests(day, { ...s, ...x }, goal).map((q) => `${q.key} ${q.target}`);
  assert.deepEqual(plan().slice(0, 2), ['review 12', 'fresh 10']);
  assert.equal(plan().length, 3);
  assert.equal(plan({ due: 300 })[0], 'review 40');
  assert.deepEqual(plan({ due: 0, fresh: 4 })[0], 'fresh 4');
  assert.notEqual(plan()[2], plan({}, 10, '2026-12-26')[2]); // mỗi ngày một khác
  assert.deepEqual(plan({ due: 0, fresh: 0, seen: 0, words: 0 }), []);
  // Câu hỏi chỉ về từ đã học: phải có đủ từ đã học, hoặc sẽ có sau khi học từ mới hôm nay.
  const asks = (x, goal) => ['2026-12-25', '2026-12-26'].some((day) => plan({ due: 0, ...x }, goal, day).includes('quiz 10'));
  assert.ok(asks({ seen: 5, fresh: 0, words: 5 }) && asks({ seen: 0 }) && asks({ seen: 0 }, 5));
  assert.ok(!asks({ seen: 4, fresh: 0, words: 4 }));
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

test('đủ lượt thì tính ngày; cột mốc chuỗi và mốc tuần trao rương một lần', () => {
  assert.equal(study(DAY_MOVES - 1).day.done, false);
  assert.equal(study(DAY_MOVES).day.done, true);
  const three = study(DAY_MOVES + 5, { days: done('2026-12-23', '2026-12-24') });
  assert.deepEqual([three.wallet.gems, three.wallet.best, three.wallet.chests.map((c) => [c.title, c.gems])], [0, 3, [['Chuỗi 3 ngày', [1, 10]]]]);
  const week = done('2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24');
  assert.deepEqual(study(DAY_MOVES, { days: week }).wallet.chests.map((c) => [c.id, c.gems]), [['week:2026-12-25', WEEK_CHEST]]);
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
  const { day, wallet } = study(12, { quests: planQuests('2026-12-25', { due: 0, fresh: 9, seen: 0, words: 0, wrong: 0 }, 5) });
  const card = { id: 'a', box: 2, due: DAY, stability: 2.3, difficulty: 2.1, last_at: 0 };
  assert.deepEqual(validateBackup({ ...base, cards: [card], days: [day], wallet: [wallet] }), []);
  assert.equal(validateBackup({ ...base, cards: [{ ...card, stability: -1 }] }).length, 1);
  assert.equal(validateBackup({ ...base, days: [{ ...day, moves: -1 }] }).length, 1);
  assert.equal(validateBackup({ ...base, days: {} }).length, 1);
  assert.equal(validateBackup({ ...base, wallet: [{ ...wallet, gold: 1.5 }] }).length, 1);
});

/* ---------- Rương, cuối tuần, bài kiểm tra ---------- */

test('rương: số nhận được luôn nằm trong khoảng, mở xong thì hết', () => {
  const box = { id: 'exam:2026-12', title: 'Kiểm tra', gold: [50, 100], gems: [5, 10] };
  const wallet = { ...newWallet(), gold: 7, gems: 1, chests: [box, { id: 'week:x', title: 'Tuần', gems: [1, 10] }] };
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const { got, wallet: after } = openChest(wallet, 'exam:2026-12');
    assert.ok(got.gold >= 50 && got.gold <= 100 && got.gems >= 5 && got.gems <= 10);
    assert.deepEqual([after.gold, after.gems, after.chests.length], [7 + got.gold, 1 + got.gems, 1]);
    seen.add(openChest(wallet, 'week:x').got.gems);
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual([openChest(wallet, 'week:x', () => 0).got, openChest(wallet, 'week:x', () => 0.9999).got], [{ gold: 0, gems: 1 }, { gold: 0, gems: 10 }]);
  assert.equal(openChest(openChest(wallet, 'week:x').wallet, 'week:x'), null);
  const base = { app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [] };
  assert.deepEqual(validateBackup({ ...base, wallet: [{ ...wallet, exams: { '2026-12': { right: 26, total: 35, passed: true } } }] }), []);
  assert.equal(validateBackup({ ...base, wallet: [{ ...wallet, chests: [{ id: 'a', title: 'b', gems: [5, 1] }] }] }).length, 1);
});

test('thứ Bảy tự nhân đôi vàng, các ngày khác thì không', () => {
  assert.deepEqual(['25', '26', '27'].map((d) => isDouble(newDay(`2026-12-${d}`))), [false, true, false]);
  const saturday = study(120, { key: '2026-12-26', move: step({ moves: 1 }, 2) });
  assert.equal(saturday.wallet.gold, 2 * DAY_GOLD);
  const quests = [{ key: 'fresh', target: 3, gold: 30, paid: false }, { key: 'moves', target: 2, gold: 20, paid: false }];
  assert.deepEqual(goldOf(study(2, { quests }).day), { moves: 2, movesMax: 100, quests: 20, questsMax: 50 });
  assert.deepEqual(goldOf(study(3, { quests, key: '2026-12-26' }).day), { moves: 6, movesMax: 200, quests: 100, questsMax: 100 });
});

test('Chủ nhật có nhiệm vụ thưởng thêm, xong hết thì được một rương', () => {
  const s = { due: 12, fresh: 900, seen: 55, words: 955, wrong: 0 };
  assert.deepEqual(['2026-12-26', '2026-12-28'].map((d) => planExtra(d, s, 10, true)), [undefined, undefined]);
  assert.deepEqual(planExtra('2026-12-27', s, 10, true).map((q) => q.key), ['moves', 'quiz', 'hear']);
  assert.deepEqual(planExtra('2026-12-27', s, 10, false).map((q) => q.key), ['moves', 'quiz', 'drill']);
  assert.equal(planExtra('2026-12-27', { ...s, words: 0 }, 10, true), undefined);
  const { hear, ...old } = newDay('2026-12-27'); // ngày ghi bởi bản cũ chưa có mục bài nghe
  const days = new Map([['2026-12-27', { ...old, done: true, extra: planExtra('2026-12-27', s, 10, true) }]]);
  const move = step({ moves: 2, quiz: 1, hear: 1 }, 2);
  assert.deepEqual(study(19, { days, key: '2026-12-27', move }).wallet.chests, []);
  const { day, wallet } = study(30, { days, key: '2026-12-27', move });
  assert.deepEqual([day.hear, day.extraDone, wallet.chests.map((c) => [c.id, c.gems])], [30, true, [['sunday:2026-12-27', SUNDAY_CHEST]]]);
});

test('ngày kiểm tra là ngày cuối tháng, đạt thì được rương một lần mỗi tháng', () => {
  assert.deepEqual(['2026-12-25', '2026-12-31', '2027-02-03', '2028-02-29'].map(examDay), ['2026-12-31', '2026-12-31', '2027-02-28', '2028-02-29']);
  assert.deepEqual([nextSaturday('2026-12-25'), nextSaturday('2026-12-26'), nextSunday('2026-12-28'), daysTo('2026-12-25', '2027-01-03')], ['2026-12-26', '2026-12-26', '2027-01-03', 9]);
  assert.deepEqual([24, 25].map((n) => isPass(n, 35)), [false, true]);
  let wallet = gradeExam(newWallet(), '2026-12-31', 24, 35);
  assert.deepEqual([wallet.chests, wallet.exams['2026-12']], [[], { right: 24, total: 35, passed: false }]);
  wallet = gradeExam(wallet, '2026-12-31', 30, 35);
  assert.deepEqual(wallet.chests, [{ id: 'exam:2026-12', title: 'Bài kiểm tra cuối tháng', gold: [50, 100], gems: [5, 10] }]);
  wallet = gradeExam(wallet, '2026-12-31', 33, 35);
  assert.deepEqual([wallet.chests.length, wallet.exams['2026-12']], [1, { right: 33, total: 35, passed: true }]);
  assert.equal(gradeExam(wallet, '2027-01-31', 28, 35).chests.length, 2);
});

/* ---------- Các món trong Cửa hàng ---------- */

test('nhân đôi vàng: cả lượt học, mức tối đa và nhiệm vụ đều gấp đôi, nhiệm vụ đã trả thì giữ nguyên', () => {
  const quests = [{ key: 'fresh', target: 3, gold: 30, paid: false }, { key: 'moves', target: 2, gold: 20, paid: false }];
  const half = study(2, { quests });
  assert.equal(half.wallet.gold, 22);
  let { day, wallet } = half;
  day = { ...day, double: true };
  assert.deepEqual(day.quests.map((q) => questGold(q, day)), [60, 20]);
  ({ day, wallet } = play(new Map(), wallet, day, step({ moves: 1, fresh: 1 }, 1)));
  assert.equal(wallet.gold, 22 + 2 + 60);
  assert.deepEqual(day.quests.map((q) => questGold(q, day)), [60, 20]);
  const days = new Map([['2026-12-25', { ...newDay('2026-12-25'), double: true }]]);
  assert.equal(study(120, { days, move: step({ moves: 1 }, 2) }).wallet.gold, 2 * DAY_GOLD);
  const made = play(new Map(), wallet, day, step({ moves: 1 }, 1));
  assert.equal(unplay(made.wallet, made.day, made.undo).wallet.gold, wallet.gold);
});

test('nghỉ phép: giữ chuỗi các ngày báo trước, không chồng lên ngày đã học hoặc đã nghỉ', () => {
  const days = done('2026-12-23', '2026-12-24');
  assert.equal(leaveFrom(days, '2026-12-24'), null);
  const rows = leaveFrom(days, '2026-12-25');
  assert.deepEqual(rows.map((r) => r.day), ['2026-12-25', '2026-12-26', '2026-12-27']);
  for (const row of rows) days.set(row.day, row);
  assert.equal(leaveFrom(days, '2026-12-27'), null);
  assert.equal(streakOf(days, '2026-12-28'), 2);
  assert.deepEqual(daysToFreeze(days, 2, '2026-12-28'), []); // không tốn thêm thẻ giữ chuỗi
  assert.equal(streakOf(days, '2026-12-29'), 0); // hết phép mà không học thì đứt
  const worked = study(DAY_MOVES, { days, key: '2026-12-26' });
  assert.deepEqual([worked.day.done, worked.day.leave], [true, true]);
  assert.equal(streakOf(days.set('2026-12-26', worked.day), '2026-12-28'), 3);
});

test('nối lại chuỗi vừa đứt, trả bù cột mốc bị bỏ qua', () => {
  const six = ['17', '18', '19', '20', '21', '22'].map((d) => `2026-12-${d}`);
  const days = done(...six);
  assert.equal(brokenStreak(days, '2026-12-23'), null); // chưa đứt
  assert.deepEqual([brokenStreak(days, '2026-12-24').count, brokenStreak(days, '2026-12-24').chests], [6, []]);
  assert.deepEqual(brokenStreak(days, '2026-12-25').days.map((d) => [d.day, d.frozen]), [['2026-12-24', true], ['2026-12-23', true]]);
  assert.equal(brokenStreak(days, '2026-12-26'), null); // quá hai ngày
  days.set('2026-12-24', { ...newDay('2026-12-24'), done: true }).set('2026-12-25', { ...newDay('2026-12-25'), done: true });
  const back = brokenStreak(days, '2026-12-25'); // lỡ ngày 23, học lại ngày 24 và 25
  assert.deepEqual([back.count, back.chests.map((c) => c.title), back.days.length], [8, ['Chuỗi 7 ngày'], 1]); // cột mốc 7 ngày
  assert.equal(brokenStreak(done('2026-12-22', '2026-12-23'), '2026-12-25'), null); // chuỗi quá ngắn
  for (const row of back.days) days.set(row.day, row);
  assert.equal(brokenStreak(days, '2026-12-25'), null); // nối rồi thì thôi
});

test('đổi nhiệm vụ: chỉ gợi ý việc khác và chưa làm xong', () => {
  const s = { due: 12, fresh: 900, seen: 55, words: 955, wrong: 9 };
  const day = { ...newDay('2026-12-25'), quests: planQuests('2026-12-25', s, 10) };
  const keys = (d, x = s) => swapChoices(d, x, 10).map((q) => q.key);
  assert.equal(keys(day).length, 3);
  assert.ok(keys(day).every((key) => !day.quests.some((q) => q.key === key)));
  assert.ok(!keys({ ...day, quiz: 10, drill: 10, fixed: 5 }).some((key) => ['quiz', 'drill', 'fixed'].includes(key)));
  const any = (moves) => swapChoices({ ...day, moves }, s, 10).at(-1).target;
  assert.deepEqual([any(0), any(9), any(12), any(40)], [20, 20, 30, 50]); // luôn còn ít nhất 10 lượt để làm
  const nothing = { due: 0, fresh: 0, seen: 0, words: 0, wrong: 0 };
  assert.deepEqual(keys({ ...day, quests: [] }, nothing), ['moves']);
});

test('mua các món mới: vé có giới hạn, món mua một lần, gợi ý không ghi vào lịch sử', () => {
  let wallet = { ...newWallet(), gold: 1000, gems: 50 };
  for (let i = 0; i < SWAP.max; i++) wallet = buy(wallet, SWAP);
  assert.deepEqual([wallet.swaps, wallet.gold, buy(wallet, SWAP)], [SWAP.max, 1000 - SWAP.max * SWAP.price, null]);
  const played = buy(wallet, SPRINT);
  assert.deepEqual([played.items, buy(played, SPRINT)], [['sprint'], null]);
  const helped = buy(played, HINT);
  assert.deepEqual([helped.gold, helped.spent.length], [played.gold - HINT.price, played.spent.length]);
  const ids = [SPRINT, CROSS, PARTY, ...SEEDS, ...FRAMES, ...FONTS, ...PATTERNS, ...BADGES].filter((x) => x.price).map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length); // cùng nằm trong wallet.items nên không được trùng
  assert.deepEqual(validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [{ ...helped, wear: { badge: 'owl' }, records: { sprint: 12 }, planted: '2026-12-25' }] }), []);
  const { swaps, items, wear, records, seeds, chests, exams, ...old } = newWallet();
  assert.deepEqual(validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [old] }), []);
});

const log = (fresh, from, count, extra) => Array.from({ length: count }, (_, i) => [addDays(from, i), { ...newDay(addDays(from, i)), moves: 12, fresh, done: true, ...extra }]);

test('khu rừng: mỗi 10 từ mới một cây, kể cả từ học trước khi có nhật ký', () => {
  const plant = (days, learned, today = '2026-12-25') => { const { trees, words } = forestOf(new Map(days), learned, today); return [trees.map((t) => t.planted.slice(5)), words]; };
  assert.deepEqual(plant([], 0), [[], 0]);
  assert.deepEqual(plant([], 27), [['12-25', '12-25'], 7]);
  assert.deepEqual(plant(log(4, '2026-12-21', 5), 20), [['12-23', '12-25'], 0]); // cộng dồn qua các ngày
  assert.deepEqual(plant(log(5, '2026-12-24', 2), 25), [['12-24', '12-24'], 5]); // 15 từ học từ trước, tính vào ngày đầu
  assert.deepEqual(plant(log(25, '2026-12-25', 1), 25), [['12-25', '12-25'], 5]);
  assert.deepEqual(forestOf(new Map(log(3, '2026-12-01', 10)), 30, '2026-12-25').trees.map((t) => t.number), [1, 2, 3]);
});

test('cây lớn một mức sau mỗi 5 ngày chuỗi, 30 ngày thì trưởng thành', () => {
  const first = (count, today = addDays('2026-11-01', count - 1)) => { const { level, days, thirsty } = forestOf(new Map(log(10, '2026-11-01', count)), count * 10, today).trees[0]; return [level, days, thirsty]; };
  assert.deepEqual([1, 4, 5, 9, 10, 29, 30, 60].map((n) => first(n).slice(0, 2)), [[0, 1], [0, 4], [1, 0], [1, 4], [2, 0], [5, 4], [6, 0], [6, 0]]);
  assert.deepEqual(first(7, '2026-11-08'), [1, 2, false]); // hôm nay chưa học thì chuỗi vẫn còn
  assert.deepEqual(first(7, '2026-11-09'), [1, 0, true]); // đứt chuỗi: giữ mức, mất phần đang góp
  assert.deepEqual(first(30, '2026-12-25'), [6, 0, false]); // đã trưởng thành thì không sợ nữa
  const levels = forestOf(new Map(log(10, '2026-11-01', 12)), 120, '2026-11-12').trees.map((t) => t.level);
  assert.deepEqual(levels, [2, 2, 2, 1, 1, 1, 1, 1, 0, 0, 0, 0]); // cây trồng sau thì nhỏ hơn
});

test('cây và chuỗi đứt: học lại thì góp từ đầu mức, thẻ giữ chuỗi và nối chuỗi thì không mất gì', () => {
  const days = new Map([...log(10, '2026-11-01', 8), ...log(0, '2026-11-10', 3)]); // lỡ ngày 9
  const first = (today) => { const { level, days: n, thirsty } = forestOf(days, 80, today).trees[0]; return [level, n, thirsty]; };
  assert.deepEqual(first('2026-11-12'), [1, 3, false]);
  days.set('2026-11-09', { ...newDay('2026-11-09'), frozen: true });
  assert.deepEqual(first('2026-11-12'), [2, 1, false]); // 11 ngày liền
  const today = forestOf(new Map([['2026-12-25', { ...newDay('2026-12-25'), moves: 5, fresh: 5 }]]), 10, '2026-12-25').trees;
  assert.deepEqual([today.length, today[0].thirsty], [1, false]); // vừa trồng hôm nay, chưa đủ lượt
});

test('chọn giống: chỉ đổi từ cây kế tiếp, cây đã trồng giữ nguyên', () => {
  const kinds = (seeds, learned = 60) => forestOf(new Map(), learned, '2026-12-25', seeds).trees.map((t) => t.species);
  const first = kinds([]);
  assert.deepEqual(first, FIRST_SEEDS.slice(0, 6));
  let seeds = chooseSeeds([], 4, ['bamboo']); // đang có 3 cây
  assert.deepEqual(kinds(seeds), [...first.slice(0, 3), 'bamboo', 'bamboo', 'bamboo']);
  seeds = chooseSeeds(seeds, 4, ['palm']); // đổi ý trước khi trồng
  assert.equal(seeds.length, 1);
  seeds = chooseSeeds(seeds, 5, ['oak', 'mai']); // trồng xen kẽ
  assert.deepEqual(kinds(seeds).slice(3), ['palm', 'oak', 'mai']);
  assert.equal(forestOf(new Map(), 60, '2026-12-25', seeds).next, 'oak');
  const base = { app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [] };
  assert.deepEqual(validateBackup({ ...base, wallet: [{ ...newWallet(), seeds }] }), []);
  assert.equal(validateBackup({ ...base, wallet: [{ ...newWallet(), seeds: [{ from: 2, kinds: [] }] }] }).length, 1);
  assert.ok([...FIRST_SEEDS].every((id) => SEEDS.some((s) => s.id === id && !s.price)));
});

test('ví cũ đã mua cây thì được trả lại kim cương, một lần', () => {
  const old = { ...newWallet(), gems: 4, items: ['sprint', 'tree'], planted: '2026-12-25' };
  const now = openWallet(old);
  assert.deepEqual([now.gems, now.items], [34, ['sprint']]);
  assert.deepEqual([openWallet(now).gems, openWallet(undefined).gems, openWallet({ id: 'me', gold: 7 }).items], [34, 0, []]);
});

test('ô chữ: mọi hàng chữ liền nhau đều là từ trong danh sách, và vừa lưới', () => {
  const list = 'invoice schedule budget deadline customer refund inventory agenda office branch permit supply vendor receipt garden market travel ticket luggage platform counter manager'
    .split(' ').map((text) => ({ text, word: { word: text } }));
  for (let round = 0; round < 25; round++) {
    const { rows, cols, entries } = buildCrossword(list, { size: 10 });
    assert.ok(rows <= 10 && cols <= 10 && entries.length >= 5, `${rows}x${cols}, ${entries.length} từ`);
    const grid = new Map();
    for (const entry of entries) cellsOf(entry).forEach((cell, i) => { assert.equal(grid.get(cell) ?? entry.text[i], entry.text[i]); grid.set(cell, entry.text[i]); });
    const found = [];
    for (const down of [false, true]) {
      for (let a = 0; a < (down ? cols : rows); a++) {
        const line = Array.from({ length: down ? rows : cols }, (_, b) => grid.get(down ? `${b},${a}` : `${a},${b}`) ?? ' ').join('');
        found.push(...line.split(/ +/).filter((run) => run.length > 1));
      }
    }
    assert.deepEqual(found.sort(), entries.map((e) => e.text).sort());
    assert.equal(new Set(entries.map((e) => e.text)).size, entries.length);
    const starts = new Map(entries.map((e) => [e.number, `${e.row},${e.col}`]));
    for (const e of entries) assert.equal(starts.get(e.number), `${e.row},${e.col}`);
  }
  assert.equal(buildCrossword([{ text: 'abc', word: {} }, { text: 'xyz', word: {} }], { size: 10 }), null);
  assert.equal(buildCrossword([], { size: 10 }), null);
  assert.deepEqual(crosswordWords([{ word: 'Take off' }, { word: 'ID' }, { word: 'Refund' }, { word: 'refund' }, { word: 'accommodation' }], 10).map((x) => x.text), ['refund']);
});

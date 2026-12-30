// Đánh boss: máu, đòn liên tiếp, khiên, chế độ khó, boss tuần.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES, WEEK_BOSSES } from '../js/bosses.js';
import { BOSS } from '../js/config.js';
import { EXAM_PARTS } from '../js/exam.js';
import { HEARTS, endFight, fightOf, hitOf, isUlt, isWeekDone, rulesOf, stagesOf, weekKey, weekList, weekTurn } from '../js/fight.js';
import { addDays, buy, newWallet, openWallet } from '../js/game.js';
import { recordAnswer, leftOf } from '../js/study.js';
import { validateBackup } from '../js/validate.js';
import { KIT } from '../js/wares.js';

const quiz = (id, type = 'part5', extra = {}) => ({ id, type, question: `Câu ${id} ____ hôm nay`, choices: type === 'part2' ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'], answer_index: 0, ...extra });
const many = (type, count, extra) => Array.from({ length: count }, (_, i) => quiz(`${type}-${i}`, type, extra));
const all = (results, rules) => fightOf(results, rules);

test('trận nào cũng phân thắng bại trong số câu tối đa, và sai quá số tim thì thua', () => {
  for (const hard of [false, true]) for (const shield of [false, true]) {
    const rules = rulesOf({ hard, shield });
    let fewest = Infinity;
    for (let bits = 0; bits < 2 ** rules.size; bits++) {
      const list = Array.from({ length: rules.size }, (_, i) => Boolean(bits & (1 << i)));
      let n = 1;
      while (n < rules.size && !all(list.slice(0, n), rules).won && !all(list.slice(0, n), rules).lost) n++;
      const end = all(list.slice(0, n), rules);
      if (end.won === end.lost) assert.fail(`chưa ngã ngũ: ${list}`);
      if (end.won) { fewest = Math.min(fewest, n); assert.ok(end.missed < HEARTS + (shield ? 1 : 0)); }
    }
    assert.equal(fewest, hard ? 9 : 8);
  }
});

test('đúng liên tiếp thì đòn mạnh dần, sai thì về đầu, khiên đỡ câu sai đầu tiên', () => {
  assert.deepEqual([0, 1, 2, 6, 9].map(hitOf), [0, BOSS.hits[0], BOSS.hits[1], BOSS.hits[5], BOSS.hits.at(-1)]);
  const rules = rulesOf({ shield: true });
  const hurt = all([true, true, false], rules);
  assert.deepEqual([hurt.life, hurt.hearts, hurt.run, hurt.best, hurt.blocked, hurt.shield], [BOSS.life - 22, HEARTS, 0, 2, true, false]);
  const again = all([true, true, false, false, true], rules);
  assert.deepEqual([again.hearts, again.blocked, again.run, again.hit], [HEARTS - 1, false, 1, BOSS.hits[0]]);
  assert.equal(all([], rulesOf()).rage, false);
  assert.equal(all([], rulesOf({ hard: true })).rage, true);
  assert.equal(all([true, true, true, true, true], rulesOf()).rage, true); // còn dưới nửa máu
});

test('các màn mở lần lượt, màn thiếu câu không chặn màn sau', () => {
  const bank = EXAM_PARTS.flatMap((part) => many(part, part === 'part2' ? BOSS.size - 1 : BOSS.hard.size));
  const states = (bosses, quality = () => 1) => stagesOf(bank, quality, bosses).map((s) => s.state);
  assert.deepEqual(states({}), ['open', 'lack', 'locked', 'locked', 'locked', 'locked', 'locked']);
  assert.deepEqual(states({ part1: { wins: 1 } }), ['done', 'lack', 'open', 'locked', 'locked', 'locked', 'locked']);
  assert.deepEqual(states({ part1: { wins: 0, tries: 4 } })[0], 'open');
  assert.deepEqual(states({}, (q) => (['part1', 'part3', 'part4'].includes(q.type) ? 0 : 1)), ['lack', 'lack', 'lack', 'lack', 'open', 'locked', 'locked']);
  assert.ok(states(Object.fromEntries(EXAM_PARTS.map((part) => [part, { wins: 1 }]))).every((s) => s === 'done'));
  assert.deepEqual(stagesOf(bank, () => 1, {}).slice(0, 2).map((s) => s.hard), [true, false]);
});

test('rương trao một lần cho chế độ thường, một lần cho chế độ khó, và mỗi tuần một lần cho boss tuần', () => {
  const ids = (wallet) => wallet.chests.map((c) => c.id);
  let wallet = endFight(newWallet(), 'part5', { won: false, missed: 3 });
  assert.deepEqual([wallet.bosses.part5, ids(wallet)], [{ wins: 0, tries: 1 }, []]);
  wallet = endFight(wallet, 'part5', { won: true, missed: 2 });
  assert.deepEqual([wallet.bosses.part5, ids(wallet)], [{ wins: 1, tries: 2, lost: 2 }, ['boss:part5']]);
  wallet = endFight(endFight(wallet, 'part5', { won: true, missed: 0 }), 'part5', { won: false, missed: 3 });
  assert.deepEqual([wallet.bosses.part5, wallet.chests.length], [{ wins: 2, tries: 4, lost: 0 }, 1]);
  wallet = endFight(endFight(wallet, 'part5', { won: true, missed: 2 }, { hard: true }), 'part5', { won: true, missed: 0 }, { hard: true });
  assert.deepEqual([wallet.bosses.part5, ids(wallet)], [{ wins: 2, tries: 6, lost: 0, hard: 2 }, ['boss:part5', 'boss-hard:part5']]);
  const [one, two] = ['2026-12-21', '2026-12-28'];
  wallet = endFight(endFight(newWallet(), 'week', { won: true, missed: 1 }, { week: one }), 'week', { won: true, missed: 0 }, { week: one });
  assert.deepEqual([ids(wallet), isWeekDone(wallet.bosses, one), isWeekDone(wallet.bosses, two)], [[`week-boss:${one}`], true, false]);
  assert.equal(endFight(wallet, 'week', { won: true, missed: 1 }, { week: two }).chests.length, 2);
});

test('boss tuần: mỗi tuần một con, đề lấy từ câu từng sai', () => {
  assert.equal(weekKey('2026-12-27'), '2026-12-21');
  const turns = Array.from({ length: WEEK_BOSSES.length + 1 }, (_, i) => weekTurn(addDays('2026-12-21', i * 7), WEEK_BOSSES.length));
  assert.deepEqual([new Set(turns).size, turns.at(-1)], [WEEK_BOSSES.length, turns[0]]);
  assert.ok(weekTurn('2025-12-29', WEEK_BOSSES.length) >= 0);

  const bank = [...many('part5', 20), ...many('part2', 10)];
  const answers = new Map();
  const say = (id, ...results) => { let row; for (const [i, right] of results.entries()) row = { ...recordAnswer(row, id, right), last_at: i + Number(id.split('-')[1]) }; answers.set(id, row); };
  for (let i = 0; i < 5; i++) say(`part5-${i}`, false);
  assert.equal(weekList(bank, answers, () => 1, BOSS.size), null); // mới có 5 câu sai
  say('part2-3', false, true); say('part2-4', true);
  const ids = weekList(bank, answers, () => 1, BOSS.size).map((q) => q.id);
  assert.equal(new Set(ids).size, BOSS.size);
  for (const id of ['part5-0', 'part5-1', 'part5-2', 'part5-3', 'part5-4', 'part2-3']) assert.ok(ids.includes(id), id);
  assert.deepEqual([...ids], [...ids].sort((a, b) => a.split('-')[0].localeCompare(b.split('-')[0]))); // các part đứng thành cụm
  assert.equal(weekList(bank, answers, (q) => (q.type === 'part5' ? 1 : 0), BOSS.size), null);
});

test('boss tuần chỉ ra câu do máy đọc khi không đủ câu có file nghe thật', () => {
  const bank = [...many('part5', 20), ...many('part3', 20)];
  const wrong = (list) => new Map(list.map((q, i) => [q.id, { ...recordAnswer(undefined, q.id, false), last_at: i + 1 }]));
  const quality = (q) => (q.type === 'part3' ? 1 : 2); // máy chưa nạp file nghe của Part 3
  const parts = (answers) => new Set(weekList(bank, answers, quality, BOSS.size).map((q) => q.type));
  assert.deepEqual([...parts(wrong(bank))], ['part5']);
  assert.deepEqual([...parts(wrong(many('part3', 20)))], ['part5']); // mọi câu từng sai đều thiếu file: boss vẫn mở, lấy câu khác thay
  const few = weekList([...many('part5', 5), ...many('part3', 20)], wrong(many('part3', 20)), quality, BOSS.size);
  assert.deepEqual([few.length, few.filter((q) => q.type === 'part5').length], [BOSS.size, 5]); // không đủ thì máy đọc
});

test('mỗi boss có một chiêu, vật phẩm mua được tới mức tối đa', () => {
  assert.ok(EXAM_PARTS.every((part) => BOSSES[part].trick.title && BOSSES[part].trick.detail));
  const [shield] = KIT;
  let wallet = { ...newWallet(), gold: 1000 };
  const have = wallet.kit.shield;
  while (buy(wallet, shield)) wallet = buy(wallet, shield);
  assert.deepEqual([wallet.kit.shield, wallet.gold], [shield.max, 1000 - shield.price * (shield.max - have)]);
  const { kit, ...old } = newWallet();
  assert.deepEqual(openWallet(old).kit, kit);
  const save = (w) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], days: [], wallet: [w] });
  assert.deepEqual([save(wallet).length, save({ ...wallet, kit: { shield: -1 } }).length], [0, 1]);
});

test('chiêu cuối: cứ năm câu đúng liên tiếp thì tung một lần, sát thương gấp đôi; sai thì đếm lại', () => {
  const rules = rulesOf({ hard: true, ult: true });
  const run = (...results) => fightOf(results, rules);
  const five = Array(5).fill(true);
  assert.deepEqual([run(...five.slice(1)).ult, run(...five).ult, run(...five, true).ult], [false, true, false]);
  assert.equal(run(...five).hit, hitOf(5) * 2);
  assert.equal(run(...five).life, rules.life - [1, 2, 3, 4].reduce((sum, n) => sum + hitOf(n), 0) - hitOf(5) * 2);
  assert.deepEqual([run(true, true, true, false, true, true).ult, run(...five, false).ult, run(true, false, ...five).ult], [false, false, true]);
  assert.equal(fightOf(five, rulesOf({ hard: true })).hit, hitOf(5)); // chưa có chiêu cuối thì như cũ
  assert.equal(isUlt(0), false);
  assert.equal(isUlt(10), true);
});

test('chiêu cuối trong sổ lỗi sai: một câu đúng tính bằng hai lần trúng, dùng gợi ý thì không', () => {
  const wrong = recordAnswer(undefined, 'q', false, 1);
  assert.equal(leftOf(recordAnswer(wrong, 'q', true, 2, false, 2)), 1);
  assert.equal(leftOf(recordAnswer(recordAnswer(wrong, 'q', true, 2), 'q', true, 3, false, 2)), 0);
  assert.equal(leftOf(recordAnswer(recordAnswer(recordAnswer(wrong, 'q', true, 2), 'q', true, 3), 'q', true, 4, false, 2)), 0); // không âm
  assert.equal(leftOf(recordAnswer(wrong, 'q', true, 2, true, 2)), 3);
  assert.equal(leftOf(recordAnswer(wrong, 'q', false, 2, false, 2)), 3);
});

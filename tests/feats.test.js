// Điểm kinh nghiệm, cấp độ, huy hiệu và các màn boss.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOSS, CLEAN_MIN, FAST, LEVEL_CHEST, LEVEL_MARKS, XP, XP_STEP } from '../js/config.js';
import { EXAM_PARTS } from '../js/exam.js';
import { MEDALS, award, featsOf, killedIn, levelOf, nextMark, xpFor, xpOf } from '../js/feats.js';
import { endFight } from '../js/fight.js';
import { newDay, newWallet, openChest, openWallet } from '../js/game.js';
import { recordAnswer } from '../js/study.js';
import { validateBackup } from '../js/validate.js';

const TODAY = '2026-12-25';
const fake = (type, n) => ({ id: `${type}-${n}`, type, question: 'Q', choices: type === 'part2' ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'], answer_index: 0 });
const many = (type, n) => Array.from({ length: n }, (_, i) => fake(type, i));
const answersOf = (list, right = () => true) => new Map(list.map((q, i) => [q.id, recordAnswer(undefined, q.id, right(i))]));
const facts = (questions = [], answers = new Map(), wallet = newWallet(), cards = new Map()) => featsOf(questions, answers, cards, wallet);
const won = (...args) => Object.keys(award(newWallet(), facts(...args), 1, TODAY).medals);

test('điểm kinh nghiệm: câu đúng, bài luyện từ, và số phút học', () => {
  const answers = [{ id: 'q', attempts: 5, correct: 3 }, { id: 'practice:listen', attempts: 9, correct: 4 }];
  const days = [{ ...newDay(TODAY), time: { words: 100, part5: 30 } }, { ...newDay('2026-12-24'), time: { part2: 60 } }, newDay('2026-12-23')];
  assert.equal(xpOf(answers, days), 3 * XP.right + 4 * XP.drill + 3 * XP.minute);
  assert.equal(xpOf([], []), 0);
});

test('cấp tăng dần, mỗi cấp cần nhiều điểm hơn cấp trước', () => {
  assert.deepEqual([0, XP_STEP - 1, XP_STEP, 4 * XP_STEP - 1, 4 * XP_STEP].map(levelOf), [1, 1, 2, 2, 3]);
  for (let level = 1; level < 60; level++) {
    assert.equal(levelOf(xpFor(level)), level);
    if (level > 1) assert.equal(levelOf(xpFor(level) - 1), level - 1);
    assert.ok(xpFor(level + 2) - xpFor(level + 1) > xpFor(level + 1) - xpFor(level));
  }
  assert.deepEqual([nextMark(1), nextMark(5), nextMark(20)], [LEVEL_MARKS[0], LEVEL_MARKS[1], undefined]);
});

test('qua mốc cấp thì được rương, mỗi mốc một lần', () => {
  const wallet = award(newWallet(), facts(), 11, TODAY);
  assert.deepEqual(wallet.chests.map((c) => c.id), ['level:5', 'level:10']);
  assert.equal(wallet.marked, 10);
  assert.equal(award(wallet, facts(), 14, TODAY), wallet, 'không có gì mới thì ví giữ nguyên');
  const { got } = openChest(wallet, 'level:5');
  assert.ok(got.gems >= LEVEL_CHEST.gems[0] && got.gems <= LEVEL_CHEST.gems[1] && got.tickets === LEVEL_CHEST.tickets);
  assert.deepEqual(award(wallet, facts(), 15, TODAY).chests.map((c) => c.id), ['level:5', 'level:10', 'level:15']);
});

test('huy hiệu sạch lỗi cần đủ số câu và không còn câu nào trong sổ', () => {
  const list = many('part5', CLEAN_MIN);
  assert.deepEqual(won(list, answersOf(list)), ['clean-part5']);
  assert.deepEqual(won(list, answersOf(list.slice(1))), []);
  const answers = answersOf(list, (i) => i > 0);
  assert.deepEqual(won(list, answers), []);
  const fix = () => answers.set(list[0].id, recordAnswer(answers.get(list[0].id), list[0].id, true));
  fix(); fix();
  assert.deepEqual(won(list, answers), []);
  fix();
  assert.deepEqual(won(list, answers), ['clean-part5']);
  assert.equal(killedIn(answers.values()), 1);
});

test('các huy hiệu khác, và huy hiệu đã đạt thì không mất', () => {
  const ids = MEDALS.map((medal) => medal.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const medal of MEDALS) { const [have, need] = medal.at(facts()); assert.ok(have >= 0 && need > 0 && have < need, medal.id); }
  const cards = new Map(Array.from({ length: 500 }, (_, i) => [i, { box: 4 }]));
  assert.deepEqual(won([], new Map(), newWallet(), cards), ['words-100', 'words-500']);
  const wallet = { ...newWallet(), best: 30, fast: FAST.run, records: { blitz: 12 }, mocks: [{ kind: 'part5' }, { kind: 'full', score: { total: 705 } }], bosses: { part1: { wins: 2, tries: 3, lost: 0 }, part2: { wins: 0, tries: 1 } } };
  assert.deepEqual(won([], new Map(), wallet), ['streak-7', 'streak-30', 'fast', 'boss-1', 'boss-perfect', 'blitz-10', 'mock']);
  const kept = award(wallet, facts([], new Map(), wallet), 1, TODAY);
  assert.equal(kept.medals.fast, TODAY);
  assert.equal(award({ ...kept, fast: 0 }, facts([], new Map(), { ...kept, fast: 0 }), 1, '2026-12-26').medals.fast, TODAY);
});

test('ví cũ có đủ mục mới, và bản sao lưu giữ được các mục đó', () => {
  const { medals, marked, bosses, fast, kit, ...old } = newWallet();
  assert.deepEqual(openWallet(old), newWallet());
  const save = (wallet, answers = []) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers, days: [], wallet: [wallet] });
  assert.deepEqual(save(old), []);
  const full = endFight(award({ ...newWallet(), best: 7 }, facts([], new Map(), { ...newWallet(), best: 7 }), 5, TODAY), 'part1', { won: true, missed: 1 });
  assert.deepEqual(save(full, [recordAnswer(undefined, 'q', false)]), []);
  assert.equal(save({ ...full, bosses: { part1: { wins: 'x' } } }).length, 1);
  assert.equal(save(full, [{ ...recordAnswer(undefined, 'q', false), left: -1 }]).length, 1);
});

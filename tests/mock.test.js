// Bài thi ngắn đủ bảy part, nội dung đã học, và thưởng theo mốc điểm.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MOCKS, MOCKS_KEPT, MOCK_FRESH, LEGEND_PITY, PEAKS, PEAK_AGAIN, SHORT_REST } from '../js/config.js';
import { buildShort, groupsOf } from '../js/exam.js';
import { award, featsOf } from '../js/feats.js';
import { newWallet, openChest, openWallet } from '../js/game.js';
import { learnedIn } from '../js/learned.js';
import { bestScore, enterMock, isRanked, nextPeak, payPeaks } from '../js/peaks.js';
import { freshIn, scoreOf } from '../js/score.js';
import { validateBackup } from '../js/validate.js';

const NOW = new Date('2026-12-27T10:00').getTime();
const DAY = 24 * 60 * 60 * 1000;
const fake = (type, i, more = {}) => ({ id: `${type}-${i}`, type, question: 'What is ____ here?', choices: type === 'part2' ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'], answer_index: 0, ...more });
const singles = (type, n) => Array.from({ length: n }, (_, i) => fake(type, i));
const talks = (type, n, size) => Array.from({ length: n * size }, (_, i) => fake(type, i, { passage: `${type} talk ${Math.floor(i / size)}` }));
const bankOf = (six, seven) => [...['part1', 'part2', 'part5'].flatMap((type) => singles(type, 40)), ...talks('part3', 12, 3), ...talks('part4', 12, 3), ...talks('part6', 12, six), ...talks('part7', 12, seven)];
const partsOf = (list) => list.reduce((all, q) => ({ ...all, [q.type]: (all[q.type] ?? 0) + 1 }), {});

test('bài ngắn luôn đủ 30 câu, đủ bảy part, và không cắt dở đoạn nào', () => {
  for (const [six, seven] of [[3, 3], [4, 2], [3, 5], [4, 4]]) {
    const { questions, missing } = buildShort(bankOf(six, seven), new Map(), MOCKS.short);
    assert.deepEqual([questions.length, missing], [MOCKS.short.total, []], `${six}, ${seven}`);
    assert.deepEqual(Object.keys(partsOf(questions)), ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7']);
    for (const group of groupsOf(questions)) if (group[0].passage) assert.equal(group.length, { part3: 3, part4: 3, part6: six, part7: seven }[group[0].type]);
    assert.ok(partsOf(questions).part5 >= 6);
  }
  const minutes = MOCKS.short.minutes.all;
  assert.ok(minutes >= 15 && minutes <= 30);
  assert.deepEqual(buildShort(bankOf(3, 3).filter((q) => q.type !== 'part4'), new Map(), MOCKS.short).missing, ['part4']);
  assert.deepEqual(buildShort(bankOf(3, 3), new Map(), MOCKS.short, { quality: (q) => (q.type === 'part1' ? 0 : 1) }).missing, ['part1']);
});

test('bài ngắn ưu tiên file nghe thật, rồi tránh câu vừa làm, rồi tới bài đã học', () => {
  const bank = bankOf(3, 3);
  const no = (q) => Number(q.id.split('-')[1]);
  const pick = (answers, more) => buildShort(bank, answers, MOCKS.short, { now: NOW, ...more }).questions;
  assert.ok(pick(new Map(), { quality: (q) => (q.type === 'part2' && no(q) >= 5 ? 1 : 2) }).filter((q) => q.type === 'part2').every((q) => no(q) < 5));
  const learned = (q) => (q.type === 'part5' && no(q) < 12 ? 1 : 0);
  assert.ok(pick(new Map(), { learned }).filter((q) => q.type === 'part5').every((q) => no(q) < 12));
  // Câu đã học mà vừa làm trong tuần thì nhường cho câu khác; làm lâu rồi thì vẫn được hỏi lại.
  const done = (days) => new Map(bank.filter(learned).map((q) => [q.id, { last_at: NOW - days * DAY }]));
  assert.ok(pick(done(1), { learned }).filter((q) => q.type === 'part5').every((q) => no(q) >= 12));
  assert.ok(pick(done(SHORT_REST + 1), { learned }).filter((q) => q.type === 'part5').every((q) => no(q) < 12));
});

test('nhận ra câu thuộc nội dung đã học', () => {
  const lesson = { grammar: { title_en: 'Prepositions' }, vocabulary: [], questions: Array.from({ length: 12 }, (_, i) => ({ id: `g${i}` })) };
  const inUnit = [fake('part2', 1), fake('part2', 2)];
  const units = [{ vocabulary: [{ id: 'w1', word: 'report' }, { id: 'w2', word: 'look forward to' }, { id: 'w3', word: 'budget' }], questions: [] }, { vocabulary: [], questions: inUnit }, lesson];
  const signs = (cards, answers) => learnedIn({ units, cards: new Map(cards.map((id) => [id, {}])), answers: new Map(answers.map((id) => [id, {}])) });
  const ask = (question, more) => fake('part5', 0, { question, ...more });
  assert.equal(signs([], [])(ask('He ____ the reports.')), 0);
  assert.equal(signs(['w1'], [])(ask('He ____ the reports.')), 1);
  assert.equal(signs(['w1'], [])(ask('He ____ the budget.')), 0);
  assert.equal(signs(['w2'], [])(ask('We look forward to ____ you.')), 1);
  assert.equal(signs(['w1'], [])(ask('He ____ it.', { type: 'part7', passage: 'One report is here.' })), 0, 'một từ trong cả đoạn văn thì chưa tính');
  assert.equal(signs(['w1', 'w2', 'w3'], [])(ask('', { type: 'part7', passage: 'We look forward to the budget report.' })), 1);
  assert.equal(signs([], [inUnit[0].id])(inUnit[1]), 1, 'phần sách đã làm một nửa');
  const place = ask('The meeting is ____ Monday.', { choices: ['on', 'in', 'at', 'of'] });
  assert.equal(signs([], [])(place), 0);
  assert.equal(signs([], lesson.questions.map((q) => q.id))(place), 1, 'đúng chủ đề ngữ pháp đã làm bài');
});

const mock = (total, more = {}) => ({ at: NOW, kind: 'full', right: 100, total: 200, score: { total }, fresh: 200, ...more });

test('mốc điểm: đủ sáu mốc của người dùng, thưởng tăng dần, chỉ mốc cuối kèm bộ đồ riêng', () => {
  assert.deepEqual(PEAKS.map(([points]) => points), [450, 550, 650, 750, 850, 990]);
  assert.deepEqual(PEAKS.map(([, prize]) => prize.set), [undefined, undefined, undefined, undefined, undefined, 'perfect']);
  PEAKS.reduce(([, a], [n, b]) => { assert.ok(b.tickets > a.tickets && b.gold[1] > a.gold[1] && b.gems[1] > a.gems[1]); return [n, b]; });
  assert.equal(scoreOf(100, 100).total, 990);
  assert.ok(PEAK_AGAIN.gold[1] <= PEAKS[0][1].gold[1]);
});

test('mỗi mốc thưởng một lần, nhảy nhiều mốc thì nhận hết, đạt lại thì được rương nhỏ', () => {
  const first = enterMock(newWallet(), mock(660), '2026-12-27');
  assert.deepEqual(first.chests.map(({ id }) => id), ['peak:450', 'peak:550', 'peak:650']);
  assert.deepEqual(first.peaks, { 450: '2026-12-27', 550: '2026-12-27', 650: '2026-12-27' });
  assert.deepEqual([bestScore(first), nextPeak(first)[0]], [660, 750]);
  const again = enterMock(first, mock(640, { at: NOW + 1 }), '2026-12-28');
  assert.deepEqual(again.chests.slice(3).map(({ id, tickets }) => [id, tickets]), [[`mock:${NOW + 1}`, PEAK_AGAIN.tickets]]);
  assert.deepEqual(again.peaks, first.peaks);
  const up = enterMock(again, mock(755, { at: NOW + 2 }), '2026-12-29');
  assert.deepEqual(up.chests.slice(4).map(({ id }) => id), ['peak:750']);
  assert.deepEqual(enterMock(newWallet(), mock(445), '2026-12-27').chests, []);
  assert.equal(payPeaks(first, '2026-12-30'), first);
});

test('đề cũ, bài ngắn thì không tính vào mốc; lần thi trước bản này thì vẫn tính', () => {
  for (const more of [{ fresh: MOCK_FRESH - 1 }, { kind: 'short', score: undefined }]) {
    const wallet = enterMock(newWallet(), mock(800, more), '2026-12-27');
    assert.deepEqual([wallet.chests, wallet.peaks, wallet.mocks.length], [[], {}, 1]);
  }
  assert.ok(isRanked(mock(500, { fresh: undefined })));
  const old = payPeaks({ ...newWallet(), mocks: [mock(560, { fresh: undefined })] }, '2026-12-27');
  assert.deepEqual(Object.keys(old.peaks), ['450', '550']);
  const list = Array.from({ length: 5 }, (_, i) => fake('part5', i));
  assert.equal(freshIn(list, new Map([['part5-0', { last_at: NOW - DAY }], ['part5-1', { last_at: NOW - 40 * DAY }]]), NOW), 4);
});

test('thi ngắn nhiều lần không đẩy mất kết quả của cả đề', () => {
  let wallet = enterMock(newWallet(), mock(500), '2026-12-27');
  for (let i = 0; i < MOCKS_KEPT + 5; i++) wallet = enterMock(wallet, { at: i, kind: 'short', right: 20, total: 30 }, '2026-12-27');
  assert.equal(wallet.mocks.filter(({ kind }) => kind === 'full').length, 1);
  assert.deepEqual([wallet.mocks.filter(({ kind }) => kind === 'short').length, wallet.mocks.at(-1).at], [MOCKS_KEPT, MOCKS_KEPT + 4]);
});

test('mốc 990: rương có vàng, kim cương, vé và cả bộ đồ; huy hiệu công nhận chỉ có khi thi cả đề đủ câu mới', () => {
  const won = enterMock(newWallet(), mock(990, { score: scoreOf(100, 100) }), '2026-12-27');
  const box = won.chests.at(-1);
  assert.deepEqual([box.id, box.set], ['peak:990', 'perfect']);
  for (const random of [() => 0, () => 0.999]) assert.deepEqual(openChest(won, 'peak:990', random).got, { gold: 2000, gems: 200, tickets: 100 });
  assert.ok(PEAKS.at(-1)[1].tickets >= LEGEND_PITY, 'đủ vé để chắc chắn có một món Huyền thoại');
  const medals = (wallet) => award(wallet, featsOf([], new Map(), new Map(), wallet), 1, '2026-12-27').medals;
  assert.equal(medals(won).perfect, '2026-12-27');
  assert.equal(medals({ ...won, mocks: [] }).perfect, '2026-12-27', 'kết quả cũ đã bị bỏ bớt thì mốc vẫn còn');
  assert.equal(medals(enterMock(newWallet(), mock(985), '2026-12-27')).perfect, undefined);
  assert.equal(medals(enterMock(newWallet(), mock(990, { fresh: MOCK_FRESH - 1 }), '2026-12-27')).perfect, undefined);
});

test('ví cũ mở được, bản sao lưu có mốc điểm và kết quả bài ngắn vẫn hợp lệ', () => {
  const { peaks, ...older } = newWallet();
  assert.deepEqual(openWallet(older).peaks, peaks);
  const file = (wallet) => ({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], days: [], wallet: [wallet] });
  const good = enterMock(enterMock(newWallet(), mock(990, { score: scoreOf(100, 100) }), '2026-12-27'), { at: 2, kind: 'short', right: 20, total: 30, parts: { part1: [3, 2] }, known: [12, 9] }, '2026-12-27');
  assert.deepEqual(validateBackup(file(good)), []);
  assert.deepEqual(validateBackup(file(JSON.parse(JSON.stringify(good)))), []);
  for (const bad of [{ peaks: { 450: 5 } }, { chests: [{ id: 'a', title: 'b', legend: -1 }] }, { chests: [{ id: 'a', title: 'b', set: 5 }] }, { mocks: [mock(500, { fresh: 'x' })] }]) assert.equal(validateBackup(file({ ...good, ...bad })).length, 1, JSON.stringify(bad));
});

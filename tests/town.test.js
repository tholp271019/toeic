// TOEIC Town: gom bài, giao cho nhân vật, cắt nhiệm vụ, thẻ mở khu, nhiệm vụ phụ, câu hỏi và bản đồ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TOWN, VERSION, XP } from '../js/config.js';
import { killedIn, xpOf } from '../js/feats.js';
import { newWallet, openWallet } from '../js/game.js';
import { gradeCard, recordAnswer, wordKey } from '../js/study.js';
import { buildErrand, countErrands, glossary, isOpen, lessonTitle, lessonsOf, needOf, newPasses, nextErrand, nextIn, passGoal, personFor, planTown, sideErrand, sideSoon, sideWork, sizeOf } from '../js/town.js';
import { BOARDS, PEOPLE, TOPIC_ORDER, ZONES } from '../js/town-cast.js';
import { BUILDINGS, GATES, START, around, facing, findPath, isFree, placeOf, zoneAt } from '../js/town-map.js';
import { validateBackup } from '../js/validate.js';

const DAY = 86400000;
const NOW = new Date(2026, 11, 26, 12).getTime();
const TODAY = '2026-12-26';
const NAMES = ['apple', 'bridge', 'candle', 'dolphin', 'engine', 'forest', 'guitar', 'hammer', 'island', 'jacket', 'kettle', 'ladder', 'magnet', 'needle', 'orange', 'pencil', 'quiver', 'rocket', 'saddle', 'turtle'];
const word = (id, i) => ({ id: `${id}-w${i}`, word: `${NAMES[i % 20]}${i >= 20 ? 'x'.repeat(Math.floor(i / 20)) : ''}`, pos: 'noun', meaning_vi: `nghĩa ${id} ${i}`, example_en: `They bought one ${NAMES[i % 20]}${i >= 20 ? 'x'.repeat(Math.floor(i / 20)) : ''} yesterday.`, example_vi: 'Câu dịch.' });
const words = (id, n) => Array.from({ length: n }, (_, i) => word(id, i));
const ask = (id, i, type, extra) => ({ id: `${id}-q${i}`, type, question: 'They ____ it.', choices: ['a', 'b', 'c', 'd'], answer_index: 0, explanation_vi: 'Vì vậy.', ...extra });
const asks = (id, n, type, extra = () => ({})) => Array.from({ length: n }, (_, i) => ask(id, i, type, extra(i)));
const unit = (id, title, { book = 'Sách A', vocabulary = [], questions = [] } = {}) => ({ unit_id: id, title, book, vocabulary, questions });
const at = (extra) => ({ answers: new Map(), cards: new Map(), passes: [], usable: () => true, day: TODAY, ...extra });
const errands = (plan) => plan.lessons.flatMap((lesson) => lesson.errands);
const finish = (answers, list) => { for (const { id } of list) answers.set(id, { id, attempts: 1, correct: 1, last_correct: true, last_at: NOW }); };

test('tên bài bỏ phần đuôi "Part 5", "Từ vựng nghe", nhưng giữ dấu gạch có nghĩa', () => {
  for (const [title, name] of [['Test 1 - Part 5', 'Test 1'], ['Test 1 - Từ vựng nghe', 'Test 1'], ['Bài 2 – Part 3: Hội thoại', 'Bài 2'], ['Bài 2 - Chọn từ', 'Bài 2'],
    ['Part 5 - Grammar: Tenses', 'Part 5 - Grammar: Tenses'], ['E-mail', 'E-mail'], ['Week 1 - Day 2', 'Week 1 - Day 2'], ['Từ vựng', 'Từ vựng']]) assert.equal(lessonTitle(title), name);
});

test('mọi từ và mọi câu của tài liệu đều nằm trong đúng một nhiệm vụ', () => {
  const units = [
    unit('a', 'Bài 1', { vocabulary: words('a', 31) }), unit('b', 'Bài 1 - Part 5', { questions: asks('b', 20, 'part5') }),
    unit('c', 'Bài 2', { vocabulary: words('c', 2), questions: asks('c', 1, 'part5') }), unit('d', 'Bài 3', { questions: asks('d', 7, 'câu lạ') }),
    unit('e', 'Bài 4 - Part 7', { questions: asks('e', 11, 'part7', (i) => ({ passage: `Đoạn ${Math.floor(i / 4)}` })) }), unit('f', 'Trống')];
  const plan = planTown(units);
  assert.equal(plan.lessons.length, 4, 'hai phần của Bài 1 là một bài, phần trống thì bỏ');
  const items = errands(plan).flatMap((e) => [...e.words, ...e.questions]).map((x) => x.id);
  const wanted = units.flatMap((u) => [...u.vocabulary, ...u.questions]).map((x) => x.id);
  assert.deepEqual([...items].sort(), [...wanted].sort());
  assert.equal(new Set(errands(plan).map((e) => e.id)).size, errands(plan).length);
  for (const e of errands(plan)) assert.ok(sizeOf(e) >= TOWN.least && sizeOf(e) <= TOWN.size + TOWN.least + 3, `${e.id}: ${sizeOf(e)}`);
  // Các câu chung một đoạn văn không bị tách.
  for (const e of errands(plan)) for (const q of e.questions) if (q.passage) assert.equal(e.questions.filter((x) => x.passage === q.passage).length, units[4].questions.filter((x) => x.passage === q.passage).length);
});

test('nạp thêm tài liệu thì việc cũ vẫn giữ tên và người giao, tài liệu mới tự có việc', () => {
  const old = Array.from({ length: 9 }, (_, i) => unit(`u${i}`, `Unit ${i + 1}`, { vocabulary: words(`u${i}`, 8) }));
  const before = planTown(old);
  const extra = [unit('n1', 'Chương 1', { book: 'Aaa', vocabulary: words('n1', 14) }), unit('n2', 'Airlines', { book: 'Aaa', questions: asks('n2', 6, 'part5') })];
  const after = planTown([...extra, ...old]);
  for (const lesson of before.lessons) {
    const same = after.lessons.find((x) => x.id === lesson.id);
    assert.equal(same.person, lesson.person);
    assert.deepEqual(same.errands.map((e) => e.id), lesson.errands.map((e) => e.id));
  }
  assert.equal(after.lessons.find((x) => x.id === 'n2').person.id, 'marco');
  assert.ok(after.lessons.find((x) => x.id === 'n1').errands.length > 0);
  // Thêm từ vào cuối một bài thì các việc đứng trước không đổi tên.
  const longer = planTown([unit('u0', 'Unit 1', { vocabulary: words('u0', 20) })]).lessons[0].errands.map((e) => e.id);
  assert.equal(longer[0], before.lessons[0].errands[0].id);
});

test('bài có chủ đề về đúng nhân vật, bài không có chủ đề thì chia đều, bắt đầu ở khu đã mở', () => {
  for (const [title, id] of [['Hotels', 'grace'], ['Airlines', 'marco'], ['Selecting a Restaurant', 'rosa'], ['Health Insurance', 'hana'], ['Trains', 'nina'], ['Museums', 'mei'], ['Banking', 'priya'],
    ['Job interviews', 'daniel'], ['Shopping', 'ken'], ['Marketing', 'omar'], ['Conferences', 'victor'], ['Đặt phòng khách sạn', 'grace'], ['Khách sạn'.normalize('NFD'), 'grace'], ['Công ty', 'linda'], ['Phong cảnh', 'tom']]) {
    assert.equal(personFor(title)?.id, id, title);
  }
  for (const title of ['Unit 7', 'Danh từ', 'Test 3', 'Parent page', 'Xem lại']) assert.equal(personFor(title), undefined, title);
  const plan = planTown(Array.from({ length: 26 }, (_, i) => unit(`u${i}`, `Unit ${i + 1}`, { vocabulary: words(`u${i}`, 6) })));
  for (const list of plan.people.values()) assert.equal(list.length, 2);
  assert.ok(!ZONES[plan.lessons[0].person.zone].pass);
  assert.deepEqual([...TOPIC_ORDER].sort(), PEOPLE.map((p) => p.id).sort());
});

test('cần đúng từ 2/3 số câu', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9].map(needOf), [2, 3, 4, 4, 5, 6, 6]);
});

test('việc kế tiếp: bài đang làm dở trước, rồi tới bài đã học từ, rồi theo thứ tự', () => {
  const plan = planTown([1, 2, 3].map((i) => unit(`u${i}`, `Hotels ${i}`, { vocabulary: words(`u${i}`, 12) })));
  const [a, b, c] = plan.lessons;
  assert.equal(nextErrand(plan.lessons, at()), a.errands[0]);
  const cards = new Map(b.words.slice(0, 4).map((w) => [w.id, gradeCard(undefined, w.id, 'good', NOW)]));
  assert.equal(nextErrand(plan.lessons, at({ cards })), b.errands[0]);
  const answers = new Map();
  finish(answers, [c.errands[0]]);
  assert.equal(nextErrand(plan.lessons, at({ cards, answers })), c.errands[1]);
  finish(answers, errands(plan));
  assert.equal(nextErrand(plan.lessons, at({ answers })), undefined);
  assert.ok(nextIn(a, at({ answers })), 'bài đã xong vẫn làm lại được');
  assert.deepEqual(countErrands(plan.lessons, at({ answers })), { done: 6, total: 6 });
});

test('câu máy không ra được thì không tính vào số việc', () => {
  const plan = planTown([unit('a', 'Bài 1', { questions: asks('a', 6, 'part1') }), unit('b', 'Bài 2', { vocabulary: words('b', 6) })]);
  const now = at({ usable: () => false });
  assert.deepEqual(countErrands(plan.lessons, now), { done: 0, total: 1 });
  assert.equal(nextErrand(plan.lessons, now).lesson.id, 'b');
  assert.equal(nextIn(plan.lessons[0], now), undefined);
});

test('thẻ mở khu: đủ việc thì nhận, lần lượt sân bay rồi khách sạn, dữ liệu ít vẫn mở được hết', () => {
  const plan = planTown(['Office', 'Restaurants', 'Airlines', 'Hotels'].map((title, i) => unit(`u${i}`, title, { vocabulary: words(`u${i}`, 18) })));
  const answers = new Map();
  assert.deepEqual(newPasses(plan, at()), []);
  assert.equal(isOpen('office', []), true);
  assert.equal(isOpen('airport', []), false);
  finish(answers, errands(plan).slice(0, TOWN.gate - 1));
  assert.deepEqual(passGoal(plan, 'airport', at({ answers })), { done: TOWN.gate - 1, need: TOWN.gate });
  assert.deepEqual(newPasses(plan, at({ answers })), []);
  finish(answers, errands(plan).slice(0, TOWN.gate));
  assert.deepEqual(newPasses(plan, at({ answers })), ['airport']);
  assert.deepEqual(newPasses(plan, at({ answers, passes: ['airport'] })), []);
  finish(answers, plan.lessons[2].errands);
  assert.deepEqual(newPasses(plan, at({ answers, passes: ['airport'] })), ['hotel'], 'sân bay chỉ có ba việc thì xong cả ba là đủ');
  const small = planTown([unit('h', 'Hotels', { vocabulary: words('h', 6) })]);
  assert.deepEqual(newPasses(small, at()), ['airport', 'hotel'], 'khu trước không có việc nào thì mở luôn');
});

test('câu sai quay lại sau vài ngày, đúng ba lần liên tiếp thì thôi', () => {
  const plan = planTown([unit('a', 'Airlines', { vocabulary: words('a', 6), questions: asks('a', 6, 'part5') }), unit('b', 'Office', { vocabulary: words('b', 6) })]);
  const [w, q] = [plan.lessons[0].words[0], plan.lessons[0].questions[0]];
  const wrong = (days) => new Map([[wordKey(w), recordAnswer(undefined, wordKey(w), false, NOW - days * DAY)], [q.id, recordAnswer(undefined, q.id, false, NOW - days * DAY)]]);
  const count = (extra) => Object.fromEntries(Object.entries(sideWork(plan, at(extra))).map(([zone, work]) => [zone, sizeOf(work)]));
  assert.deepEqual(count({ answers: wrong(TOWN.sideDays - 1) }), { office: 0, food: 0, airport: 0, hotel: 0 });
  assert.deepEqual(sideSoon(plan, at({ answers: wrong(TOWN.sideDays - 1) })), { count: 2, days: 1 });
  assert.deepEqual(count({ answers: wrong(TOWN.sideDays) }), { office: 2, food: 0, airport: 0, hotel: 0 }, 'sân bay chưa mở thì việc nằm ở văn phòng');
  assert.deepEqual(count({ answers: wrong(TOWN.sideDays), passes: ['airport'] }), { office: 0, food: 0, airport: 2, hotel: 0 });
  // Đúng một lần thì hẹn lại, đúng ba lần thì ra khỏi bảng tin.
  let row = wrong(9).get(q.id);
  for (const ago of [6, 3]) { row = recordAnswer(row, q.id, true, NOW - ago * DAY); assert.equal(count({ answers: new Map([[q.id, row]]) }).office, 1); }
  assert.equal(count({ answers: new Map([[q.id, recordAnswer(row, q.id, true, NOW - 3 * DAY)]]) }).office, 0);
  // Ít quá thì thêm từ sắp quên của khu đó, và chỉ thêm từ đã học.
  const cards = new Map(plan.lessons[1].words.slice(0, 2).map((x) => [x.id, gradeCard(undefined, x.id, 'good', NOW - 5 * DAY)]));
  const now = at({ answers: new Map([[q.id, wrong(5).get(q.id)]]), cards });
  const errand = sideErrand('office', sideWork(plan, now).office, plan, now);
  assert.deepEqual([errand.words.length, errand.questions.length, errand.side], [2, 1, true]);
  // Nhiều quá thì chỉ lấy một lượt, câu để lâu nhất trước.
  const many = new Map(plan.lessons[0].questions.concat(plan.lessons[0].words.map((x) => ({ id: wordKey(x) }))).map((x, i) => [x.id, recordAnswer(undefined, x.id, false, NOW - (4 + i) * DAY)]));
  const big = sideErrand('office', sideWork(plan, at({ answers: many })).office, plan, at({ answers: many }));
  assert.deepEqual([big.words.length, big.questions.length], [6, 0]);
});

test('ra câu hỏi: đủ ba dạng, đáp án đúng nằm trong lựa chọn, không có giọng đọc thì bỏ bài nghe', () => {
  const list = words('a', 6);
  const pool = [...list, ...words('b', 40)];
  for (const audio of [true, false]) {
    const steps = buildErrand({ words: list, questions: asks('a', 2, 'part5') }, pool, { audio });
    assert.equal(steps.length, 8);
    assert.deepEqual(new Set(steps.map((s) => s.kind)), new Set(['sense', 'cloze', audio ? 'pick' : 'recall', 'book']));
    for (const s of steps.filter((x) => x.word)) {
      assert.equal(s.choices.length, 4);
      assert.equal(new Set(s.choices).size, 4);
      assert.equal(s.choices[s.answer], s.kind === 'sense' ? s.word.meaning_vi : s.word.word);
    }
  }
  // Từ không có trong câu ví dụ thì hỏi bằng dạng khác, chứ không bỏ.
  const odd = list.map((w) => ({ ...w, example_en: 'Nothing here.' }));
  assert.equal(buildErrand({ words: odd, questions: [] }, pool).filter((s) => s.kind !== 'cloze').length, 6);
  // Tài liệu chỉ có hai từ: hỏi lại bằng dạng khác cho đủ một nhiệm vụ.
  const two = buildErrand({ words: list.slice(0, 2), questions: [] }, list.slice(0, 2));
  assert.equal(two.length, TOWN.least);
  assert.equal(new Set(two.map((s) => s.word.id + s.kind)).size, TOWN.least);
  assert.deepEqual(buildErrand({ words: list.slice(0, 1), questions: [] }, list.slice(0, 1)), []);
  assert.equal(buildErrand({ words: [], questions: asks('a', 4, 'part1') }, pool, { usable: (q) => q.id !== 'a-q0' }).length, 3);
});

test('tra từ trong câu: nhận cả dạng số nhiều, quá khứ và -ing, bỏ từ quá ngắn', () => {
  const list = [['invoice', 'hóa đơn'], ['supply', 'cung cấp'], ['arrive', 'tới'], ['at', 'ở'], ['voice', 'giọng'], ['with', 'với', 'preposition']].map(([w, vi, pos = 'noun'], i) => ({ id: `g${i}`, word: w, meaning_vi: vi, pos }));
  assert.deepEqual(glossary('The invoices are arriving at noon with SUPPLIES.', list).map((w) => w.word), ['invoice', 'arrive', 'supply']);
  assert.deepEqual(glossary('', list), []);
  const pair = ['interest', 'interested'].map((w) => ({ id: w, word: w, meaning_vi: w, pos: 'verb' }));
  assert.deepEqual(glossary('Are you interested?', pair).map((w) => w.word), ['interested'], 'từ có mục riêng thì không tính là dạng của từ khác');
});

test('điểm và sao lưu: dòng của từ và của nhiệm vụ không lẫn với câu hỏi', () => {
  const rows = [{ id: 'word:w1', attempts: 3, correct: 2, last_correct: true, last_at: NOW }, { id: 'quest:w1', attempts: 4, correct: 3, last_correct: true, last_at: NOW }, { id: 'quest:w2', attempts: 2, correct: 0, last_correct: false, last_at: NOW }];
  assert.equal(xpOf(rows, []), 2 * XP.drill + XP.errand, 'mỗi nhiệm vụ chỉ thưởng một lần');
  assert.equal(killedIn(rows), 0);
  const backup = (wallet) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: rows, days: [], wallet: [{ ...newWallet(), ...wallet }] });
  assert.deepEqual(backup({ passes: ['airport'] }), []);
  assert.equal(backup({ passes: 'airport' }).length, 1);
  const { passes, ...old } = newWallet();
  assert.deepEqual(openWallet(old).passes, passes, 'ví của bản cũ chưa có mục này');
});

test('bản đồ: tới được mọi nhân vật và bảng tin, khu khóa thì không vào được', () => {
  const all = () => true;
  const none = (zone) => !ZONES[zone].pass;
  for (const who of [...PEOPLE, ...BOARDS]) {
    const spot = placeOf(who.id);
    assert.equal(zoneAt(spot.x, spot.y), who.zone, who.id);
    assert.ok(findPath(START, around(spot, all), all), who.id);
    assert.equal(Boolean(findPath(START, around(spot, none), none)), none(who.zone), who.id);
  }
  for (const gate of GATES) { assert.equal(isFree(gate.x, gate.y, none), false); assert.equal(isFree(gate.x, gate.y, all), true); assert.ok(findPath(START, around(gate, none), none)); }
  for (const b of BUILDINGS) assert.equal(isFree(b.x, b.y, all), false);
  const path = findPath(START, [[START.x + 2, START.y]], all);
  assert.deepEqual(path, [[START.x + 1, START.y], [START.x + 2, START.y]]);
  assert.deepEqual(findPath(START, [[START.x, START.y]], all), []);
  assert.equal(facing({ x: 1, y: 1 }, { x: 1, y: 0 }), 'up');
  assert.equal(new Set([...PEOPLE, ...BOARDS].map((p) => Object.values(placeOf(p.id)).join())).size, PEOPLE.length + BOARDS.length);
});

test('mọi file của app đều có trong danh sách lưu để chạy khi mất mạng', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const name of readdirSync(new URL('../js/', import.meta.url))) assert.ok(sw.includes(`'js/${name}'`), name);
  for (const name of readdirSync(new URL('../fonts/', import.meta.url))) if (name.endsWith('.ttf')) assert.ok(sw.includes(`'fonts/${name}'`), name);
});

test('số phiên bản hiện trên màn hình khớp với bản lưu trong sw.js', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.equal(/CACHE = `\$\{PREFIX\}(v\d+)`/.exec(sw)[1], VERSION);
});

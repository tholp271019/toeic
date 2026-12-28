// Bài ngữ pháp: đọc gói dữ liệu, nhận ra bài liên quan của một câu, và boss của từng bài. Câu ví dụ ở đây đều tự viết.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS, LESSON_BOSS } from '../js/config.js';
import { adviceOf } from '../js/coach.js';
import { buildExam, isReal } from '../js/exam.js';
import { endFight } from '../js/fight.js';
import { newWallet } from '../js/game.js';
import { inOrder, isLessonOnly, topicFor, topicOf } from '../js/grammar.js';
import { GRAMMAR, formKey, notebook, partKey, partName } from '../js/notebook.js';
import { tipOf } from '../js/tips.js';
import { floorList, floorOf, foeOf } from '../js/tower.js';
import { planTown } from '../js/town.js';
import { DOORS, START, around, doorAt, findPath, houseAt } from '../js/town-map.js';
import { validateUnit } from '../js/validate.js';

const question = (id, extra = {}) => ({ id, type: 'part5', question: `The clerk ____ report ${id}.`, choices: ['file', 'files', 'filing', 'to file'], answer_index: 1, explanation_vi: 'Chủ ngữ số ít.', source: 'generated', format: 'fill_blank', ...extra });
const unit = (lesson = 1, count = 14, extra = {}) => ({
  unit_id: `grammar-${lesson}`, book: 'Ngữ pháp', title: `Ngữ pháp ${lesson}`, source_pages: '1-2', vocabulary: [],
  grammar: { lesson, title_vi: `Bài thử ${lesson}`, title_en: 'Present simple', summary_vi: 'Tóm tắt.', rules: [{ name: 'Khẳng định', formula: 'S + V | S + V-s', note_vi: '' }], examples: [{ en: 'We ship boxes.', vi: 'Chúng tôi gửi hộp.' }], tips_vi: ['Nhìn chủ ngữ.', 'Nhìn trạng từ.'], ...extra },
  questions: Array.from({ length: count }, (_, i) => question(`g${lesson}-${i}`)),
});
const asked = (of) => of.questions.map((q) => ({ ...q, lesson: of.unit_id, topic: of.grammar.title_vi, tips: of.grammar.tips_vi }));
const answer = (right, extra = {}) => ({ attempts: 1, correct: right ? 1 : 0, last_correct: right, last_at: 1000, ...(right ? {} : { redo: 3 }), ...extra });

test('gói ngữ pháp: nhận phần lý thuyết và câu năm lựa chọn, báo đúng chỗ hỏng', () => {
  const good = unit();
  good.questions[0] = question('five', { choices: ['a', 'b', 'c', 'd', 'e'], answer_index: 4 });
  assert.deepEqual(validateUnit(good), []);
  const broken = (change) => { const u = unit(); change(u); return validateUnit(u).join('\n'); };
  assert.match(broken((u) => { u.grammar.lesson = 0; }), /"lesson"/);
  assert.match(broken((u) => { delete u.grammar.title_vi; }), /title_vi/);
  assert.match(broken((u) => { u.grammar.rules = 'x'; }), /"rules" phải là một mảng/);
  assert.match(broken((u) => { u.grammar.examples = [null]; }), /"examples" #1/);
  assert.match(broken((u) => { u.grammar.tips_vi = [3]; }), /tips_vi/);
  assert.match(broken((u) => { u.grammar = []; }), /"grammar"/);
  assert.match(broken((u) => { u.questions[0].choices = ['a', 'b', 'c', 'd', 'e', 'f']; }), /từ 2 đến 5/);
  assert.match(broken((u) => { u.questions[0].format = 7; }), /format/);
});

test('các bài xếp theo số, chủ đề nhận ra qua tên tiếng Anh', () => {
  assert.deepEqual(inOrder([unit(3), { unit_id: 'x', questions: [] }, unit(1), unit(2)]).map((u) => u.grammar.lesson), [1, 2, 3]);
  const key = (title_en) => topicOf({ title_en })?.key;
  assert.deepEqual(['Past perfect', 'Past simple & past continuous', 'Present perfect', 'Future perfect', 'Future simple', 'Reduced relative clauses', 'Relative clauses', 'Passive voice', 'Bread and butter'].map(key),
    ['pastperfect', 'past', 'perfect', 'futureperfect', 'future', 'reduced', 'relative', 'passive', undefined]);
});

test('câu Part 5 tìm ra bài liên quan, câu hỏi nghĩa của từ thì không', () => {
  const topic = (text, choices, answer_index, extra) => topicFor({ type: 'part5', question: text, choices, answer_index, ...extra });
  const cases = [
    ['The boxes were ____ to the wrong office.', ['deliver', 'delivered', 'delivering', 'delivery'], 1, 'passive'],
    ['The clerk will ____ the forms tonight.', ['copy', 'copied', 'copying', 'copies'], 0, 'modal'],
    ['Mr. Bell ____ to Lima two weeks ago.', ['flies', 'flew', 'has flown', 'will fly'], 1, 'past'],
    ['She has ____ the invoice twice.', ['check', 'checked', 'checking', 'checks'], 1, 'perfect'],
    ['Every Monday, the guard ____ the side gate.', ['opens', 'open', 'opening', 'to open'], 0, 'present'],
    ['The gardener is ____ responsible for the roof plants.', ['full', 'fully', 'fullness', 'fuller'], 1, 'adjective'],
    ['The ____ of the bridge took nine months.', ['construct', 'constructive', 'construction', 'constructed'], 2, 'noun'],
    ['The new printer is ____ than the old one.', ['fast', 'faster', 'fastest', 'most fast'], 1, 'compare'],
    ['The keys are ____ the drawer.', ['in', 'at', 'of', 'to'], 0, 'preposition'],
    ['____ the rain was heavy, the game went on.', ['Although', 'Despite', 'However', 'Because of'], 0, 'adverbial'],
    ['The manager ____ office is upstairs speaks Thai.', ['who', 'whose', 'which', 'whom'], 1, 'relative'],
    ['Please give ____ the blue folder.', ['he', 'him', 'his', 'himself'], 1, 'pronoun'],
    ['The coach insisted that he ____ earlier.', ['leave', 'leaves', 'left', 'leaving'], 0, 'subjunctive'],
  ];
  for (const [text, choices, right, expected] of cases) assert.equal(topic(text, choices, right), expected, text);
  assert.equal(topic('Please water the ____.', ['garden', 'planet', 'ticket', 'shadow'], 0), undefined);
  assert.equal(topicFor({ type: 'part7', question: 'What is sold?', choices: ['a', 'b', 'c', 'd'], answer_index: 0 }), undefined);
});

test('câu trong bài ngữ pháp vào sổ lỗi sai theo từng bài, không lẫn vào Part 5 và đề thi', () => {
  const [one, two] = [unit(1), unit(2)];
  const plain = { ...question('p1'), format: undefined };
  const questions = [...asked(one), ...asked(two), plain];
  const answers = new Map([['g1-0', answer(false)], ['g1-1', answer(false)], ['g2-0', answer(false)], ['p1', answer(false)]]);
  const rows = notebook(questions, answers);
  assert.deepEqual(rows.map(({ part, wrong }) => [part, wrong]), [[GRAMMAR, 3], ['part5', 1]]);
  assert.deepEqual(rows[0].forms.map(({ form, name, wrong }) => [form, name, wrong]), [['grammar-1', 'Bài thử 1', 2], ['grammar-2', 'Bài thử 2', 1]]);
  assert.equal(rows[1].forms[0].name, undefined);
  assert.equal(formKey(questions[0]), 'grammar-1');
  assert.deepEqual([partKey(questions[0]), partKey(plain), partName(GRAMMAR)], [GRAMMAR, 'part5', 'Ngữ pháp']);
  assert.deepEqual([isReal(questions[0]), isReal(plain)], [false, true]);
  assert.deepEqual(buildExam(questions, new Map(), () => 2, { part5: 5 }).questions.map((q) => q.id), ['p1']);
});

test('mẹo của câu là một mẹo của bài, không có bẫy', () => {
  const [q] = asked(unit());
  const found = tipOf(q);
  assert.equal(found.form, 'Bài thử 1');
  assert.ok(q.tips.includes(found.tip) && !found.trap);
  assert.equal(tipOf({ ...q, tips: [] }), null);
});

test('câu tách khỏi bài thì khó hiểu chỉ hỏi trong bài', () => {
  assert.ok(isLessonOnly(question('a', { format: 'classify' })) && isLessonOnly(question('b', { question: 'Kindness' })));
  assert.ok(!isLessonOnly(question('c')) && !isLessonOnly({ ...question('d', { question: 'Why?' }), format: undefined }));
});

test('tháp ngữ pháp: làm đủ câu thì cửa mở, hạ rồi vẫn đánh lại được', () => {
  const of = unit(1);
  const done = (n) => new Map(of.questions.slice(0, n).map((q) => [q.id, answer(true)]));
  assert.deepEqual([0, 4, LESSON_BOSS.open].map((n) => { const { state, left } = floorOf(of, done(n), {}); return [state, left]; }), [['locked', 10], ['locked', 6], ['open', 0]]);
  assert.equal(floorOf(of, new Map(), { 'grammar-1': { wins: 1 } }).state, 'done');
  assert.equal(floorOf(unit(2, BOSS.size - 1), done(0), {}).state, 'lack');
  assert.equal(foeOf(of).sign, 'AM/IS');
  const strange = foeOf(unit(9, 14, { title_en: 'Bread', tips_vi: [] }));
  assert.ok(strange.name && strange.sign && strange.habit && strange.trick.seconds === LESSON_BOSS.seconds);
});

test('đề của boss: đủ câu, không trùng, câu đang sai luôn có mặt', () => {
  const of = unit(1, 22);
  of.questions[21].format = 'classify';
  const answers = new Map(of.questions.map((q, i) => [q.id, answer(i % 7 !== 0)]));
  for (let i = 0; i < 20; i++) {
    const list = floorList(asked(of), answers, BOSS.size);
    assert.equal(new Set(list.map((q) => q.id)).size, BOSS.size);
    for (const id of ['g1-0', 'g1-7', 'g1-14']) assert.ok(list.some((q) => q.id === id));
    assert.ok(list.every((q) => q.format !== 'classify'));
  }
});

test('hạ boss ngữ pháp lần đầu được một rương nhỏ, lần sau thì không', () => {
  const how = { title: 'Hạ boss Y Như Cũ', prize: LESSON_BOSS };
  const won = { won: true, over: true, wrong: 1, hearts: 2 };
  const first = endFight(newWallet(), 'grammar-1', won, how);
  assert.equal(first.bosses['grammar-1'].wins, 1);
  assert.deepEqual(first.chests.map(({ id, title, gold, tickets }) => [id, title, gold, tickets]), [['boss:grammar-1', how.title, LESSON_BOSS.gold, LESSON_BOSS.tickets]]);
  assert.equal(endFight(first, 'grammar-1', won, how).chests.length, 1);
});

test('thị trấn có việc từ bài ngữ pháp, và đi bộ tới được cửa tháp', () => {
  const plan = planTown([{ ...unit(1), questions: asked(unit(1)) }]);
  assert.equal(plan.lessons.flatMap((l) => l.errands).flatMap((e) => e.questions).length, 14);
  // Nhà ga nằm trong khu sân bay nên cần thẻ của khu đó, các cửa khác thì tới được ngay.
  for (const door of DOORS) for (const all of [true, false]) assert.equal(Boolean(findPath(START, around(door, () => all), () => all)), all || door.id !== 'terminal', door.id);
  assert.deepEqual([doorAt(13, 4), doorAt(11, 5), doorAt(5, 5), doorAt(4, 5), houseAt(14, 2), houseAt(3, 3)], ['tower', 'home', 'office', undefined, 'tower', 'office']);
});

test('lời nhắc bài ngữ pháp tiếp theo đứng sau từ mới, trước part yếu', () => {
  const lesson = { name: 'Giới từ', number: 16, href: '#/unit/x' };
  const tips = adviceOf({ hour: 9, streak: 0, done: false, movesLeft: 10, learn: 5, lesson, weak: { name: 'Part 5', percent: 40, href: '#/' } });
  assert.deepEqual(tips.map(({ key }) => key), ['learn', 'lesson', 'weak', 'rest']);
  assert.match(tips[1].text, /bài 16: Giới từ/);
});

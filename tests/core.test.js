// Chạy: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateUnit, validateIndex, validateBackup } from '../js/validate.js';
import { LOOSE, bookFromFile, bookOf, groupBooks } from '../js/books.js';
import { gradeCard, buildDeck, pickQuestions, recordAnswer, describeWait, findWord } from '../js/study.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const sample = () => read('unit-01.json');
const NOW = new Date(2026, 0, 10, 21, 0).getTime();
const broken = (change) => { const u = sample(); change(u); return validateUnit(u); };

test('mọi file trong data/ hợp lệ', () => {
  const index = read('index.json');
  assert.deepEqual(validateIndex(index), []);
  const loaded = [];
  for (const f of index.units) {
    const u = read(f);
    assert.deepEqual(validateUnit(u, loaded), [], f);
    loaded.push(u);
  }
});

test('báo lỗi dữ liệu sai', () => {
  assert.match(broken((u) => delete u.vocabulary[2].meaning_vi)[0], /Từ vựng #3: thiếu trường "meaning_vi"/);
  for (const bad of [4, -1, 1.5, '2', null]) {
    assert.match(broken((u) => { u.questions[0].answer_index = bad; })[0], /Câu hỏi #1: "answer_index"/);
  }
  assert.match(broken((u) => { u.vocabulary[1].id = u.vocabulary[0].id; })[0], /trùng với Từ vựng #1/);
  assert.match(broken((u) => { u.questions[0].choices = ['a']; })[0], /từ 2 đến 4 đáp án/);
  assert.deepEqual(broken((u) => Object.assign(u.questions[0], { choices: ['True', 'False'], answer_index: 1 })), []);
  assert.match(broken((u) => Object.assign(u.questions[0], { choices: ['True', 'False'], answer_index: 2 }))[0], /từ 0 đến 1/);
  assert.match(broken((u) => { u.questions[0].passage_index = 0; })[0], /không có đoạn văn này/);
  assert.deepEqual(broken((u) => { u.passages = ['Dear Mr. Lee']; u.questions[0].passage_index = 0; }), []);
  assert.match(broken((u) => { u.passages = ['']; })[0], /"passages"/);
  assert.match(broken((u) => { u.book = ' '; })[0], /tên sách/);
  assert.match(broken((u) => { u.vocabulary[0].ipa = 5; })[0], /Từ vựng #1: "ipa" phải là chuỗi/);
  assert.deepEqual(broken((u) => { delete u.vocabulary[0].ipa; }), []); // phiên âm không bắt buộc
  assert.match(broken((u) => delete u.questions)[0], /thiếu trường "questions"/);
  for (const junk of [null, [], 3, 'x', { units: [] }]) assert.equal(validateUnit(junk).length, 1);
});

test('id trùng giữa hai phần bị chặn, nạp lại cùng phần thì không', () => {
  const other = { ...sample(), unit_id: 'unit-02' };
  assert.match(validateUnit(other, [sample()])[0], /đã có trong phần "unit-01"/);
  assert.deepEqual(validateUnit(sample(), [sample()]), []);
});

test('Leitner: Quên, Nhớ', () => {
  assert.deepEqual(gradeCard({ id: 'a', box: 4, due: 0 }, 'a', 'forgot', NOW), { id: 'a', box: 1, due: NOW + 600_000 });
  let card;
  const boxes = [];
  let now = NOW;
  for (let i = 0; i < 5; i++) {
    card = gradeCard(card, 'a', 'good', now);
    boxes.push(card.box);
    assert.ok(card.due > now);
    now = card.due;
  }
  assert.deepEqual(boxes, [2, 3, 4, 5, 5]);
  const early = { id: 'a', box: 3, due: NOW + 1 };
  assert.deepEqual(gradeCard(early, 'a', 'good', NOW), early);
  assert.equal(gradeCard({ id: 'a', box: 1, due: NOW + 1 }, 'a', 'good', NOW).box, 2);
});

test('nhãn thời gian chờ', () => {
  const wait = (r) => describeWait(gradeCard(undefined, 'a', r, NOW).due, NOW);
  assert.deepEqual(['forgot', 'good'].map(wait), ['10 phút', '2 ngày']);
});

test('bộ thẻ: đến hạn trước, từ mới sau, bỏ thẻ chưa tới hạn', () => {
  const words = ['new', 'later', 'due2', 'due1'].map((id) => ({ id }));
  const cards = new Map([['later', { box: 2, due: NOW + 1 }], ['due2', { box: 2, due: 20 }], ['due1', { box: 2, due: 10 }]]);
  assert.deepEqual(buildDeck(words, cards, { now: NOW }).map((w) => w.id), ['due1', 'due2', 'new']);
  const two = [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(buildDeck(two, new Map(), { ahead: true }), two); // chưa học thẻ nào thì ôn trước hạn là học từ mới
  assert.deepEqual(buildDeck(two, new Map([['b', { due: 1e15 }]]), { ahead: true }), [two[1]]);
});

test('chế độ câu sai chỉ lấy câu có lần làm gần nhất sai', () => {
  const qs = ['a', 'b', 'c'].map((id) => ({ id }));
  const answers = new Map([['a', recordAnswer(undefined, 'a', false)], ['b', recordAnswer(recordAnswer(undefined, 'b', false), 'b', true)]]);
  assert.deepEqual(pickQuestions(qs, answers, 'wrong').map((q) => q.id), ['a']);
  assert.equal(pickQuestions(qs, answers).length, 3);
  assert.equal(answers.get('b').correct, 1);
  assert.equal(answers.get('b').attempts, 2);
});

test('làm bài theo thứ tự trong sách, làm tiếp các câu chưa làm', () => {
  const qs = [...'abcd'].map((id) => ({ id }));
  const answers = new Map([['b', { last_correct: true, last_at: 1 }]]);
  assert.deepEqual(pickQuestions(qs, answers, 'all'), qs);
  assert.deepEqual(pickQuestions(qs, answers, 'rest').map((q) => q.id), ['a', 'c', 'd']);
});

test('gom phần theo sách, kể cả phần cũ chưa có tên sách', () => {
  const unit = (unit_id, book) => ({ unit_id, book });
  assert.equal(bookOf(unit('600-tu-vung-pdf-dxum-p001-010-s01')), '600 tu vung');
  assert.equal(bookOf(unit('1-150-kl2m0-p011-020')), '1 150');
  assert.equal(bookOf(unit('bigstep-1-p021-030-01')), 'Bigstep 1'); // id do ChatGPT đặt, không có mã kích thước file
  assert.equal(bookOf(unit('unit-07')), LOOSE);
  const books = groupBooks([unit('x1'), unit('b2', 'BIG STEP 2'), unit('b10', 'BIG STEP 10'), unit('b3', ' BIG STEP 2 ')]);
  assert.deepEqual([...books].map(([name, list]) => [name, list.length]), [['BIG STEP 2', 2], ['BIG STEP 10', 1], [LOOSE, 1]]);
  assert.deepEqual(['1-150.pdf', '600_Từ vựng__TOEIC.PDF'].map(bookFromFile), ['', '600 Từ vựng TOEIC']);
});

test('bản sao lưu', () => {
  const ok = { app: 'toeic-pwa', version: 1, units: [sample()], cards: [{ id: 'x', box: 2, due: 1 }], answers: [recordAnswer(undefined, 'q', true)] };
  assert.deepEqual(validateBackup(ok), []);
  assert.equal(validateBackup({ ...ok, cards: [{ id: 'x', box: 9, due: 1 }] }).length, 1);
  assert.equal(validateBackup({ ...ok, units: [sample(), sample()] }).length, 1);
  assert.equal(validateBackup(sample()).length, 1);
});

test('tìm từ đang học trong câu ví dụ', () => {
  const hit = (sentence, word) => findWord(sentence, word)?.[1] ?? null;
  assert.equal(hit('The budget was allocated to marketing.', 'allocate'), 'allocated');
  assert.equal(hit('She complies with the rules.', 'comply'), 'complies');
  assert.equal(hit('Review the Income Statement now.', 'income statement'), 'Income Statement');
  assert.equal(hit('An act of the actor.', 'act'), 'act');
  assert.equal(hit('He bought it.', 'buy'), null);
  assert.equal(hit('What? (a+b)', 'a+b'), 'a+b');
  assert.deepEqual(findWord('We sign it.', 'sign'), ['We ', 'sign', ' it.']);
  assert.equal(hit('Guests can check in early.', 'check-in'), 'check in');
  assert.equal(hit('Our on-time record is good.', 'on-time'), 'on-time');
});

test('lời nhắc ChatGPT: mẫu trong đó nạp được vào app', () => {
  const guide = readFileSync(new URL('../docs/loi-nhac-chatgpt.txt', import.meta.url), 'utf8');
  const { units } = JSON.parse(guide.slice(guide.indexOf('\n{\n'), guide.indexOf('\n}\n') + 2));
  assert.ok(units.length);
  for (const unit of units) assert.deepEqual(validateUnit(unit), []);
});

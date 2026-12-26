// Chạy: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateUnit, validateIndex, validateBackup } from '../js/validate.js';
import { LOOSE, bookFromFile, bookOf, groupBooks } from '../js/books.js';
import { gradeCard, buildDeck, pickQuestions, recordAnswer, describeWait, findWord, forecast, leftOf } from '../js/study.js';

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
  assert.match(broken((u) => { u.questions[0].choices = ['a']; })[0], /từ 2 đến 5 đáp án/);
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

test('lịch ôn: mỗi lần nhớ được thì hẹn xa hơn, quên thì gặp lại sớm', () => {
  const midnight = (n) => new Date(2026, 0, 10 + n).getTime();
  let card;
  let now = NOW;
  const waits = [];
  const boxes = [];
  for (let i = 0; i < 5; i++) {
    card = gradeCard(card, 'a', 'good', now);
    waits.push(Math.round((card.due - now) / 86_400_000));
    boxes.push(card.box);
    now = card.due + 9 * 3_600_000; // học lại lúc 9 giờ sáng ngày đến hạn
  }
  assert.ok(waits.every((n, i) => i === 0 || n > waits[i - 1] || n >= 179), waits.join());
  assert.deepEqual(boxes, [2, 3, 4, 5, 5]);
  assert.equal(gradeCard(undefined, 'a', 'good', NOW).due, midnight(2));

  const forgot = gradeCard(card, 'a', 'forgot', now);
  assert.deepEqual([forgot.box, forgot.due], [1, now + 600_000]);
  assert.ok(forgot.stability < card.stability);
  const back = gradeCard(forgot, 'a', 'good', now + 900_000); // nhớ lại ngay trong lượt
  assert.ok(back.box > 1 && back.due > now + 3_600_000);

  const today = gradeCard(undefined, 'a', 'good', NOW);
  assert.deepEqual(gradeCard(today, 'a', 'good', NOW + 60_000), today); // gặp lại trong ngày thì giữ lịch
  const early = gradeCard(today, 'a', 'good', midnight(1) + 1);
  assert.ok(early.due >= today.due); // ôn trước hạn không kéo lịch lại gần
});

test('thẻ của bản cũ chấm tiếp được, không hỏng số liệu', () => {
  for (let box = 1; box <= 5; box++) {
    for (const rating of ['good', 'forgot']) {
      const next = gradeCard({ id: 'a', box, due: NOW - 1000 }, 'a', rating, NOW);
      assert.ok(next.stability > 0 && next.difficulty >= 1 && next.due > NOW && next.last_at === NOW, `${box} ${rating}`);
      assert.deepEqual(validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [next], answers: [] }), []);
    }
  }
});

test('dự báo số thẻ đến hạn theo ngày', () => {
  const at = (n) => ({ due: new Date(2026, 0, 10 + n).getTime() });
  assert.deepEqual(forecast([at(-3), at(0), at(1), at(1), at(6), at(7)], 7, NOW), [2, 2, 0, 0, 0, 0, 1]);
});

test('nhãn thời gian chờ', () => {
  const wait = (r) => describeWait(gradeCard(undefined, 'a', r, NOW).due, NOW);
  assert.deepEqual(['forgot', 'good'].map(wait), ['10 phút', '2 ngày']);
});

test('bộ thẻ: đến hạn trước, từ mới sau, bỏ thẻ chưa tới hạn', () => {
  const words = ['new', 'later', 'due2', 'due1'].map((id) => ({ id }));
  const DAY = 86_400_000;
  const cards = new Map([['later', { box: 2, due: NOW + 1 }], ['due2', { box: 5, due: NOW - DAY }], ['due1', { box: 2, due: NOW - DAY }]]);
  const ids = (options) => buildDeck(words, cards, { now: NOW, ...options }).map((w) => w.id);
  assert.deepEqual(ids(), ['due1', 'due2', 'new']); // cùng trễ một ngày, từ kém bền hơn đứng trước
  assert.deepEqual(ids({ newLimit: 0 }), ['due1', 'due2']);
  assert.deepEqual(ids({ only: 'due' }), ['due1', 'due2']);
  assert.deepEqual(ids({ only: 'new' }), ['new']);
  assert.deepEqual(ids({ only: 'ahead' }), ['due1', 'due2', 'later']);
});

test('câu sai nằm trong sổ đến khi đúng ba lần liên tiếp', () => {
  const play = (...list) => list.reduce((row, right) => recordAnswer(row, 'x', right), undefined);
  assert.deepEqual([play(true), play(false), play(false, true), play(false, true, true), play(false, true, true, true)].map(leftOf), [0, 3, 2, 1, 0]);
  assert.equal(leftOf(play(false, true, true, false)), 3);
  assert.equal(leftOf(play(false, true, true, false, true, true, true)), 0);
  assert.ok(!('left' in play(true)) && !('left' in play(false, true, true, true)));
  // Có dùng gợi ý thì đúng cũng không tính là một lần trúng.
  assert.equal(leftOf(recordAnswer(play(false, true), 'x', true, NOW, true)), 2);
  // Kết quả ghi ở bản cũ: đã làm đúng lại thì đã ra khỏi sổ, đang sai thì cần đủ ba lần.
  assert.deepEqual([{ attempts: 2, correct: 1, last_correct: true }, { attempts: 1, correct: 0, last_correct: false }, undefined].map(leftOf), [0, 3, 0]);
});

test('chế độ câu sai chỉ lấy câu còn trong sổ', () => {
  const qs = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const answers = new Map([['a', recordAnswer(undefined, 'a', false)], ['b', { id: 'b', attempts: 2, correct: 1, last_correct: true, last_at: NOW }], ['d', recordAnswer(recordAnswer(undefined, 'd', false), 'd', true)]]);
  assert.deepEqual(pickQuestions(qs, answers, 'wrong').map((q) => q.id).sort(), ['a', 'd']);
  assert.equal(pickQuestions(qs, answers).length, 4);
  assert.equal(answers.get('d').correct, 1);
  assert.equal(answers.get('d').attempts, 2);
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

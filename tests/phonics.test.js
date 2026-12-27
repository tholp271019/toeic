// Phần Phát âm: thứ tự và mở khóa bài, kiểm tra gói, và việc phát âm trong lộ trình. Bài mẫu ở đây tự đặt.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newWallet } from '../js/game.js';
import { stagesOf } from '../js/fight.js';
import { notebook, partKey, partName } from '../js/notebook.js';
import { PHONICS, inSoundOrder, ipaIn, isFinished, nextSound, slashed, soundStates } from '../js/phonics.js';
import { deal, enterStage, levelOf, payRoad, stateOf, statesOf } from '../js/road.js';
import { isCounted } from '../js/score.js';
import { validateUnit } from '../js/validate.js';

const ask = (id) => ({ id, type: 'part5', question: 'Từ nào có âm /iː/?', choices: ['ship', 'sheep'], answer_index: 1, explanation_vi: '', format: 'listen', tts_text: 'sheep', tts_choices: true });
const unit = (n, count = 3) => ({
  unit_id: `phonics-${n}`, book: 'Phát âm', title: `Bài ${n}`, source_pages: '', vocabulary: [], questions: Array.from({ length: count }, (_, i) => ask(`p${n}-${i}`)),
  phonics: { lesson: n, title_vi: `Bài số ${n}`, title_en: '', summary_vi: '', sounds: n > 6 ? [] : [{ ipa: 'iː', name_vi: 'i dài', kind: 'vowel', mouth_vi: '', vn_hint_vi: '', examples: [{ word: 'sheep', ipa: '/ʃiːp/', vi: 'con cừu' }] }],
    minimal_pairs: [{ a: 'ship', a_ipa: '/ʃɪp/', b: 'sheep', b_ipa: '/ʃiːp/', note_vi: '' }], rules: [], examples: [], tips_vi: ['Kéo dài hơi.'] },
});
const said = (...units) => new Map(units.flatMap(({ questions }) => questions.map((q) => [q.id, { id: q.id, attempts: 1, correct: 1, last_correct: true, last_at: 1 }])));

test('xong một bài thì mở bài kế, bài làm dở thì luôn mở', () => {
  const units = inSoundOrder([unit(10), unit(2), unit(1), { unit_id: 'x', vocabulary: [], questions: [] }]);
  assert.deepEqual(units.map(({ phonics }) => phonics.lesson), [1, 2, 10]);
  const states = (answers) => soundStates(units, answers).map(({ state }) => state);
  assert.deepEqual(states(new Map()), ['open', 'locked', 'locked']);
  assert.deepEqual(states(said(units[0])), ['done', 'open', 'locked']);
  assert.deepEqual(states(new Map([...said(units[2])].slice(0, 1))), ['open', 'locked', 'open']);
  assert.deepEqual(states(said(...units)), ['done', 'done', 'done']);
  assert.equal(nextSound(units, said(units[0])), units[1]);
  assert.equal(nextSound(units, said(...units)), undefined);
  assert.equal(isFinished(units[0], new Map([['p1-0', { last_correct: false }], ['p1-1', {}], ['p1-2', {}]])), true, 'trả lời sai vẫn tính là đã làm');
});

test('phiên âm có đúng một cặp gạch chéo và tìm được theo từ', () => {
  assert.deepEqual(['iː', '/iː/', '[iː]', '', undefined].map(slashed), ['/iː/', '/iː/', '/iː/', '', '']);
  assert.equal(ipaIn(unit(1).phonics, 'Ship '), '/ʃɪp/');
  assert.equal(ipaIn(unit(1).phonics, 'banana'), '');
  assert.equal(ipaIn({}, 'ship'), '');
});

test('nạp gói: nhận bài có và không có âm, báo đúng chỗ sai', () => {
  assert.deepEqual([1, 7].flatMap((n) => validateUnit(unit(n))), []);
  const { phonics, ...rest } = unit(1);
  assert.deepEqual(validateUnit({ ...rest, phonics: { lesson: 1, title_vi: 'Bài gọn' } }), [], 'mục nào thiếu thì bỏ qua mục đó');
  assert.match(validateUnit({ ...rest, phonics: { ...phonics, lesson: 0 } })[0], /lesson/);
  assert.match(validateUnit({ ...rest, phonics: { ...phonics, sounds: [{ name_vi: 'thiếu ký hiệu' }] } })[0], /"sounds" #1.*"ipa"/);
  assert.match(validateUnit({ ...rest, phonics: { ...phonics, sounds: [{ ipa: 'iː', name_vi: 'i dài', examples: [{ ipa: 'x' }] }] } })[0], /"examples" #1.*"word"/);
  assert.match(validateUnit({ ...rest, phonics: { ...phonics, minimal_pairs: 'ship' } })[0], /minimal_pairs/);
  assert.match(validateUnit({ ...rest, phonics: 'x' })[0], /phonics/);
});

test('câu phát âm có mục riêng trong sổ lỗi sai, không vào boss hay điểm ước tính', () => {
  const q = { ...ask('p1-0'), type: PHONICS, lesson: 'phonics-1', topic: 'Bài số 1' };
  assert.deepEqual([partKey(q), partName(partKey(q))], ['phonics', 'Phát âm']);
  const [row] = notebook([q], new Map([[q.id, { id: q.id, attempts: 1, correct: 0, last_correct: false, last_at: 1 }]]));
  assert.deepEqual([row.part, row.forms[0].form, row.forms[0].name], ['phonics', 'phonics-1', 'Bài số 1']);
  assert.equal(isCounted({ ...q, format: undefined }, undefined, Date.now()), false);
  const many = Array.from({ length: 60 }, (_, i) => ({ ...q, id: `x${i}` }));
  assert.ok(stagesOf(many, () => 2, {}).every(({ enough }) => !enough));
});

test('lộ trình: màn 1 mở lần lượt các bài phát âm và chỉ qua khi làm hết', () => {
  const units = Array.from({ length: 10 }, (_, i) => unit(i + 1));
  const facts = (answers, sounds = units) => ({ dealt: deal(sounds.map((one) => ({ unit: one, questions: one.questions }))), twins: new Map(), cards: new Map(), answers, days: new Map(), wallet: newWallet(), lessons: [], sounds, arena: () => 0 });
  const job = (...args) => statesOf(levelOf('s1-1'), facts(...args), 0)[0];
  const pick = ({ state, value, target, unit: next }) => [state, value, target, next?.phonics.lesson];
  assert.deepEqual(pick(job(new Map(), [])), ['lack', 0, 0, undefined]);
  assert.deepEqual(pick(job(new Map())), ['open', 0, 10, 1]);
  assert.deepEqual(pick(job(said(...units.slice(0, 3)))), ['open', 3, 10, 4]);
  assert.deepEqual(pick(job(said(...units))), ['done', 10, 10, undefined]);
  assert.ok([...facts(new Map()).dealt.values()].every(({ questions = [] }) => !questions.length), 'câu phát âm không bị chia cho việc luyện Part 5');
  const start = enterStage(newWallet(), 0, 1);
  const after = (answers) => payRoad(start, { ...facts(answers), wallet: start }, 2);
  assert.equal(stateOf(after(said(...units.slice(0, 9))), levelOf('s1-1')), 'now');
  assert.equal(stateOf(after(said(...units)), levelOf('s1-1')), 'done');
});

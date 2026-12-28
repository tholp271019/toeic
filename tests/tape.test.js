// Bài thi như thật: các bước của băng nghe, băng trôi theo giờ thật, và nhận ra đề trọn vẹn trong sách.
import assert from 'node:assert/strict';
import test from 'node:test';
import { filesOf } from '../js/books.js';
import { MOCKS, TAPE, TOEIC } from '../js/config.js';
import { papersIn } from '../js/exam.js';
import { runTape, stepsOf } from '../js/tape.js';
import { validateUnit } from '../js/validate.js';

const talk = (n, more = {}) => ({ id: `t${n}`, type: 'part3', question: 'What does the woman ask about the new office?', audio: 'c.mp3', ask_audio: `q${n}.mp3`, ...more });
const page = [talk(32, { lead_audio: ['lead.mp3', 'n32.mp3'] }), talk(33), talk(34, { question: 'Look at the graphic. Which room is free?' })];
const kinds = (steps) => steps.map(({ kind }) => kind).join(' ');

test('thi trọn đề: có lời dẫn, đọc câu hỏi, rồi chừa 8 giây, câu xem hình 12 giây', () => {
  const steps = stepsOf(page, { has: () => true, spoken: true, first: true });
  assert.equal(kinds(steps), 'lead lead main ask pick ask pick ask pick');
  assert.deepEqual(steps.filter(({ kind }) => kind === 'pick').map(({ id, wait }) => [id, wait]), [['t32', 8], ['t33', 8], ['t34', 12]]);
  assert.deepEqual(steps.filter(({ kind }) => kind === 'ask').map(({ file }) => file), ['q32.mp3', 'q33.mp3', 'q34.mp3']);
  assert.deepEqual(stepsOf([{ id: 'a', type: 'part1', question: 'x', audio: 'a.mp3' }]).map(({ kind, wait }) => [kind, wait]), [['main', undefined], ['pick', 5]]);
});

test('gói không có lời dẫn, hoặc đề trộn: im lặng thay cho lời dẫn và giờ đọc câu hỏi', () => {
  for (const options of [{ has: () => false, spoken: true, first: true }, { has: () => true, spoken: false, first: true }]) {
    const steps = stepsOf(page, options);
    assert.equal(kinds(steps), 'lead main ask pick ask pick ask pick');
    assert.equal(steps[0].wait, TAPE.start);
    assert.ok(steps.filter(({ kind }) => kind === 'ask').every(({ wait, file }) => wait >= 3 && !file));
  }
  assert.equal(stepsOf(page, { has: () => false })[0].kind, 'main', 'giữa part thì không chờ thêm');
});

/** Đồng hồ và máy phát giả: `sizes` là độ dài từng file. */
function desk(steps, sizes, options = {}) {
  let clock = options.start ?? 1_000_000;
  let jobs = [];
  const log = [];
  let cut = false;
  const later = (run, ms) => { const job = { run, at: clock + ms }; jobs.push(job); return job; };
  const clear = (job) => { jobs = jobs.filter((one) => one !== job); };
  let done;
  let playing;
  const tape = runTape(steps, {
    index: options.index, at: options.at, now: () => clock, later, clear, cut: () => cut,
    play(step, late, { started, ended, blocked }) {
      const size = sizes[step.file ?? 'main'];
      clear(playing);
      if (options.block) { options.block = false; blocked(); return; }
      if (late >= size) { ended(late - size); return; }
      log.push([step.file ?? 'main', late]);
      started();
      playing = later(() => ended(), (size - late) * 1000);
    },
    onstep: () => {}, onblock: () => log.push(['blocked', 0]), ondone: (late) => { done = [clock, late]; },
  });
  const go = (seconds) => {
    const end = clock + seconds * 1000;
    for (;;) {
      const next = jobs.filter(({ at }) => at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      clear(next);
      clock = next.at;
      next.run();
    }
    clock = end;
  };
  return { tape, log, go, sleep: (seconds) => { clear(playing); jobs = []; clock += seconds * 1000; }, setCut: (on) => { cut = on; }, done: () => done, at: () => clock };
}
const FEW = [{ kind: 'main', file: 'a' }, { kind: 'pick', wait: 5 }, { kind: 'main', file: 'b' }, { kind: 'pick', wait: 5 }];

test('băng chạy một mạch rồi báo hết', () => {
  const d = desk(FEW, { a: 10, b: 20 });
  d.tape.start();
  d.go(12);
  assert.equal(d.tape.left(), 3);
  d.go(28);
  assert.deepEqual(d.log, [['a', 0], ['b', 0]]);
  assert.deepEqual(d.done(), [1_000_000 + 40_000, 0]);
});

test('app bị ẩn: mở lại thì băng đã trôi đúng chừng ấy, không nghe lại được đoạn đã qua', () => {
  const d = desk(FEW, { a: 10, b: 20 });
  d.tape.start();
  d.go(4);
  d.setCut(true);
  d.sleep(3);
  d.tape.check();
  d.setCut(false);
  assert.deepEqual(d.log.at(-1), ['a', 7]);
  d.sleep(15); // hết a, hết giờ chọn, vào b được 7 giây
  d.setCut(true);
  d.tape.check();
  assert.deepEqual(d.log.at(-1), ['b', 7]);
});

test('đóng hẳn app rồi mở lại: vào tiếp theo giờ đã lưu, đóng quá lâu thì báo trễ bao nhiêu', () => {
  const start = 1_000_000;
  const back = desk(FEW, { a: 10, b: 20 }, { start: start + 18_000, index: 1, at: start + 10_000 });
  back.tape.start();
  assert.deepEqual(back.log, [['b', 3]]);
  const late = desk(FEW, { a: 10, b: 20 }, { start: start + 100_000, index: 0, at: start });
  late.tape.start();
  assert.deepEqual(late.log, []);
  assert.equal(late.done()[1], 60);
});

test('máy chặn tự phát: chờ bấm rồi phát lại từ đúng chỗ, dừng băng thì không chạy nữa', () => {
  const d = desk(FEW, { a: 10, b: 20 }, { block: true });
  d.tape.start();
  assert.deepEqual(d.log, [['blocked', 0]]);
  d.go(30);
  d.tape.resume();
  assert.deepEqual(d.log.at(-1), ['a', 0]);
  d.tape.stop();
  d.go(100);
  assert.equal(d.log.length, 2);
  assert.equal(d.done(), undefined);
});

test('khóa màn hình làm app bị treo: hết file từ lâu mới biết thì băng vẫn tính cả lúc treo', () => {
  let clock = 0;
  let end;
  const seen = [];
  const tape = runTape(FEW, { now: () => clock, later: () => 0, clear: () => {}, play: (step, late, { started, ended }) => { seen.push([step.file, late]); started(step.file === 'a' ? 10 : 20); end = ended; }, onstep: () => {}, ondone: () => {} });
  tape.start();
  clock = 18_000;
  end();
  assert.deepEqual(seen, [['a', 0], ['b', 3]]);
});

const unitsOf = (id, sizes = TOEIC) => Object.entries(sizes).map(([part, n]) => ({
  unit: { unit_id: `${id}-${part}`, title: `Test 1 - Part ${part.at(-1)}. Thử` },
  questions: Array.from({ length: n }, (_, i) => ({ id: `${id}-${part}-${i}`, type: part, question: 'x', choices: part === 'part2' ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'], answer_index: 0 })),
}));

test('chỉ nhận là đề trọn vẹn khi đủ bảy part, đúng số câu, và giữ đúng thứ tự part', () => {
  const [paper, ...others] = papersIn([...unitsOf('book-test1').reverse(), ...unitsOf('book-test2').slice(1), ...unitsOf('old', { ...TOEIC, part1: 10 })], TOEIC);
  assert.deepEqual([paper.id, paper.title, paper.questions.length, others.length], ['book-test1', 'Test 1', 200, 0]);
  assert.equal(paper.questions[0].type, 'part1');
  assert.equal(paper.questions.at(-1).type, 'part7');
  assert.ok(MOCKS.full.real && !MOCKS.short.real);
});

test('lời dẫn và tiếng câu hỏi được kiểm tra và giữ lại khi nạp gói', () => {
  assert.deepEqual(filesOf(page[0]), ['c.mp3', 'lead.mp3', 'n32.mp3', 'q32.mp3']);
  const unit = (more) => ({ unit_id: 'u', title: 't', source_pages: '', vocabulary: [], questions: [{ id: 'q', type: 'part2', question: 'x', choices: ['a', 'b'], answer_index: 0, explanation_vi: '', ...more }] });
  assert.deepEqual(validateUnit(unit({ lead_audio: ['a.mp3'], ask_audio: 'b.mp3' })), []);
  assert.equal(validateUnit(unit({ lead_audio: 'a.mp3' })).length, 1);
  assert.equal(validateUnit(unit({ ask_audio: '' })).length, 1);
});

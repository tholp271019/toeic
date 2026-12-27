// Lộ trình 0 → 990: chia nội dung cho các màn, xét việc, qua màn, qua chặng và xếp chặng. Từ và câu ở đây đều tự đặt.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD } from '../js/config.js';
import { groupsOf } from '../js/exam.js';
import { newDay, newWallet, openWallet } from '../js/game.js';
import { LEVELS, checksOf, deal, enterStage, gateOf, levelNow, levelOf, levelsIn, payRoad, placeFor, placement, plainWord, returnTo, roadOf, skipLevel, stageOf, stateOf, statesOf } from '../js/road.js';
import { RADIUS, pathOf } from '../js/road-path.js';
import { STAGES } from '../js/roadmap.js';
import { validateBackup } from '../js/validate.js';

const NOW = new Date('2026-12-27T10:00').getTime();
const words = (id, n) => Array.from({ length: n }, (_, i) => ({ id: `${id}-w${i}`, word: `${id} word ${i}` }));
const asks = (id, type, n, size = 1) => Array.from({ length: n }, (_, i) => ({ id: `${id}-${type}-${i}`, type, question: '____', choices: ['a', 'b', 'c', 'd'], answer_index: 0, ...(size > 1 && { passage: `${id} ${type} ${Math.floor(i / size)}` }) }));
const book = (unit_id, vocabulary, questions, stage) => ({ unit: { unit_id, vocabulary, questions, ...(stage && { stage }) }, questions });
const lesson = (n) => ({ unit_id: `grammar-${n}`, grammar: { lesson: n, title_vi: `Bài ${n}` }, vocabulary: [], questions: asks(`g${n}`, 'part5', 10) });
const LIBRARY = [
  book('600-tu-vung-a', words('six', 600), []), book('bigstep1-a', words('one', 700), [...asks('b1', 'part1', 60), ...asks('b1', 'part2', 120), ...asks('b1', 'part5', 200)]),
  book('bigstep2-a', words('two', 900), [...asks('b2', 'part3', 60, 3), ...asks('b2', 'part4', 60, 3), ...asks('b2', 'part5', 300), ...asks('b2', 'part6', 60, 4)]),
  book('bigstep2-test-part1', [], asks('t2', 'part1', 10)), book('bigstep2-test-part5', [], asks('t2', 'part5', 40)),
  book('ets2027-test1-part5', [], asks('e1', 'part5', 30), 4), book('ets2027-test2-part5', [], asks('e2', 'part5', 30), 4), book('ets2027-test3-part5', [], asks('e3', 'part5', 30), 4),
  book('moi-chang-1', [], [...asks('m1', 'part5', 160), ...asks('m7', 'part7', 80, 4), ...asks('m8', 'part7', 60, 5)], 1),
];
const twinsOf = (rows) => { const out = new Map(); for (const w of rows.flatMap(({ unit }) => unit.vocabulary)) out.set(plainWord(w), [...(out.get(plainWord(w)) ?? []), w.id]); return out; };
const factsOf = (more = {}) => ({ dealt: deal(LIBRARY), twins: twinsOf(LIBRARY), cards: new Map(), answers: new Map(), days: new Map(), wallet: newWallet(), lessons: Array.from({ length: 26 }, (_, i) => lesson(i + 1)), arena: () => 7, ...more });
const right = (questions, at = NOW) => questions.map((q) => [q.id, { id: q.id, attempts: 1, correct: 1, last_correct: true, last_at: at }]);
const known = (list, box = 2) => list.map((w) => [w.id, { id: w.id, box }]);
const full = (total, heard, read, at = NOW) => ({ at, kind: 'full', right: 1, total: 200, fresh: 200, score: { total, listening: 0, reading: 0 }, parts: { part1: [100, heard], part5: [100, read] } });
const short = (heard, read, at = NOW) => ({ at, kind: 'short', right: 1, total: 30, parts: { part2: [10, heard], part5: [10, read] } });

test('lộ trình có 4 chặng, 32 màn, tuần liền nhau và màn cuối là bài kiểm tra', () => {
  assert.deepEqual(STAGES.map(({ from, to }) => [from, to]), [[0, 350], [350, 550], [550, 750], [750, 990]]);
  assert.deepEqual([0, 1, 2, 3].map((stage) => levelsIn(stage).length), [7, 9, 10, 6]);
  assert.equal(new Set(LEVELS.map(({ id }) => id)).size, 32);
  for (const [i, stage] of STAGES.entries()) {
    assert.deepEqual(stage.levels.flatMap(({ weeks }) => weeks), Array.from({ length: stage.weeks }, (_, n) => n + 1), `chặng ${i + 1}`);
    assert.deepEqual(levelsIn(i).filter(({ jobs }) => jobs.some(({ kind }) => kind === 'gate')).map(({ last }) => last), [true]);
  }
  const jobs = LEVELS.flatMap((level) => level.jobs);
  assert.ok(jobs.every(({ kind }) => ['soon', 'words', 'part', 'paper', 'sounds', 'lesson', 'weak', 'fix', 'boss', 'test', 'gate'].includes(kind)));
  assert.ok(jobs.filter(({ kind }) => ['words', 'part', 'weak', 'fix'].includes(kind)).every(({ need }) => need > 0));
  assert.equal(new Set(jobs.filter(({ kind, again }) => kind === 'lesson' && !again).map((job) => job.lesson)).size, 26, 'đủ 26 bài ngữ pháp');
});

test('chia nội dung: đúng sách, đúng thứ tự, không màn nào trùng màn nào, không cắt dở đoạn', () => {
  const dealt = deal(LIBRARY);
  const of = (id, n) => dealt.get(`r:${id}:${n}`);
  assert.deepEqual([of('s1-1', 1).words[0].id, of('s1-1', 1).words.length, of('s1-2', 1).words[0].id, of('s1-6', 1).words.at(-1).id], ['six-w0', 100, 'six-w100', 'six-w599']);
  assert.ok(of('s1-1', 2).questions.every((q) => q.id.startsWith('b1-part1')));
  assert.ok(of('s1-2', 0).questions.every((q) => q.id.startsWith('m1')), 'câu nền lấy từ sách chặng 1');
  assert.ok(of('s2-1', 3).words.every((w) => w.id.startsWith('one')));
  assert.ok(of('s3-1', 2).questions.every((q) => q.id.startsWith('b2-part3')));
  assert.ok(groupsOf(of('s2-6', 2).questions).every((group) => group.length === 4));
  assert.ok(groupsOf(of('s3-7', 2).questions).every((group) => group.length === 5));
  const all = [...dealt.values()];
  for (const list of [all.flatMap((x) => x.words ?? []).map(plainWord), all.flatMap((x) => x.questions ?? []).map((q) => q.id)]) assert.equal(new Set(list).size, list.length);
  // Đề hoàn chỉnh để dành cho việc làm đề.
  assert.deepEqual(of('s3-9', 1).questions.length, 50);
  assert.deepEqual([...new Set(of('s4-5', 1).questions.map((q) => q.id.slice(0, 2)))], ['e1', 'e2']);
  assert.equal(deal(LIBRARY, (q) => q.type !== 'part1').get('r:s1-1:2').questions.length, 0, 'câu máy không ra được thì bỏ');
  // Máy trống vẫn chạy, và nạp thêm ETS không làm đổi các màn đầu.
  assert.ok([...deal([]).values()].every((x) => !(x.words ?? x.questions).length));
  const before = deal(LIBRARY.filter(({ unit }) => !unit.unit_id.startsWith('ets')));
  assert.deepEqual(before.get('r:s3-2:2').questions, of('s3-2', 2).questions);
  assert.deepEqual([stageOf({ unit_id: 'bigstep3-x' }), stageOf({ unit_id: 'bigstep3-x', stage: 1 }), stageOf({ unit_id: 'la' })], [4, 1, 2]);
});

test('từng loại việc đếm đúng, và biết việc nào chưa có trong app hoặc trên máy', () => {
  const states = (id, facts, since = 0) => statesOf(levelOf(id), facts, since).map(({ state, value }) => [state, value]);
  const facts = factsOf();
  assert.deepEqual(states('s1-1', facts), [['lack', 0], ['open', 0], ['open', 0]]);
  assert.deepEqual(states('s1-1', factsOf({ dealt: deal([]) })).map(([state]) => state), ['lack', 'lack', 'lack']);
  // Từ đã học ở sách khác cũng tính.
  const twin = book('la', [{ id: 'khac', word: 'SIX word 0' }], []);
  assert.equal(states('s1-1', factsOf({ dealt: deal([...LIBRARY, twin]), twins: twinsOf([...LIBRARY, twin]), cards: new Map([['khac', { box: 2 }]]) }))[1][1], 1);
  // Bài ngữ pháp: lần đầu chỉ cần làm hết, gặp lại thì phải đúng 80%.
  const bad = new Map(lesson(10).questions.map((q) => [q.id, { id: q.id, last_correct: false, last_at: NOW }]));
  assert.deepEqual(states('s1-4', factsOf({ answers: bad }))[0], ['done', 10]);
  assert.deepEqual(states('s2-7', factsOf({ answers: bad }))[0], ['open', 0]);
  assert.deepEqual(states('s2-7', factsOf({ answers: new Map([...bad, ...right(lesson(10).questions.slice(0, 8))]) }))[0], ['done', 8]);
  // Sổ lỗi sai và thi thử chỉ tính từ lúc vào màn.
  const wrong = new Map([['x', { id: 'x', last_correct: false, left: 3, last_at: NOW }]]);
  const days = new Map([['2026-12-26', { ...newDay('2026-12-26'), fixed: 9 }], ['2026-12-27', { ...newDay('2026-12-27'), fixed: 4 }]]);
  const wallet = { ...newWallet(), mocks: [short(5, 5, NOW - 1000), short(5, 5, NOW + 1000)], bosses: { part1: { wins: 1 }, 'grammar-1': { wins: 2 }, part2: { wins: 0 } } };
  assert.deepEqual(states('s2-5', factsOf({ answers: wrong, days, wallet }), NOW), [['done', 1], ['open', 4]]);
  assert.deepEqual(states('s2-5', factsOf({ wallet: newWallet() }), NOW), [['open', 0], ['done', 10]], 'sổ trống thì không bắt tạo lỗi mới');
  assert.deepEqual(states('s2-8', factsOf({ wallet }))[0], ['open', 1]);
  assert.deepEqual(states('s1-6', factsOf({ wallet }))[2], ['open', 1]);
});

test('xong việc thì qua màn, mỗi màn một rương, việc "Sắp có" không chặn', () => {
  const base = factsOf();
  const start = enterStage(newWallet(), 0, NOW);
  assert.equal(payRoad(newWallet(), base, NOW).road.stage, undefined, 'chưa bắt đầu thì không trao gì');
  assert.equal(payRoad(start, base, NOW), start);
  assert.equal(levelNow(start).id, 's1-1');
  const { dealt } = base;
  const facts = factsOf({ cards: new Map(known(dealt.get('r:s1-1:1').words)), answers: new Map(right(dealt.get('r:s1-1:2').questions)) });
  const next = payRoad(start, facts, NOW + 5);
  assert.deepEqual([levelNow(next).id, next.road.cleared, next.road.since], ['s1-2', { 's1-1': '2026-12-27' }, NOW + 5]);
  assert.deepEqual(next.chests.map(({ id, tickets }) => [id, tickets]), [['road:s1-1', ROAD.levelChest.tickets]]);
  assert.equal(payRoad(next, facts, NOW + 9), next);
  assert.deepEqual(['s1-1', 's1-2', 's1-3', 's2-1'].map((id) => stateOf(next, levelOf(id))), ['done', 'now', 'locked', 'locked']);
  // Máy trống: không tự qua màn, nhưng bỏ qua được, và mở lại được.
  const none = factsOf({ dealt: deal([]), lessons: [] });
  assert.equal(payRoad(start, none, NOW), start);
  const skipped = skipLevel(start, 's1-1', NOW);
  assert.deepEqual([levelNow(skipped).id, stateOf(skipped, levelOf('s1-1')), skipped.chests.length], ['s1-2', 'skip', 0]);
  assert.equal(levelNow(returnTo(skipped, 's1-1', NOW)).id, 's1-1');
  assert.equal(skipLevel(start, 's1-3', NOW), start, 'chỉ bỏ qua được màn đang chơi');
  const atGate = levelsIn(0).slice(0, -1).reduce((wallet, { id }) => skipLevel(wallet, id, NOW), start);
  assert.equal(levelNow(atGate).last, true);
  assert.equal(skipLevel(atGate, 's1-7', NOW), atGate, 'màn kiểm tra không bỏ qua được');
});

test('qua chặng cần đạt liên tiếp đủ số lần', () => {
  const at = (stage, mocks, more) => payRoad({ ...enterStage(newWallet(), stage, NOW), mocks }, factsOf(more), NOW);
  const many = { cards: new Map(known(words('six', 500))) };
  assert.equal(at(0, [short(5, 4), short(5, 4)]).road.stage, 0, 'chưa đủ 500 từ');
  assert.equal(at(0, [short(5, 4), short(5, 4)], { cards: new Map(known(words('six', 500), 1)) }).road.stage, 0, 'từ vừa quên thì không tính');
  assert.equal(at(0, [short(5, 4), short(4, 9), short(5, 4)], many).road.stage, 0, 'không liên tiếp');
  const passed = at(0, [short(1, 1), short(5, 4), short(6, 4)], many);
  assert.deepEqual([passed.road.stage, passed.road.cleared['s1-7'], passed.chests.map(({ id }) => id)], [1, '2026-12-27', ['road-stage:1']]);
  assert.equal(at(2, [full(745, 85, 75), full(800, 85, 75)]).road.stage, 2);
  assert.equal(at(2, [full(760, 79, 75), full(800, 85, 75)]).road.stage, 2);
  assert.equal(at(2, [full(760, 85, 75), full(800, 85, 75)]).road.stage, 3);
  assert.equal(at(2, [full(760, 85, 75), { ...full(800, 85, 75), fresh: 20 }]).road.stage, 2, 'đề toàn câu cũ không tính');
  assert.equal(at(1, [full(560, 70, 58), full(560, 70, 58)]).road.stage, 1, 'Part 5 dưới 60%');
  const end = at(3, [1, 2, 3].map(() => full(950, 95, 92)));
  assert.deepEqual([end.road.stage, levelNow(end), end.road.stages], [4, undefined, { 4: '2026-12-27' }], 'hết lộ trình');
  assert.deepEqual(checksOf(full(700, 80, 60), STAGES[2].gate).map(({ key, ok }) => [key, ok]), [['score', false], ['listening', true], ['reading', false]]);
  assert.equal(gateOf(2, factsOf()).last, null);
});

test('xếp chặng theo lần thi gần nhất, và bản sao lưu giữ được lộ trình', () => {
  assert.deepEqual([0, 349, 350, 549, 550, 700, 750, 990].map(placeFor), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(placement(newWallet()), undefined);
  assert.equal(placement({ mocks: [{ kind: 'short', at: 1 }] }), undefined, 'lần thi cũ không ghi theo part');
  assert.equal(placement({ mocks: [full(400, 1, 1), short(8, 8)] }).stage, 2);
  assert.equal(placement({ mocks: [short(8, 8), full(400, 1, 1)] }).stage, 1);
  assert.equal(placement({ mocks: [short(3, 3)] }).stage, 0);
  const backup = (road) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [{ ...newWallet(), road }] });
  const wallet = skipLevel(enterStage(newWallet(), 2, NOW), 's3-1', NOW);
  assert.deepEqual([backup({}), backup(wallet.road)], [[], []]);
  for (const road of [{ stage: -1, since: 1 }, { stage: 1 }, { cleared: [] }, { skips: [3] }, 7]) assert.equal(backup(road).length, 1);
  const { road, ...old } = newWallet();
  assert.deepEqual([road, roadOf(openWallet(old)).skips], [{}, []]);
});

test('đường đi: ô không chồng nhau, chữ đủ chỗ, chấm nằm giữa hai ô', () => {
  for (const [count, hero, flip] of [[7, -1, false], [9, 0, true], [10, 4, false], [6, 5, true]]) {
    const { nodes, height } = pathOf(count, hero, flip);
    assert.equal(nodes.length, count + 1); // thêm một nút rương
    assert.equal(nodes.at(-1).x, 50);
    assert.equal(nodes.at(-1).dots.length, 0);
    assert.ok(height > nodes.at(-1).y + RADIUS);
    for (const [i, node] of nodes.entries()) {
      const next = nodes[i + 1];
      if (i < count) assert.ok(Math.max(node.x, 100 - node.x) >= 60 && node.side === (node.x < 50 ? 'right' : 'left')); // chữ luôn ở bên rộng hơn
      assert.ok(node.x > 20 && node.x < 80);
      if (!next) continue;
      assert.ok(next.y - node.y >= RADIUS * 3);
      assert.ok(node.dots.length >= 2, `ô ${i + 1}`);
      assert.ok(node.dots.every(({ x, y }) => y >= node.y + RADIUS && y <= next.y - RADIUS && x >= Math.min(node.x, next.x) && x <= Math.max(node.x, next.x)));
    }
    if (hero > 0) assert.ok(nodes[hero].y - nodes[hero - 1].y > nodes[hero + 1].y - nodes[hero].y); // chừa chỗ cho nhân vật
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUNGEON } from '../js/config.js';
import { FLOORS, chooseAsks, dungeonOf, enterCave, entryOf, goDown, leaveCave, makeFloor, pathIn, slay, slayGuard, takeCaveChest, takeSideChest } from '../js/dungeon.js';
import { newDay, newWallet, openChest } from '../js/game.js';
import { wordKey } from '../js/study.js';

test('tầng nào cũng có nhiều lối đi, mà lối nào tới rương lớn cũng phải qua hết quái chặn đường', () => {
  const same = (a, b) => a.x === b.x && a.y === b.y;
  let forks = 0;
  for (let seed = 1; seed <= 80; seed++) for (let floor = 1; floor <= FLOORS; floor++) {
    const { w, h, open, start, chest, path, foes, sides, rooms, ends } = makeFloor(seed, floor);
    const { foes: [least, most], kinds, boss, free, held, maze } = DUNGEON.floors[floor - 1];
    const many = foes.filter((foe) => !foe.boss).length;
    assert.deepEqual([w, h], maze.map((n) => n * 2 + 1));
    assert.ok(many >= least && many <= most);
    assert.deepEqual(foes.map((foe) => Boolean(foe.boss)), [...Array(many).fill(false), ...(boss ? [true] : [])]); // boss chỉ ở tầng 3, và là con cuối
    assert.deepEqual(pathIn(open, start, chest), path);
    const steps = [0, ...foes.map((foe) => foe.step), path.length - 1];
    steps.slice(1).forEach((step, i) => assert.ok(step - steps[i] >= 2, `seed ${seed} tầng ${floor}: ${steps}`));
    const without = (spot) => { const shut = new Set(open); shut.delete(`${spot.x},${spot.y}`); return shut; };
    for (const foe of foes) {
      assert.equal(foe.boss ? foe.kind === boss.kind : kinds.includes(foe.kind), true);
      assert.equal(pathIn(without(foe), start, chest), null); // không vòng qua được
    }
    if (path.slice(1, -1).filter((spot) => pathIn(without(spot), start, chest)).length >= 3) forks++;
    // Rương phụ nằm ở ngõ cụt, không trùng chỗ nào khác, và quái canh đứng ngay trước nó.
    assert.equal(sides.length, free.count + held.count);
    assert.equal(sides.filter((side) => side.guard).length, held.count);
    assert.ok(sides.filter((side) => side.mimic).length <= 1);
    assert.equal(new Set([chest, ...sides].map(({ x, y }) => `${x},${y}`)).size, sides.length + 1);
    for (const side of sides) {
      assert.equal(side.mimic, side.guard === 'mimic');
      assert.ok(pathIn(open, start, side));
      assert.equal(pathIn(without(side.at), start, side), null);
      assert.ok(![...foes, start, path.at(-2)].some((one) => same(one, side.at)));
    }
    assert.ok(rooms.every(({ x, y }) => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => open.has(`${x + i},${y + j}`)))));
    for (const key of open) { const [x, y] = key.split(',').map(Number); assert.ok(x > 0 && y > 0 && x < w - 1 && y < h - 1); }
    assert.ok(!ends.some((end) => [chest, ...sides].some((one) => same(one, end))));
  }
  assert.ok(forks > 80 * FLOORS * 0.95, `${forks}`);
  const again = structuredClone(makeFloor(7, 2));
  for (let seed = 900; seed < 912; seed++) makeFloor(seed, 1); // đẩy tầng cũ ra khỏi bộ nhớ tạm
  assert.deepEqual(makeFloor(7, 2), again);
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => makeFloor(i + 1, 3).foes.map((f) => `${f.x},${f.y},${f.kind}`).join())).size > 25);
});

test('rương phụ: hạ quái canh rồi mới mở được, mỗi rương một lần, không bắt buộc', () => {
  const day = newDay('2027-01-04');
  let wallet = enterCave(newWallet(), 5, day.day);
  const { sides } = makeFloor(5, 1);
  sides.forEach((side, i) => {
    if (side.guard) {
      assert.equal(takeSideChest(wallet, i), wallet);
      const gold = wallet.gold;
      wallet = slayGuard(wallet, i, day);
      assert.equal(wallet.gold, gold + DUNGEON.floors[0].gold);
    }
    assert.equal(slayGuard(wallet, i, day), wallet); // đã hạ, hoặc không có ai canh
    wallet = takeSideChest(wallet, i);
    assert.equal(wallet.chests.length, i + 1);
    assert.equal(takeSideChest(wallet, i), wallet);
  });
  assert.equal(takeSideChest(wallet, sides.length), wallet);
  assert.equal(dungeonOf(wallet).run.down, 0);
  assert.ok(wallet.chests.every((box) => openChest(wallet, box.id, () => 0.5).got.gold > 0));
  const big = DUNGEON.floors.map((floor) => floor.chest.gold[0]);
  DUNGEON.floors.forEach(({ free, held }, i) => assert.ok(free.chest.gold[1] <= held.chest.gold[1] && held.chest.gold[0] < big[i]));
});

test('chuyến dở từ bản cũ: đi lại tầng đang dở từ cửa, rương đã mở thì xuống tầng được luôn', () => {
  const old = (run) => ({ ...newWallet(), dungeon: { run: { seed: 5, floor: 2, gold: 9, ...run }, wins: 1, slain: 3, day: '2027-01-01', runs: 1 } });
  assert.deepEqual(dungeonOf(old({ down: 1, opened: false })).run, { seed: 5, floor: 2, gold: 9, down: 0, opened: false, beaten: [], boxes: [] });
  assert.equal(dungeonOf(slay(old({ down: 1, opened: false }), 0, newDay('2027-01-04'))).run.down, 1);
  const done = old({ down: 2, opened: true });
  assert.equal(takeCaveChest(done), done);
  assert.equal(dungeonOf(goDown(done)).run.floor, 3);
});

const now = 1_000_000;
const word = (n) => ({ id: `w${n}` });
const ask = (n, type = 'part5') => ({ id: `q${n}`, type });
const ids = (list) => list.map((row) => row.id);

test('ba câu: câu đang sai và từ đến hạn trước, rồi thứ đã học, rồi mới tới thứ chưa gặp', () => {
  const words = [1, 2, 3, 4, 5].map(word);
  const questions = [1, 2, 3, 4, 5].map((n) => ask(n));
  const cards = new Map([['w1', { due: now - 1 }], ['w2', { due: now + 9 }]]);
  const answers = new Map([['q1', { last_correct: false }], ['q2', { last_correct: true }]]);
  const used = new Set();
  const round = () => { const list = chooseAsks({ words, questions, cards, answers, used, now }); ids(list).forEach((id) => used.add(id)); return ids(list); };
  for (let i = 0; i < 60; i++) {
    used.clear();
    const [first, second] = [round(), round()];
    assert.equal(new Set(first).size, 3);
    assert.ok(first.includes('word:w1') && first.includes('q1'));
    assert.ok(['word:w2', 'q2'].some((id) => first.includes(id)));
    assert.ok(['word:w2', 'q2'].some((id) => second.includes(id)));
    assert.equal(first.filter((id) => second.includes(id)).length, 0); // trong chuyến không hỏi lại khi còn câu khác
  }
});

test('lượt nào cũng trộn từ và câu hỏi; thiếu một loại thì lấy loại kia; hết câu mới thì hỏi lại', () => {
  const words = [1, 2, 3, 4].map(word);
  const questions = [1, 2, 3, 4].map((n) => ask(n));
  const none = { cards: new Map(), answers: new Map(), now };
  for (let i = 0; i < 40; i++) {
    const kinds = new Set(chooseAsks({ words, questions, ...none }).map((row) => Boolean(row.word)));
    assert.equal(kinds.size, 2);
  }
  assert.ok(chooseAsks({ words: [], questions, ...none }).every((row) => row.q));
  assert.ok(chooseAsks({ words, questions: [ask(9, 'phonics')], ...none }).every((row) => row.word));
  assert.ok(chooseAsks({ words, questions, ...none, makes: () => false }).every((row) => row.q));
  assert.equal(chooseAsks({ words: [], questions: questions.slice(0, 3), ...none, used: new Set(['q1', 'q2', 'q3']) }).length, 3);
  assert.equal(chooseAsks({ words: [word(1)], questions: [], ...none }).length, 1);
  assert.equal(wordKey(word(1)), chooseAsks({ words: [word(1)], questions: [], ...none })[0].id);
});

test('một chuyến: vàng mỗi con một lần, rương khi hạ hết quái, xuống tầng khi đã lấy rương', () => {
  const day = newDay('2027-01-04');
  let wallet = enterCave(newWallet(), 5, day.day);
  assert.equal(enterCave(wallet, 9, day.day), wallet); // đang đi dở thì không mở chuyến khác
  let gold = 0;
  const most = [];
  for (let floor = 1; floor <= FLOORS; floor++) {
    const { foes } = makeFloor(5, floor);
    assert.equal(takeCaveChest(wallet), wallet);
    assert.equal(goDown(wallet), wallet);
    for (let i = 0; i < foes.length; i++) {
      assert.equal(slay(wallet, i + 1, day), wallet);
      wallet = slay(wallet, i, day);
      gold += foes[i].boss ? DUNGEON.floors[floor - 1].boss.gold : DUNGEON.floors[floor - 1].gold;
      assert.equal(slay(wallet, i, day), wallet);
      assert.equal(wallet.gold, gold);
    }
    assert.equal(slay(wallet, foes.length, day), wallet);
    wallet = takeCaveChest(wallet);
    assert.equal(takeCaveChest(wallet), wallet);
    assert.equal(wallet.chests.length, floor);
    const got = openChest(wallet, wallet.chests.at(-1).id, () => 0.999).got;
    most.push(got.gold + got.gems * 100);
    assert.equal(dungeonOf(wallet).run.gold, gold);
    wallet = goDown(wallet);
  }
  assert.deepEqual(most, [...most].sort((a, b) => a - b)); // tầng sâu hơn thưởng lớn hơn
  const tickets = DUNGEON.floors.map(({ chest }) => chest.tickets);
  const extra = DUNGEON.floors.flatMap(({ free, held }) => [free, held]).reduce((sum, { count, chest }) => sum + count * (chest.tickets ?? 0), 0);
  assert.ok(tickets.every((n) => n > 0) && tickets.at(-1) > tickets[0]); // rương tầng nào cũng có vé quay
  assert.ok(tickets.reduce((a, b) => a + b) + extra < DUNGEON.cost); // chuyến mua bằng vé không được lời vé
  assert.equal(new Set(wallet.chests.map((box) => box.id)).size, FLOORS);
  assert.deepEqual([dungeonOf(wallet).run, dungeonOf(wallet).wins], [null, 1]);
  assert.equal(leaveCave(wallet), wallet);
  const saturday = slay(enterCave(newWallet(), 5, '2027-01-02'), 0, newDay('2027-01-02'));
  assert.equal(saturday.gold, DUNGEON.floors[0].gold * 2);
});

test('mỗi ngày hai chuyến miễn phí, thêm nữa thì tốn vé; không đủ vé thì không vào được; sang ngày lại miễn phí', () => {
  const trip = (wallet, day) => leaveCave(enterCave(wallet, 5, day));
  let wallet = { ...newWallet(), tickets: DUNGEON.cost };
  for (let i = 0; i < DUNGEON.free; i++) {
    assert.deepEqual(entryOf(wallet, '2027-01-04'), { left: DUNGEON.free - i, cost: 0, can: true });
    wallet = trip(wallet, '2027-01-04');
  }
  assert.equal(wallet.tickets, DUNGEON.cost);
  wallet = trip(wallet, '2027-01-04');
  assert.equal(wallet.tickets, 0);
  assert.equal(entryOf(wallet, '2027-01-04').can, false);
  assert.equal(enterCave(wallet, 5, '2027-01-04'), wallet);
  assert.equal(entryOf(wallet, '2027-01-05').left, DUNGEON.free);
  assert.ok(dungeonOf(enterCave(wallet, 5, '2027-01-05')).run);
});

test('boss hỏi năm câu khác nhau, nhiều câu hỏi hơn từ, câu khó trước nhưng câu đang sai vẫn đứng đầu', () => {
  const words = Array.from({ length: 30 }, (_, i) => word(i));
  const questions = Array.from({ length: 30 }, (_, i) => ask(i));
  const hard = (id) => Number(id.replace(/\D/g, ''));
  const answers = new Map([['q0', { last_correct: false }]]);
  let sum = 0;
  for (let i = 0; i < 50; i++) {
    const list = chooseAsks({ words, questions, cards: new Map(), answers, hard, now }, 5);
    assert.equal(new Set(ids(list)).size, 5);
    assert.ok(ids(list).includes('q0'));
    assert.ok(list.filter((row) => row.q).length >= 3);
    sum += list.reduce((n, row) => n + hard(row.id), 0) / 4;
  }
  assert.ok(sum / 50 > 22);
});

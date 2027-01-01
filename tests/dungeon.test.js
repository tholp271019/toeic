import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUNGEON } from '../js/config.js';
import { CAVE, FLOORS, chooseAsks, dungeonOf, enterCave, goDown, leaveCave, makeFloor, pathIn, slay, takeCaveChest } from '../js/dungeon.js';
import { newDay, newWallet, openChest } from '../js/game.js';
import { wordKey } from '../js/study.js';

test('tầng nào cũng đi được từ cửa tới rương, quái chắn đúng lối duy nhất và không đứng sát nhau', () => {
  for (let seed = 1; seed < 400; seed++) for (let floor = 1; floor <= FLOORS; floor++) {
    const { open, start, chest, path, foes, ends } = makeFloor(seed, floor);
    const { foes: [least, most], kinds } = DUNGEON.floors[floor - 1];
    assert.ok(foes.length >= least && foes.length <= most);
    assert.deepEqual(pathIn(open, start, chest), path);
    const steps = [0, ...foes.map((foe) => foe.step), path.length - 1];
    steps.slice(1).forEach((step, i) => assert.ok(step - steps[i] >= 2, `seed ${seed} tầng ${floor}: ${steps}`));
    for (const foe of foes) {
      assert.ok(kinds.includes(foe.kind));
      const shut = new Set(open);
      shut.delete(`${foe.x},${foe.y}`);
      assert.equal(pathIn(shut, start, chest), null); // không vòng qua được
    }
    for (const key of open) { const [x, y] = key.split(',').map(Number); assert.ok(x > 0 && y > 0 && x < CAVE.w - 1 && y < CAVE.h - 1); }
    assert.ok(!ends.some((end) => end.x === chest.x && end.y === chest.y));
  }
  assert.deepEqual(makeFloor(7, 2), makeFloor(7, 2));
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => makeFloor(i + 1, 3).foes.map((f) => `${f.x},${f.y},${f.kind}`).join())).size > 25);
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
  let wallet = enterCave(newWallet(), 5);
  assert.equal(enterCave(wallet, 9), wallet); // đang đi dở thì không mở chuyến khác
  let gold = 0;
  const most = [];
  for (let floor = 1; floor <= FLOORS; floor++) {
    const { foes } = makeFloor(5, floor);
    assert.equal(takeCaveChest(wallet), wallet);
    assert.equal(goDown(wallet), wallet);
    for (let i = 0; i < foes.length; i++) {
      assert.equal(slay(wallet, i + 1, day), wallet);
      wallet = slay(wallet, i, day);
      gold += DUNGEON.floors[floor - 1].gold;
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
  assert.equal(new Set(wallet.chests.map((box) => box.id)).size, FLOORS);
  assert.deepEqual([dungeonOf(wallet).run, dungeonOf(wallet).wins], [null, 1]);
  assert.equal(leaveCave(wallet), wallet);
  const saturday = slay(enterCave(newWallet(), 5), 0, newDay('2027-01-02'));
  assert.equal(saturday.gold, DUNGEON.floors[0].gold * 2);
});

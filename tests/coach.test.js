// Lời nhắc của nhân vật: việc gấp đứng trước, và chỉ nhắc những gì số liệu cho thấy là cần.
import assert from 'node:assert/strict';
import test from 'node:test';
import { adviceOf } from '../js/coach.js';

const calm = { hour: 9, streak: 0, done: false, movesLeft: 10 };
const keys = (facts) => adviceOf({ ...calm, ...facts }).map((tip) => tip.key);
const grammar = { name: 'giới từ', wrong: 5, href: '#/quiz/x/wrong' };
const weak = { name: 'Part 5', percent: 40, href: '#/quiz/y/focus' };

test('thứ tự: giữ chuỗi buổi tối, từ sắp quên, ngữ pháp, câu sai, từ mới, part yếu, rồi mới tới phần thưởng', () => {
  assert.deepEqual(keys({ hour: 20, streak: 4, due: 3, learn: 5, grammar, redo: 6, weak, quests: 2, questHref: '#/', chests: 1, tickets: 2 }),
    ['streak', 'due', 'grammar', 'redo', 'learn', 'weak', 'quests', 'chests', 'tickets', 'rest']);
});

test('không có việc thì không bịa ra việc', () => {
  assert.deepEqual(keys({}), ['rest']);
  assert.deepEqual(keys({ grammar: { ...grammar, wrong: 2 }, weak: { ...weak, percent: 80 } }), ['rest']);
  assert.deepEqual(keys({ grammar: undefined, weak: false }), ['rest']);
});

test('chuỗi ngày: chỉ nhắc vào buổi tối, khi đang có chuỗi và hôm nay chưa đủ lượt', () => {
  assert.equal(keys({ hour: 17, streak: 4 })[0], 'rest');
  assert.equal(keys({ hour: 18, streak: 4 })[0], 'streak');
  assert.equal(keys({ hour: 22, streak: 4, done: true })[0], 'rest');
  assert.equal(keys({ hour: 22, streak: 0 })[0], 'rest');
});

test('lời nhắc nào cũng có câu nói, nút và nơi đến', () => {
  for (const done of [false, true]) {
    for (const tip of adviceOf({ ...calm, hour: 20, streak: 4, done, due: 3, learn: 5, grammar, redo: 6, weak, quests: 2, questHref: '#/drill/*/mix', chests: 1, tickets: 2 })) {
      assert.ok(tip.text && tip.label && tip.href.startsWith('#/') && ['calm', 'happy', 'worried'].includes(tip.mood), tip.key);
      assert.doesNotMatch(tip.text, /undefined|NaN/);
    }
  }
});

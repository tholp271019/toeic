// Nói thử: chấm từ và câu, tìm chỗ lệch, âm cần luyện.
import assert from 'node:assert/strict';
import test from 'node:test';
import { xpOf } from '../js/feats.js';
import { adviceFor, judge, talkKey, wordGap, wordsOf } from '../js/say-check.js';
import { rowKind } from '../js/study.js';

const state = (...args) => judge(...args)?.state;

test('đưa về cùng một cách viết: dấu câu, số, dạng rút gọn', () => {
  assert.deepEqual(wordsOf("I'm at 30, don’t WAIT!"), ['i', 'am', 'at', 'thirty', 'do', 'not', 'wait']);
  assert.deepEqual(['21', '100', '250', '10:30'].map((n) => wordsOf(n).join(' ')), ['twenty one', 'one hundred', '250', '10 30']);
  assert.equal(talkKey('Check-in!'), 'talk:check in');
  assert.deepEqual(wordsOf('...'), []);
});

test('một từ: đúng, gần đúng, sai', () => {
  assert.equal(state('sheep', ['Sheep.']), 'right');
  assert.equal(state('sheep', ['a sheep']), 'right');
  assert.equal(state('thirty', ['30']), 'right');
  assert.equal(state('check-in', ['check in']), 'right');
  assert.equal(state('check-in', ['checkin']), 'right');
  assert.equal(state('sheep', ['ship', 'sheep']), 'close');
  assert.equal(state('sheep', ['ship', 'sheep'], 'ship'), 'wrong', 'đang học cặp ship, sheep thì không châm chước');
  assert.equal(state('sheep', ['sheep', 'ship'], 'ship'), 'right');
  assert.deepEqual([judge('think', ['sink']).state, judge('think', ['sink']).heard], ['wrong', 'sink']);
  assert.equal(judge('think', []), null);
  assert.equal(judge('think', [' ']), null);
});

test('từ đồng âm vẫn là đúng, nhưng từ khác âm thì không', () => {
  for (const [target, heard] of [['write', 'right'], ['two', 'to'], ['meet', 'meat'], ['by', 'buy'], ['sent', 'cent'], ['break', 'brake'], ['colour', 'color']]) assert.equal(state(target, [heard]), 'right', target);
  for (const [target, heard] of [['live', 'leave'], ['three', 'tree'], ['desk', 'disk'], ['walk', 'work']]) assert.equal(state(target, [heard]), 'wrong', target);
});

test('chỉ ra âm cần luyện từ chỗ lệch', () => {
  const ipa = (word, heard) => wordGap(word, heard).ipa;
  assert.deepEqual([['think', 'sink'], ['three', 'tree'], ['this', 'dis'], ['ship', 'sip'], ['sheep', 'ship'], ['ship', 'sheep'], ['live', 'leave'], ['light', 'right'], ['right', 'light'], ['very', 'berry'], ['man', 'men'], ['pack', 'back']].map((pair) => ipa(...pair)),
    ['θ', 'θ', 'ð', 'ʃ', 'iː', 'ɪ', 'ɪ', 'l', 'r', 'v', 'æ', 'p']);
  assert.deepEqual(wordGap('think', 'sink').bits, [['th', false], ['i', true], ['n', true], ['k', true]]);
  assert.deepEqual([wordGap('books', 'book').end, wordGap('worked', 'work').end, wordGap('night', 'nigh').end], ['s', 'ed', 't']);
  assert.match(adviceFor(wordGap('books', 'book')).title, /cuối s/);
  assert.match(adviceFor(wordGap('worked', 'work')).title, /cuối ed/);
  assert.match(adviceFor(wordGap('think', 'sink')).text, /lưỡi/);
  assert.equal(adviceFor(wordGap('banana', 'office')), null);
  assert.equal(adviceFor(undefined), null);
  assert.deepEqual([wordGap('allocate', 'banana').ipa, wordGap('allocate', 'banana').bits.every(([, ok]) => ok)], [undefined, true], 'từ khác hẳn thì không khuyên bừa');
});

test('câu: chấm theo từng từ, lấy khả năng khớp nhất', () => {
  const target = 'Please leave the meeting room at 5.';
  assert.equal(state(target, ['please leave the meeting room at five']), 'right');
  const near = judge(target, ['police live the meeting room', 'please live the meeting room at five']);
  assert.equal(near.state, 'close');
  assert.deepEqual(near.marks.filter(([, ok]) => !ok), [['leave', false]]);
  assert.equal(state(target, ['banana']), 'wrong');
});

test('kết quả nói là loại dòng riêng, điểm kinh nghiệm chỉ tính lần đầu đúng', () => {
  assert.equal(rowKind(talkKey('sheep')), 'talk');
  const xp = (correct) => xpOf([{ id: 'talk:sheep', attempts: 9, correct }], []);
  assert.ok(xp(1) > 0);
  assert.deepEqual([xp(0), xp(7)], [0, xp(1)]);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TYPES, buildPractice, isArranged, practiceOrder, sameMeaning, withoutAudio } from '../js/practice.js';
import { pickVoice } from '../js/speech.js';
import { findWord } from '../js/study.js';

const { vocabulary } = JSON.parse(readFileSync(new URL('../data/unit-01.json', import.meta.url), 'utf8'));
const word = (over) => ({ id: over.word, pos: 'verb', meaning_vi: `nghĩa ${over.word}`, example_en: '', example_vi: '', ...over });
const repeat = (run) => { for (let i = 0; i < 40; i++) run(); };

test('mỗi dạng bài đều dựng được từ bộ mẫu và có đáp án hợp lệ', () => repeat(() => {
  for (const type of Object.keys(TYPES)) {
    const list = buildPractice(type, vocabulary, vocabulary);
    assert.ok(list.length > 0, type);
    for (const ex of list) {
      assert.equal(ex.type, type);
      if (ex.choices) {
        assert.equal(new Set(ex.choices).size, 4, 'bốn lựa chọn khác nhau');
        assert.equal(ex.choices[ex.answer], type === 'listen' ? ex.word.meaning_vi : ex.word.word);
      }
      if (ex.bank) {
        const placed = [];
        for (const [i, slot] of ex.slots.entries()) {
          if (slot === null) placed.push(ex.bank.findIndex((p, j) => p === ex.target[i] && !placed.includes(j)));
        }
        assert.ok(isArranged(ex, placed));
        assert.ok(!isArranged(ex, [...placed].reverse()) || placed.length < 2 || ex.target.join() === [...ex.target].reverse().join());
      }
      if (type === 'match') assert.deepEqual(new Set(ex.meanings), new Set(ex.words));
    }
  }
}));

test('lượt trộn có 10 bài, mỗi từ một lần, kết thúc bằng nối cặp', () => repeat(() => {
  const list = buildPractice('mix', vocabulary, vocabulary);
  assert.equal(list.length, 10);
  assert.equal(list.at(-1).type, 'match');
  const words = list.slice(0, -1).map((ex) => ex.word.id);
  assert.equal(new Set(words).size, 9);
  assert.ok(new Set(list.map((ex) => ex.type)).size >= 6);
  const quiet = buildPractice('mix', vocabulary, vocabulary, { audio: false });
  assert.ok(quiet.every((ex) => !TYPES[ex.type].audio));
  assert.ok(list.map((ex) => withoutAudio(ex, vocabulary)).every((ex) => !TYPES[ex.type].audio));
}));

test('ít từ đã học thì hỏi lại bằng dạng khác cho đủ 10 bài', () => repeat(() => {
  for (const audio of [true, false]) {
    for (const count of [5, 6, 7, 10]) {
      const few = vocabulary.slice(0, count);
      const list = buildPractice('mix', few, vocabulary, { audio, repeat: true });
      assert.equal(list.length, 10, `${count} từ`);
      assert.equal(list.at(-1).type, 'match');
      const asked = list.slice(0, -1).map((ex) => ex.type + ex.word.id);
      assert.equal(new Set(asked).size, 9, 'không hỏi lại y hệt');
      assert.ok(list.every((ex) => (ex.words ?? [ex.word]).every((w) => few.includes(w))));
    }
  }
  assert.ok(buildPractice('mix', vocabulary.slice(0, 1), vocabulary, { repeat: true }).length >= 3);
}));

test('luyện lại vài từ sai vẫn được, kể cả khi chỉ có một từ', () => {
  assert.equal(buildPractice('mix', vocabulary.slice(0, 1), vocabulary).length, 1);
  assert.equal(buildPractice('mix', vocabulary.slice(0, 3), vocabulary).length, 3);
  assert.equal(buildPractice('match', vocabulary.slice(0, 1), vocabulary).length, 0);
});

test('ưu tiên từ yếu đã học, gộp từ trùng', () => {
  const words = [word({ word: 'a1' }), word({ word: 'b1' }), word({ word: 'c1' }), word({ word: 'A1', id: 'x' })];
  const cards = new Map([['x', { box: 3 }], ['c1', { box: 1 }]]);
  const order = practiceOrder(words, cards).map((w) => w.id);
  assert.deepEqual(new Set(order.slice(0, 2)), new Set(['x', 'c1']));
  assert.deepEqual(order.slice(2), ['b1']);
});

test('lựa chọn sai không trùng nghĩa và không phải gốc của từ trong câu', () => repeat(() => {
  const target = word({ word: 'qualify', meaning_vi: 'đủ điều kiện', example_en: 'She qualified for the job last year.' });
  const pool = [target, word({ word: 'qualified', meaning_vi: 'có trình độ' }), word({ word: 'suit', meaning_vi: 'hợp, đủ điều kiện' }),
    ...['quantify', 'quality', 'notify', 'verify'].map((w) => word({ word: w }))];
  for (const type of ['hear', 'cloze']) {
    const [ex] = buildPractice(type, [target], pool);
    assert.equal(ex.parts[1], 'qualified');
    assert.ok(!ex.choices.includes('qualified') && !ex.choices.includes('suit'));
  }
}));

test('từ có dấu cách hoặc gạch nối: phần đó được cho sẵn', () => {
  const [ex] = buildPractice('spell', [word({ word: 'check-in' })], []);
  assert.deepEqual(ex.slots, [null, null, null, null, null, '-', null, null]);
  assert.equal(ex.bank.length, 9);
  assert.ok(sameMeaning(word({ word: 'a', meaning_vi: 'X, y' }), word({ word: 'b', meaning_vi: 'z; x' })));
  assert.equal(findWord('Please check-in early.', 'check-in')[1], 'check-in');
});

test('chọn giọng: đúng vùng, bỏ giọng đùa vui, không có mạng thì dùng giọng trong máy', () => {
  const v = (name, lang, localService = true) => ({ name, lang, localService });
  const ios = [v('Albert', 'en-US'), v('Rocko (English (US))', 'en-US'), v('Samantha', 'en-US'), v('Daniel', 'en-GB'), v('Karen', 'en-AU')];
  assert.equal(pickVoice(ios, 'en-US').name, 'Samantha');
  assert.equal(pickVoice(ios, 'en-GB').name, 'Daniel');
  assert.equal(pickVoice(ios, 'en-CA'), undefined);
  const edge = [v('Microsoft Ava Multilingual Online (Natural)', 'en-US', false), v('Microsoft Zira', 'en-US'), v('Microsoft Aria Online (Natural)', 'en-US', false), v('Android voice', 'en_AU')];
  assert.equal(pickVoice(edge, 'en-US').name, 'Microsoft Aria Online (Natural)');
  assert.equal(pickVoice(edge, 'en-US', false).name, 'Microsoft Zira');
  assert.equal(pickVoice(edge, 'en-AU').name, 'Android voice');
});

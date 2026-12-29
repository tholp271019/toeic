import assert from 'node:assert/strict';
import test from 'node:test';
import { COMMON_WORDS } from '../js/common-words.js';
import { lookPhrase, lookUp, makeIndex, reachOf, rootsOf, sentenceAt, wordsAt } from '../js/lookup.js';
import { makeNote, noteId, noteWords } from '../js/notes.js';
import { validateBackup } from '../js/validate.js';

const word = (id, text, pos, meaning_vi, extra = {}) => ({ id, word: text, pos, meaning_vi, ipa: '/x/', example_en: `Use ${text}.`, example_vi: 'Câu dịch.', ...extra });
const PACK = [word('w1', 'transfer', 'noun', 'việc chuyển'), word('w2', 'fill out', 'phrase', 'điền (đơn)'), word('w3', 'be eligible for', 'phrase', 'đủ điều kiện'), word('w4', 'check-in', 'noun', 'thủ tục nhận phòng')];
const index = makeIndex(PACK, COMMON_WORDS);
const look = (sentence, target) => {
  const tokens = wordsAt(sentence).map((w) => w.text);
  return lookUp(index, tokens, tokens.indexOf(target)).map((e) => e.word);
};

test('từ điển đi kèm: dòng nào cũng đủ ba cột, không lặp', () => {
  const lines = COMMON_WORDS.split('\n');
  assert.ok(lines.length > 1000);
  for (const line of lines) assert.match(line, /^(?:[a-zé']+\|[nvarpco]|[a-z]+(?: [a-z]+)+\|h)\|[^|]+$/, line);
  assert.equal(new Set(lines.map((line) => line.split('|').slice(0, 2).join('|'))).size, lines.length);
});

test('tra được dạng đã chia, từ của gói đứng trước', () => {
  assert.deepEqual(look('There is a fee for two transfers', 'transfers'), ['transfer']);
  assert.deepEqual(look('She missed the bus', 'missed'), ['miss']);
  assert.deepEqual(look('They stopped here', 'stopped'), ['stop', 'stop']);
  assert.ok(look('He left early', 'left').includes('leave'));
  assert.equal(look('The shelves are full', 'shelves')[0], 'shelf');
  assert.equal(look("The company's office", "company's")[0], 'company');
  assert.equal(look('A larger room', 'larger')[0], 'large');
  assert.deepEqual(rootsOf('being').odd, ['be']);
});

test('cụm từ đứng trước từ đơn, chạm vào từ nào của cụm cũng ra', () => {
  assert.equal(look('She filled out this form', 'out')[0], 'fill out');
  assert.equal(look('She filled out this form', 'filled')[0], 'fill out');
  assert.equal(look('You are eligible for a refund', 'eligible')[0], 'be eligible for');
  assert.equal(look('At check-in, show it', 'in')[0], 'check-in');
  assert.ok(!look('Fill the box and go out', 'out').includes('fill out'));
});

test('không có nghĩa thì trả về rỗng, không đoán bừa', () => {
  assert.deepEqual(look('Two officers met Zorblat', 'Zorblat'), []);
  assert.deepEqual(look('Two officers met Zorblat', 'officers'), []);
});

test('lấy đúng câu chứa từ, bỏ tên người nói và điền chỗ trống', () => {
  const text = 'W: Hello, Mr. Lee is here.\nM: We ____ (6) it at 5 p.m. today. Bye.';
  assert.equal(sentenceAt(text, text.indexOf('Lee')), 'Hello, Mr. Lee is here.');
  assert.equal(sentenceAt(text, text.indexOf('today'), 'sent'), 'We sent it at 5 p.m. today.');
  assert.equal(sentenceAt(text, text.indexOf('today')), 'We … it at 5 p.m. today.');
  assert.equal(sentenceAt(text, text.indexOf('Bye')), 'Bye.');
});

test('sổ từ: giữ mã của gói, từ mới lưu đứng đầu, nằm trong bản sao lưu', () => {
  const [common] = lookUp(index, ['bridge'], 0);
  const notes = new Map([makeNote(PACK[0], 'Two transfers.', 1), makeNote(common, 'Cross the bridge.', 2)].map((n) => [n.id, n]));
  assert.deepEqual([...notes.keys()], ['w1', 'note:bridge:noun']);
  assert.equal(noteId(common), 'note:bridge:noun');
  assert.equal(notes.get('note:bridge:noun').example_en, 'Cross the bridge.');
  const list = noteWords(notes, PACK);
  assert.equal(list[0].word, 'bridge');
  assert.equal(list[1], PACK[0], 'từ còn trong gói thì dùng bản của gói');
  assert.equal(noteWords(notes, [])[1].word, 'transfer', 'xóa gói rồi vẫn còn trong sổ');
  const backup = { app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [] };
  assert.deepEqual(validateBackup(backup), []);
  assert.deepEqual(validateBackup({ ...backup, notes: [...notes.values()] }), []);
  assert.deepEqual(validateBackup({ ...backup, notes: [{ id: 'x' }] }), ['Sổ từ vựng không hợp lệ']);
});

test('câu gốc không chứa từ thì không làm câu ví dụ', () => {
  const [stay] = lookUp(index, ['stay'], 0);
  assert.equal(makeNote(stay, 'We will hold a table.').example_en, '');
  assert.equal(makeNote(stay, 'She stayed for two nights.').example_en, 'She stayed for two nights.');
});

test('ghép từ bên cạnh thành cụm: tra đúng cụm, dừng ở dấu câu và chỗ trống', () => {
  const text = 'Sorry, the elevator is out of order today. We ____ it.';
  const words = wordsAt(text);
  const tokens = words.map((w) => w.text);
  const at = tokens.indexOf('order');
  const phrase = (from, to) => lookPhrase(index, tokens, tokens.indexOf(from), tokens.indexOf(to)).map((e) => e.word);
  assert.deepEqual(phrase('out', 'order'), ['out of order']);
  assert.deepEqual(phrase('of', 'order'), []);
  assert.equal(lookUp(index, tokens, at)[0].word, 'out of order', 'chạm một từ cũng gợi ý cả cụm');
  assert.deepEqual(reachOf(text, words, at).map((i) => tokens[i]), ['the', 'today']);
  assert.deepEqual(reachOf(text, words, tokens.indexOf('We')).map((i) => tokens[i]), ['We', 'We']);
  const you = ['You', 'are', 'eligible', 'for', 'it'];
  assert.equal(lookPhrase(index, you, 1, 3)[0].word, 'be eligible for');
  const own = makeNote({ word: 'elevator is out', pos: 'nghĩa tự ghi', meaning_vi: 'x' }, 'The elevator is out of order.', 1);
  assert.equal(own.id, 'note:elevator is out:nghĩa tự ghi');
  assert.equal(own.example_en, 'The elevator is out of order.');
});

// Gói ZIP, bài tập theo part và lời thoại của bài nghe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { isZip, listZip } from '../js/zip.js';
import { partOf, partsIn } from '../js/books.js';
import { sentences } from '../js/speech.js';
import { validateUnit } from '../js/validate.js';

/** Dựng một file ZIP nhỏ: [[tên, nội dung, có nén]]. */
function makeZip(entries) {
  const parts = [];
  const dir = [];
  let at = 0;
  for (const [name, text, packed] of entries) {
    const label = Buffer.from(name);
    const raw = Buffer.from(text);
    const body = packed ? deflateRawSync(raw) : raw;
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(label.length, 26);
    const row = Buffer.alloc(46);
    row.writeUInt32LE(0x02014b50, 0);
    row.writeUInt16LE(packed ? 8 : 0, 10);
    row.writeUInt32LE(body.length, 20);
    row.writeUInt32LE(raw.length, 24);
    row.writeUInt16LE(label.length, 28);
    row.writeUInt32LE(at, 42);
    parts.push(head, label, body);
    dir.push(row, label);
    at += head.length + label.length + body.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(Buffer.concat(dir).length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...dir, end]);
}

test('đọc gói ZIP, cả file nén lẫn không nén', async () => {
  const bytes = makeZip([['data.json', '{"units":[]}', true], ['bộ/1.mp3', 'abc', false], ['__MACOSX/bộ/._1.mp3', 'x', false], ['bộ/', '', false]]);
  const file = new Blob([bytes]);
  assert.equal(await isZip(file), true);
  assert.equal(await isZip(new Blob(['{"units":[]}'])), false);
  const list = await listZip(file);
  assert.deepEqual(list.map((e) => e.name), ['data.json', 'bộ/1.mp3']);
  assert.deepEqual(await Promise.all(list.map(async (e) => Buffer.from(await e.read()).toString())), ['{"units":[]}', 'abc']);
  await assert.rejects(listZip(new Blob([bytes.subarray(0, bytes.length - 40)])), /hỏng/);
});

test('xếp bài tập theo part của đề', () => {
  const unit = (...types) => ({ questions: types.map((type) => ({ type })) });
  assert.equal(partOf(unit('part5', 'part5')), 'part5');
  assert.equal(partOf(unit('part5', 'part6')), 'other');
  assert.equal(partOf(unit('toString')), 'other');
  assert.deepEqual(partsIn([unit('part7'), unit(), unit('part1'), unit('part7')]), ['part1', 'part7']);
});

test('tên file nghe và hình phải là chuỗi', () => {
  const unit = (extra) => ({
    unit_id: 'a', title: 'A', source_pages: '', vocabulary: [],
    questions: [{ id: 'q', type: 'part1', question: 'Q', choices: ['x', 'y'], answer_index: 0, explanation_vi: '', ...extra }],
  });
  assert.deepEqual(validateUnit(unit({ audio: 'a/1.mp3', image: 'a/1.jpg' })), []);
  assert.match(validateUnit(unit({ audio: 5 }))[0], /"audio" phải là tên file/);
  assert.match(validateUnit(unit({ image: '' }))[0], /"image" phải là tên file/);
});

test('chia lời thoại thành câu, không ngắt sau "Mr."', () => {
  assert.deepEqual(sentences('Hello, Mr. Kim. This is Jane from the marketing department. Could you call me back today?'),
    ['Hello, Mr. Kim. This is Jane from the marketing department.', 'Could you call me back today?']);
  assert.deepEqual(sentences('No full stop'), ['No full stop']);
  assert.deepEqual(sentences(''), []);
});

// Các gói bài học đi kèm app: đọc danh sách, khi nào tải, câu nào phải tải phần nghe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const pack = (id, more) => ({ id, name: id, units: [`${id}-a`], rev: 'r1', text: `goi/${id}.json`, size: 1, ...more });
const nghe = (id) => pack(id, { media: `goi/${id}-nghe.zip`, mediaRev: 'm1', mediaSize: 5e6, folder: `${id}/` });
const saved = new Map([['toeic.packs', JSON.stringify({ list: [nghe('g1'), nghe('g2'), pack('g3')], rev: { g1: 'r1', g3: 'r1' } })]]);
globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
const store = await import('../js/store.js');
const { isRemoved, lacksMedia, need, packOfFile, packs, packsFor, readIndex } = await import('../js/packs.js');
const { mediaByBook, oneDownload } = await import('../js/scope.js');
const talk = (id, book) => ({ id, type: 'part3', passage: 'M: Hi.', audio: `${book}/${id}.mp3` });

test('danh sách gói: chỉ nhận dòng đúng dạng, trong thư mục goi/', () => {
  assert.equal(readIndex({ goi: [pack('a'), nghe('b')] }).length, 2);
  for (const bad of [null, {}, { goi: 'x' }, { goi: [null, 1, pack(''), pack('a', { units: [] }), pack('a', { text: 'https://x.example/a.json' }), pack('a', { text: 'goi/../data/a.json' }), pack('a', { media: 'goi/a.zip' })] }]) {
    assert.deepEqual(readIndex(bad), []);
  }
});

test('gói chưa có thì tải, có bản mới thì cập nhật, đã xóa thì thôi', () => {
  const here = () => true;
  assert.equal(need(pack('a'), undefined, () => false), 'new');
  assert.equal(need(pack('a'), 'r1', here), '');
  assert.equal(need(pack('a'), 'r0', here), 'update');
  assert.equal(need(pack('a'), 'r0', () => false), '');
});

test('biết câu nào phải tải phần nghe, và mỗi lượt trộn chỉ tải một gói', () => {
  store.units.set('g1-a', { unit_id: 'g1-a', title: 'A', book: 'A', vocabulary: [], questions: [talk('1', 'g1')] });
  store.units.set('g2-a', { unit_id: 'g2-a', title: 'B', book: 'B', vocabulary: [], questions: [talk('2', 'g2')] });
  store.units.set('sach', { unit_id: 'sach', title: 'C', book: 'C', vocabulary: [], questions: [talk('3', 'sach')] });
  const all = [...store.units.values()].flatMap((u) => u.questions);
  assert.equal(packs().length, 3);
  assert.equal(packOfFile('g2/2.mp3').id, 'g2');
  assert.equal(packOfFile('sach/3.mp3'), undefined);
  assert.deepEqual(packsFor(all).map((p) => p.id), ['g1', 'g2']);
  assert.deepEqual(oneDownload(all).map((q) => q.id), ['1', '3']);
  assert.deepEqual(mediaByBook().map((row) => row.lacks), [false, false, true]); // chỉ sách nạp tay mới bị nhắc nạp ZIP
  store.media.add('g1/1.mp3');
  assert.deepEqual(packsFor(all).map((p) => p.id), ['g2']);
  assert.ok(!lacksMedia(packs()[0]) && lacksMedia(packs()[1]) && !lacksMedia(packs()[2]));
  assert.ok(isRemoved(packs()[2]) && !isRemoved(packs()[0]) && !isRemoved(packs()[1]));
});

test('các gói trong goi/ khớp với danh sách và nạp được', async () => {
  const { validateUnit } = await import('../js/validate.js');
  const { listZip } = await import('../js/zip.js');
  const { createHash } = await import('node:crypto');
  const hash = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const file = (path) => readFile(new URL(`../${path}`, import.meta.url));
  const raw = JSON.parse(await file('goi/index.json'));
  const list = readIndex(raw);
  assert.equal(list.length, raw.goi.length);
  assert.equal(new Set(list.map((p) => p.id)).size, list.length);
  const units = [];
  for (const p of list) {
    const text = await file(p.text);
    assert.equal(hash(text), p.rev, p.id);
    const own = JSON.parse(text).units;
    assert.deepEqual(own.map((u) => u.unit_id), p.units);
    for (const unit of own) assert.deepEqual(validateUnit(unit, []), [], unit.unit_id);
    units.push(...own);
    const need = new Set(store.mediaOf(own.flatMap((u) => u.questions)));
    if (!p.media) { assert.equal(need.size, 0, p.id); continue; }
    const zip = await file(p.media);
    assert.equal(hash(zip), p.mediaRev, p.id);
    assert.equal((await stat(new URL(`../${p.media}`, import.meta.url))).size, p.mediaSize);
    assert.deepEqual(new Set((await listZip(new Blob([zip]))).map((e) => e.name)), need, p.id);
    assert.ok([...need].every((name) => name.startsWith(p.folder)));
  }
  const ids = units.flatMap((u) => [u.unit_id, ...u.vocabulary.map((w) => w.id), ...u.questions.map((q) => q.id)]);
  assert.equal(new Set(ids).size, ids.length);
});

test('băng nghe của mỗi đề chạy hết trước khi hết giờ phần nghe', async () => {
  const { listZip } = await import('../js/zip.js');
  const { MOCKS, TAPE } = await import('../js/config.js');
  const { LISTENING, pagesOf } = await import('../js/exam.js');
  const { stepsOf } = await import('../js/tape.js');
  const file = (path) => readFile(new URL(`../${path}`, import.meta.url));
  let papers = 0;
  for (const p of readIndex(JSON.parse(await file('goi/index.json')))) {
    if (!p.units.includes(`${p.id}-de-part1`)) continue;
    papers += 1;
    // Các file nghe đều là MP3 48 kbps: 6.000 byte một giây.
    const seconds = new Map((await listZip(new Blob([await file(p.media)]))).map((e) => [e.name, e.size / 6000]));
    const list = JSON.parse(await file(p.text)).units.flatMap((u) => u.questions).filter((q) => LISTENING.includes(q.type));
    const pages = pagesOf(list);
    const tape = pages.flatMap((page, i) => stepsOf(page, { has: (name) => seconds.has(name), spoken: true, first: pages[i - 1]?.[0].type !== page[0].type }))
      .reduce((sum, step) => sum + (step.wait ?? seconds.get(step.file ?? step.main.audio)), 0);
    // Chừa 60 giây cho máy nạp khoảng 200 file.
    assert.ok(tape > 40 * 60 && tape + 60 <= MOCKS.full.minutes.listening * 60 + TAPE.spare, `${p.name}: ${(tape / 60).toFixed(1)} phút`);
  }
  assert.ok(papers >= 9);
});

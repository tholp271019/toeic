// Câu nghe thiếu file trên máy này: câu nào app được tự đưa ra.
import test from 'node:test';
import assert from 'node:assert/strict';

// Máy có một giọng tiếng Anh, để câu thiếu file vẫn đọc thay được. Phải có trước khi nạp js/speech.js.
globalThis.speechSynthesis = { getVoices: () => [{ name: 'Samantha', lang: 'en-US', localService: true }], addEventListener() {}, cancel() {}, speak() {} };
const store = await import('../js/store.js');
const { mixable, quality, usable } = await import('../js/scope.js');
const { canSpeak } = await import('../js/speech.js');

const talk = (id, audio) => ({ id, type: 'part3', passage: 'M: Hello there.', ...(audio && { audio }) });
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));

test('câu có file mà máy chưa nạp thì để dành, câu sách không có file thì máy đọc', () => {
  assert.ok(canSpeak());
  store.media.clear();
  const [lost, spoken, here] = [talk('lost', 'a/lost.mp3'), talk('spoken'), talk('here', 'a/here.mp3')];
  assert.ok(usable(lost)); // máy chưa nạp gói nào: máy đọc thay hết
  store.media.add('a/here.mp3');
  assert.deepEqual([lost, spoken, here].map(quality), [1, 1, 2]);
  assert.deepEqual([lost, spoken, here].map(usable), [false, true, true]);
  assert.ok(!usable({ id: 'p', type: 'part1', audio: 'a/here.mp3', image: 'a/p.jpg' })); // có tiếng mà thiếu hình
  assert.ok(usable({ id: 'read', type: 'part5' }));
});

test('lượt trộn tránh câu thiếu file, nhưng bộ chỉ có câu như vậy thì vẫn làm được', () => {
  store.media.clear();
  store.media.add('a/0.mp3');
  const lost = many(30, (i) => talk(`lost-${i}`, `b/${i}.mp3`));
  const read = many(20, (i) => ({ id: `read-${i}`, type: 'part5' }));
  assert.deepEqual(mixable([...lost, ...read]), read);
  assert.deepEqual(mixable([...lost, ...read.slice(0, 5)]).length, 35);
  assert.deepEqual(mixable(lost), lost);
  const short = read.slice(0, 4); // bài ngắn hơn một lượt
  assert.deepEqual(mixable(short), short);
  const blind = { id: 'blind', type: 'part1', image: 'b/x.jpg' };
  assert.deepEqual(mixable([blind]), [blind]); // không để màn hình trống
});

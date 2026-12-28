// Những nơi vào được ở TOEIC Town và các dáng của nhân vật.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACE_CHEST } from '../js/config.js';
import { FRAMES, CYCLE, CHEER, SHAKE, STAND, WAVE, cheerPose, idlePose, isBlink, makeTail, matePose, shakePose, sitPose, walkPose, wavePose } from '../js/poses.js';
import { LEVELS } from '../js/road.js';
import { BOARDS, PEOPLE, SPOTS } from '../js/town-cast.js';
import { hasFloor, hasThing } from '../js/town-place-draw.js';
import { BENCHES, DOORS, START, around, doorAt, enterRoom, findPath, houseAt, isFree, placeOf, sizeNow, whoAt, zoneAt } from '../js/town-map.js';
import { LOCALS, PLACES, ROOM_SIZE, SOLID, doneIn, isPlaceOpen, jobsIn, jobsOf, levelsPassed, nextJob, payJob, roomOf } from '../js/town-places.js';
import { newWallet } from '../js/game.js';
import { validateBackup } from '../js/validate.js';

const backup = (wallet) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [wallet] });
const all = () => true;
const none = (zone) => zone !== 'airport' && zone !== 'hotel';

test('từ vựng của mỗi nơi: đủ trường, không trùng, câu ví dụ có chứa từ', () => {
  for (const place of PLACES) {
    assert.equal(place.words.length, 12, place.id);
    for (const w of place.words) {
      for (const key of ['word', 'ipa', 'pos', 'meaning_vi', 'example_en', 'example_vi']) assert.ok(w[key]?.trim(), `${w.id} ${key}`);
      assert.match(w.ipa, /^\/.+\/$/, w.word);
      assert.ok(w.example_en.toLowerCase().includes(w.word.toLowerCase()), w.word);
    }
  }
  const words = PLACES.flatMap((place) => place.words);
  assert.equal(new Set(words.map((w) => w.word)).size, words.length);
  assert.equal(new Set(words.map((w) => w.id)).size, words.length);
});

test('đóng vai: mỗi câu có một đáp án hợp và hai câu chưa hợp kèm lý do', () => {
  for (const who of LOCALS.filter(({ job }) => job === 'talks')) for (const job of jobsOf(who)) {
    assert.equal(job.steps.length, 3, job.id);
    for (const [id, en, vi, good, ...bad] of job.steps) {
      assert.equal(id, who.id);
      assert.ok(en && vi && good.length === 2 && bad.length === 2, en);
      for (const one of bad) assert.ok(one.length === 3 && one.every(Boolean), en);
      assert.equal(new Set([good[0], ...bad.map(([text]) => text)]).size, 3);
    }
  }
});

test('trong phòng: có sàn, có hình cho mọi món, tới được từng người và cửa ra', () => {
  for (const place of PLACES) {
    const room = roomOf(place);
    assert.ok(hasFloor(place.floor), place.floor);
    for (const [kind, x, y] of place.things) {
      assert.ok(hasThing(kind), kind);
      const [w, h] = SOLID[kind] ?? [1, 1];
      assert.ok(x >= 0 && x + w <= ROOM_SIZE.w && y + h <= ROOM_SIZE.h && (SOLID[kind] ? y >= ROOM_SIZE.wall : y === 0), `${place.id} ${kind}`);
    }
    enterRoom(room);
    try {
      assert.equal(sizeNow(), room);
      assert.ok(isFree(room.exit.x, room.exit.y, all), place.id);
      assert.equal(doorAt(room.exit.x, room.exit.y + 1), 'out');
      for (const who of place.people) {
        const spot = placeOf(who.id);
        assert.equal(whoAt(spot.x, spot.y), who.id);
        assert.ok(!room.blocked.has(`${spot.x},${spot.y}`), who.id);
        assert.ok(findPath(room.exit, around(spot, all), all), who.id);
      }
    } finally { enterRoom(null); }
  }
  assert.equal(doorAt(11, 5), 'home');
});

test('ngoài phố: tới được mọi cửa, mọi ghế và các thứ trong công viên mà không cần thẻ khu', () => {
  for (const place of PLACES) {
    const door = DOORS.find(({ id }) => id === place.id);
    assert.ok(door && houseAt(door.x, door.y) === place.id, place.id);
    assert.ok(findPath(START, around(door, all), all), place.id);
  }
  for (const bench of BENCHES.filter((b) => zoneAt(b.x, b.y) === 'city')) assert.ok(findPath(START, around(bench, none), none), `${bench.x}`);
  for (const spot of SPOTS) {
    const at = placeOf(spot.id);
    assert.equal(zoneAt(at.x, at.y), 'city', spot.id);
    assert.ok(findPath(START, around(at, none), none), spot.id);
  }
  const ids = [...PEOPLE, ...BOARDS, ...SPOTS, ...LOCALS].map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
});

test('cửa mở theo số màn đã qua của lộ trình', () => {
  const fresh = newWallet();
  assert.equal(levelsPassed(fresh), 0);
  assert.deepEqual(PLACES.filter((p) => isPlaceOpen(p, fresh)).map((p) => p.id), ['office', 'bistro']);
  const first = LEVELS.filter((l) => l.stage === LEVELS[0].stage).slice(0, 3);
  const three = { ...fresh, road: { ...fresh.road, stage: LEVELS[0].stage, cleared: Object.fromEntries(first.map((l) => [l.id, '2026-12-28'])) } };
  assert.equal(levelsPassed(three), 3);
  assert.ok(PLACES.every((p) => isPlaceOpen(p, three)));
});

test('mỗi việc chỉ có một rương, và ví vẫn hợp lệ khi sao lưu', () => {
  const [place] = PLACES;
  assert.equal(PLACES.flatMap(jobsIn).length, 20);
  assert.equal(new Set(PLACES.flatMap(jobsIn).map(({ id }) => id)).size, 20);
  const [who] = place.people.map(({ id }) => LOCALS.find((one) => one.id === id));
  const start = newWallet();
  const job = nextJob(start, who);
  const once = payJob(start, job);
  assert.equal(once.chests.length, start.chests.length + 1);
  const { gold, gems, tickets } = once.chests.at(-1);
  assert.deepEqual({ gold, gems, tickets }, PLACE_CHEST);
  assert.equal(payJob(once, job), once);
  assert.equal(doneIn(once, place), 1);
  assert.notEqual(nextJob(once, who).id, job.id);
  assert.deepEqual(backup(once), []);
  assert.deepEqual(backup({ ...once, town: { ...once.town, jobs: [3] } }), ['Ví thưởng không hợp lệ']);
});

test('dáng đi có đủ nhịp, hai tay hai chân đánh ngược nhau', () => {
  for (const dir of ['down', 'up', 'left', 'right']) {
    const beats = Array.from({ length: FRAMES }, (_, i) => walkPose((i + 0.5) * CYCLE / FRAMES, dir));
    assert.equal(new Set(beats.map((p) => p.key)).size, FRAMES, dir);
    assert.equal(walkPose(0.1, dir), walkPose(0.1 + CYCLE, dir));
    assert.ok(new Set(beats.map((p) => JSON.stringify(p.legs))).size > 3, dir);
    assert.ok(new Set(beats.map((p) => p.bob)).size > 1, dir);
  }
});

test('đứng yên thì thở và chớp mắt, còn các động tác thì trở về dáng thường', () => {
  const times = Array.from({ length: 400 }, (_, i) => i / 20);
  assert.ok(new Set(times.map((t) => idlePose(t).bob)).size > 1);
  const shut = times.filter((t) => isBlink(t, 1)).length / times.length;
  assert.ok(shut > 0 && shut < 0.15, `${shut}`);
  assert.ok(Math.max(...times.map((t) => cheerPose((t * CHEER) / 20).lift)) >= 4);
  for (const make of [() => wavePose(WAVE / 2, 1), () => shakePose(SHAKE / 2), () => sitPose(1), () => STAND]) assert.ok(make().key !== undefined);
  assert.ok(sitPose(1).sit);
});

test('thú cưng đi theo sau và không đè lên người', () => {
  const tail = makeTail();
  tail.reset(5, 5, [0, 1]);
  let pet;
  for (let x = 5; x <= 9; x += 0.1) pet = tail.move(x, 5);
  assert.ok(pet.moving && pet.dir === 'right');
  assert.ok(9 - pet.x > 0.6 && 9 - pet.x < 1.2, `${pet.x}`);
  for (let i = 0; i < 5; i++) pet = tail.move(9, 5);
  assert.equal(pet.moving, false);
  assert.ok(Number.isFinite(matePose(1, pet.far, false, true).hop));
});

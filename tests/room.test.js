// Phòng riêng: xoay đồ, nhiều phòng, và cảnh ngoài trời.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newWallet, openWallet } from '../js/game.js';
import { VIEWS, SIGHTS } from '../js/outdoors.js';
import { DECOR, PAINTS, ROOM, ROOMS, decorOf, firstSpot, fits, giveDecor, goRoom, isRoomOpen, openRoom, ownsDecor, putAway, putDecor, roomNow, roomOf, roomWith, sizeOf, spotAt, thingAt, turnDecor, turned, turnsOf } from '../js/town-room.js';
import { TURNED, paintTurned } from '../js/town-room-turn.js';
import { validateBackup } from '../js/validate.js';

const backup = (wallet) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [wallet] });
const full = () => DECOR.reduce((wallet, thing) => giveDecor(wallet, thing.id), newWallet());

test('xoay: đủ vòng thì về chỗ cũ, món dài đổi bề ngang với bề sâu', () => {
  assert.deepEqual(turnsOf('sofa'), [0, 1, 2, 3]);
  assert.deepEqual(['window', 'clock', 'photo-linda', 'lamp', 'rug-line'].map(turnsOf), [[0, 2], [0, 2], [0], [0], [0, 1]]);
  assert.deepEqual([sizeOf('sofa', 1), sizeOf('sofa', 2)], [{ w: 1, h: 3 }, { w: 3, h: 1 }]);
  let wallet = putAway(newWallet(), 'desk');
  const seen = [];
  for (let i = 0; i < 4; i++) { wallet = turnDecor(wallet, 'bed'); seen.push(roomOf(wallet).put[0].r ?? 0); }
  assert.deepEqual(seen, [1, 2, 3, 0]);
  assert.ok(!('r' in roomOf(wallet).put[0]), 'quay ra trước thì lưu y như trước khi có xoay');
});

test('xoay: món nào xoay kiểu gì cũng nằm trong phòng và không chồng lên món khác', () => {
  let wallet = full();
  for (let i = 0; i < 4; i++) for (const { id } of roomOf(wallet).put) {
    wallet = turnDecor(wallet, id);
    const { put } = roomOf(wallet);
    for (const p of put) assert.ok(fits(put, p.id, p.x, p.y, p.r), `${id} làm vướng ${p.id}`);
  }
  assert.deepEqual(backup(wallet), []);
  for (const thing of DECOR) for (const r of turnsOf(thing.id)) assert.ok(spotAt([], thing.id, 5, thing.on === 'wall' ? 1 : 6, r), `${thing.id} ${r}`);
});

test('xoay: chật quá thì đứng yên, chạm đúng vào hình đã xoay', () => {
  const wall = Array.from({ length: ROOM.w }, (_, x) => ({ id: 'plant', x, y: 4 }));
  const sofa = { id: 'sofa', x: 3, y: 3 };
  assert.equal(turned([sofa, ...wall].map((p, i) => (i ? { ...p, id: DECOR.filter((d) => d.w === 1 && d.on === 'floor')[i - 1].id } : p)), sofa)?.r, 2);
  const put = [{ id: 'shelf', x: 6, y: 5, r: 1 }];
  assert.deepEqual([thingAt(put, 6, 4)?.id, thingAt(put, 6, 6)?.id, thingAt(put, 7, 5)], ['shelf', 'shelf', null]);
  const start = newWallet();
  assert.equal(putDecor(start, 'bed', 0, 3, 7), start);
  assert.equal(putDecor(start, 'desk', 4, 3, 9), start);
});

test('xoay: mọi món dài đều có hình nhìn ngang, vẽ không tràn sang ô bên cạnh', () => {
  for (const { id, on } of DECOR) for (const r of turnsOf(id)) {
    if (!r || on === 'rug' || id === 'bed') continue;
    if (r % 2) assert.ok(TURNED.includes(id), id);
    if (!TURNED.includes(id)) continue;
    const { w, h } = sizeOf(id, r);
    let n = 0;
    paintTurned((x, y, a, b, color) => { n++; assert.ok(color && a > 0 && b > 0, id); assert.ok(x >= -1 && x + a <= w * 16 + 1 && y + b <= h * 16 + 1 && y >= -24, `${id} ${r}: ${[x, y, a, b]}`); }, id, 0, 0, r, 1, () => { n++; });
    assert.ok(n, id);
  }
});

test('nhiều phòng: mở phòng, mỗi phòng bày riêng, một món chỉ ở một phòng', () => {
  const start = newWallet();
  assert.deepEqual([roomNow(start), isRoomOpen(start, 'kitchen'), goRoom(start, 'kitchen')], ['bedroom', false, start]);
  let wallet = openRoom(start, 'kitchen');
  assert.deepEqual([roomNow(wallet), roomOf(wallet).put, roomOf(wallet).paper, roomOf(wallet).ground], ['kitchen', [], 'paper-mint', 'ground-tile']);
  assert.ok(ownsDecor(wallet, 'paper-mint') && ownsDecor(wallet, 'ground-tile'));
  assert.deepEqual(roomOf(wallet, 'bedroom'), { ...roomOf(start), own: roomOf(wallet).own });
  assert.equal(openRoom(wallet, 'kitchen'), wallet);
  wallet = giveDecor(wallet, 'fridge');
  assert.equal(roomWith(wallet, 'fridge'), 'kitchen');
  wallet = putDecor(wallet, 'desk', 5, 5, 1); // đang ở phòng ngủ thì chuyển sang
  assert.equal(roomWith(wallet, 'desk'), 'kitchen');
  assert.deepEqual(roomOf(wallet, 'bedroom').put.map((p) => p.id), ['bed']);
  const back = goRoom(wallet, 'bedroom');
  assert.deepEqual([roomNow(back), roomOf(back).put.length, roomOf(back, 'kitchen').put.length], ['bedroom', 1, 2]);
  assert.equal(roomWith(putAway(back, 'desk'), 'desk'), undefined, 'cất được món ở phòng khác');
  assert.deepEqual(backup(wallet), []);
  assert.deepEqual(roomOf(openWallet(JSON.parse(JSON.stringify(wallet)))), roomOf(wallet));
  for (const room of ROOMS) { assert.ok(decorOf(room.paper) && decorOf(room.ground) && room.en && room.ipa && room.short); if (room.id !== 'bedroom') assert.ok(room.price > 0 && room.coin); }
});

test('nhiều phòng: bản sao lưu hỏng thì báo, ví cũ giữ nguyên phòng', () => {
  const old = { ...newWallet(), room: { own: ['sofa'], put: [{ id: 'sofa', x: 2, y: 5 }], paper: 'paper-cream' } };
  assert.deepEqual([roomNow(old), roomOf(old).put, roomOf(old).ground], ['bedroom', old.room.put, 'ground-wood']);
  const bad = ['Ví thưởng không hợp lệ'];
  assert.deepEqual(backup({ ...old, room: { more: { lạ: {} } } }), bad);
  assert.deepEqual(backup({ ...old, room: { more: { kitchen: { put: [{ id: 'lạ', x: 0, y: 0 }] } } } }), bad);
  assert.deepEqual(backup({ ...old, room: { put: [{ id: 'bed', x: 0, y: 3, r: 5 }] } }), bad);
  assert.deepEqual(backup({ ...old, room: { at: 3 } }), bad);
});

test('cảnh ngoài trời: vẽ được ở mọi giờ, không tràn khỏi tường và khung, có chuyển động', () => {
  const airs = ['day', 'dusk', 'night'].flatMap((phase) => [true, false].map((rain) => ({ phase, rain, hour: { day: 12, dusk: 18, night: 2 }[phase] })));
  for (const [id, paint] of [...Object.entries(VIEWS), ...Object.entries(SIGHTS)]) {
    const [w, h] = id in VIEWS ? [160, 48] : [34, 32];
    for (const air of airs) {
      const frame = (t) => { const out = []; const R = (x, y, a, b, c) => { assert.ok([x, y, a, b].every(Number.isFinite) && typeof c === 'string' && !/NaN|undefined/.test(c), `${id} ${c}`); assert.ok(x >= -1 && y >= -1 && x + a <= w + 3 && y + b <= h + 1, `${id}: ${[x, y, a, b]}`); out.push([x, y, a, b, c].join()); }; if (id in VIEWS) paint(R, w, h, t, air); else paint(R, 0, 0, t, air); return out.join('|'); };
      assert.notEqual(frame(1000), frame(1001.5), `${id} đứng yên`);
    }
  }
  for (const id of Object.keys(VIEWS)) assert.ok(PAINTS.some((p) => p.id === id));
  assert.ok(firstSpot([], 'window'));
});

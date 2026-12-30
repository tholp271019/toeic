// Lịch âm, sự kiện ngày lễ và hiệu ứng của bộ huyền thoại.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FEST } from '../js/config.js';
import { AIRS, drawAir, halo, makeWake, swarm } from '../js/effects.js';
import { FESTIVALS, addMonths, comingFests, festOf, festSets, festsIn, festsOn, itemsOf, monthDays, payFests, progressOf, stepsOf } from '../js/festivals.js';
import { addDays, newDay, newWallet, openWallet } from '../js/game.js';
import { FESTIVE, GEAR, PERFECT_SET, SETS, SLOTS, avatarOf, fxOf, giveGear, ownsGear } from '../js/gear.js';
import { fromLunar, toLunar } from '../js/lunar.js';
import { validateBackup } from '../js/validate.js';

const backup = (wallet) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [JSON.parse(JSON.stringify(wallet))] });
const log = (...rows) => new Map(rows.map(([day, more]) => [day, { ...newDay(day), ...more }]));

test('lịch âm khớp lịch Việt Nam, kể cả năm Tết khác Trung Quốc và năm nhuận', () => {
  const tet = { 1968: '01-29', 1985: '01-21', 2007: '02-17', 2020: '01-25', 2023: '01-22', 2024: '02-10', 2025: '01-29', 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-02' };
  for (const [year, day] of Object.entries(tet)) assert.equal(fromLunar(Number(year), 1, 1), `${year}-${day}`);
  assert.deepEqual([2024, 2025, 2026, 2027].map((year) => fromLunar(year, 3, 10)), ['2024-04-18', '2025-04-07', '2026-04-26', '2027-04-16']);
  assert.deepEqual([2023, 2024, 2025, 2026, 2027].map((year) => fromLunar(year, 8, 15)), ['2023-09-29', '2024-09-17', '2025-10-06', '2026-09-25', '2027-09-15']);
});

test('đổi dương sang âm khớp với chiều ngược lại, kể cả tháng nhuận', () => {
  let before = toLunar('2022-12-31');
  for (let key = '2023-01-01'; key < '2030-01-01'; key = addDays(key, 1)) {
    const now = toLunar(key);
    assert.ok(now.day === before.day + 1 || (now.day === 1 && [29, 30].includes(before.day)), key);
    if (!now.leap) assert.equal(fromLunar(now.year, now.month, now.day), key);
    before = now;
  }
  assert.deepEqual(toLunar('2027-02-06'), { year: 2027, month: 1, day: 1, leap: false });
  assert.deepEqual(toLunar('2027-02-05').month, 12);
  assert.deepEqual([toLunar('2023-03-22'), toLunar('2025-07-25')], [{ year: 2023, month: 2, day: 1, leap: true }, { year: 2025, month: 6, day: 1, leap: true }]);
});

test('lịch tháng: đủ ngày, đúng thứ, sự kiện vắt qua hai năm hiện ở cả hai tháng', () => {
  assert.deepEqual([addMonths('2026-12', 1), addMonths('2027-01', -1), addMonths('2026-12', 12)], ['2027-01', '2026-12', '2027-12']);
  const [dec, feb] = [monthDays('2026-12'), monthDays('2028-02')];
  assert.deepEqual([dec.blanks, dec.days.length, dec.range], [1, 31, ['2026-12-01', '2026-12-31']]);
  assert.deepEqual([feb.blanks, feb.days.length], [1, 29]);
  const ids = (month) => festsIn(...monthDays(month).range).map((fest) => fest.key);
  assert.deepEqual(['2026-12', '2027-01', '2027-02', '2027-07'].map(ids), [['noel:2026', 'newyear:2027'], ['newyear:2027'], ['tet:2027', 'valentine:2027', 'lantern:2027'], []]);
  // Lịch và luật mở sự kiện phải nói cùng một điều.
  for (let key = '2026-12-01'; key < '2030-01-01'; key = addDays(key, 1)) assert.deepEqual(festsIn(key, key).map((fest) => fest.key), festsOn(key).map((fest) => fest.key), key);
});

test('mỗi ngày lễ có đủ quà, câu chúc, thứ bay trong không khí và bốn mốc', () => {
  assert.equal(new Set(FESTIVALS.map((fest) => fest.id)).size, FESTIVALS.length);
  for (const fest of FESTIVALS) {
    assert.ok(fest.title && fest.about && fest.wish.length === 2 && /^\/.+\/$/.test(fest.ipa) && AIRS.includes(fest.air) && /^#[0-9a-f]{6}$/.test(fest.tone), fest.id);
    assert.ok([3, 4].includes(itemsOf(fest).length) && stepsOf(fest).length === 4, fest.id);
    const days = stepsOf(fest).find((step) => step.key === 'days').target;
    assert.ok(days <= fest.before + fest.after, `${fest.id}: lỡ một ngày vẫn kịp`);
  }
  for (const thing of FESTIVE) assert.ok(SLOTS[thing.slot] && FESTIVALS.some((fest) => fest.id === thing.fest) && !thing.tier && !thing.price, thing.id);
});

test('sự kiện mở đúng ngày, qua cả đêm giao thừa', () => {
  const ids = (day) => festsOn(day).map((fest) => fest.key);
  assert.deepEqual(['2026-12-27', '2026-12-28', '2026-12-31', '2027-01-03', '2027-01-04'].map(ids), [[], ['newyear:2027'], ['newyear:2027'], ['newyear:2027'], []]);
  assert.deepEqual(['2027-01-31', '2027-02-01', '2027-02-11', '2027-02-12'].map(ids), [[], ['tet:2027'], ['tet:2027'], []]);
  assert.deepEqual(['2026-12-20', '2026-12-26'].map(ids), [['noel:2026'], ['noel:2026']]);
  assert.deepEqual(ids('2029-02-14').sort(), ['tet:2029', 'valentine:2029']); // hai dịp trùng nhau thì mở cả hai
  for (const day of ['2026-12-27', '2027-02-10', '2027-09-15']) {
    const list = comingFests(day);
    assert.deepEqual(list.map((fest) => fest.id).sort(), FESTIVALS.map((fest) => fest.id).sort());
    assert.ok(list.every((fest, i) => fest.end >= day && fest.start <= fest.main && fest.main <= fest.end && (!i || list[i - 1].start <= fest.start)));
  }
});

test('quà: mỗi ngày một rương, đạt mốc nào nhận món đó, đủ mốc thì được rương lớn, không trao hai lần', () => {
  const day = '2027-06-01';
  const [fest] = festsOn(day);
  assert.equal(fest.id, 'children');
  const items = itemsOf(fest);
  assert.equal(payFests(newWallet(), log([day, { moves: 5 }]), day).fests['children:2027'], undefined);
  let wallet = payFests(newWallet(), log([day, { moves: 16, done: true }]), day);
  assert.deepEqual([wallet.gear, wallet.chests.map((box) => [box.id, box.tickets])], [[items[0].id], [['fest-day-children:2027-06-01', FEST.day.tickets]]]);
  assert.equal(payFests(wallet, log([day, { moves: 16, done: true }]), day), wallet, 'không có gì mới thì ví giữ nguyên');
  assert.deepEqual(backup(wallet), []);
  const full = log(['2027-05-30', { moves: 500, done: true }], [day, { moves: 40, quiz: 15, done: true }], ['2027-06-02', { moves: 41, done: true }]);
  const now = progressOf(festOf('children', '2027-06-02'), wallet, full, '2027-06-02');
  assert.deepEqual([now.steps.map((step) => step.have), now.left, now.today, now.done], [[15, 15, 2, 80], 1, false, false]); // lượt học trước sự kiện không tính
  wallet = payFests(wallet, full, '2027-06-02');
  assert.ok(items.every((thing) => ownsGear(wallet, thing)));
  assert.deepEqual(wallet.chests.at(-1), { ...wallet.chests.at(-1), id: 'fest:children:2027', tickets: FEST.chest.tickets });
  assert.equal(payFests(wallet, full, '2027-06-02'), wallet);
  assert.equal(new Set(wallet.chests.map((box) => box.id)).size, wallet.chests.length);
  // Năm sau: món đã có thì đổi thành vàng.
  const later = payFests(wallet, log(['2028-06-01', { moves: 15 }]), '2028-06-01');
  assert.deepEqual([later.gear.length, later.gold - wallet.gold], [wallet.gear.length, FEST.again]);
});

test('ví cũ chưa có mục sự kiện vẫn mở được; mục hỏng thì bản sao lưu báo lỗi', () => {
  const { fests, fx, ...old } = newWallet();
  assert.deepEqual([openWallet(old).fests, openWallet(old).fx], [{}, {}]);
  assert.deepEqual(backup(old), []);
  assert.ok(backup({ ...newWallet(), fests: { x: { steps: 'a', days: [] } } }).length && backup({ ...newWallet(), fx: 3 }).length);
});

test('hiệu ứng chỉ có khi đủ bộ huyền thoại, chọn được bộ và tắt được từng phần', () => {
  assert.deepEqual(fxOf(newWallet()), { set: null, full: [], glow: false, steps: false, trail: false, move: true });
  const give = (wallet, id) => ({ ...GEAR.filter((thing) => thing.set === id).reduce(giveGear, wallet), sets: [...wallet.sets, id] });
  const one = give(newWallet(), 'ocean');
  assert.equal(fxOf(one).set, 'ocean');
  assert.equal(avatarOf(one).fx, 'ocean');
  const two = give(one, 'galaxy');
  assert.deepEqual([fxOf(two).set, fxOf({ ...two, fx: { set: 'ocean' } }).set, fxOf({ ...two, fx: { set: 'dragon' } }).set, fxOf({ ...two, fx: { set: '' } }).set], ['galaxy', 'ocean', null, null]);
  const off = { ...two, fx: { glow: false, trail: false } };
  assert.deepEqual([fxOf(off).steps, fxOf(off).trail, avatarOf(off).fx], [true, false, undefined]);
  assert.deepEqual(backup(off), []);
});

test('mọi hiệu ứng vẽ được ở mọi lúc, với số hợp lệ', () => {
  let count = 0;
  const R = (x, y, w, h, color) => { count++; assert.ok([x, y, w, h].every(Number.isFinite) && w > 0 && h > 0 && /^(#[0-9a-f]{6}([0-9a-f]{2})?|rgba\(.+\))$/i.test(color), `${[x, y, w, h, color]}`); };
  for (const { id } of [...SETS.filter((set) => set.legend), PERFECT_SET]) {
    const wake = makeWake({ set: id, glow: true, steps: true, trail: true });
    wake.under(R, 0); wake.over(R, 0); // chưa đứng ở đâu cả thì cũng không hỏng
    for (let t = 0; t < 12; t += 0.13) {
      swarm(R, id, t, 40, 44, { n: 9, edge: true }); halo(R, id, t, 16, 16);
      wake.stand(t * 20, 50, t);
      if (Math.floor(t * 4) % 2) wake.step(t * 20, 50, ['up', 'down', 'left', 'right'][Math.floor(t) % 4], t);
      wake.under(R, t); wake.over(R, t);
    }
  }
  for (const kind of AIRS) for (let t = 0; t < 9; t += 0.31) drawAir(R, kind, t, { x: -20, y: 300 }, 190, 340);
  assert.ok(count > 10000);
});

test('sưu tập: đủ quà của 13 ngày lễ, ngày lễ gần nhất đứng đầu, đếm đúng món đã có', () => {
  const wallet = itemsOf({ id: 'noel' }).reduce(giveGear, newWallet());
  const sets = festSets(wallet, '2026-12-30');
  assert.equal(sets.length, FESTIVALS.length);
  assert.equal(new Set(sets.flatMap((set) => set.items)).size, FESTIVE.length);
  assert.deepEqual([sets[0].id, sets[0].have, sets[0].full], ['newyear', 0, false]);
  const noel = sets.find((set) => set.id === 'noel');
  assert.deepEqual([noel.have, noel.full, noel.fest.main], [4, true, '2027-12-25']);
});

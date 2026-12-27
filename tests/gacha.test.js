// Quay thưởng: tỉ lệ, lần quay chắc chắn có món hiếm, không trùng món, đủ bộ, và vé trong rương.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS, CHAIN_CHEST, DAY_CHEST, FIRST_TICKETS, ODDS, PITY, SPARE } from '../js/config.js';
import { bestTier, pityLeft, pull } from '../js/gacha.js';
import { chest, newWallet, openChest, openWallet } from '../js/game.js';
import { GEAR, SETS, SLOTS, TIERS, avatarOf, dress, gearOf, giveGear, ownsGear, setsOf } from '../js/gear.js';
import { DECOR, decorOf } from '../js/town-room.js';
import { validateBackup } from '../js/validate.js';
import { KIT } from '../js/wares.js';

/** Số ngẫu nhiên lặp lại được, để bài kiểm tra lần nào cũng cho cùng kết quả. */
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
const rich = (tickets, more = {}) => ({ ...newWallet(), tickets, ...more });
const RARE = ['rare', 'epic'];

test('danh sách món quay được: bảy bộ, mỗi bộ sáu món, món nào cũng có từ tiếng Anh và phiên âm', () => {
  assert.equal(new Set(GEAR.map((g) => g.id)).size, GEAR.length);
  for (const set of SETS) {
    const items = GEAR.filter((g) => g.set === set.id);
    assert.deepEqual(['common', 'rare', 'epic'].map((tier) => items.filter((g) => g.tier === tier).length), [3, 2, 1], set.id);
  }
  for (const g of GEAR) {
    assert.ok(g.en && /^\/.+\/$/.test(g.ipa) && g.title && TIERS[g.tier], g.id);
    assert.ok(g.slot === 'decor' ? decorOf(g.id) : SLOTS[g.slot], g.id);
  }
  assert.equal(new Set(DECOR.map((d) => d.id)).size, DECOR.length);
});

test('quay: trừ đúng số vé, thiếu vé thì không quay', () => {
  assert.equal(pull(rich(0), 1), null);
  assert.equal(pull(rich(9), 10), null);
  assert.equal(pull(rich(5), 0), null);
  const { wallet, got } = pull(rich(12), 10, seeded(1));
  assert.deepEqual([wallet.tickets, got.length], [2, 10]);
});

test('tỉ lệ thật khớp với tỉ lệ hiện trên màn hình', () => {
  assert.equal(Object.values(ODDS).reduce((a, b) => a + b, 0), 100);
  const random = seeded(7);
  const count = { common: 0, helper: 0, rare: 0, epic: 0 };
  const n = 40_000;
  for (let i = 0; i < n; i++) count[pull(rich(1), 1, random).got[0].tier] += 1; // ví mới nên lần nào cũng theo tỉ lệ gốc
  for (const [tier, percent] of Object.entries(ODDS)) assert.ok(Math.abs((count[tier] / n) * 100 - percent) < 1, `${tier}: ${count[tier] / n}`);
});

test('cứ mười lần quay liền nhau thì có ít nhất một món hiếm trở lên, kể cả khi quay lẻ', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const random = seeded(seed);
    let wallet = rich(80);
    let dry = 0;
    for (let i = 0; i < 80; i++) {
      assert.equal(pityLeft(wallet), PITY - dry);
      const made = pull(wallet, 1, random);
      dry = RARE.includes(made.got[0].tier) ? 0 : dry + 1;
      assert.ok(dry < PITY, `seed ${seed}`);
      wallet = made.wallet;
    }
  }
  const unlucky = pull(rich(10), 10, () => 0.01); // xui nhất: luôn rơi vào bậc đầu tiên
  assert.deepEqual(unlucky.got.map((g) => g.tier), [...Array(9).fill('common'), 'rare']);
});

test('không bao giờ trùng món, hết món thì nhận vàng hoặc kim cương, đủ cả thì đủ mọi bộ', () => {
  const random = seeded(3);
  let wallet = rich(1000);
  const seen = [];
  const full = [];
  let spare = 0;
  while (wallet.tickets >= 10) {
    const made = pull(wallet, 10, random);
    for (const got of made.got) {
      if (got.item) seen.push(got.item.id);
      else if (!got.kit) { spare++; assert.deepEqual({ ...SPARE[got.tier], tier: got.tier }, got); }
    }
    full.push(...made.full.map((set) => set.id));
    wallet = made.wallet;
  }
  assert.equal(new Set(seen).size, seen.length);
  assert.equal(seen.length, GEAR.length);
  assert.ok(spare > 0 && GEAR.every((g) => ownsGear(wallet, g)) && setsOf(wallet).every((set) => set.full));
  assert.deepEqual([...full].sort(), SETS.map((set) => set.id).sort()); // mỗi bộ chỉ được thưởng một lần
  assert.deepEqual(wallet.chests.map((box) => box.id).sort(), SETS.map((set) => `set:${set.id}`).sort());
  for (const kit of KIT) assert.ok(wallet.kit[kit.id] <= kit.max);
});

test('món mới: mặc luôn khi chỗ đó còn trống, đồ trang trí thì vào phòng riêng', () => {
  let wallet = giveGear(rich(0), gearOf('office-glasses'));
  assert.equal(avatarOf(wallet).acc, 'office-glasses');
  wallet = giveGear(wallet, gearOf('food-bow'));
  assert.equal(avatarOf(wallet).acc, 'office-glasses');
  wallet = dress(wallet, 'acc', 'food-bow');
  assert.equal(avatarOf(wallet).acc, 'food-bow');
  assert.equal(avatarOf(dress(wallet, 'acc', null)).acc, undefined);
  wallet = giveGear(wallet, gearOf('food-oven'));
  assert.ok(ownsGear(wallet, gearOf('food-oven')) && !wallet.gear.includes('food-oven'));
});

test('nhân vật: giá trị lạ hoặc món chưa có thì bỏ qua', () => {
  const plain = avatarOf(newWallet());
  assert.deepEqual(avatarOf({ ...newWallet(), avatar: { skin: 99, hair: 'constructor', tint: -1, shirt: 'x', hat: 'food-hat', acc: 'food-hat', mate: 'khong-co' } }), plain);
  assert.equal(avatarOf({ ...newWallet(), gear: ['food-hat'], avatar: { hat: 'food-hat', acc: 'food-hat' } }).acc, undefined);
});

test('bậc cao nhất trong một lượt quay', () => {
  assert.equal(bestTier([{ tier: 'helper' }, { tier: 'common' }]), 'common');
  assert.equal(bestTier([{ tier: 'rare' }, { tier: 'epic' }, { tier: 'common' }]), 'epic');
});

test('vé: nằm trong rương của nhiệm vụ ngày, boss và chuỗi tuần; người dùng cũ được tặng để quay thử', () => {
  for (const prize of [DAY_CHEST, CHAIN_CHEST, BOSS, BOSS.hard, BOSS.week]) assert.ok(prize.tickets >= 1);
  const wallet = { ...newWallet(), tickets: 1, chests: [chest('day', '2026-12-26', 'Xong ba nhiệm vụ', DAY_CHEST)] };
  const { got, wallet: after } = openChest(wallet, wallet.chests[0].id);
  assert.deepEqual([got.tickets, after.tickets], [DAY_CHEST.tickets, 1 + DAY_CHEST.tickets]);
  const { tickets, pity, gear, avatar, sets, ...old } = newWallet();
  assert.deepEqual([openWallet(old).tickets, openWallet({ ...old, tickets: 0 }).tickets], [FIRST_TICKETS, 0]);
});

test('bản sao lưu: nhận ví có đồ quay được và ví cũ, chặn số liệu hỏng', () => {
  const base = { app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [] };
  const errors = (wallet) => validateBackup({ ...base, wallet: [wallet] }).length;
  const { wallet } = pull(rich(30), 20, seeded(5));
  assert.equal(errors(JSON.parse(JSON.stringify(wallet))), 0);
  const { tickets, pity, gear, avatar, sets, ...old } = newWallet();
  assert.equal(errors(old), 0);
  for (const bad of [{ tickets: -1 }, { tickets: 'x' }, { pity: 1.5 }, { gear: 'x' }, { gear: [1] }, { sets: {} }, { avatar: [] }, { avatar: 'x' }, { chests: [{ id: 'a', title: 'b', gems: [1, 2], tickets: -3 }] }]) {
    assert.equal(errors({ ...wallet, ...bad }), 1, JSON.stringify(bad));
  }
});

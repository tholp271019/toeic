// Quay thưởng: tỉ lệ, lần quay chắc chắn có món hiếm, không trùng món, đủ bộ, và vé trong rương.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS, CHAIN_CHEST, CHAPTER_CHEST, DAY_CHEST, EPIC_CHEST, EPIC_PITY, EVENT_CHEST, EXAM, FEST, FIRST_TICKETS, LEGEND_CHEST, LEGEND_PITY, LESSON_BOSS, LEVEL_CHEST, ODDS, PITY, SET_CHEST, SKILL_CHEST, SPARE, SUNDAY_CHEST, WEEK_CHEST } from '../js/config.js';
import { BOOSTED, bestTier, epicLeft, legendLeft, oddsOn, pityLeft, pull, setChest, tierOf } from '../js/gacha.js';
import { chest, newWallet, openChest, openWallet } from '../js/game.js';
import { GEAR, LOOKS, PLACES, SETS, SLOTS, TIERS, avatarOf, dress, gearOf, giveGear, ownsGear, setsOf, isMove } from '../js/gear.js';
import { DECOR, decorOf } from '../js/town-room.js';
import { validateBackup } from '../js/validate.js';
import { KIT } from '../js/wares.js';

/** Số ngẫu nhiên lặp lại được, để bài kiểm tra lần nào cũng cho cùng kết quả. */
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
const rich = (tickets, more = {}) => ({ ...newWallet(), tickets, ...more });
const RARE = ['rare', 'epic', 'legend'];

test('danh sách món quay được: mười bảy bộ thường sáu món, bảy bộ phong cách, mười bộ sử thi và năm bộ huyền thoại năm món, năm bộ kỹ năng sáu món, món nào cũng có từ tiếng Anh và phiên âm', () => {
  assert.equal(new Set(GEAR.map((g) => g.id)).size, GEAR.length);
  for (const set of SETS) {
    const items = GEAR.filter((g) => g.set === set.id);
    // Bộ phong cách: mỗi bộ một loại, từ món thường trở lên, không có món huyền thoại.
    if (set.style) { assert.ok(new Set(items.map((g) => g.slot)).size === 1 && items.length >= 4 && items.some((g) => g.tier === 'common') && items.every((g) => g.tier !== 'legend'), set.id); continue; }
    // Bộ kỹ năng: đủ cả bốn bậc, món nào cũng vừa quay được vừa bán.
    if (set.skill) assert.ok(items.every((g) => isMove(g) && g.price > 0 && ['gold', 'gem'].includes(g.coin)), set.id); else assert.ok(items.every((g) => !g.price), set.id);
    assert.deepEqual(['common', 'rare', 'epic', 'legend'].map((tier) => items.filter((g) => g.tier === tier).length), set.skill ? [2, 2, 1, set.id === 'cosmos' ? 2 : 1] : set.legend ? [0, 0, 0, 5] : set.epic ? [0, 0, 5, 0] : [3, 2, 1, 0], set.id);
    // Bộ sử thi mặc được cả bộ cùng lúc: năm món ở năm chỗ khác nhau.
    if (set.epic) assert.equal(new Set(items.map((g) => SLOTS[g.slot] && g.slot)).size, 5, set.id);
    // Bộ huyền thoại nào cũng đủ phụ kiện, đồ trang trí, khung thẻ, nền thẻ và giống cây.
    if (set.legend) assert.deepEqual(items.map((g) => (SLOTS[g.slot] ? 'worn' : g.slot)), ['worn', 'decor', 'card', 'paper', 'seed'], set.id);
  }
  assert.deepEqual([SETS.length, SETS.filter((set) => set.epic).length, SETS.filter((set) => set.legend).length, SETS.filter((set) => set.style).length, SETS.filter((set) => set.skill).length], [44, 10, 5, 7, 5]);
  assert.equal(new Set(GEAR.map((g) => g.en)).size, GEAR.length); // không dạy lại một từ hai lần
  for (const g of GEAR) {
    assert.ok(g.en && /^\/.+\/$/.test(g.ipa) && g.title && TIERS[g.tier], g.id);
    assert.ok(g.slot === 'decor' ? decorOf(g.id) : SLOTS[g.slot] ?? LOOKS[g.slot] ?? PLACES[g.slot], g.id);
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
  const count = { common: 0, helper: 0, rare: 0, epic: 0, legend: 0 };
  const n = 40_000;
  for (let i = 0; i < n; i++) count[tierOf(rich(1), ODDS, random)] += 1; // ví mới nên lần nào cũng theo tỉ lệ gốc
  for (const [tier, percent] of Object.entries(ODDS)) assert.ok(Math.abs((count[tier] / n) * 100 - percent) < (tier === 'legend' ? 0.2 : 1), `${tier}: ${count[tier] / n}`);
});

test('huyền thoại: đúng 1% ở mọi lần quay, kể cả lần chắc chắn có món hiếm', () => {
  assert.equal(ODDS.legend, 1);
  const random = seeded(11);
  let hits = 0;
  const n = 60_000;
  for (let i = 0; i < n; i++) if (tierOf(rich(1, { pity: PITY - 1 }), ODDS, random) === 'legend') hits++;
  assert.ok(Math.abs((hits / n) * 100 - 1) < 0.2, String(hits / n));
});

test('sự kiện: sử thi gấp đôi, huyền thoại gấp năm, tổng vẫn 100, hết sự kiện thì về như cũ', () => {
  assert.deepEqual(BOOSTED, { common: 44, helper: 17, rare: 22, epic: 12, legend: 5 });
  assert.equal(oddsOn('2026-12-30'), BOOSTED); // Tết Dương lịch
  assert.equal(oddsOn('2027-01-04'), ODDS);
  const random = seeded(9);
  const count = { common: 0, helper: 0, rare: 0, epic: 0, legend: 0 };
  const n = 40_000;
  for (let i = 0; i < n; i++) count[tierOf(rich(1), BOOSTED, random)] += 1;
  for (const [tier, percent] of Object.entries(BOOSTED)) assert.ok(Math.abs((count[tier] / n) * 100 - percent) < 1, `${tier}: ${count[tier] / n}`);
});

test('sử thi: cứ 30 lần thì có một món, chỉ dời lại một lần khi đúng lúc đó ra huyền thoại', () => {
  assert.equal(EPIC_PITY, 30);
  for (const odds of [ODDS, BOOSTED]) for (let seed = 1; seed <= 12; seed++) {
    const random = seeded(seed);
    let wallet = rich(200);
    let dry = 0;
    for (let i = 0; i < 200; i++) {
      assert.equal(epicLeft(wallet), Math.max(1, 30 - dry));
      const before = dry;
      const made = pull(wallet, 1, random, odds);
      const { tier } = made.got[0];
      if (before >= 29) assert.ok(['epic', 'legend'].includes(tier), tier);
      dry = tier === 'epic' ? 0 : dry + 1;
      assert.ok(dry < 33, `seed ${seed}: ${dry}`);
      wallet = made.wallet;
    }
  }
  const lucky = pull(rich(2, { dry: 29 }), 1, () => 0.999); // đúng lần chắc chắn có sử thi mà trúng huyền thoại
  assert.deepEqual([lucky.got[0].tier, epicLeft(lucky.wallet), pull(lucky.wallet, 1, () => 0.01).got[0].tier], ['legend', 1, 'epic']);
  let wallet = rich(30); // xui nhất: luôn rơi vào bậc đầu tiên
  const tiers = [];
  for (let i = 0; i < 3; i++) { const made = pull(wallet, 10, () => 0.01); wallet = made.wallet; tiers.push(...made.got.map((g) => g.tier)); }
  assert.deepEqual([tiers.indexOf('epic'), wallet.dry], [29, 0]);
});

test('huyền thoại: quay 100 lần thì chắc chắn có ít nhất một món, kể cả khi quay lẻ', () => {
  assert.equal(LEGEND_PITY, 100);
  for (let seed = 1; seed <= 40; seed++) {
    const random = seeded(seed);
    let wallet = rich(300);
    let dry = 0;
    for (let i = 0; i < 300; i++) {
      assert.equal(legendLeft(wallet), 100 - dry);
      const made = pull(wallet, 1, random);
      dry = made.got[0].tier === 'legend' ? 0 : dry + 1;
      assert.ok(dry < 100, `seed ${seed}`);
      wallet = made.wallet;
    }
  }
  let wallet = rich(100); // xui nhất: luôn rơi vào bậc đầu tiên
  const tiers = [];
  for (let i = 0; i < 10; i++) { const made = pull(wallet, 10, () => 0.01); wallet = made.wallet; tiers.push(...made.got.map((g) => g.tier)); }
  assert.deepEqual([tiers.indexOf('legend'), tiers.filter((tier) => tier === 'legend').length, wallet.luck], [99, 1, 0]);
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
  let wallet = rich(6000);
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
  assert.deepEqual([EPIC_CHEST, LEGEND_CHEST].map(({ tickets }) => wallet.chests.filter((box) => box.tickets === tickets).length), [10, 5]); assert.equal(wallet.chests.filter((box) => !box.tickets).length, 5); // bộ hiếm hơn được rương lớn hơn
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
  assert.equal(bestTier([{ tier: 'legend' }, { tier: 'epic' }]), 'legend');
});

test('vé: rương nào cũng có vé; người dùng cũ được tặng để quay thử', () => {
  for (const prize of [DAY_CHEST, WEEK_CHEST, SUNDAY_CHEST, CHAIN_CHEST, EXAM, LEVEL_CHEST, BOSS, BOSS.hard, BOSS.week, LESSON_BOSS, CHAPTER_CHEST, EVENT_CHEST, SET_CHEST, EPIC_CHEST, LEGEND_CHEST, FEST.day, FEST.chest]) assert.ok(prize.tickets >= 1); // rương nào cũng có vé
  const wallet = { ...newWallet(), tickets: 1, chests: [chest('day', '2026-12-26', 'Xong ba nhiệm vụ', DAY_CHEST)] };
  const { got, wallet: after } = openChest(wallet, wallet.chests[0].id);
  assert.deepEqual([got.tickets, after.tickets], [DAY_CHEST.tickets, 1 + DAY_CHEST.tickets]);
  const { tickets, pity, gear, avatar, sets, ...old } = newWallet();
  assert.equal(setChest({ skill: true }), SKILL_CHEST);
  assert.ok(!SKILL_CHEST.tickets); // kỹ năng mua được, nên bộ kỹ năng không cho vé
  const { luck, dry, ...before } = newWallet();
  assert.deepEqual([openWallet(before).luck, openWallet(before).dry], [0, 0]); // ví của bản trước chưa có bộ đếm
  assert.deepEqual([openWallet(old).tickets, openWallet({ ...old, tickets: 0 }).tickets], [FIRST_TICKETS, 0]);
});

test('bản sao lưu: nhận ví có đồ quay được và ví cũ, chặn số liệu hỏng', () => {
  const base = { app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [] };
  const errors = (wallet) => validateBackup({ ...base, wallet: [wallet] }).length;
  const { wallet } = pull(rich(30), 20, seeded(5));
  assert.equal(errors(JSON.parse(JSON.stringify(wallet))), 0);
  const { tickets, pity, gear, avatar, sets, ...old } = newWallet();
  assert.equal(errors(old), 0);
  for (const bad of [{ tickets: -1 }, { tickets: 'x' }, { pity: 1.5 }, { luck: -1 }, { dry: 'x' }, { luck: 'x' }, { gear: 'x' }, { gear: [1] }, { sets: {} }, { avatar: [] }, { avatar: 'x' }, { chests: [{ id: 'a', title: 'b', gems: [1, 2], tickets: -3 }] }]) {
    assert.equal(errors({ ...wallet, ...bad }), 1, JSON.stringify(bad));
  }
});

// Tiệm phụ kiện, món tặng kèm huy hiệu, đồ trang trí và ưu đãi mỗi ngày.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { dealsOf, isDeal, priceToday } from '../js/deals.js';
import { MEDALS } from '../js/feats.js';
import { pull } from '../js/gacha.js';
import { addDays, buy, newWallet, openWallet } from '../js/game.js';
import { SKILLS } from '../js/skill-fx.js';
import { ALL_GEAR, FESTIVE, GEAR, HONORS, LOOKS, PERFECT, SLOTS, WARDROBE, avatarOf, dress, fxOf, fxSets, gearOf, giveGear, givePerfect, honorOf, ownsGear, perfectOf, setsOf, wearsOf, isMove } from '../js/gear.js';
import { isSale } from '../js/town-life.js';
import { DECOR, PAINTS, ROOM, SALE, decorOf, ownsDecor, roomOf, usePaint, wordOf } from '../js/town-room.js';
import { validateBackup } from '../js/validate.js';
import * as wares from '../js/wares.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const backup = (wallet) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [JSON.parse(JSON.stringify(wallet))] });
const DAY = '2026-12-27';

test('món nào cũng có tên riêng, một từ tiếng Anh có phiên âm, và nằm đúng chỗ', () => {
  assert.equal(new Set(ALL_GEAR.map((thing) => thing.id)).size, ALL_GEAR.length);
  for (const thing of [...WARDROBE, ...HONORS, ...FESTIVE]) assert.ok(SLOTS[thing.slot] && thing.title && thing.en && /^\/.+\/$/.test(thing.ipa), thing.id);
  for (const thing of WARDROBE) assert.ok(thing.price > 0 && ['gold', 'gem'].includes(thing.coin) && !thing.tier && !thing.medal, thing.id);
  for (const thing of [...DECOR, ...PAINTS]) {
    const { en, ipa } = wordOf(thing.id);
    assert.ok(en && /^\/.+\/$/.test(ipa), thing.id);
    if (thing.w) assert.ok(thing.w <= ROOM.w && thing.h <= (thing.on === 'wall' ? ROOM.wall : ROOM.h - ROOM.wall), thing.id);
  }
  for (const thing of [...GEAR, ...PERFECT].filter((x) => x.slot === 'decor')) assert.deepEqual(wordOf(thing.id), { en: thing.en, ipa: thing.ipa });
});

test('món nào cũng có hình', () => {
  const [avatar, room, icons, pixels, css] = [['avatar', 'festive', 'everyday', 'epic', 'style'].map((name) => read(`js/${name}-draw.js`)).join(''), read('js/town-room-draw.js') + read('js/outdoors.js'), read('js/ui.js'), read('js/pixels.js'), read('css/style.css')];
  for (const { id, slot } of ALL_GEAR) if (slot === 'say') assert.ok(css.includes(`[data-say="${id}"]`), id); else if (isMove({ slot })) assert.ok(SKILLS[id], id); else if (SLOTS[slot] ?? LOOKS[slot]) assert.ok([": {", ': (', ": '#", ': rows('].some((start) => avatar.includes(` '${id}'${start}`)), id);
  for (const { id } of [...DECOR, ...PAINTS]) if (!id.startsWith('photo-')) assert.ok(new RegExp(`^  '?${id}'?(\\(R|: \\(R|: SIGHTS)`, 'm').test(room), id);
  for (const { id } of wares.BADGES) for (const file of [icons, pixels]) assert.match(file, new RegExp(`^  ${id}: '`, 'm'));
  for (const { id } of wares.FRAMES.slice(1)) assert.ok(css.includes(`[data-frame="${id}"]`), id);
  for (const { id } of wares.PATTERNS.slice(1)) assert.ok(css.includes(`[data-pattern="${id}"]`), id);
  for (const { id } of wares.SEEDS) assert.match(read('js/trees.js'), new RegExp(`^  '?${id}'?: \\{ leaf`, 'm'));
});

test('đồ mua một lần trong Cửa hàng không trùng tên nhau, vì cùng ghi vào một danh sách', () => {
  const ids = [wares.SPRINT, wares.CROSS, wares.PARTY, ...wares.SEEDS, ...wares.FRAMES, ...wares.FONTS, ...wares.PATTERNS, ...wares.BADGES].filter((x) => x.price || x.tier).map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('khung thẻ, nền thẻ và giống cây huyền thoại hoặc của mốc 990: có trong Cửa hàng nhưng không bán, nhận được thì mở ra', () => {
  const shelves = { card: wares.FRAMES, paper: wares.PATTERNS, seed: wares.SEEDS };
  for (const [slot, list] of Object.entries(shelves)) {
    const things = [...GEAR, ...PERFECT].filter((thing) => thing.slot === slot);
    assert.deepEqual(things.map((thing) => thing.id), list.filter((x) => x.tier).map((x) => x.id));
    for (const thing of things) {
      const ware = list.find((x) => x.id === thing.id);
      assert.ok(!ware.price && ware.tier === thing.tier && ware.detail, thing.id);
      assert.equal(thing.title, slot === 'seed' ? `Cây ${ware.title[0].toLowerCase()}${ware.title.slice(1)}` : ware.title);
      assert.ok(!ownsGear(newWallet(), thing), thing.id);
      const wallet = giveGear(newWallet(), thing);
      assert.deepEqual([wallet.items, wallet.gear, ownsGear(wallet, thing)], [[thing.id], [], true]);
      assert.deepEqual(backup(wallet), []);
    }
  }
});

test('quay thưởng không bao giờ ra món bán ở tiệm hay món tặng kèm huy hiệu', () => {
  let wallet = { ...newWallet(), tickets: 6000 };
  const seen = new Set();
  while (wallet.tickets >= 10) { const made = pull(wallet, 10); made.got.forEach(({ item }) => item && seen.add(item.id)); wallet = made.wallet; }
  assert.deepEqual([...seen].sort(), GEAR.map((thing) => thing.id).sort());
  for (const thing of [...WARDROBE, ...HONORS, ...FESTIVE, ...PERFECT]) assert.ok(!ownsGear(wallet, thing), thing.id);
});

test('bộ của mốc 990: nhận cả bộ một lần, giữ đồ đang mặc, dùng luôn hiệu ứng, sao lưu được', () => {
  assert.deepEqual([PERFECT.length, new Set(PERFECT.map((thing) => thing.slot)).size, perfectOf(newWallet()).have], [8, 8, 0]);
  assert.ok(PERFECT.every((thing) => thing.tier === 'perfect' && thing.id.startsWith('perfect-') && thing.en && /^\/.+\/$/.test(thing.ipa)));
  const start = dress(giveGear(newWallet(), gearOf('wear-beanie')), 'hat', 'wear-beanie');
  assert.deepEqual([fxOf(start).set, fxSets(start).length], [null, 6]);
  const wallet = givePerfect({ ...start, fx: { set: '', steps: false } });
  assert.ok(perfectOf(wallet).full && PERFECT.every((thing) => ownsGear(wallet, thing)));
  const { hat, outfit, hand, aura, fx } = avatarOf(wallet);
  assert.deepEqual([hat, outfit, hand, aura, fx], ['wear-beanie', 'perfect-gown', 'perfect-diploma', 'perfect-laurel', 'perfect']);
  assert.deepEqual([fxOf(wallet).set, fxOf(wallet).steps, wallet.sets, wallet.chests], ['perfect', false, ['perfect'], []]);
  assert.deepEqual(wearsOf(perfectOf(wallet)), { hat: 'perfect-crown', outfit: 'perfect-gown', hand: 'perfect-diploma', aura: 'perfect-laurel' });
  const twice = givePerfect(wallet);
  assert.deepEqual([twice.gear, twice.items, twice.room.own, twice.sets], [wallet.gear, wallet.items, wallet.room.own, wallet.sets]);
  assert.deepEqual(backup(wallet), []);
  assert.deepEqual(avatarOf(openWallet(JSON.parse(JSON.stringify(wallet)))), avatarOf(wallet));
  assert.deepEqual(pull({ ...wallet, tickets: 1 }, 1).full, []); // không trao rương đủ bộ cho bộ này
});

test('món tặng kèm: có huy hiệu là có món, kể cả huy hiệu đạt từ trước, và mặc được', () => {
  assert.equal(new Set(HONORS.map((thing) => thing.medal)).size, HONORS.length);
  for (const thing of HONORS) {
    assert.ok(MEDALS.some((medal) => medal.id === thing.medal), thing.id);
    assert.equal(honorOf(thing.medal), thing);
    const wallet = dress({ ...newWallet(), medals: { [thing.medal]: DAY } }, thing.slot, thing.id);
    assert.ok(ownsGear(wallet, thing) && !ownsGear(newWallet(), thing));
    assert.equal(avatarOf(wallet)[thing.slot], thing.id);
    assert.equal(avatarOf({ ...wallet, medals: {} })[thing.slot], undefined);
  }
});

test('mua phụ kiện: trừ đúng giá, ghi vào lịch sử, không đủ tiền thì không mua', () => {
  const cape = gearOf('wear-cape');
  assert.equal(buy({ ...newWallet(), gold: cape.price - 1 }, cape), null);
  const paid = buy({ ...newWallet(), gold: cape.price + 5 }, cape);
  assert.deepEqual([paid.gold, paid.spent[0].title], [5, cape.title]);
  const wallet = dress(giveGear(paid, cape), cape.slot, cape.id);
  assert.ok(ownsGear(wallet, cape) && avatarOf(wallet).back === cape.id);
  assert.deepEqual(backup(wallet), []);
});

test('ưu đãi: mỗi ngày hai phụ kiện và hai món cho phòng, món nào cũng tới lượt', () => {
  const seen = new Set();
  const priced = [...WARDROBE, ...DECOR, ...PAINTS].filter((thing) => thing.price > 0);
  for (let i = 0; i < 60; i++) {
    const day = addDays(DAY, i);
    const deals = dealsOf(day);
    assert.deepEqual([deals.length, new Set(deals).size, deals.filter((x) => x.kind === 'gear').length], [4, 4, 2], day);
    assert.deepEqual(dealsOf(day), deals);
    for (const thing of deals) { seen.add(thing.id); assert.equal(priceToday(thing, day), Math.round(thing.price * SALE)); }
  }
  assert.equal(seen.size, priced.length);
  const plain = priced.find((thing) => !isDeal(thing, DAY));
  assert.equal(priceToday(plain, DAY), plain.price);
  assert.ok(!isDeal(decorOf('bed'), DAY)); // đồ có sẵn thì không có gì để giảm
});

test('ngày hội giảm giá ở thị trấn: mọi đồ trong phòng đều giảm một lần, phụ kiện thì không', () => {
  const day = Array.from({ length: 60 }, (_, i) => addDays(DAY, i)).find(isSale);
  for (const thing of [...DECOR, ...PAINTS]) if (thing.price > 0) assert.equal(priceToday(thing, day), Math.round(thing.price * SALE), thing.id);
  assert.equal(WARDROBE.filter((thing) => isDeal(thing, day)).length, 2);
});

test('ví của bản trước: đồ đã có, đồ đang mặc và bộ đã đủ vẫn giữ nguyên', () => {
  const five = GEAR.filter((thing) => ['office', 'airport', 'food', 'hotel', 'site'].includes(thing.set));
  let old = { ...newWallet(), gold: 700, sets: ['office', 'airport', 'food', 'hotel', 'site'] };
  for (const thing of five) old = giveGear(old, thing);
  const wallet = openWallet(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(avatarOf(wallet), avatarOf(old));
  assert.ok(avatarOf(wallet).hat && avatarOf(wallet).mate);
  assert.deepEqual(setsOf(wallet).filter((set) => set.full).map((set) => set.id), old.sets);
  assert.deepEqual(setsOf(wallet).filter((set) => !set.full).map((set) => set.have), Array(39).fill(0));
  const { full, wallet: next } = pull({ ...wallet, tickets: 1 }, 1);
  assert.deepEqual([full, next.sets], [[], old.sets]); // không trao lại rương của bộ cũ
  assert.deepEqual(backup(wallet), []);
});

test('tóc, màu nhuộm, tường và sàn quay được: thêm lựa chọn chứ không tự đổi, chưa có thì không dùng được', () => {
  const start = newWallet();
  for (const id of ['hair-hero', 'dye-rainbow']) {
    const thing = gearOf(id);
    const { slot } = thing;
    assert.notEqual(avatarOf(dress(start, slot, id))[slot], id); // chưa có
    const got = giveGear(start, thing);
    assert.deepEqual(avatarOf(got), avatarOf(start));
    assert.equal(avatarOf(dress(got, slot, id))[slot], id);
    assert.deepEqual(avatarOf(dress(dress(got, slot, id), slot, null)), avatarOf(start)); // bỏ ra thì về kiểu có sẵn
    assert.deepEqual(backup(dress(got, slot, id)), []);
  }
  const room = giveGear(start, gearOf('room-sea'));
  assert.deepEqual([roomOf(room).paper, ownsDecor(room, 'room-sea')], ['paper-cream', true]);
  assert.equal(roomOf(usePaint(room, 'room-sea')).paper, 'room-sea');
  assert.equal(avatarOf(giveGear(start, gearOf('pet-fox'))).mate, 'pet-fox'); // chỗ còn trống thì dùng luôn
});

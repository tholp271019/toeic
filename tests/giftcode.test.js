import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEST, SPARE } from '../js/config.js';
import { newWallet, openWallet } from '../js/game.js';
import { GEAR, HONORS, PERFECT, ownsGear } from '../js/gear.js';
import { GIFTABLE, cleanCode, findGift, freshGifts, giftError, redeem } from '../js/giftcode.js';

const DAY = '2026-12-28';
const gift = (more = {}) => ({ code: 'TEST2027', title: 'Quà thử', gold: 100, ...more });
const { codes } = JSON.parse(readFileSync(new URL('../data/giftcodes.json', import.meta.url), 'utf8'));

test('danh sách mã trong data/ hợp lệ và không trùng', () => {
  for (const one of codes) assert.equal(giftError(one), null, one.code);
  assert.equal(new Set(codes.map(({ code }) => code)).size, codes.length);
});

test('gõ thường, thừa dấu cách vẫn nhận; mã lạ, mã hết hạn, mã đã dùng thì nói rõ', () => {
  assert.equal(cleanCode(' happy newyear2027 '), 'HAPPYNEWYEAR2027');
  const wallet = newWallet();
  const list = [gift(), gift({ code: 'OLD-1', until: '2026-12-27' }), gift({ code: 'LAST-1', until: DAY }), gift({ code: 'NEWER', items: ['mon-chua-co'] })];
  assert.equal(findGift(list, 'test 2027', wallet, DAY).gift.code, 'TEST2027');
  assert.match(findGift(list, 'TEST2028', wallet, DAY).why, /Không có mã/);
  assert.match(findGift(list, 'tét2027', wallet, DAY).why, /bàn phím tiếng Anh/);
  assert.match(findGift(list, 'old-1', wallet, DAY).why, /hết hạn ngày 27\/12\/2026/);
  assert.ok(findGift(list, 'last-1', wallet, DAY).gift, 'ngày cuối vẫn dùng được');
  assert.match(findGift(list, 'newer', wallet, DAY).why, /bản app mới hơn/);
  assert.match(findGift(list, 'test2027', { ...wallet, codes: { TEST2027: DAY } }, DAY).why, /đã nhận/);
});

test('nhân vật chỉ nhắc mã còn hạn mà máy này chưa nhập', () => {
  const list = [gift({ code: 'OLD-1', until: '2026-12-27' }), gift({ code: 'EARLY' }), gift({ code: 'SOON', until: '2026-12-30', say: 'Quà đây!' }), gift({ code: 'HIDDEN', quiet: true }), gift({ code: 'NEWER', items: ['mon-chua-co'] }), gift({ code: 'LAST-1', until: DAY }), gift({ code: 'LATEST' })];
  const codesOf = (wallet, day, later) => freshGifts(list, wallet, day, later).map(({ code }) => code);
  const wallet = newWallet();
  assert.deepEqual(codesOf(wallet, DAY), ['LAST-1', 'SOON', 'LATEST', 'EARLY']);
  assert.deepEqual(codesOf(wallet, '2026-12-29'), ['SOON', 'LATEST', 'EARLY'], 'qua ngày cuối thì thôi nhắc');
  assert.deepEqual(codesOf(wallet, DAY, ['LAST-1', 'SOON']), ['LATEST', 'EARLY'], 'đã bấm Để sau');
  assert.deepEqual(codesOf(redeem(wallet, list.at(-1), DAY).wallet, DAY), ['LAST-1', 'SOON', 'EARLY'], 'đã nhập mã');
  assert.ok(findGift(list, 'hidden', wallet, DAY).gift, 'mã không nhắc vẫn nhập được');
});

test('mỗi ví nhận một mã đúng một lần', () => {
  const start = newWallet();
  const { wallet, got } = redeem(start, gift({ gems: 5, tickets: 2, items: ['tet-goat'] }), DAY);
  assert.deepEqual([wallet.gold, wallet.gems, wallet.tickets - start.tickets], [100, 5, 2]);
  assert.ok(ownsGear(wallet, got.items[0].item));
  assert.equal(got.items[0].spare, undefined);
  assert.equal(wallet.codes.TEST2027, DAY);
  assert.equal(redeem(wallet, gift(), DAY), null);
  assert.deepEqual(openWallet({ id: 'me', gold: 1 }).codes, {}, 'ví của bản cũ');
});

test('món đã có thì đổi thành vàng hoặc kim cương', () => {
  const owned = { ...newWallet(), gear: ['tet-goat', 'wear-pen'] };
  const { wallet, got } = redeem(owned, gift({ gold: 0, items: ['tet-goat', 'wear-pen'] }), DAY);
  assert.deepEqual([wallet.gems, wallet.gold], [SPARE.epic.gems, FEST.again]);
  assert.ok(got.items.every(({ spare }) => spare));
  assert.equal(wallet.gear.length, 2);
});

test('món nào tặng được thì trao được, và đủ bộ thì có rương', () => {
  for (const { id } of GIFTABLE) {
    const { wallet, got } = redeem(newWallet(), gift({ items: [id] }), DAY);
    assert.ok(ownsGear(wallet, got.items[0].item), id);
  }
  const items = GEAR.filter(({ set }) => set === 'office').map(({ id }) => id);
  const { wallet, full } = redeem(newWallet(), gift({ items }), DAY);
  assert.deepEqual(full.map(({ id }) => id), ['office']);
  assert.equal(wallet.chests[0].id, 'set:office');
});

test('mã sai dạng bị chặn, kể cả món phải tự đạt được', () => {
  for (const bad of [null, gift({ code: 'abc1' }), gift({ code: 'ABC' }), gift({ code: 'TẾT2027' }), gift({ title: ' ' }), gift({ gold: -1 }), gift({ gold: 1.5 }), gift({ gold: 1e9 }), gift({ gold: 0 }), gift({ until: '2027-13-01' }), gift({ say: ' ' }), gift({ say: 'x'.repeat(101) }), gift({ quiet: 1 }),
    gift({ items: ['tet-goat', 'tet-goat'] }), gift({ items: [HONORS[0].id] }), gift({ items: [PERFECT[0].id] })]) assert.ok(giftError(bad), JSON.stringify(bad));
});

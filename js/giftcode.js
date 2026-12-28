// Giftcode: mã nào hợp lệ, có quà gì, và trao quà. Danh sách mã ở data/giftcodes.json, tạo bằng trang quan-ly/ trên máy tính. Không đụng tới DOM hay bộ nhớ.
import { FEST, GIFT, SPARE } from './config.js';
import { payFull } from './gacha.js';
import { FESTIVE, GEAR, WARDROBE, gearOf, giveGear, ownsGear } from './gear.js';

/** Các món tặng được bằng giftcode. Món kèm huy hiệu và bộ của mốc 990 điểm thì không, vì phải tự đạt được. */
export const GIFTABLE = [...GEAR, ...WARDROBE, ...FESTIVE];
const giftable = new Set(GIFTABLE.map(({ id }) => id));
export const COUNTS = ['gold', 'gems', 'tickets'];

/** Mã viết hoa, bỏ khoảng trắng, để gõ thường hay dán kèm dấu cách vẫn nhận. */
export const cleanCode = (text) => String(text).normalize('NFC').replace(/\s+/g, '').toUpperCase();
export const isCode = (code) => typeof code === 'string' && /^[A-Z0-9-]{4,30}$/.test(code);
/** Ngày `2027-01-31` viết thành 31/1/2027. */
export const dayText = (day) => day.split('-').reverse().map(Number).join('/');
const isDay = (text) => /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text));

/**
 * Mã `{ code, title, gold, gems, tickets, items: [id], until, say, quiet }` sai ở đâu, hoặc null khi dùng được. `until`: ngày cuối còn nhập được.
 * `say`: câu nhân vật nói khi nhắc, không có thì dùng câu chung. `quiet`: nhân vật không nhắc mã này.
 */
export function giftError(gift) {
  if (!gift || typeof gift !== 'object') return 'Giftcode không đọc được';
  const { code, title, items = [], until, say, quiet } = gift;
  if (!isCode(code)) return 'Mã dài 4 đến 30 ký tự, chỉ gồm chữ không dấu, số và dấu gạch ngang';
  if (typeof title !== 'string' || !title.trim() || title.length > 60) return 'Tên quà cần có, dài tối đa 60 ký tự';
  const wrong = COUNTS.find((key) => gift[key] !== undefined && !(Number.isInteger(gift[key]) && gift[key] >= 0 && gift[key] <= GIFT[key]));
  if (wrong) return `Số ${{ gold: 'vàng', gems: 'kim cương', tickets: 'vé quay' }[wrong]} phải là số nguyên từ 0 đến ${GIFT[wrong].toLocaleString('vi-VN')}`;
  if (!Array.isArray(items) || new Set(items).size !== items.length) return 'Danh sách món đồ không hợp lệ';
  if (items.some((id) => !giftable.has(id))) return 'Có món đồ mà bản app này chưa có';
  if (!items.length && !COUNTS.some((key) => gift[key])) return 'Hãy chọn ít nhất một phần thưởng';
  if (until !== undefined && !isDay(until)) return 'Hạn dùng không hợp lệ';
  if (say !== undefined && !(typeof say === 'string' && say.trim() && say.length <= 100)) return 'Câu nhắc dài tối đa 100 ký tự';
  if (quiet !== undefined && typeof quiet !== 'boolean') return 'Tuỳ chọn nhắc không hợp lệ';
  return null;
}

/** Tìm mã người học nhập: { gift }, hoặc { why } là câu giải thích vì sao chưa nhận được. */
export function findGift(list, text, wallet, day) {
  const code = cleanCode(text);
  if (/[^\x20-\x7e]/.test(code)) return { why: 'Mã chỉ có chữ không dấu. Hãy đổi sang bàn phím tiếng Anh rồi nhập lại.' };
  const gift = list.find((one) => one?.code === code);
  if (!gift) return { why: 'Không có mã này. Hãy kiểm tra lại từng chữ.' };
  if (wallet.codes[code]) return { why: 'Bạn đã nhận quà của mã này rồi.' };
  if (gift.until && day > gift.until) return { why: `Mã này đã hết hạn ngày ${dayText(gift.until)}.` };
  if (giftError(gift)) return { why: 'Mã này cần bản app mới hơn. Hãy đóng hẳn app, mở lại rồi thử lại.' };
  return { gift };
}

/**
 * Các mã nhân vật nên nhắc: còn hạn, máy này chưa nhập, bản app này đọc được, và chưa bấm "Để sau" hôm nay (`later`: các mã đó).
 * Mã sắp hết hạn đứng trước, rồi tới mã mới tạo.
 */
export function freshGifts(list, wallet, day, later = []) {
  const last = ({ until = '9999-12-31' }) => until;
  return list.toReversed()
    .filter((gift) => !giftError(gift) && !gift.quiet && !wallet.codes[gift.code] && last(gift) >= day && !later.includes(gift.code))
    .sort((a, b) => (last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0));
}

/** Món đã có thì đổi thành vàng hoặc kim cương, bằng mức của quay thưởng và ngày lễ. */
const spareOf = ({ tier }) => SPARE[tier] ?? { gold: FEST.again };

/**
 * Trao quà: { wallet, got, full }, hoặc null khi ví này đã nhận mã đó. `got`: { gold, gems, tickets, items: [{ item, spare }] },
 * `spare`: { gold | gems } nhận thay cho món đã có, chưa cộng vào `gold` và `gems` ở trên. `full`: các bộ vừa đủ, có rương như khi quay.
 */
export function redeem(wallet, gift, day) {
  if (wallet.codes[gift.code]) return null;
  const { gold = 0, gems = 0, tickets = 0 } = gift;
  let next = { ...wallet, gold: wallet.gold + gold, gems: wallet.gems + gems, tickets: wallet.tickets + tickets, codes: { ...wallet.codes, [gift.code]: day } };
  const items = (gift.items ?? []).map(gearOf).map((item) => {
    if (!ownsGear(next, item)) {
      next = giveGear(next, item);
      return { item };
    }
    const spare = spareOf(item);
    next = { ...next, gold: next.gold + (spare.gold ?? 0), gems: next.gems + (spare.gems ?? 0) };
    return { item, spare };
  });
  return { got: { gold, gems, tickets, items }, ...payFull(next) };
}

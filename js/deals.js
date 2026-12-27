// Ưu đãi hôm nay: mỗi ngày hai phụ kiện và hai món cho phòng riêng được giảm giá. Không đụng tới DOM hay bộ nhớ.
import { WARDROBE } from './gear.js';
import { isSale } from './town-life.js';
import { DECOR, PAINTS, priceOf } from './town-room.js';

const EACH = 2; // số món mỗi loại trong một ngày
/** Xáo theo tên món, lần nào cũng ra cùng thứ tự, để hai món cạnh nhau trong danh sách không cùng giảm một ngày. */
const mixed = (list) => {
  const key = ({ id }) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 7);
  return [...list].sort((a, b) => key(a) - key(b));
};
const SHELVES = [mixed(WARDROBE), mixed([...DECOR, ...PAINTS].filter((thing) => thing.price > 0))];

/** Bốn món giảm giá của ngày `day` (yyyy-mm-dd). Mỗi ngày đi tiếp hai món mỗi loại, nên món nào rồi cũng tới lượt. */
export function dealsOf(day) {
  const start = (Date.parse(`${day}T00:00:00Z`) / 864e5) * EACH;
  return SHELVES.flatMap((list) => Array.from({ length: EACH }, (_, i) => list[(start + i) % list.length]));
}
/** Hôm nay món này có giảm giá không. Ngày hội giảm giá ở TOEIC Town thì mọi đồ trong phòng đều giảm. */
export const isDeal = (thing, day) => Boolean(thing.price) && ((thing.kind === 'decor' && isSale(day)) || dealsOf(day).some(({ id }) => id === thing.id));
export const priceToday = (thing, day) => priceOf(thing, isDeal(thing, day));

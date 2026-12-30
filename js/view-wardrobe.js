// Tiệm phụ kiện ở trang Nhân vật: ưu đãi hôm nay, các món bán bằng vàng và kim cương, và món tặng kèm huy hiệu. Danh sách và giá ở js/gear.js.
import { HONORS, SLOTS, WARDROBE, ownsGear } from './gear.js';
import * as store from './store.js';
import { h } from './ui.js';
import { dealShelf, skillShelf, thingTile } from './view-thing.js';

export function wardrobeSide(redraw) {
  const shelf = (title, list, note) => h('section', { class: 'panel' },
    h('div', { class: 'item-head' }, h('h2', null, title), h('b', { class: 'count' }, `${list.filter((thing) => ownsGear(store.wallet, thing)).length}/${list.length}`)),
    note && h('p', { class: 'muted small' }, note), h('ul', { class: 'album' }, list.map((thing) => thingTile(thing, redraw))));
  return [
    h('section', { class: 'panel' }, h('h2', null, 'Ưu đãi hôm nay'), dealShelf(redraw)),
    ...Object.entries(SLOTS).map(([slot, title]) => [title, WARDROBE.filter((thing) => thing.slot === slot)]).filter(([, list]) => list.length).map(([title, list]) => shelf(title, list)),
    h('section', { class: 'panel' }, h('h2', null, 'Kỹ năng đánh quái'), skillShelf(redraw)),
    shelf('Phụ kiện thành tích', HONORS, 'Không bán và không quay được. Đạt huy hiệu nào thì có ngay món tặng kèm.'),
    h('p', { class: 'muted small' }, 'Chạm vào một món để mặc thử, nghe từ tiếng Anh và mua. Trừ kỹ năng, các món ở đây không nằm trong lượt quay.')];
}

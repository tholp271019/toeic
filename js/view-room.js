// Phòng riêng ở TOEIC Town: bày biện bằng cách chạm vào món đồ rồi chạm vào chỗ muốn đặt. Luật ở js/town-room.js, hình ở js/town-room-draw.js.
import { townLook } from './avatar-draw.js';
import { applyWear } from './decor.js';
import { isDeal, priceToday } from './deals.js';
import { canPay, dayKey } from './game.js';
import { animate } from './motion.js';
import { buyDecor, paintRoom, placeDecor, storeDecor } from './progress.js';
import * as store from './store.js';
import { isDark } from './town-draw.js';
import { isSale } from './town-life.js';
import { DECOR, PAINTS, ROOM, SALE, decorOf, firstSpot, ownsDecor, roomOf, spotAt, thingAt, wordOf } from './town-room.js';
import { decorPicture, drawRoom, isLively } from './town-room-draw.js';
import { COINS, amount, ask, backLink, band, button, h, heading, page, toast } from './ui.js';
import { english, showThing } from './view-thing.js';

const GROUPS = [['floor', 'Đồ đặt sàn', 'Đặt sàn'], ['rug', 'Thảm', 'Thảm'], ['wall', 'Đồ treo tường', 'Treo tường'], ['paper', 'Tường', 'Tường'], ['ground', 'Sàn', 'Sàn']];
/** Rẻ trước, rồi đồ mua bằng kim cương, cuối cùng là món quay được. */
const rank = ({ price, coin }) => (price === undefined ? 1e7 : coin === 'gem' ? 1e6 + price : price);
const byPrice = (a, b) => rank(a) - rank(b);

export function roomScreen() {
  const sale = isSale(dayKey());
  const purse = h('div', { class: 'row' });
  const canvas = h('canvas', { class: 'room-map', role: 'img', 'aria-label': 'Phòng của bạn. Danh sách bên dưới có nút để đặt và cất từng món.' });
  const hint = h('p', { class: 'room-hint', role: 'status' });
  const tools = h('div', { class: 'room-tools' });
  const lists = h('div', { class: 'stack' });
  let picked = null; // món đang chọn để dời

  const run = (work, message) => work.then((result) => {
    if (result === false) return toast('Chưa đủ để mua.');
    draw();
    if (message) toast(message);
  }, () => toast('Chưa lưu được. Hãy thử lại.'));

  async function buy(thing) {
    const price = `${priceToday(thing, dayKey())} ${COINS[thing.coin]}`;
    if (!await ask({ title: thing.title, body: `Dùng ${price} để mua món này cho phòng của bạn.`, action: 'Mua' })) return;
    if (thing.w) picked = thing.id;
    const full = thing.w && !firstSpot(roomOf(store.wallet).put, thing.id);
    await run(buyDecor(thing.id), full ? `Đã mua ${thing.title}. Phòng đang chật, hãy cất bớt đồ rồi đặt vào.` : `Đã mua ${thing.title}`);
    if (!roomOf(store.wallet).put.some((p) => p.id === picked)) { picked = null; draw(); }
  }
  function putIn(thing) {
    const spot = firstSpot(roomOf(store.wallet).put, thing.id);
    if (!spot) return toast('Phòng đang chật. Hãy cất bớt đồ.');
    picked = thing.id;
    run(placeDecor(thing.id, spot.x, spot.y));
    canvas.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function takeOut(id) {
    if (picked === id) picked = null;
    run(storeDecor(id));
  }

  canvas.addEventListener('click', (event) => {
    const box = canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - box.left) / box.width) * ROOM.w);
    const y = Math.floor(((event.clientY - box.top) / box.height) * ROOM.h);
    const { put } = roomOf(store.wallet);
    const hit = thingAt(put, x, y);
    if (hit?.id === picked && picked) picked = null;
    else {
      const spot = picked && spotAt(put, picked, x, y);
      if (spot) return run(placeDecor(picked, spot.x, spot.y));
      if (hit) picked = hit.id;
      else if (picked) return toast('Chỗ này không đặt được món đang chọn.');
    }
    draw();
  });

  function row(thing) {
    const { wallet } = store;
    const { put, paper, ground } = roomOf(wallet);
    const owned = ownsDecor(wallet, thing.id);
    const inUse = thing.w ? put.some((p) => p.id === thing.id) : [paper, ground].includes(thing.id);
    const price = priceToday(thing, dayKey());
    const end = owned ? thing.w ? inUse ? button('Cất đi', () => takeOut(thing.id), 'compact') : button('Đặt', () => putIn(thing), 'compact')
      : inUse ? h('span', { class: 'muted small' }, 'Đang dùng') : button('Dùng', () => run(paintRoom(thing.id)), 'compact')
      : thing.from ? null : h('button', { type: 'button', class: 'btn compact price', disabled: !canPay(wallet, { ...thing, price }), onclick: () => buy(thing), 'aria-label': `Mua ${thing.title}, giá ${price} ${COINS[thing.coin]}` }, amount(thing.coin, price));
    return h('li', { class: `ware decor-row ${owned || !thing.from ? '' : 'later'}` }, h('button', { type: 'button', class: 'decor-box', 'aria-label': `${thing.title}, xem từ tiếng Anh`, onclick: () => showThing(thing, draw, { here: true }) }, decorPicture(thing)),
      h('span', null, h('b', null, thing.title), h('small', { class: 'decor-word' }, english(wordOf(thing.id))), !owned && (thing.from ? h('small', null, thing.from) : isDeal(thing, dayKey()) && h('small', { class: 'deal' }, `Hôm nay giảm ${Math.round((1 - SALE) * 100)}%`))), end);
  }

  function draw() {
    const { wallet } = store;
    const room = roomOf(wallet);
    const [dark, look] = [isDark(), townLook(wallet)];
    const glow = Boolean(look.wake?.glow);
    animate(canvas, (t) => drawRoom(canvas, room, { picked, dark, look, t }), { on: glow || isLively(room), always: glow });
    purse.replaceChildren(amount('gold', wallet.gold), amount('gem', wallet.gems));
    hint.textContent = picked ? `${decorOf(picked).title}: chạm vào chỗ muốn đặt.` : 'Chạm vào một món để dời nó.';
    tools.replaceChildren(...(picked ? [button('Cất đi', () => takeOut(picked), 'compact'), button('Xong', () => { picked = null; draw(); }, 'compact primary')] : []));
    const mine = DECOR.filter((thing) => ownsDecor(wallet, thing.id));
    const waiting = mine.filter((thing) => !room.put.some((p) => p.id === thing.id));
    const jumps = [];
    const section = (title, list, short) => {
      if (!list.length) return false;
      const el = h('section', { class: 'shelf' }, h('h2', { tabindex: '-1' }, title), h('ul', { class: 'list' }, list.map(row)));
      if (short) jumps.push(h('button', { type: 'button', onclick: () => { el.scrollIntoView(); el.querySelector('h2').focus({ preventScroll: true }); } }, short));
      return el;
    };
    const gifts = [...DECOR, ...PAINTS].filter((thing) => thing.from && !ownsDecor(wallet, thing.id));
    const shelves = [
      section('Đồ đang cất', waiting),
      ...GROUPS.map(([on, title, short]) => section(title, [...DECOR, ...PAINTS].filter((thing) => thing.on === on && (thing.w ? !thing.from && !ownsDecor(wallet, thing.id) : !thing.from || ownsDecor(wallet, thing.id))).sort(byPrice), short)),
      section('Quà chờ nhận', gifts, 'Quà')];
    lists.replaceChildren(...[
      sale && h('p', { class: 'panel' }, `Hôm nay mọi món đồ trang trí giảm ${Math.round((1 - SALE) * 100)}%.`),
      h('nav', { class: 'chips', 'aria-label': 'Các loại đồ' }, jumps), ...shelves,
      h('details', { class: 'panel' }, h('summary', null, `Đồ đang bày (${room.put.length})`), h('ul', { class: 'list' }, room.put.map((p) => row(decorOf(p.id)))))].filter(Boolean));
  }

  applyWear();
  draw();
  return [band('', backLink('Ra thị trấn', '#/town'), heading('Phòng của bạn'), purse),
    page(h('div', { class: 'room-card' }, canvas, h('div', { class: 'room-bar' }, hint, tools)), lists)];
}

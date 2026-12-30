// Phòng riêng ở TOEIC Town: bày biện bằng cách chạm vào món đồ rồi chạm vào chỗ muốn đặt. Luật ở js/town-room.js, hình ở js/town-room-draw.js.
import { townLook } from './avatar-draw.js';
import { applyWear } from './decor.js';
import { isDeal, priceToday } from './deals.js';
import { canPay, dayKey } from './game.js';
import { STILL, animate } from './motion.js';
import { buyDecor, buyRoom, enterRoomAt, paintRoom, placeDecor, rotateDecor, storeDecor } from './progress.js';
import * as store from './store.js';
import { clockOn, hourNow, isDark, isDusk } from './town-draw.js';
import { eventOf, isSale } from './town-life.js';
import { DECOR, PAINTS, ROOM, ROOMS, SALE, decorOf, firstSpot, isRoomOpen, ownsDecor, roomNamed, roomNow, roomOf, roomWith, spotAt, thingAt, turnsOf, wordOf } from './town-room.js';
import { decorPicture, drawRoom } from './town-room-draw.js';
import { COINS, amount, ask, backLink, band, button, h, heading, page, toast } from './ui.js';
import { english, showThing } from './view-thing.js';

const GROUPS = [['floor', 'Đồ đặt sàn', 'Đặt sàn'], ['rug', 'Thảm', 'Thảm'], ['wall', 'Đồ treo tường', 'Treo tường'], ['paper', 'Tường', 'Tường'], ['ground', 'Sàn', 'Sàn']];
/** Rẻ trước, rồi đồ mua bằng kim cương, cuối cùng là món quay được. */
const rank = ({ price, coin }) => (price === undefined ? 1e7 : coin === 'gem' ? 1e6 + price : price);
const byPrice = (a, b) => rank(a) - rank(b);
/** Trời ngoài cửa sổ: theo giờ như ở thị trấn, và mưa khi thị trấn đang mưa. */
function airNow() {
  const phase = isDark() ? 'night' : isDusk() ? 'dusk' : 'day';
  return { phase, hour: clockOn() ? hourNow() : phase === 'night' ? 22 : 10, rain: eventOf(dayKey()).kind === 'rain' };
}

export function roomScreen() {
  const sale = isSale(dayKey());
  const purse = h('div', { class: 'row' });
  const canvas = h('canvas', { class: 'room-map', role: 'img', 'aria-label': 'Phòng của bạn. Danh sách bên dưới có nút để đặt và cất từng món.' });
  const doors = h('nav', { class: 'room-doors', 'aria-label': 'Các phòng trong nhà' });
  const name = h('p', { class: 'room-name' });
  const hint = h('p', { role: 'status' });
  const tools = h('div', { class: 'room-tools' });
  const lists = h('div', { class: 'stack' });
  let picked = null; // món đang chọn để dời hoặc xoay
  let clock = STILL; // giây của khung vừa vẽ, để chạm vào phòng thì cảnh ngoài cửa sổ không giật về khung đầu
  let [air, airAt] = [null, 0];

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
  /** Xoay món đang chọn sang hướng kế tiếp. */
  function turn() {
    const before = store.wallet;
    run(rotateDecor(picked).then(() => { if (store.wallet === before) toast('Chỗ này chật quá, không xoay được. Hãy dời nó ra chỗ rộng hơn.'); }));
  }
  async function enter(room) {
    if (room.id === roomNow(store.wallet)) return;
    if (isRoomOpen(store.wallet, room.id)) { picked = null; return run(enterRoomAt(room.id)); }
    if (!canPay(store.wallet, room)) return toast(`Mở ${room.title} cần ${room.price} ${COINS[room.coin]}. Bạn chưa đủ.`);
    if (!await ask({ title: `Mở ${room.title}`, body: `Dùng ${room.price} ${COINS[room.coin]} để mở thêm phòng này. Tường và sàn của phòng được tặng kèm, đồ đạc thì bạn tự bày.`, action: 'Mở phòng' })) return;
    picked = null;
    run(buyRoom(room.id), `Đã mở ${room.title}`);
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
      const r = put.find((p) => p.id === picked)?.r ?? 0;
      const spot = picked && spotAt(put, picked, x, y, r);
      if (spot) return run(placeDecor(picked, spot.x, spot.y, r));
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
    const away = !inUse && thing.w && roomWith(wallet, thing.id); // đang bày ở phòng khác
    const end = owned ? thing.w ? inUse ? button('Cất đi', () => takeOut(thing.id), 'compact') : button(away ? 'Đưa về đây' : 'Đặt', () => putIn(thing), 'compact')
      : inUse ? h('span', { class: 'muted small' }, 'Đang dùng') : button('Dùng', () => run(paintRoom(thing.id)), 'compact')
      : thing.from ? null : h('button', { type: 'button', class: 'btn compact price', disabled: !canPay(wallet, { ...thing, price }), onclick: () => buy(thing), 'aria-label': `Mua ${thing.title}, giá ${price} ${COINS[thing.coin]}` }, amount(thing.coin, price));
    return h('li', { class: `ware decor-row ${owned || !thing.from ? '' : 'later'}` }, h('button', { type: 'button', class: 'decor-box', 'aria-label': `${thing.title}, xem từ tiếng Anh`, onclick: () => showThing(thing, draw, { here: true }) }, decorPicture(thing)),
      h('span', null, h('b', null, thing.title), h('small', { class: 'decor-word' }, english(wordOf(thing.id))), away && h('small', null, `Đang ở ${roomNamed(away).title}`), !owned && (thing.from ? h('small', null, thing.from) : isDeal(thing, dayKey()) && h('small', { class: 'deal' }, `Hôm nay giảm ${Math.round((1 - SALE) * 100)}%`))), end);
  }

  function draw() {
    const { wallet } = store;
    const room = roomOf(wallet);
    const at = roomNow(wallet);
    const look = townLook(wallet);
    airAt = 0;
    animate(canvas, (t) => { // người trong phòng thở và chớp mắt, cảnh ngoài cửa sổ trôi
      if (t !== STILL) clock = t;
      if (!airAt || clock - airAt > 30) [air, airAt] = [airNow(), clock];
      drawRoom(canvas, room, { picked, dark: air.phase === 'night', look, t: clock, air });
    }, { always: true });
    doors.replaceChildren(...ROOMS.map((r) => {
      const open = isRoomOpen(wallet, r.id);
      return h('button', { type: 'button', 'aria-current': r.id === at ? 'true' : null, 'aria-label': open ? r.title : `Mở ${r.title}, giá ${r.price} ${COINS[r.coin]}`, onclick: () => enter(r) }, h('span', null, r.short), !open && amount(r.coin, r.price));
    }));
    purse.replaceChildren(amount('gold', wallet.gold), amount('gem', wallet.gems));
    hint.textContent = picked ? `${decorOf(picked).title}: chạm vào chỗ muốn đặt.` : 'Chạm vào một món để dời hoặc xoay.';
    name.replaceChildren(h('b', null, roomNamed(at).title), ...english(roomNamed(at)));
    tools.replaceChildren(...(picked ? [turnsOf(picked).length > 1 && button('Xoay', turn, 'compact'), button('Cất đi', () => takeOut(picked), 'compact'), button('Xong', () => { picked = null; draw(); }, 'compact primary')].filter(Boolean) : []));
    const mine = DECOR.filter((thing) => ownsDecor(wallet, thing.id));
    const waiting = mine.filter((thing) => !roomWith(wallet, thing.id));
    const elsewhere = mine.filter((thing) => ![undefined, at].includes(roomWith(wallet, thing.id)));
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
      h('details', { class: 'panel' }, h('summary', null, `Đồ đang bày (${room.put.length})`), h('ul', { class: 'list' }, room.put.map((p) => row(decorOf(p.id))))),
      elsewhere.length > 0 && h('details', { class: 'panel' }, h('summary', null, `Đồ ở phòng khác (${elsewhere.length})`), h('ul', { class: 'list' }, elsewhere.map(row)))].filter(Boolean));
  }

  applyWear();
  draw();
  return [band('', backLink('Ra thị trấn', '#/town'), heading('Phòng của bạn'), purse),
    page(h('div', { class: 'room-card' }, doors, canvas, h('div', { class: 'room-bar' }, h('div', { class: 'room-hint' }, name, hint), tools)), lists)];
}

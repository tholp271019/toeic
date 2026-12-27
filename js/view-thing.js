// Một món đồ, của nhân vật (js/gear.js) hoặc của phòng riêng (js/town-room.js): hình, từ tiếng Anh, giá hôm nay, và hộp thoại để nghe, mặc thử, mua hoặc dùng.
import { avatarCard, gearPicture } from './avatar-draw.js';
import { dealsOf, isDeal, priceToday } from './deals.js';
import { MEDALS } from './feats.js';
import { canPay, dayKey } from './game.js';
import { SLOTS, TIERS, avatarOf, ownsGear } from './gear.js';
import { buyDecor, buyGear, feats, setAvatar } from './progress.js';
import { sayButton } from './speech.js';
import * as store from './store.js';
import { SALE, decorOf, ownsDecor, roomOf, wordOf } from './town-room.js';
import { decorPicture } from './town-room-draw.js';
import { COINS, amount, button, h, icon, linkButton, meter, toast } from './ui.js';

const inRoom = (thing) => thing.kind === 'decor' || thing.slot === 'decor';
const owns = (thing) => (inRoom(thing) ? ownsDecor(store.wallet, thing.id) : ownsGear(store.wallet, thing));
const using = (thing) => !inRoom(thing) && avatarOf(store.wallet)[thing.slot] === thing.id;

export function pictureOf(thing) {
  if (!inRoom(thing)) return gearPicture(thing, avatarOf(store.wallet));
  const el = decorPicture(decorOf(thing.id));
  el.style.width = ''; // cỡ hình do khung quyết định
  return el;
}
export const tierTag = (tier) => h('span', { class: 'tier', 'data-tier': tier }, TIERS[tier] ?? 'Vật phẩm');
export const english = ({ en, ipa }) => [h('b', { class: 'en', lang: 'en' }, en), h('span', { class: 'ipa' }, ipa)];
/** Giá hôm nay, kèm giá gốc gạch ngang khi đang giảm. */
export const priceTag = (thing) => [
  isDeal(thing, dayKey()) && h('s', { class: 'was' }, h('span', { class: 'sr-only' }, 'Giá gốc '), thing.price.toLocaleString('vi-VN')),
  amount(thing.coin, priceToday(thing, dayKey()))];
const medalOf = (thing) => MEDALS.find((medal) => medal.id === thing.medal);

const kindText = (thing) => (inRoom(thing) ? 'Đồ trang trí phòng' : SLOTS[thing.slot]);
/** Dòng nói món này là gì và làm sao để có. */
function about(thing) {
  const kind = kindText(thing);
  if (owns(thing)) return kind;
  if (thing.medal) return `${kind}. Tặng kèm huy hiệu ${medalOf(thing).title}: ${medalOf(thing).detail.toLowerCase()}.`;
  if (thing.tier) return `${kind}. Bạn chưa có món này.`;
  return isDeal(thing, dayKey()) ? `${kind}. Hôm nay giảm ${Math.round((1 - SALE) * 100)}%.` : kind;
}

/** Mua xong thì mặc luôn, hoặc bày luôn vào phòng nếu còn chỗ. Trả về lời báo, hoặc null khi không mua được. */
async function buyThing(thing) {
  if (!await (inRoom(thing) ? buyDecor : buyGear)(thing.id)) return null;
  if (!inRoom(thing)) return `Đã mua ${thing.title} và mặc cho nhân vật.`;
  return !thing.w || roomOf(store.wallet).put.some((p) => p.id === thing.id) ? `Đã mua ${thing.title} và bày vào phòng.` : `Đã mua ${thing.title}. Phòng đang chật, hãy cất bớt đồ rồi đặt vào.`;
}

/** Hộp thoại của một món. `redraw`: vẽ lại trang sau khi mua hoặc đổi đồ. `here`: đang ở chính phòng riêng. */
export function showThing(thing, redraw, { here = false } = {}) {
  const { wallet } = store;
  const owned = owns(thing);
  const worn = using(thing);
  const price = thing.price && priceToday(thing, dayKey());
  const lack = price && !owned ? price - wallet[thing.coin === 'gold' ? 'gold' : 'gems'] : 0;
  const finish = (work, message) => work.then((result) => {
    if (result === null) return toast('Chưa đủ để mua.');
    dialog.close();
    redraw();
    toast(message ?? result);
  }, () => toast('Chưa lưu được. Hãy thử lại.'));
  const act = owned ? inRoom(thing) ? !here && linkButton('Mở phòng riêng', '#/room', 'primary')
    : button(worn ? 'Bỏ ra' : 'Dùng', () => finish(setAvatar(thing.slot, worn ? null : thing.id).then(() => ''), worn ? `Đã bỏ ra: ${thing.title}` : `Đang dùng: ${thing.title}`), 'primary')
    : price ? h('button', { type: 'button', class: 'btn primary', disabled: !canPay(wallet, { ...thing, price }), 'aria-label': `Mua ${thing.title}, giá ${price} ${COINS[thing.coin]}`, onclick: () => finish(buyThing(thing)) }, 'Mua', amount(thing.coin, price)) : null;
  // Món chưa có trong lượt quay thì chỉ hiện bóng. Các món khác thì mặc thử luôn lên nhân vật.
  const hidden = thing.tier && !owned;
  const picture = inRoom(thing) || hidden ? pictureOf(thing) : avatarCard({ ...avatarOf(wallet), [thing.slot]: thing.id }, 'happy');
  const medal = thing.medal && !owned && medalOf(thing);
  const [have, need] = medal ? medal.at(feats()) : [];
  const dialog = h('dialog', { 'aria-label': thing.title }, h('div', { class: 'stack item-card' },
    h('span', { class: `got-face ${hidden ? 'unseen' : ''}` }, picture),
    thing.tier ? tierTag(thing.tier) : thing.medal ? h('span', { class: 'tier', 'data-tier': 'epic' }, 'Thành tích') : !owned && price < thing.price && h('span', { class: 'cost' }, priceTag(thing)),
    h('div', null, h('h2', null, thing.title), h('p', { class: 'muted small' }, about(thing))),
    medal && h('div', { class: 'goal' }, meter(have, need), h('small', { class: 'muted' }, `${have.toLocaleString('vi-VN')}/${need.toLocaleString('vi-VN')}`)),
    h('p', { class: 'say-line' }, sayButton((thing.en ? thing : wordOf(thing.id)).en), h('span', null, english(thing.en ? thing : wordOf(thing.id)))),
    lack > 0 && h('p', { class: 'small' }, `Còn thiếu ${lack.toLocaleString('vi-VN')} ${COINS[thing.coin]}.`),
    h('div', { class: 'row' }, button('Đóng', () => dialog.close()), act)));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

/** Một ô trong lưới: hình, tên, rồi giá hoặc "Đã có". Chạm vào để mở hộp thoại. */
export function thingTile(thing, redraw) {
  const owned = owns(thing);
  const state = using(thing) ? 'Đang dùng' : 'Đã có';
  const medal = thing.medal && medalOf(thing);
  const price = thing.price && priceToday(thing, dayKey());
  const label = `${thing.title}, ${owned ? state.toLowerCase() : medal ? `tặng kèm huy hiệu ${medal.title}` : `giá ${price} ${COINS[thing.coin]}${price < thing.price ? ', đang giảm giá' : ''}`}`;
  return h('li', null, h('button', { type: 'button', class: `thing ${owned ? 'owned' : medal ? 'locked' : ''}`, 'data-tier': medal ? 'epic' : 'common', 'aria-label': label, onclick: () => showThing(thing, redraw) },
    !owned && price < thing.price && h('i', { class: 'off', 'aria-hidden': 'true' }, `-${Math.round((1 - SALE) * 100)}%`),
    h('span', { class: 'got-face' }, pictureOf(thing)), h('small', null, thing.title),
    owned ? h('b', { class: 'state-done small' }, state) : medal ? h('span', { class: 'need' }, icon('lock'), medal.title) : h('span', { class: 'cost' }, priceTag(thing))));
}

/** Bốn món giảm giá hôm nay. */
export const dealShelf = (redraw) => [h('ul', { class: 'album four' }, dealsOf(dayKey()).map((thing) => thingTile(thing, redraw))),
  h('p', { class: 'muted small' }, 'Mỗi ngày đổi bốn món khác. Món nào rồi cũng tới lượt giảm giá.')];

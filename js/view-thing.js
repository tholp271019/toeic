// Một món đồ, của nhân vật (js/gear.js), của phòng riêng (js/town-room.js), hoặc của thẻ từ và khu rừng (js/wares.js): hình, từ tiếng Anh, giá hôm nay, và hộp thoại để nghe, mặc thử, mua hoặc dùng.
import { avatarCard, gearPicture } from './avatar-draw.js';
import { TREE_LEVELS, ULT } from './config.js';
import { dealsOf, isDeal, priceToday } from './deals.js';
import { applyWear, frame, paper } from './decor.js';
import { MEDALS } from './feats.js';
import { FESTIVALS } from './festivals.js';
import { canPay, dayKey } from './game.js';
import { GEAR, LOOKS, PERFECT_SET, SLOTS, TIERS, avatarOf, ownsGear, perfectOf, slotName, wearsOf, isMove } from './gear.js';
import { buyDecor, buyGear, feats, planting, setAvatar, setSeeds, setWear } from './progress.js';
import { sayButton } from './speech.js';
import * as store from './store.js';
import { SALE, decorOf, ownsDecor, roomOf, wordOf } from './town-room.js';
import { decorPicture } from './town-room-draw.js';
import { treePicture } from './trees.js';
import { COINS, amount, button, h, icon, linkButton, meter, toast } from './ui.js';
import { theme } from './view-look.js';
import { medalPicture } from './view-medals.js';
import { skillPicture, skillStage } from './view-skill.js';
import { kitOf } from './wares.js';

const inRoom = (thing) => thing.kind === 'decor' || thing.slot === 'decor';
const owns = (thing) => (inRoom(thing) ? ownsDecor(store.wallet, thing.id) : ownsGear(store.wallet, thing));
/** Khung và nền thẻ nằm ở mục nào trong `wear` của ví. */
const WEAR = { card: 'frame', paper: 'pattern' };
function using({ id, slot }) {
  if (slot === 'seed') return planting().join() === id;
  return (WEAR[slot] ? store.wallet.wear[WEAR[slot]] : avatarOf(store.wallet)[slot]) === id;
}
/** Dùng một món, hoặc thôi dùng khi `on` là false. */
function use({ id, slot }, on) {
  if (slot === 'seed') return setSeeds([id]);
  if (WEAR[slot]) return setWear({ [WEAR[slot]]: on ? id : 'plain' }).then(applyWear);
  return setAvatar(slot, on ? id : null);
}

/** Một thẻ từ nhỏ, có khung hoặc nền của món đó. */
const cardPicture = ({ id, slot }) => h('span', { class: 'look-card tiny', 'data-theme': theme(), 'data-font': 'plain', 'data-pattern': slot === 'paper' ? id : 'plain' }, slot === 'card' ? frame(id) : paper(id), h('b', null, 'Aa'));

/** Một bong bóng lời thoại nhỏ. */
const sayPicture = ({ id }) => h('span', { class: 'coach-say mini', 'data-say': id }, h('b', null, 'Hi!'));

export function pictureOf(thing) {
  if (thing.slot === 'say') return sayPicture(thing);
  if (isMove(thing)) return skillPicture(thing);
  if (WEAR[thing.slot]) return cardPicture(thing);
  if (thing.slot === 'seed') return treePicture(thing.id, TREE_LEVELS);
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
/** Hình, bậc, tên và từ tiếng Anh của một thứ vừa quay được, xem js/view-me.js. */
export function gotCard({ tier, item, kit, gold, gems }, alone) {
  const [picture, name, detail] = item ? [pictureOf(item), item.title, [h('span', { class: 'say-line' }, alone && sayButton(item.en), h('span', null, english(item)))]]
    : kit ? [icon(kit), kitOf(kit).title, h('small', null, kitOf(kit).detail)]
    : [icon(gold ? 'gold' : 'gem'), gold ? `${gold} ${COINS.gold}` : `${gems} ${COINS.gem}`, h('small', null, 'Bậc này bạn đã đủ món')];
  return h('div', { class: `prize got ${alone ? 'alone' : ''}`, 'data-tier': tier }, h('span', { class: 'got-face' }, picture), h('span', null, tierTag(tier), h('strong', null, name), detail));
}
/** Hai thẻ trong rương của mốc 990 điểm: huy hiệu, và cả bộ đồ mặc sẵn lên nhân vật. */
export function perfectCards() {
  const set = perfectOf(store.wallet);
  const medal = MEDALS.find(({ id }) => id === PERFECT_SET.id);
  return [
    h('div', { class: 'prize got', 'data-tier': PERFECT_SET.id }, medalPicture(medal), h('span', null, h('small', null, 'Huy hiệu'), h('strong', null, medal.title), h('small', null, 'Đúng cả 200 câu'))),
    h('div', { class: 'prize got whole-set', 'data-tier': PERFECT_SET.id },
      h('span', { class: 'got-face' }, avatarCard({ ...avatarOf(store.wallet), ...wearsOf(set), fx: set.id }, 'happy')),
      h('span', null, tierTag(PERFECT_SET.id), h('strong', null, `Bộ ${set.title}`), h('small', null, `${set.items.length} món và hiệu ứng riêng`)),
      h('span', { class: 'minis' }, set.items.map((thing) => h('span', { class: 'got-face' }, pictureOf(thing)))))];
}
const medalOf = (thing) => MEDALS.find((medal) => medal.id === thing.medal);

/** Dòng nói món này là gì và làm sao để có. */
function about(thing) {
  const kind = slotName(thing);
  if (owns(thing)) return kind;
  if (thing.fest) return `${kind}. Quà của ngày lễ ${FESTIVALS.find((fest) => fest.id === thing.fest).title}, năm nào cũng có lại.`;
  if (thing.medal) return `${kind}. Tặng kèm huy hiệu ${medalOf(thing).title}: ${medalOf(thing).detail.toLowerCase()}.`;
  if (thing.tier === PERFECT_SET.id) return `${kind}. Chỉ có khi thi cả đề 120 phút đạt 990 điểm.`;
  if (thing.slot === 'ult') return `${kind}. Quay được hoặc mua. Cứ ${ULT.every} câu đúng liên tiếp thì tung một lần, sát thương gấp đôi. Dùng được cùng lúc với kỹ năng đang mang.`;
  if (thing.slot === 'skill') return `${kind}. Quay được hoặc mua. Sát thương như mọi đòn khác, chỉ khác hiệu ứng.`;
  if (thing.tier) return `${kind}. Bạn chưa có món này.`;
  return isDeal(thing, dayKey()) ? `${kind}. Hôm nay giảm ${Math.round((1 - SALE) * 100)}%.` : kind;
}

/** Mua xong thì mặc luôn, hoặc bày luôn vào phòng nếu còn chỗ. Trả về lời báo, hoặc null khi không mua được. */
async function buyThing(thing) {
  if (!await (inRoom(thing) ? buyDecor : buyGear)(thing.id)) return null;
  if (thing.slot === 'ult') return `Đã mua ${thing.title}. Đúng ${ULT.every} câu liên tiếp là tung ra.`;
  if (thing.slot === 'skill') return `Đã mua ${thing.title}. Lần đánh quái tới sẽ dùng kỹ năng này.`;
  if (!inRoom(thing)) return `Đã mua ${thing.title} và mặc cho nhân vật.`;
  return !thing.w || roomOf(store.wallet).put.some((p) => p.id === thing.id) ? `Đã mua ${thing.title} và bày vào phòng.` : `Đã mua ${thing.title}. Phòng đang chật, hãy cất bớt đồ rồi đặt vào.`;
}

/** Món chỉ hiện bóng vì chưa quay được. Món mua được thì cho xem luôn. */
export const isHidden = (thing) => Boolean(thing.tier && !thing.price && !['legend', PERFECT_SET.id].includes(thing.tier) && !owns(thing));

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
    : thing.slot === 'seed' && worn ? linkButton('Khu rừng', '#/rewards', 'primary')
    : button(worn ? 'Bỏ ra' : thing.slot === 'seed' ? 'Trồng' : 'Dùng', () => finish(use(thing, !worn).then(() => ''), worn ? `Đã bỏ ra: ${thing.title}` : thing.slot === 'seed' ? `Cây kế tiếp: ${thing.title}` : `Đang dùng: ${thing.title}`), 'primary')
    : price ? h('button', { type: 'button', class: 'btn primary', disabled: !canPay(wallet, { ...thing, price }), 'aria-label': `Mua ${thing.title}, giá ${price} ${COINS[thing.coin]}`, onclick: () => finish(buyThing(thing)) }, 'Mua', amount(thing.coin, price)) : null;
  // Món quay chưa có thì chỉ hiện bóng, riêng món huyền thoại và món của mốc 990 thì cho xem trước. Món mặc được thì mặc thử luôn lên nhân vật.
  const hidden = isHidden(thing);
  const picture = isMove(thing) ? skillStage(thing.id) : !(SLOTS[thing.slot] ?? LOOKS[thing.slot]) || thing.slot === 'say' || hidden ? pictureOf(thing) : avatarCard({ ...avatarOf(wallet), [thing.slot]: thing.id }, 'happy');
  const medal = thing.medal && !owned && medalOf(thing);
  const [have, need] = medal ? medal.at(feats()) : [];
  const dialog = h('dialog', { 'aria-label': thing.title }, h('div', { class: 'stack item-card' },
    h('span', { class: `got-face ${hidden ? 'unseen' : ''} ${isMove(thing) ? 'wide' : ''}` }, picture),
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
  const label = `${thing.title}, ${owned ? state.toLowerCase() : medal ? `tặng kèm huy hiệu ${medal.title}` : thing.fest ? 'quà ngày lễ' : `giá ${price} ${COINS[thing.coin]}${price < thing.price ? ', đang giảm giá' : ''}`}`;
  return h('li', null, h('button', { type: 'button', class: `thing ${owned ? 'owned' : medal ? 'locked' : ''}`, 'data-tier': medal ? 'epic' : thing.tier ?? 'common', 'aria-label': label, onclick: () => showThing(thing, redraw) },
    !owned && price < thing.price && h('i', { class: 'off', 'aria-hidden': 'true' }, `-${Math.round((1 - SALE) * 100)}%`),
    h('span', { class: 'got-face' }, pictureOf(thing)), h('small', null, thing.title),
    owned ? h('b', { class: 'state-done small' }, state) : medal ? h('span', { class: 'need' }, icon('lock'), medal.title) : thing.fest ? h('small', { class: 'muted' }, 'Chưa có') : h('span', { class: 'cost' }, priceTag(thing))));
}

/** Các kỹ năng đánh quái, xếp theo bậc. */
export const skillShelf = (redraw) => [h('p', { class: 'muted small' }, 'Mua ở đây hoặc quay ra. Kỹ năng nào cũng gây sát thương như nhau, chỉ khác hiệu ứng khi đánh boss và săn quái lỗi sai. Riêng chiêu cuối Vạn Kiếm Quy Tông có sát thương gấp đôi. Chạm vào để xem thử.'),
  ['common', 'rare', 'epic', 'legend'].map((tier) => {
    const list = GEAR.filter((thing) => isMove(thing) && thing.tier === tier);
    return [h('div', { class: 'item-head' }, tierTag(tier), h('b', { class: 'count' }, `${list.filter(owns).length}/${list.length}`)), h('ul', { class: 'album' }, list.map((thing) => thingTile(thing, redraw)))];
  })];

/** Bốn món giảm giá hôm nay. */
export const dealShelf = (redraw) => [h('ul', { class: 'album four' }, dealsOf(dayKey()).map((thing) => thingTile(thing, redraw))),
  h('p', { class: 'muted small' }, 'Mỗi ngày đổi bốn món khác. Món nào rồi cũng tới lượt giảm giá.')];

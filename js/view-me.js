// Trang Nhân vật: tủ đồ, quay thưởng và bộ sưu tập. Luật quay ở js/gacha.js, danh sách món ở js/gear.js, hình ở js/avatar-draw.js.
import { avatarCard, avatarFace, gearPicture, hairPicture } from './avatar-draw.js';
import { chestReward, markChests } from './chest.js';
import { giftChest, openChests, playChests } from './chest-scene.js';
import { BOSS, CHAIN_CHEST, DAY_CHEST, ODDS, PITY, SET_CHEST, SPARE, STREAK_TICKETS, WEEK_DAYS, WEEK_TICKETS } from './config.js';
import { bestTier, pityLeft } from './gacha.js';
import { GEAR, HAIRS, SHIRTS, SKINS, SLOTS, TIERS, TINTS, avatarOf, ownsGear, setsOf } from './gear.js';
import { setAvatar, spin } from './progress.js';
import { sayButton } from './speech.js';
import * as store from './store.js';
import { decorOf } from './town-room.js';
import { decorPicture } from './town-room-draw.js';
import { COINS, amount, backLink, band, button, h, heading, icon, linkButton, page, toast } from './ui.js';
import { remindersOn, setReminders } from './view-coach.js';
import { kitOf } from './wares.js';

const SIDES = [['', 'Tủ đồ'], ['pull', 'Quay thưởng'], ['sets', 'Bộ sưu tập']];
const LIGHTS = { rare: [110, 190, 255], epic: [208, 146, 255] }; // màu ánh sáng khi lượt quay có món hiếm, sử thi
const MANY = 10;

function pictureOf(item) {
  if (item.slot !== 'decor') return gearPicture(item, avatarOf(store.wallet));
  const el = decorPicture(decorOf(item.id));
  el.style.width = ''; // cỡ hình ở trang này do khung quyết định
  return el;
}
const tierTag = (tier) => h('span', { class: 'tier', 'data-tier': tier }, TIERS[tier] ?? 'Vật phẩm');
const kindText = ({ slot }) => SLOTS[slot] ?? 'Đồ trang trí phòng';
const english = ({ en, ipa }) => [h('b', { class: 'en', lang: 'en' }, en), h('span', { class: 'ipa' }, ipa)];

/** Thẻ dẫn tới trang Nhân vật, đặt ở trang Thưởng. */
export function meCard() {
  const have = GEAR.filter((item) => ownsGear(store.wallet, item)).length;
  return h('a', { class: 'me-card', href: '#/me' }, avatarFace(avatarOf(store.wallet), 'happy'),
    h('span', null, h('b', null, 'Nhân vật của bạn'), h('small', null, `Đã có ${have}/${GEAR.length} món`), amount('ticket', store.wallet.tickets)), icon('next'));
}

/* ---------- Tủ đồ ---------- */

/** Một hàng lựa chọn. `choices`: [[giá trị, nhãn, hình]]. */
const chooser = (title, name, value, choices, choose, kind) => h('fieldset', { class: `chooser ${kind}` }, h('legend', null, title),
  h('div', null, choices.map(([key, label, picture]) => h('label', null,
    h('input', { type: 'radio', name, checked: key === value, 'aria-label': label, onchange: () => choose(key) }),
    h('span', null, picture, kind === 'gear' && h('small', null, label))))));
const swatch = (color) => h('i', { class: 'swatch', style: `background: ${color}` });
const nobody = () => h('i', { class: 'nothing' }, icon('close'));

function closetSide() {
  const root = h('div', { class: 'stack' });
  const stage = h('div', { class: 'me-stage' });
  const wear = (key) => (value) => setAvatar(key, value).then(draw, () => toast('Chưa lưu được. Hãy thử lại.'));
  function draw() {
    const { wallet } = store;
    const avatar = avatarOf(wallet);
    const held = document.activeElement?.closest?.('.chooser') && document.activeElement;
    const back = held && [held.name, [...root.querySelectorAll(`[name="${held.name}"]`)].indexOf(held)];
    stage.replaceChildren(avatarCard(avatar, 'happy'));
    const missing = (slot) => GEAR.filter((item) => item.slot === slot && !ownsGear(wallet, item)).length;
    root.replaceChildren(
      h('section', { class: 'panel' }, h('h2', null, 'Dáng vẻ'),
        chooser('Màu da', 'skin', avatar.skin, SKINS.map((color, i) => [i, `Màu da ${i + 1}`, swatch(color)]), wear('skin'), 'color'),
        chooser('Kiểu tóc', 'hair', avatar.hair, Object.entries(HAIRS).map(([key, label]) => [key, label, hairPicture(key, avatar)]), wear('hair'), 'gear'),
        chooser('Màu tóc', 'tint', avatar.tint, TINTS.map((color, i) => [i, `Màu tóc ${i + 1}`, swatch(color)]), wear('tint'), 'color'),
        chooser('Màu áo', 'shirt', avatar.shirt, SHIRTS.map((color, i) => [i, `Màu áo ${i + 1}`, swatch(color)]), wear('shirt'), 'color')),
      h('section', { class: 'panel' }, h('h2', null, 'Đồ quay được'),
        Object.entries(SLOTS).map(([slot, title]) => {
          const mine = GEAR.filter((item) => item.slot === slot && ownsGear(wallet, item));
          const left = missing(slot);
          return mine.length
            ? chooser(left ? `${title} (còn ${left} món chưa có)` : title, slot, avatar[slot] ?? null, [[null, 'Không dùng', nobody()], ...mine.map((item) => [item.id, item.title, pictureOf(item)])], wear(slot), 'gear')
            : h('p', { class: 'muted small' }, `${title}: chưa có món nào.`);
        }),
        linkButton([icon('ticket'), wallet.tickets ? `Quay thưởng (${wallet.tickets} vé)` : 'Quay thưởng'], '#/me/pull', wallet.tickets ? 'primary' : '')),
      h('section', { class: 'panel' }, h('h2', null, 'Nhắc học'),
        h('label', { class: 'switch' }, h('span', null, 'Nhân vật nhắc bạn nên học gì'), h('input', { type: 'checkbox', role: 'switch', checked: remindersOn(), onchange: (e) => setReminders(e.target.checked) })),
        h('p', { class: 'muted small' }, 'Lời nhắc hiện ở trang Học và cuối mỗi lượt, dựa vào số từ đến hạn, câu sai và nhiệm vụ của bạn. App không gửi được thông báo khi đang đóng.')));
    if (back) root.querySelectorAll(`[name="${back[0]}"]`)[back[1]]?.focus({ preventScroll: true });
  }
  draw();
  return h('div', { class: 'closet' }, stage, root); // cùng một khối để hình nhân vật đứng yên ở trên khi cuộn chọn đồ
}

/* ---------- Quay thưởng ---------- */

/** Hình, bậc, tên và từ tiếng Anh của một thứ vừa quay được. */
function gotCard({ tier, item, kit, gold, gems }, alone) {
  const [picture, name, detail] = item ? [pictureOf(item), item.title, [h('span', { class: 'say-line' }, alone && sayButton(item.en), h('span', null, english(item)))]]
    : kit ? [icon(kit), kitOf(kit).title, h('small', null, kitOf(kit).detail)]
    : [icon(gold ? 'gold' : 'gem'), gold ? `${gold} ${COINS.gold}` : `${gems} ${COINS.gem}`, h('small', null, 'Bậc này bạn đã đủ món')];
  return h('div', { class: `prize got ${alone ? 'alone' : ''}`, 'data-tier': tier }, h('span', { class: 'got-face' }, picture), h('span', null, tierTag(tier), h('strong', null, name), detail));
}
const gotText = ({ item, kit, gold, gems }) => (item ? `${item.title}, bậc ${TIERS[item.tier].toLowerCase()}, tiếng Anh là ${item.en}` : kit ? kitOf(kit).title : `${gold ?? gems} ${gold ? COINS.gold : COINS.gem}`);

/** Quay `n` lần trong màn mở rương. Vừa đủ bộ nào thì mở luôn rương của bộ đó. */
async function pullScene(n) {
  let made = null;
  await playChests([{
    caption: n > 1 ? `Quay ${n} lần` : 'Quay thưởng', title: 'Bạn được gì đây?', gift: true, many: n > 1,
    async open() {
      made = await spin(n);
      if (!made) return null;
      const { got } = made;
      return { cards: got.map((one) => ({ el: gotCard(one, n === 1) })), say: `Bạn được: ${got.map(gotText).join('; ')}.`, light: LIGHTS[bestTier(got)] };
    },
  }], { ready: true, label: 'Quay thưởng' });
  if (!made?.full.length) return;
  const prizes = store.wallet.chests.filter((box) => made.full.some((set) => box.id === `set:${set.id}`));
  markChests();
  await openChests(prizes);
  markChests();
}

function oddsTable() {
  const note = {
    common: 'Trang phục, phụ kiện, khung', helper: 'Đồ dùng khi đánh boss', rare: 'Mũ, tai nghe, đồ đặt trong phòng', epic: 'Bạn đồng hành đi theo bạn',
  };
  return h('ul', { class: 'odds' }, Object.entries(ODDS).map(([tier, percent]) => h('li', null, tierTag(tier), h('span', null, note[tier]), h('b', { class: 'count' }, `${percent}%`))));
}

function pullSide(redraw) {
  const { wallet } = store;
  const { tickets } = wallet;
  const left = pityLeft(wallet);
  const full = GEAR.every((item) => ownsGear(wallet, item));
  const go = (n) => pullScene(n).finally(redraw);
  const ways = [
    ['Xong cả ba nhiệm vụ trong ngày', DAY_CHEST.tickets], ['Hạ một boss, mỗi màn một lần', BOSS.tickets], ['Hạ boss ở mức khó', BOSS.hard.tickets], ['Hạ boss tuần', BOSS.week.tickets],
    ['Xong chuỗi nhiệm vụ tuần', CHAIN_CHEST.tickets], [`Học đủ ${WEEK_DAYS} ngày trong tuần`, WEEK_TICKETS], ['Tới mỗi cột mốc chuỗi ngày', STREAK_TICKETS],
  ];
  return [
    h('section', { class: 'panel pull' }, giftChest(),
      h('p', { class: 'have', role: 'status' }, amount('ticket', tickets), h('span', { class: 'muted' }, tickets ? 'đang có' : 'Học để có thêm vé')),
      h('div', { class: 'pull-row' },
        h('button', { type: 'button', class: 'btn primary', disabled: tickets < 1, onclick: () => go(1) }, 'Quay 1 lần', amount('ticket', 1)),
        h('button', { type: 'button', class: 'btn marker', disabled: tickets < MANY, onclick: () => go(MANY) }, `Quay ${MANY} lần`, amount('ticket', MANY))),
      h('p', { class: 'muted small' }, full ? 'Bạn đã có đủ mọi món. Quay tiếp thì nhận vàng, kim cương hoặc vật phẩm.'
        : left <= 1 ? 'Lần quay tới chắc chắn ra món hiếm hoặc sử thi.' : `Chậm nhất ${left} lần quay nữa sẽ có món hiếm hoặc sử thi.`)),
    h('section', { class: 'panel' }, h('h2', null, 'Tỉ lệ mỗi lần quay'), oddsTable(),
      h('p', { class: 'muted small' }, `Không bao giờ ra món bạn đã có. Bậc nào hết món mới thì được ${SPARE.common.gold} vàng (thường), ${SPARE.rare.gems} kim cương (hiếm) hoặc ${SPARE.epic.gems} kim cương (sử thi). Cứ ${PITY} lần quay liền nhau thì chắc chắn có ít nhất một món hiếm hoặc sử thi.`)),
    h('section', { class: 'panel' }, h('h2', null, 'Cách có vé'),
      h('ul', { class: 'odds ways' }, ways.map(([text, n]) => h('li', null, h('span', null, text), amount('ticket', n, '+')))),
      h('p', { class: 'muted small' }, 'Vé nằm trong rương thưởng. Vé chỉ có nhờ học, không mua được bằng vàng, kim cương hay tiền thật.'))];
}

/* ---------- Bộ sưu tập ---------- */

function showItem(item, redraw) {
  const { wallet } = store;
  const owned = ownsGear(wallet, item);
  const worn = avatarOf(wallet)[item.slot] === item.id;
  const act = !owned ? null
    : item.slot === 'decor' ? linkButton('Mở phòng riêng', '#/room', 'primary')
    : button(worn ? 'Bỏ ra' : 'Dùng', () => setAvatar(item.slot, worn ? null : item.id).then(() => { dialog.close(); redraw(); }, () => toast('Chưa lưu được. Hãy thử lại.')), 'primary');
  const dialog = h('dialog', { 'aria-label': item.title }, h('div', { class: 'stack item-card' },
    h('span', { class: `got-face ${owned ? '' : 'unseen'}` }, pictureOf(item)), tierTag(item.tier),
    h('div', null, h('h2', null, item.title), h('p', { class: 'muted small' }, owned ? kindText(item) : `${kindText(item)}. Bạn chưa có món này.`)),
    h('p', { class: 'say-line' }, sayButton(item.en), h('span', null, english(item))),
    h('div', { class: 'row' }, button('Đóng', () => dialog.close()), act)));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

const setsSide = (redraw) => [
  ...setsOf(store.wallet).map((set) => h('section', { class: 'panel' },
    h('div', { class: 'item-head' }, h('h2', null, set.title, h('small', { class: 'latin set-en', lang: 'en' }, set.en)), h('b', { class: 'count' }, `${set.have}/${set.items.length}`)),
    h('ul', { class: 'album' }, set.items.map((item) => {
      const owned = ownsGear(store.wallet, item);
      return h('li', null, h('button', { type: 'button', 'data-tier': item.tier, class: owned ? '' : 'unseen', 'aria-label': `${item.title}, ${TIERS[item.tier].toLowerCase()}, ${owned ? 'đã có' : 'chưa có'}`, onclick: () => showItem(item, redraw) },
        h('span', { class: 'got-face' }, pictureOf(item)), h('small', null, item.title)));
    })),
    store.wallet.sets.includes(set.id) ? h('p', { class: 'muted small' }, 'Đã đủ bộ và đã nhận rương thưởng.') : h('p', { class: 'set-prize small' }, 'Đủ bộ được', chestReward(SET_CHEST)))),
  h('p', { class: 'muted small' }, 'Mỗi món là một từ hay gặp trong đề TOEIC. Chạm vào để nghe và xem phiên âm.')];

export function meScreen(side = '') {
  const root = h('div');
  const link = ([to, label]) => h('a', { href: `#/me${to && `/${to}`}`, 'aria-current': to === side && 'page' }, h('b', null, label));
  const content = { pull: pullSide, sets: setsSide }[side] ?? closetSide;
  const draw = () => root.replaceChildren(
    band('', backLink('Thưởng', '#/rewards'), heading('Nhân vật của bạn'), h('div', { class: 'purse' }, amount('ticket', store.wallet.tickets), amount('gold', store.wallet.gold), amount('gem', store.wallet.gems)),
      h('nav', { class: 'sides', 'aria-label': 'Mục của trang Nhân vật' }, SIDES.map(link))),
    page(content(draw)));
  draw();
  return [root];
}

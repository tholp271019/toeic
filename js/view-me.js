// Trang Nhân vật: tủ đồ, tiệm phụ kiện (js/view-wardrobe.js), quay thưởng và bộ sưu tập. Luật quay ở js/gacha.js, danh sách món ở js/gear.js, hình ở js/avatar-draw.js.
import { avatarCard, avatarFace, hairPicture } from './avatar-draw.js';
import { chestReward, markChests } from './chest.js';
import { RAINBOW, giftChest, openChests, playChests } from './chest-scene.js';
import { BOSS, CHAIN_CHEST, CHAPTER_CHEST, DAY_CHEST, EPIC_CHEST, EPIC_PITY, EVENT_CHEST, EVENT_ODDS, EXAM, FEST, LEGEND_CHEST, LEGEND_PITY, LESSON_BOSS, LEVEL_CHEST, ODDS, PEAKS, PITY, SET_CHEST, SPARE, STREAK_TICKETS, SUNDAY_CHEST, WEEK_CHEST, WEEK_DAYS, ULT } from './config.js';
import { BOOSTED, bestTier, epicLeft, legendLeft, oddsOn, pityLeft, setChest } from './gacha.js';
import { comingFests, festSets, festsOn } from './festivals.js';
import { dayKey } from './game.js';
import { ALL_GEAR, GEAR, HAIRS, PERFECT_SET, SHIRTS, SKINS, SLOTS, TIERS, TINTS, avatarOf, ownsGear, perfectOf, setsOf, isMove } from './gear.js';
import { setAvatar, spin } from './progress.js';
import * as store from './store.js';
import { COINS, amount, backLink, band, button, h, heading, icon, linkButton, meter, page, toast } from './ui.js';
import { short, span, waitText } from './view-calendar.js';
import { remindersOn, setReminders } from './view-coach.js';
import { skillPicture, skillStage } from './view-skill.js';
import { gotCard, isHidden, pictureOf, showThing, thingTile, tierTag } from './view-thing.js';
import { wardrobeSide } from './view-wardrobe.js';
import { kitOf } from './wares.js';

const SIDES = [['', 'Tủ đồ'], ['shop', 'Tiệm'], ['pull', 'Quay'], ['sets', 'Sưu tập']];
const LIGHTS = { rare: [110, 190, 255], epic: [208, 146, 255], legend: RAINBOW }; // màu ánh sáng khi lượt quay có món hiếm, sử thi, huyền thoại
const MANY = 10;

/** Thẻ dẫn tới trang Nhân vật, đặt ở trang Thưởng. */
export function meCard() {
  const have = ALL_GEAR.filter((item) => ownsGear(store.wallet, item)).length;
  return h('a', { class: 'me-card', href: '#/me' }, avatarFace(avatarOf(store.wallet), 'happy'),
    h('span', null, h('b', null, 'Nhân vật của bạn'), h('small', null, `Đã có ${have}/${ALL_GEAR.length} món`), amount('ticket', store.wallet.tickets)), icon('next'));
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
  const rolled = (slot) => GEAR.filter((item) => item.slot === slot && ownsGear(store.wallet, item)).map((item) => [item.id, item.title, pictureOf(item)]);
  const wear = (key) => (value) => setAvatar(key, value).then(draw, () => toast('Chưa lưu được. Hãy thử lại.'));
  /** Kỹ năng đang mang, có sân diễn thử. Không mang gì thì là nhát chém. */
  function skillPanel(avatar) {
    const all = GEAR.filter((item) => item.slot === 'skill');
    const mine = rolled('skill');
    const ults = rolled('ult');
    return h('section', { class: 'panel' }, h('h2', null, 'Kỹ năng đánh quái'), skillStage(avatar.skill),
      mine.length ? chooser(mine.length < all.length ? `Còn ${all.length - mine.length} kỹ năng chưa có` : 'Đã có đủ', 'skill', avatar.skill ?? null, [[null, 'Chém', skillPicture({})], ...mine], wear('skill'), 'gear')
        : h('p', { class: 'muted small' }, 'Bạn đang dùng nhát chém. Quay hoặc mua kỹ năng để đổi hiệu ứng khi đánh boss và săn quái lỗi sai.'),
      ults.length ? chooser(`Chiêu cuối: tung khi đúng ${ULT.every} câu liên tiếp, sát thương gấp đôi`, 'ult', avatar.ult ?? null, [[null, 'Không dùng', nobody()], ...ults], wear('ult'), 'gear')
        : h('p', { class: 'muted small' }, `Chiêu cuối: chưa có. Có Vạn Kiếm Quy Tông thì cứ đúng ${ULT.every} câu liên tiếp là tung một lần, sát thương gấp đôi.`),
      linkButton([icon('bag'), 'Mua kỹ năng'], '#/rewards/shop/skills', 'compact'));
  }
  function draw() {
    const { wallet } = store;
    const avatar = avatarOf(wallet);
    const held = document.activeElement?.closest?.('.chooser') && document.activeElement;
    const back = held && [held.name, [...root.querySelectorAll(`[name="${held.name}"]`)].indexOf(held)];
    stage.replaceChildren(avatarCard(avatar, 'happy'), h('a', { class: 'btn compact', href: '#/show' }, icon('star'), 'Hiệu ứng'));
    root.replaceChildren(
      h('section', { class: 'panel' }, h('h2', null, 'Dáng vẻ'),
        chooser('Màu da', 'skin', avatar.skin, SKINS.map((color, i) => [i, `Màu da ${i + 1}`, swatch(color)]), wear('skin'), 'color'),
        chooser('Kiểu tóc', 'hair', avatar.hair, Object.entries(HAIRS).map(([key, label]) => [key, label, hairPicture(key, avatar)]).concat(rolled('hair')), wear('hair'), 'gear'),
        chooser('Màu tóc', 'tint', avatar.tint, TINTS.map((color, i) => [i, `Màu tóc ${i + 1}`, swatch(color)]).concat(rolled('tint')), wear('tint'), 'color'),
        chooser('Màu áo', 'shirt', avatar.shirt, SHIRTS.map((color, i) => [i, `Màu áo ${i + 1}`, swatch(color)]), wear('shirt'), 'color')),
      h('section', { class: 'panel' }, h('h2', null, 'Đồ của bạn'),
        Object.entries(SLOTS).filter(([slot]) => !isMove({ slot })).map(([slot, title]) => {
          const all = ALL_GEAR.filter((item) => item.slot === slot);
          const mine = all.filter((item) => ownsGear(wallet, item));
          const left = all.length - mine.length;
          return mine.length
            ? chooser(left ? `${title} (còn ${left} món chưa có)` : title, slot, avatar[slot] ?? null, [[null, 'Không dùng', nobody()], ...mine.map((item) => [item.id, item.title, pictureOf(item)])], wear(slot), 'gear')
            : h('p', { class: 'muted small' }, `${title}: chưa có món nào.`);
        }),
        h('div', { class: 'row' }, linkButton([icon('bag'), 'Tới tiệm'], '#/me/shop', wallet.tickets ? '' : 'primary'), linkButton([icon('ticket'), wallet.tickets ? `Quay (${wallet.tickets} vé)` : 'Quay'], '#/me/pull', wallet.tickets ? 'primary' : ''))),
      skillPanel(avatar),
      h('section', { class: 'panel' }, h('h2', null, 'Nhắc học'),
        h('label', { class: 'switch' }, h('span', null, 'Nhân vật nhắc bạn nên học gì'), h('input', { type: 'checkbox', role: 'switch', checked: remindersOn(), onchange: (e) => setReminders(e.target.checked) })),
        h('p', { class: 'muted small' }, 'Lời nhắc hiện ở trang Học và cuối mỗi lượt, dựa vào số từ đến hạn, câu sai và nhiệm vụ của bạn. Tắt mục này thì vẫn được báo khi có giftcode mới. App không gửi được thông báo khi đang đóng.')));
    if (back) root.querySelectorAll(`[name="${back[0]}"]`)[back[1]]?.focus({ preventScroll: true });
  }
  draw();
  return h('div', { class: 'closet' }, stage, root); // cùng một khối để hình nhân vật đứng yên ở trên khi cuộn chọn đồ
}

/* ---------- Quay thưởng ---------- */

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
      const lucky = got.some(({ tier }) => tier === 'legend');
      return { cards: got.map((one) => ({ el: gotCard(one, n === 1), cheer: one.tier === 'legend' })), title: lucky && 'Huyền thoại!', say: `Bạn được: ${got.map(gotText).join('; ')}.`, light: LIGHTS[bestTier(got)] };
    },
  }], { ready: true, label: 'Quay thưởng' });
  if (!made?.full.length) return;
  const prizes = store.wallet.chests.filter((box) => made.full.some((set) => box.id === `set:${set.id}`));
  markChests();
  await openChests(prizes);
  markChests();
}

/** Tỉ lệ hôm nay. Trong sự kiện thì ghi kèm tỉ lệ ngày thường. */
function oddsTable(odds) {
  const note = {
    common: 'Trang phục, phụ kiện, kiểu tóc, thú cưng, kỹ năng', helper: 'Đồ dùng khi đánh boss', rare: 'Mũ, đồ trong phòng, tóc, thú cưng và kỹ năng hiếm', epic: 'Mười bộ hóa trang, bạn đồng hành, kỹ năng lớn',
    legend: 'Món của năm bộ Huyền thoại và sáu kỹ năng Huyền thoại',
  };
  return h('ul', { class: 'odds' }, Object.entries(odds).map(([tier, percent]) => h('li', null, tierTag(tier), h('span', null, note[tier]),
    h('b', { class: `count ${percent > ODDS[tier] ? 'boosted' : ''}` }, percent !== ODDS[tier] && h('s', null, h('span', { class: 'sr-only' }, 'Ngày thường '), `${ODDS[tier]}%`), `${percent}%`))));
}
/** Báo sự kiện đang tăng tỉ lệ, hoặc sự kiện kế tiếp. */
function eventNote() {
  const day = dayKey();
  const [fest] = festsOn(day);
  const [next] = comingFests(day);
  return fest
    ? h('a', { class: 'boost', href: '#/events', style: `--tone: ${fest.tone}` }, h('b', null, `${fest.title}: tăng tỉ lệ mọi món`), h('span', null, `Sử thi x${EVENT_ODDS.epic}, Huyền thoại x${EVENT_ODDS.legend}. Hết ngày ${short(fest.end)}.`))
    : h('p', { class: 'muted small' }, `Trong ngày lễ, tỉ lệ Sử thi x${EVENT_ODDS.epic} và Huyền thoại x${EVENT_ODDS.legend}. Dịp gần nhất: ${next.title}, ${span(next)}.`);
}

/** Một bộ đếm tới lần chắc chắn có món bậc `tier`. */
const counter = (tier, left, every, note) => [h('div', { class: 'item-head' }, tierTag(tier), h('b', { class: 'count' }, `${every - left}/${every}`)), meter(every - left, every), h('p', { class: 'small' }, note)];
const countNote = (name, left) => (left <= 1 ? `Lần quay tới chắc chắn ra một món ${name}.` : `Chậm nhất ${left} lần quay nữa chắc chắn ra một món ${name}.`);

/** Bộ đếm tới món sử thi và huyền thoại chắc chắn có, và năm bộ huyền thoại đã góp được bao nhiêu. */
function luckBox() {
  const { wallet } = store;
  const sets = setsOf(wallet).filter((set) => set.legend);
  const every = (tier) => GEAR.filter((item) => item.tier === tier).every((item) => ownsGear(wallet, item));
  return h('div', { class: 'luck' },
    counter('epic', epicLeft(wallet), EPIC_PITY, every('epic') ? 'Bạn đã có đủ mọi món Sử thi.' : countNote('Sử thi', epicLeft(wallet))),
    counter('legend', legendLeft(wallet), LEGEND_PITY, every('legend') ? 'Bạn đã có đủ mọi món Huyền thoại.' : countNote('Huyền thoại', legendLeft(wallet))),
    h('div', { class: 'legends' }, sets.map((set) => h('a', { href: '#/me/sets', onclick: () => { opened.add('group-legend').add(set.id); }, 'aria-label': `Bộ ${set.title}, có ${set.have} trên ${set.items.length} món`, 'data-tier': 'legend' }, h('span', { class: 'got-face' }, pictureOf(set.items[0])), `${set.have}/${set.items.length}`))));
}

function pullSide(redraw) {
  const { wallet } = store;
  const { tickets } = wallet;
  const left = pityLeft(wallet);
  const full = GEAR.every((item) => ownsGear(wallet, item));
  const go = (n) => pullScene(n).finally(redraw);
  const ways = [
    ['Mỗi ngày', [['Xong cả ba nhiệm vụ', DAY_CHEST], ['Giúp một người ở TOEIC Town', EVENT_CHEST], ['Học trong những ngày có sự kiện', FEST.day]]],
    ['Mỗi tuần', [[`Học đủ ${WEEK_DAYS} ngày`, WEEK_CHEST], ['Xong chuỗi nhiệm vụ tuần', CHAIN_CHEST], ['Nhiệm vụ Chủ nhật', SUNDAY_CHEST], ['Hạ boss tuần', BOSS.week], ['Đọc một chương truyện ở TOEIC Town', CHAPTER_CHEST]]],
    ['Các mốc', [['Hạ một boss, mỗi màn một lần', BOSS], ['Hạ boss ở mức khó', BOSS.hard], ['Hạ một boss ngữ pháp', LESSON_BOSS], ['Đạt bài kiểm tra cuối tháng', EXAM], [`Thi cả đề 120 phút đạt ${PEAKS[0][0]} điểm`, PEAKS[0][1]], [`Thi cả đề đạt ${PEAKS.at(-1)[0]} điểm`, PEAKS.at(-1)[1]], ['Tới mốc chuỗi ngày', { tickets: STREAK_TICKETS }],
      ['Lên cấp 5, 10, 15, 20', LEVEL_CHEST], ['Xong một sự kiện ngày lễ', FEST.chest], ['Đủ một bộ thường hoặc phong cách', SET_CHEST], ['Đủ một bộ Sử thi', EPIC_CHEST], ['Đủ một bộ Huyền thoại', LEGEND_CHEST]]],
  ];
  return [
    h('section', { class: 'panel pull' }, giftChest(), eventNote(),
      h('p', { class: 'have', role: 'status' }, amount('ticket', tickets), h('span', { class: 'muted' }, tickets ? 'đang có' : 'Học để có thêm vé')),
      h('div', { class: 'pull-row' },
        h('button', { type: 'button', class: 'btn primary', disabled: tickets < 1, onclick: () => go(1) }, 'Quay 1 lần', amount('ticket', 1)),
        h('button', { type: 'button', class: 'btn marker', disabled: tickets < MANY, onclick: () => go(MANY) }, `Quay ${MANY} lần`, amount('ticket', MANY))),
      h('p', { class: 'muted small' }, full ? 'Bạn đã có đủ mọi món. Quay tiếp thì nhận vàng, kim cương hoặc vật phẩm.'
        : left <= 1 ? 'Lần quay tới chắc chắn ra món hiếm trở lên.' : `Chậm nhất ${left} lần quay nữa sẽ có món hiếm trở lên.`),
      luckBox()),
    h('section', { class: 'panel' }, h('h2', null, festsOn(dayKey()).length ? 'Tỉ lệ trong sự kiện' : 'Tỉ lệ mỗi lần quay'), oddsTable(oddsOn(dayKey())),
      h('p', { class: 'muted small' }, `Không bao giờ ra món bạn đã có. Bậc nào hết món mới thì được ${SPARE.common.gold} vàng (thường), ${SPARE.rare.gems} kim cương (hiếm), ${SPARE.epic.gems} kim cương (sử thi) hoặc ${SPARE.legend.gems} kim cương (huyền thoại). Cứ ${PITY} lần quay liền nhau thì chắc chắn có ít nhất một món hiếm trở lên, cứ ${EPIC_PITY} lần thì có một món sử thi, cứ ${LEGEND_PITY} lần thì có một món huyền thoại. Đúng lần chắc chắn có sử thi mà trúng huyền thoại thì món sử thi tới ở lần sau.`)),
    h('section', { class: 'panel' }, h('h2', null, 'Cách có vé'),
      ways.map(([title, list]) => [h('h3', { class: 'ways-title' }, title), h('ul', { class: 'odds ways' }, list.map(([text, { tickets: n }]) => h('li', null, h('span', null, text), amount('ticket', n, '+'))))]),
      h('p', { class: 'muted small' }, 'Vé nằm trong rương thưởng. Vé chỉ có nhờ học, không mua được bằng vàng, kim cương hay tiền thật.'))];
}

/* ---------- Bộ sưu tập ---------- */

const opened = new Set(); // nhóm và bộ đang mở, để xem một món hoặc sang trang khác rồi quay lại thì vẫn mở như cũ
/** Một mục mở ra, thu gọn được. `body` chỉ dựng khi mở lần đầu, vì cả trang có mấy trăm hình. */
function fold(key, kind, head, body) {
  const open = opened.has(key);
  let built = false;
  const build = (el) => { if (!built) { built = true; el.append(h('div', { class: 'fold-body' }, body())); } };
  const el = h('details', { class: kind, open, 'data-fold': key, ontoggle: () => { if (el.open) { opened.add(key); build(el); } else opened.delete(key); } }, h('summary', null, head, icon('next')));
  if (open) build(el);
  return el;
}

function album(set, redraw) {
  if (set.fest) return h('ul', { class: 'album' }, set.items.map((item) => thingTile(item, redraw)));
  return h('ul', { class: 'album' }, set.items.map((item) => {
    const owned = ownsGear(store.wallet, item);
    return h('li', null, h('button', { type: 'button', 'data-tier': item.tier, class: isHidden(item) ? 'unseen' : '', 'aria-label': `${item.title}, ${TIERS[item.tier].toLowerCase()}, ${owned ? 'đã có' : 'chưa có'}`, onclick: () => showThing(item, redraw) },
      h('span', { class: 'got-face' }, pictureOf(item)), h('small', null, item.title), (set.legend || set.id === PERFECT_SET.id) && owned && h('b', { class: 'state-done small' }, 'Đã có')));
  }));
}
function setNote(set) {
  if (set.fest) return h('p', { class: 'muted small' }, `${set.full ? 'Bạn đã có đủ quà của ngày lễ này.' : 'Không quay được. Học trong ngày lễ và qua các mốc thì được.'} ${waitText(set.fest, dayKey())}, ${span(set.fest)}.`);
  if (set.id === PERFECT_SET.id) return h('p', { class: 'muted small' }, set.full ? 'Bạn đã đạt 990 điểm và có cả bộ.' : 'Không quay được. Thi cả đề 120 phút đạt 990 điểm thì được cả bộ.');
  return store.wallet.sets.includes(set.id) ? h('p', { class: 'muted small' }, 'Đã đủ bộ và đã nhận rương thưởng.') : h('p', { class: 'set-prize small' }, 'Đủ bộ được', chestReward(setChest(set)));
}
/** Một bộ: thu gọn thì thấy một món làm mẫu, tên bộ và số món đã có. */
function setFold(set, redraw, kind = 'set-row') {
  const face = set.items.find((item) => ownsGear(store.wallet, item)) ?? set.items[0];
  const count = `${set.have}/${set.items.length}`;
  return fold(`${set.fest ? 'fest-' : ''}${set.id}`, kind, [
    h('span', { class: `got-face ${isHidden(face) ? 'unseen' : ''}`, 'aria-hidden': 'true' }, pictureOf(face)),
    h('span', { class: 'fold-name' }, h('b', null, set.title), h('small', { class: 'latin', lang: 'en' }, set.en)),
    set.full ? h('span', { class: 'state-done count' }, icon('check'), count) : h('b', { class: 'count' }, count)], () => [album(set, redraw), setNote(set)]);
}

const GROUPS = [
  ['plain', 'Bộ thường', ({ epic, legend, style, fest, skill }) => !epic && !legend && !style && !fest && !skill],
  ['skill', 'Kỹ năng đánh quái', ({ skill }) => skill, 'Quay được hoặc mua ở Cửa hàng. Chọn kỹ năng để dùng ở Tủ đồ.'],
  ['style', 'Phong cách', ({ style }) => style, 'Tóc, màu nhuộm, nét mặt và bong bóng lời thoại đổi ở Tủ đồ. Tường và sàn đổi ở phòng riêng. Thú cưng đi theo bạn trong TOEIC Town.'],
  ['epic', 'Bộ Sử thi', ({ epic }) => epic, 'Mỗi bộ là một bộ hóa trang năm món, món nào cũng mặc hoặc mang theo được.'],
  ['legend', 'Bộ Huyền thoại', ({ legend }) => legend, `Tỉ lệ ${ODDS.legend}% mỗi lần quay, trong ngày lễ là ${BOOSTED.legend}%, cứ ${LEGEND_PITY} lần thì chắc chắn có một món. Mỗi bộ có phụ kiện, đồ trang trí, khung thẻ, nền thẻ và giống cây. Đủ bộ thì nhân vật có hiệu ứng riêng: ánh sáng quanh người, dấu chân và linh vật bay theo sau.`],
  ['fest', 'Quà ngày lễ', ({ fest }) => fest, 'Chỉ nhận được trong ngày lễ, năm nào cũng có lại. Ngày lễ gần nhất xếp trước.'],
];

function groupFold([id, title, test, about], sets, redraw) {
  const list = sets.filter(test);
  return fold(`group-${id}`, 'panel set-group', [
    h('span', { class: 'fold-name' }, h('h2', null, title), h('small', null, `Đủ ${list.filter((set) => set.full).length}/${list.length} bộ, có ${list.reduce((n, set) => n + set.have, 0)}/${list.reduce((n, set) => n + set.items.length, 0)} món`))], () => {
    const rows = list.map((set) => setFold(set, redraw));
    const all = button('', () => { const open = rows.some((row) => !row.open); for (const row of rows) row.open = open; }, 'compact');
    const label = () => { all.textContent = rows.some((row) => !row.open) ? 'Mở hết các bộ' : 'Thu gọn các bộ'; };
    for (const row of rows) row.addEventListener('toggle', label);
    label();
    return [about && h('p', { class: 'muted small' }, about),
      h('div', { class: 'row' }, all, id === 'legend' && linkButton([icon('star'), 'Xem hiệu ứng'], '#/show', 'compact'), id === 'fest' && linkButton('Lịch sự kiện', '#/events', 'compact')),
      h('div', null, rows)];
  });
}

function setsSide(redraw) {
  const sets = [...setsOf(store.wallet), ...festSets(store.wallet, dayKey())];
  return [
    h('p', { class: 'muted small' }, 'Mỗi món là một từ tiếng Anh. Mở một bộ rồi chạm vào món để nghe và xem phiên âm.'),
    GROUPS.map((group) => groupFold(group, sets, redraw)),
    setFold(perfectOf(store.wallet), redraw, 'panel set-row alone')];
}

export function meScreen(side = '') {
  const root = h('div');
  const link = ([to, label]) => h('a', { href: `#/me${to && `/${to}`}`, 'aria-current': to === side && 'page' }, h('b', null, label));
  const content = { shop: wardrobeSide, pull: pullSide, sets: setsSide }[side] ?? closetSide;
  const draw = () => root.replaceChildren(
    band('', backLink('Thưởng', '#/rewards'), heading('Nhân vật của bạn'), h('div', { class: 'purse' }, amount('ticket', store.wallet.tickets), amount('gold', store.wallet.gold), amount('gem', store.wallet.gems)),
      h('nav', { class: 'sides', 'aria-label': 'Mục của trang Nhân vật' }, SIDES.map(link))),
    page(content(draw)));
  draw();
  return [root];
}

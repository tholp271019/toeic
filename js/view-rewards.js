// Trang Thưởng: chuỗi ngày, nhiệm vụ, và cửa hàng đổi vàng, kim cương.
import { DAY_GOLD, DAY_MOVES, FREEZE, NEW_GOALS, WEEK_DAYS, WEEK_GEMS } from './config.js';
import { canPay, dayKey, doneInWeek, nextMilestone, weekOf } from './game.js';
import { goalRow, questSection } from './pieces.js';
import { purchase, setGoal, setWishes, streak, today } from './progress.js';
import * as store from './store.js';
import { LOOKS, lookSample, owns, setTheme, theme } from './view-look.js';
import { amount, ask, band, button, h, heading, icon, longList, page, toast } from './ui.js';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SHOP = 'shop';

/** Chuỗi, vàng và kim cương đang có. Ở trang Học thì bấm vào để tới trang Thưởng. */
export const purse = (props = {}) => h(props.href ? 'a' : 'div', { class: 'purse', ...props },
  amount('flame', streak()), amount('gold', store.wallet.gold), amount('gem', store.wallet.gems));

function weekStrip() {
  const now = dayKey();
  return h('ol', { class: 'week' }, weekOf(now).map((key, i) => {
    const day = store.days.get(key);
    const [state, text] = day?.done ? ['done', 'đã học'] : day?.frozen ? ['kept', 'dùng thẻ giữ chuỗi'] : key === now ? ['now', 'hôm nay'] : ['', key < now ? 'không học' : 'chưa tới'];
    return h('li', { class: state }, h('span', { 'aria-hidden': 'true' }, WEEKDAYS[i]),
      h('i', { role: 'img', 'aria-label': `${WEEKDAYS[i]}: ${text}` }, state === 'done' ? icon('flame') : state === 'kept' && icon('keep')));
  }));
}

function streakText(count) {
  const left = Math.max(0, DAY_MOVES - today().moves);
  if (!today().done) return `Học ${left} lượt nữa để ${count ? 'giữ chuỗi hôm nay' : 'bắt đầu chuỗi'}. Mỗi thẻ, mỗi câu là một lượt.`;
  return store.wallet.best > count ? `Hôm nay đã xong. Dài nhất: ${store.wallet.best} ngày.` : 'Hôm nay đã xong. Đây là chuỗi dài nhất của bạn.';
}

/* ---------- Nhiệm vụ ---------- */

function questsSide() {
  const count = streak();
  const aim = nextMilestone(count);
  return [
    questSection('Nhiệm vụ hôm nay') ?? h('p', { class: 'note' }, 'Nạp một bộ từ vựng để có nhiệm vụ mỗi ngày.'),
    h('section', null, h('h2', null, 'Đường dài'),
      h('ul', { class: 'list' },
        goalRow({ name: 'gift', title: `Học đủ ${WEEK_DAYS} ngày trong tuần`, value: Math.min(WEEK_DAYS, doneInWeek(store.days, dayKey())), target: WEEK_DAYS, reward: amount('gem', WEEK_GEMS, '+') }),
        aim && goalRow({ name: 'keep', title: `Chuỗi ${aim[0]} ngày`, value: count, target: aim[0], reward: amount('gem', aim[1], '+') }))),
    h('section', null, h('h2', null, 'Mục tiêu mỗi ngày'),
      h('div', { class: 'panel' },
        h('fieldset', null, h('legend', null, 'Số từ mới'),
          h('div', { class: 'segments' }, NEW_GOALS.map((n) => h('label', null,
            h('input', { type: 'radio', name: 'goal', value: n, checked: n === store.wallet.goal, onchange: () => setGoal(n).then(() => dispatchEvent(new HashChangeEvent('hashchange')), () => toast('Chưa lưu được mục tiêu.')) }),
            h('span', null, String(n)))))),
        h('p', { class: 'muted small' }, 'Càng học nhiều từ mới thì vài ngày sau càng nhiều từ phải ôn. Ôn không kịp thì giảm số này.'))),
    h('p', { class: 'muted small' }, `Mỗi thẻ được 1 vàng, mỗi câu quiz hoặc bài luyện tập đúng được 2 vàng, tối đa ${DAY_GOLD} vàng một ngày. Vàng từ nhiệm vụ tính riêng.`),
  ];
}

/* ---------- Cửa hàng ---------- */

const NAMES = { gold: 'vàng', gem: 'kim cương' };

/** Hỏi tên và giá của một phần thưởng tự đặt. */
function askWish() {
  return new Promise((resolve) => {
    const title = h('input', { type: 'text', id: 'wish-title', maxlength: 60, autocomplete: 'off', placeholder: 'Ví dụ: một ly trà sữa' });
    const price = h('input', { type: 'text', id: 'wish-price', inputmode: 'numeric', maxlength: 5, autocomplete: 'off', value: '500' });
    const problem = h('p', { class: 'state-error small', role: 'alert' });
    let wish = null;
    const dialog = h('dialog', { 'aria-label': 'Thêm phần thưởng' },
      h('form', {
        method: 'dialog', class: 'stack',
        onsubmit: (e) => {
          const cost = Number(price.value.trim());
          if (!title.value.trim() || !Number.isInteger(cost) || cost < 1) {
            e.preventDefault();
            problem.textContent = title.value.trim() ? 'Giá phải là số nguyên từ 1 trở lên.' : 'Hãy nhập tên phần thưởng.';
            return;
          }
          wish = { id: `w${Date.now()}`, title: title.value.trim(), price: cost, coin: dialog.querySelector('[name=coin]:checked').value };
        },
      },
      h('h2', null, 'Thêm phần thưởng'),
      h('label', { for: 'wish-title', class: 'small' }, 'Bạn muốn tự thưởng gì?'), title,
      h('label', { for: 'wish-price', class: 'small' }, 'Giá'), price,
      h('div', { class: 'segments' }, Object.entries(NAMES).map(([coin, name], i) => h('label', null,
        h('input', { type: 'radio', name: 'coin', value: coin, checked: i === 0 }), h('span', null, name[0].toUpperCase() + name.slice(1))))),
      h('p', { class: 'muted small' }, 'Một ngày học đủ nhiệm vụ được khoảng 150 vàng và 1 kim cương.'),
      problem,
      h('div', { class: 'row' }, button('Hủy', () => dialog.close()), h('button', { class: 'btn primary' }, 'Thêm'))));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(wish); });
    document.body.append(dialog);
    dialog.showModal();
    title.focus();
  });
}

const IDEAS = [['Xem một tập phim', 300, 'gold'], ['Một ly trà sữa', 500, 'gold'], ['Đi ăn món mình thích', 1200, 'gold'], ['Mua một món đồ nhỏ', 30, 'gem']];

function shopSide(redraw) {
  const { wallet } = store;
  const priceButton = (item, onclick) => h('button', {
    type: 'button', class: 'btn compact price', disabled: !canPay(wallet, item), onclick, 'aria-label': `Đổi ${item.title}, giá ${item.price} ${NAMES[item.coin]}`,
  }, amount(item.coin, item.price));

  async function take(item, body, after) {
    if (!await ask({ title: item.title, body, action: 'Đổi' })) return;
    try {
      if (!await purchase(item)) return toast('Chưa đủ để đổi.');
      after?.();
      redraw();
      toast(`Đã đổi: ${item.title}`);
    } catch {
      toast('Chưa đổi được. Hãy thử lại.');
    }
  }
  const saveWishes = (change) => setWishes(change).then(redraw, () => toast('Chưa lưu được. Hãy thử lại.'));
  const addWish = async () => { const wish = await askWish(); if (wish) saveWishes((list) => [...list, wish]); };

  const freeze = { kind: 'freeze', title: 'Thẻ giữ chuỗi', ...FREEZE };
  const full = wallet.freezes >= FREEZE.max;
  const wishRow = (wish) => h('li', { class: 'ware' },
    h('span', { class: 'action-icon' }, icon('gift')), h('b', null, wish.title),
    priceButton({ kind: 'wish', ...wish }, () => take({ kind: 'wish', ...wish }, `Dùng ${wish.price} ${NAMES[wish.coin]}. Đổi xong thì tự thưởng cho mình nhé.`)),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Xóa ${wish.title}`, onclick: () => saveWishes((list) => list.filter((x) => x.id !== wish.id)) }, icon('trash')));

  return [
    h('section', null, h('h2', null, 'Phần thưởng của bạn'),
      wallet.wishes.length > 0 ? h('ul', { class: 'list' }, wallet.wishes.map(wishRow))
        : h('div', { class: 'panel' }, h('p', null, 'Tự đặt một món ngoài đời rồi học để đổi. Bấm một gợi ý để thêm:'),
          h('div', { class: 'ideas' }, IDEAS.map(([title, price, coin], i) => h('button', { type: 'button', class: 'idea', onclick: () => saveWishes((list) => [...list, { id: `w${Date.now()}${i}`, title, price, coin }]) },
            h('span', null, title), amount(coin, price))))),
      button([icon('plus'), 'Thêm phần thưởng'], addWish)),
    h('section', null, h('h2', null, 'Giữ chuỗi'),
      h('ul', { class: 'list' }, h('li', { class: 'ware' },
        h('span', { class: 'action-icon' }, icon('keep')),
        h('span', null, h('b', null, 'Thẻ giữ chuỗi'), h('small', null, `Lỡ một ngày thì thẻ tự cứu chuỗi. Đang có ${wallet.freezes}/${FREEZE.max}.`)),
        full ? h('span', { class: 'muted small' }, 'Đã đủ') : priceButton(freeze, () => take(freeze, `Dùng ${FREEZE.price} vàng để mua một thẻ giữ chuỗi.`))))),
    h('section', null, h('h2', null, 'Giao diện màu'),
      h('div', { class: 'looks' }, LOOKS.filter((look) => look.price).map((look) => h('div', { class: 'look' },
        lookSample(look), h('b', null, look.title), h('span', { class: 'muted small' }, look.detail),
        look.id === theme() ? h('b', { class: 'state-done small' }, 'Đang dùng')
          : owns(look) ? button('Dùng màu này', () => { setTheme(look.id); redraw(); }, 'compact')
          : priceButton({ kind: 'look', ...look }, () => take({ kind: 'look', ...look }, `Dùng ${look.price} ${NAMES[look.coin]} để mở giao diện này.`, () => setTheme(look.id))))))),
    wallet.spent.length > 0 && h('section', null, h('h2', null, 'Đã đổi'),
      longList(`${wallet.spent.length} lần đổi`, wallet.spent.map((x) => h('li', { class: 'item' }, h('div', { class: 'item-head' },
        h('span', null, x.title, h('span', { class: 'muted small' }, ` ${new Date(x.at).toLocaleDateString('vi-VN')}`)), amount(x.coin, x.price, '-')))))),
  ];
}

export function rewardsScreen(side = '') {
  const shop = side === SHOP;
  const root = h('div');
  const link = (to, label) => h('a', { href: `#/rewards${to && `/${to}`}`, 'aria-current': (to === SHOP) === shop && 'page' }, h('b', null, label));
  function draw() {
    const count = streak();
    root.replaceChildren(
      band('', heading(count ? `Chuỗi ${count} ngày` : 'Thưởng'), h('p', null, streakText(count)),
        weekStrip(), purse(),
        h('nav', { class: 'sides', 'aria-label': 'Mục thưởng' }, link('', 'Nhiệm vụ'), link(SHOP, 'Cửa hàng'))),
      page(shop ? shopSide(draw) : questsSide()));
  }
  draw();
  return [root];
}

// Cửa hàng: đổi vàng và kim cương lấy phần thưởng tự đặt, vé, trò chơi và đồ trang trí.
import { openChests } from './chest-scene.js';
import { FREEZE, TREE_LEVELS } from './config.js';
import { applyWear, frame, has, paper, party } from './decor.js';
import { addDays, brokenStreak, canPay, dayKey, isDouble, leaveFrom, newDay } from './game.js';
import { doubleGold, planting, purchase, repairStreak, seedsFrom, setSeeds, setWear, setWishes, takeLeave } from './progress.js';
import * as store from './store.js';
import { LOOKS, lookSample, owns, setTheme, theme } from './view-look.js';
import { seedName, treePicture } from './trees.js';
import { COINS, amount, ask, askChoices, button, h, icon, linkButton, longList, toast } from './ui.js';
import { dealShelf, skillShelf, tierTag } from './view-thing.js';
import { BADGES, CROSS, DOUBLE, FONTS, FRAMES, HINT, KIT, LEAVE, PARTY, PATTERNS, REPAIR, SEEDS, SPRINT, SWAP } from './wares.js';

const IDEAS = [['Xem một tập phim', 300, 'gold'], ['Một ly trà sữa', 500, 'gold'], ['Đi ăn món mình thích', 1200, 'gold'], ['Mua một món đồ nhỏ', 30, 'gem']];
const cost = (item) => `${item.price} ${COINS[item.coin]}`;

/** Tên một ngày trong danh sách chọn. */
function dayName(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });
  return n < 2 ? `${['Hôm nay', 'Ngày mai'][n]} (${date})` : date;
}
/** Các ngày sắp tới dùng được, dạng lựa chọn cho askChoices. */
const nextDays = (count, usable) => Array.from({ length: count }, (_, n) => [addDays(dayKey(), n), n])
  .filter(([key]) => usable(key)).map(([key, n]) => [key, dayName(key, n)]);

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
          const value = Number(price.value.trim());
          if (!title.value.trim() || !Number.isInteger(value) || value < 1) {
            e.preventDefault();
            problem.textContent = title.value.trim() ? 'Giá phải là số nguyên từ 1 trở lên.' : 'Hãy nhập tên phần thưởng.';
            return;
          }
          wish = { id: `w${Date.now()}`, title: title.value.trim(), price: value, coin: dialog.querySelector('[name=coin]:checked').value };
        },
      },
      h('h2', null, 'Thêm phần thưởng'),
      h('label', { for: 'wish-title', class: 'small' }, 'Bạn muốn tự thưởng gì?'), title,
      h('label', { for: 'wish-price', class: 'small' }, 'Giá'), price,
      h('div', { class: 'segments' }, [['gold', 'Vàng'], ['gem', 'Kim cương']].map(([coin, name], i) => h('label', null,
        h('input', { type: 'radio', name: 'coin', value: coin, checked: i === 0 }), h('span', null, name)))),
      h('p', { class: 'muted small' }, 'Một ngày học đủ nhiệm vụ được khoảng 200 vàng và 2 kim cương.'),
      problem,
      h('div', { class: 'row' }, button('Hủy', () => dialog.close()), h('button', { class: 'btn primary' }, 'Thêm'))));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(wish); });
    document.body.append(dialog);
    dialog.showModal();
    title.focus();
  });
}

export function shopSide(redraw) {
  const { wallet } = store;
  const priceButton = (item, onclick, disabled = false) => h('button', {
    type: 'button', class: 'btn compact price', disabled: disabled || !canPay(wallet, item), onclick, 'aria-label': `Đổi ${item.title}, giá ${cost(item)}`,
  }, amount(item.coin, item.price));

  /** Chạy một lần đổi rồi vẽ lại. `work` trả về giá trị "sai" khi không đổi được; `after` có thể trả về lời báo riêng. */
  async function settle(item, work, after) {
    let result;
    try {
      result = await work();
    } catch {
      return toast('Chưa đổi được. Hãy thử lại.');
    }
    if (!result) return toast('Chưa đủ để đổi.');
    const message = after?.(result);
    redraw();
    toast(message ?? `Đã đổi: ${item.title}`);
  }
  async function take(item, body, { extra, after } = {}) {
    if (await ask({ title: item.title, body, action: 'Đổi' })) await settle(item, () => purchase(item, extra), after);
  }
  /** Nối lại chuỗi có khi qua luôn cột mốc đã lỡ: rương của cột mốc được mở ngay. */
  const mended = (count) => {
    const won = store.wallet.chests.filter((box) => !wallet.chests.some((old) => old.id === box.id));
    if (won.length) openChests(won).then(redraw);
    return `Chuỗi đã trở lại ${count} ngày.`;
  };
  async function pickDay(item, body, usable, use) {
    const answer = await askChoices({ title: item.title, body, action: 'Đổi', fields: [{ name: 'day', label: 'Bắt đầu từ', options: nextDays(item.ahead, usable) }] });
    if (answer) await settle(item, () => use(answer.day));
  }
  const saveWishes = (change) => setWishes(change).then(redraw, () => toast('Chưa lưu được. Hãy thử lại.'));
  const addWish = async () => { const wish = await askWish(); if (wish) saveWishes((list) => [...list, wish]); };
  const wear = (change) => setWear(change).then(() => { applyWear(); redraw(); }, () => toast('Chưa lưu được. Hãy thử lại.'));

  const ware = (name, title, detail, end) => h('li', { class: 'ware' }, h('span', { class: 'action-icon' }, icon(name)),
    h('span', null, h('b', null, title), h('small', null, detail)), end);
  const done = (text) => h('span', { class: 'muted small' }, text);
  /** Món không bán: món huyền thoại dẫn sang trang Quay, món của mốc 990 dẫn sang trang Thi thử. */
  const pullOnly = ({ tier }) => h('a', { class: 'pull-only', href: tier === 'legend' ? '#/me/pull' : '#/mocks' }, tierTag(tier), h('span', null, tier === 'legend' ? 'Chỉ có khi quay' : 'Thi đạt 990 điểm'));

  /* Phần thưởng tự đặt */
  const wishRow = (wish) => h('li', { class: 'ware' },
    h('span', { class: 'action-icon' }, icon('gift')), h('b', null, wish.title),
    priceButton({ kind: 'wish', ...wish }, () => take({ kind: 'wish', ...wish }, `Dùng ${cost(wish)}. Đổi xong thì tự thưởng cho mình nhé.`)),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Xóa ${wish.title}`, onclick: () => saveWishes((list) => list.filter((x) => x.id !== wish.id)) }, icon('trash')));
  const wishes = [
    wallet.wishes.length > 0 ? h('ul', { class: 'list' }, wallet.wishes.map(wishRow))
      : h('div', { class: 'panel' }, h('p', null, 'Tự đặt một món ngoài đời rồi học để đổi. Bấm một gợi ý để thêm:'),
        h('div', { class: 'ideas' }, IDEAS.map(([title, price, coin], i) => h('button', { type: 'button', class: 'idea', onclick: () => saveWishes((list) => [...list, { id: `w${Date.now()}${i}`, title, price, coin }]) },
          h('span', null, title), amount(coin, price))))),
    button([icon('plus'), 'Thêm phần thưởng'], addWish)];

  /* Vé và thẻ */
  const freeze = { kind: 'freeze', title: 'Thẻ giữ chuỗi', ...FREEZE };
  const broken = brokenStreak(store.days, dayKey());
  const canLeave = (key) => Boolean(leaveFrom(store.days, key));
  const canDouble = (key) => !isDouble(store.days.get(key) ?? newDay(key));
  const doubled = !canDouble(dayKey());
  const tickets = h('ul', { class: 'list' },
    ware('keep', freeze.title, `Lỡ một ngày thì thẻ tự cứu chuỗi. Đang có ${wallet.freezes}/${FREEZE.max}.`,
      wallet.freezes >= FREEZE.max ? done('Đã đủ') : priceButton(freeze, () => take(freeze, `Dùng ${cost(freeze)} để mua một thẻ giữ chuỗi.`))),
    ware('swap', SWAP.title, `Mỗi ngày đổi được một nhiệm vụ miễn phí, vé để đổi thêm. Đang có ${wallet.swaps}/${SWAP.max}.`,
      wallet.swaps >= SWAP.max ? done('Đã đủ') : priceButton(SWAP, () => take(SWAP, `Dùng ${cost(SWAP)} để mua một vé. Dùng vé ở mục Nhiệm vụ.`))),
    ware('leave', LEAVE.title, `Báo trước ${LEAVE.days} ngày liền không học mà chuỗi vẫn giữ.`,
      priceButton(LEAVE, () => pickDay(LEAVE, `Dùng ${cost(LEAVE)} để nghỉ ${LEAVE.days} ngày liền. Ngày nào vẫn học thì ngày đó vẫn được tính vào chuỗi.`, canLeave, takeLeave), !nextDays(LEAVE.ahead, canLeave).length)),
    ware('double', DOUBLE.title, doubled ? 'Hôm nay đang được nhân đôi.' : 'Thứ Bảy đã nhân đôi sẵn. Mua để nhân đôi thêm một ngày khác.',
      priceButton(DOUBLE, () => pickDay(DOUBLE, `Dùng ${cost(DOUBLE)} để nhân đôi vàng trong một ngày. Vàng đã nhận trước lúc đổi thì giữ nguyên.`, canDouble, doubleGold), !nextDays(DOUBLE.ahead, canDouble).length)),
    ware('link', REPAIR.title, broken ? `Chuỗi vừa đứt sẽ trở lại ${broken.count} ngày.` : `Cứu chuỗi từ ${REPAIR.min} ngày trở lên, vừa đứt trong ${REPAIR.within} ngày qua.`,
      priceButton(REPAIR, () => ask({ title: REPAIR.title, body: `Dùng ${cost(REPAIR)} để nối lại chuỗi ${broken.count} ngày.`, action: 'Nối lại' })
        .then((yes) => yes && settle(REPAIR, repairStreak, mended)), !broken)));

  /* Trò chơi */
  const game = (item, name, detail, href) => ware(name, item.title, detail, has(item) ? linkButton('Chơi', href, 'compact')
    : priceButton(item, () => take(item, `Dùng ${cost(item)} để mở, chơi được mãi. Trò chơi nằm ở trang Luyện tập.`)));
  const best = wallet.records.sprint;
  const games = h('ul', { class: 'list' },
    game(SPRINT, 'sprint', best ? `Kỷ lục của bạn: ${best} từ.` : `Chọn nghĩa thật nhanh trong ${SPRINT.seconds} giây.`, '#/sprint'),
    game(CROSS, 'cross', 'Ô chữ dựng từ các từ bạn đã học.', '#/cross'),
    ware('hint', HINT.title, 'Bớt 2 đáp án sai. Mua ngay dưới câu hỏi khi cần.', h('span', { class: 'per-use' }, amount(HINT.coin, HINT.price))));

  const kit = h('ul', { class: 'list' }, KIT.map((item) => ware(item.id, item.title, `${item.detail}. Đang có ${wallet.kit[item.id] ?? 0}/${item.max}.`,
    (wallet.kit[item.id] ?? 0) >= item.max ? done('Đã đủ') : priceButton(item, () => settle(item, () => purchase(item))))));

  /* Giống cây: mua xong là trồng từ cây kế tiếp */
  const growing = planting();
  const plant = (item) => setSeeds([item.id]).then(() => { redraw(); toast(`Cây kế tiếp: ${seedName(item.id)}.`); }, () => toast('Chưa lưu được. Hãy thử lại.'));
  const seeds = h('div', { class: 'looks' }, SEEDS.filter((item) => item.price || item.tier).map((item) => h('div', { class: 'look' },
    h('span', { class: 'seed-bed wide', 'aria-hidden': 'true' }, treePicture(item.id, 3), treePicture(item.id, TREE_LEVELS)), h('b', null, item.title), h('span', { class: 'muted small' }, item.detail),
    growing.length === 1 && growing[0] === item.id ? h('b', { class: 'state-done small' }, 'Đang trồng')
      : has(item) ? button('Trồng', () => plant(item), 'compact')
        : item.tier ? pullOnly(item) : priceButton(item, () => take(item, `Dùng ${cost(item)} để mở giống này, trồng bao nhiêu cây cũng được. Cây kế tiếp trong rừng sẽ là giống này.`, { extra: seedsFrom([item.id]) })))));

  /* Đồ trang trí: mua xong là dùng luôn */
  const choices = (kind, list, sample) => h('div', { class: 'looks' }, list.map((item) => {
    const using = (wallet.wear[kind] ?? 'plain') === item.id;
    return h('div', { class: 'look' }, sample(item), h('b', null, item.title), h('span', { class: 'muted small' }, item.detail),
      using ? h('b', { class: 'state-done small' }, 'Đang dùng')
        : has(item) ? button('Dùng mẫu này', () => wear({ [kind]: item.id }), 'compact')
          : item.tier ? pullOnly(item) : priceButton(item, () => take(item, `Dùng ${cost(item)} để mở mẫu này.`, { extra: { wear: { ...wallet.wear, [kind]: item.id } }, after: () => applyWear() })));
  }));
  const card = (attrs, around) => h('span', { class: 'look-desk', 'data-theme': theme(), 'aria-hidden': 'true' }, h('span', { class: 'look-card', ...attrs }, around, h('b', { class: 'sample-word' }, 'journey')));
  const frames = choices('frame', FRAMES, (item) => card({ 'data-font': 'plain' }, frame(item.id)));
  const fonts = choices('font', FONTS, (item) => card({ 'data-font': item.id }));
  const patterns = choices('pattern', PATTERNS, (item) => card({ 'data-pattern': item.id, 'data-font': 'plain' }, paper(item.id)));

  const badges = h('ul', { class: 'badges' }, BADGES.map((item) => {
    const worn = wallet.wear.badge === item.id;
    return h('li', null, icon(item.id), h('b', null, item.title),
      has(item) ? h('button', { type: 'button', class: 'btn compact', 'aria-pressed': String(worn), onclick: () => wear({ badge: worn ? '' : item.id }) }, worn ? 'Đang đeo' : 'Đeo')
        : priceButton(item, () => take(item, `Dùng ${cost(item)} để lấy hình này.`, { extra: { wear: { ...wallet.wear, badge: item.id } } })));
  }));

  const partyOn = wallet.wear.party !== false;
  const extras = [
    h('ul', { class: 'list' },
      ware('party', PARTY.title, 'Tung pháo giấy mỗi khi bạn xong một nhiệm vụ.',
        has(PARTY) ? h('label', { class: 'switch' }, h('span', { class: 'sr-only' }, 'Bật pháo giấy'), h('input', { type: 'checkbox', role: 'switch', checked: partyOn, onchange: () => wear({ party: !partyOn }) }))
          : priceButton(PARTY, () => take(PARTY, `Dùng ${cost(PARTY)} để mở hiệu ứng này.`, { after: () => party({ asked: true }) })))),
    button('Xem thử pháo giấy', () => party({ asked: true }), 'compact')];

  const colors = h('div', { class: 'looks' }, LOOKS.filter((look) => look.price).map((look) => h('div', { class: 'look' },
    lookSample(look), h('b', null, look.title), h('span', { class: 'muted small' }, look.detail),
    look.id === theme() ? h('b', { class: 'state-done small' }, 'Đang dùng')
      : owns(look) ? button('Dùng màu này', () => { setTheme(look.id); redraw(); }, 'compact')
        : priceButton({ kind: 'look', ...look }, () => take({ kind: 'look', ...look }, `Dùng ${cost(look)} để mở giao diện này.`, { after: () => setTheme(look.id) })))));

  const history = wallet.spent.length > 0 && longList(`${wallet.spent.length} lần đổi`, wallet.spent.map((x) => h('li', { class: 'item' }, h('div', { class: 'item-head' },
    h('span', null, x.title, h('span', { class: 'muted small' }, ` ${new Date(x.at).toLocaleDateString('vi-VN')}`)), amount(x.coin, x.price, '-')))));

  const room = h('ul', { class: 'list' }, ware('home', 'Phòng của bạn', 'Giường, thảm, tranh, đèn… để bày trong nhà ở TOEIC Town.', linkButton('Xem', '#/room', 'compact')));
  const wardrobe = h('ul', { class: 'list' }, ware('bag', 'Tiệm phụ kiện', 'Ba lô, áo choàng, mũ, đồ cầm tay, hào quang… cho nhân vật của bạn.', linkButton('Xem', '#/me/shop', 'compact')));

  const shelves = [
    ['Ưu đãi hôm nay', 'Ưu đãi', dealShelf(redraw), 'deals'], ['Kỹ năng đánh quái', 'Kỹ năng', h('div', { class: 'panel' }, skillShelf(redraw)), 'skills'], ['Phần thưởng của bạn', 'Phần thưởng', wishes], ['Giữ nhịp học', 'Giữ nhịp', tickets], ['Trò chơi và gợi ý', 'Trò chơi', games], ['Vật phẩm đánh boss', 'Vật phẩm', kit, 'kit'], ['Phụ kiện cho nhân vật', 'Phụ kiện', wardrobe], ['Đồ cho phòng riêng', 'Phòng riêng', room],
    ['Giống cây', 'Giống cây', seeds, 'seeds'],
    ['Khung thẻ', 'Khung thẻ', frames], ['Kiểu chữ trên thẻ', 'Kiểu chữ', fonts], ['Nền thẻ', 'Nền thẻ', patterns], ['Hình đeo cạnh chuỗi ngày', 'Hình đeo', badges],
    ['Hiệu ứng', 'Hiệu ứng', extras], ['Giao diện màu', 'Màu', colors], ['Đã đổi', 'Đã đổi', history],
  ].filter(([, , content]) => content).map(([title, short, content, id]) => ({ short, el: h('section', { class: 'shelf', 'data-shelf': id }, h('h2', { tabindex: '-1' }, title), content) }));
  return [
    h('nav', { class: 'chips', 'aria-label': 'Các quầy trong cửa hàng' }, shelves.map(({ short, el }) => h('button', {
      type: 'button', onclick: () => { el.scrollIntoView(); el.querySelector('h2').focus({ preventScroll: true }); },
    }, short))),
    shelves.map(({ el }) => el)];
}

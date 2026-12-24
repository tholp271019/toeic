// Trang Thưởng: chuỗi ngày, nhiệm vụ, cây, và cửa hàng (js/view-shop.js).
import { DAY_GOLD, DAY_MOVES, NEW_GOALS, WEEK_DAYS, WEEK_GEMS } from './config.js';
import { TREE_NAMES, badge, has, treePicture } from './decor.js';
import { brokenStreak, dayKey, doneInWeek, growth, nextMilestone, weekOf } from './game.js';
import { goalRow, questSection, questTitle } from './pieces.js';
import { questChoices, setGoal, streak, swapQuest, today } from './progress.js';
import * as store from './store.js';
import { shopSide } from './view-shop.js';
import { amount, askChoices, band, button, h, heading, icon, linkButton, page, toast } from './ui.js';
import { REPAIR, TREE } from './wares.js';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SHOP = 'shop';

/** Chuỗi, vàng và kim cương đang có. Ở trang Học thì bấm vào để tới trang Thưởng. */
export const purse = (props = {}) => h(props.href ? 'a' : 'div', { class: 'purse', ...props },
  h('span', { class: 'amount' }, amount('flame', streak()), badge()), amount('gold', store.wallet.gold), amount('gem', store.wallet.gems));

function weekStrip() {
  const now = dayKey();
  return h('ol', { class: 'week' }, weekOf(now).map((key, i) => {
    const day = store.days.get(key);
    const [state, text, picture] = day?.done ? ['done', 'đã học', 'flame'] : day?.leave ? ['kept', 'nghỉ phép', 'leave'] : day?.frozen ? ['kept', 'nghỉ mà vẫn giữ chuỗi', 'keep']
      : key === now ? ['', 'hôm nay'] : ['', key < now ? 'không học' : 'chưa tới'];
    return h('li', { class: `${state} ${key === now ? 'now' : ''}` }, h('span', { 'aria-hidden': 'true' }, WEEKDAYS[i]),
      h('i', { role: 'img', 'aria-label': `${WEEKDAYS[i]}: ${text}` }, picture && icon(picture)));
  }));
}

function streakText(count) {
  const day = today();
  const left = Math.max(0, DAY_MOVES - day.moves);
  if (!day.done && day.leave) return 'Hôm nay bạn nghỉ phép, chuỗi vẫn được giữ. Học thì vẫn được tính.';
  if (!day.done) return `Học ${left} lượt nữa để ${count ? 'giữ chuỗi hôm nay' : 'bắt đầu chuỗi'}. Mỗi thẻ, mỗi câu là một lượt.`;
  return store.wallet.best > count ? `Hôm nay đã xong. Dài nhất: ${store.wallet.best} ngày.` : 'Hôm nay đã xong. Đây là chuỗi dài nhất của bạn.';
}

/** Nút dùng vé đổi nhiệm vụ, có khi còn vé và còn nhiệm vụ chưa xong. */
function swapButton(redraw) {
  const { swaps } = store.wallet;
  const open = today().quests.filter((q) => !q.paid);
  if (!swaps || !open.length) return null;
  const choices = questChoices();
  if (!choices.length) return null;
  const options = (list) => list.map((q) => [q.key, questTitle(q)]);
  return button([icon('swap'), `Đổi một nhiệm vụ (còn ${swaps} vé)`], async () => {
    const answer = await askChoices({
      title: 'Đổi nhiệm vụ', body: 'Dùng một vé. Vàng thưởng tính theo nhiệm vụ mới.', action: 'Đổi',
      fields: [{ name: 'from', label: 'Bỏ nhiệm vụ', options: options(open) }, { name: 'to', label: 'Làm thay', options: options(choices) }],
    });
    if (!answer) return;
    const ok = await swapQuest(answer.from, answer.to).catch(() => false);
    toast(ok ? 'Đã đổi nhiệm vụ.' : 'Chưa đổi được. Hãy thử lại.');
    redraw();
  });
}

function treeSection() {
  if (!has(TREE)) return null;
  const { days, level, next } = growth(store.days, store.wallet.planted);
  const thirsty = days > 0 && streak() === 0;
  return h('section', null, h('h2', null, TREE.title),
    h('div', { class: 'panel tree-card' }, treePicture(level, thirsty),
      h('div', { class: 'stack' }, h('b', null, TREE_NAMES[level]),
        h('p', { class: 'muted small' }, [
          !days ? `Học đủ ${DAY_MOVES} lượt trong một ngày là hạt nảy mầm.`
            : thirsty ? 'Cây đang thiếu nước vì chuỗi đã đứt. Học lại là lá xanh lại ngay.' : `Đã lớn được ${days} ngày học.`,
          days > 0 && (next ? ` Còn ${next - days} ngày học nữa thì cây lên bậc mới.` : ' Cây đã lớn hết cỡ.'),
        ]))));
}

function questsSide(redraw) {
  const count = streak();
  const aim = nextMilestone(count);
  const broken = brokenStreak(store.days, dayKey());
  return [
    broken && h('div', { class: 'note' }, h('p', null, h('b', null, `Chuỗi ${broken.count} ngày vừa đứt. `), `Nối lại được với ${REPAIR.price} kim cương, trong vòng ${REPAIR.within} ngày kể từ ngày lỡ.`),
      linkButton('Tới Cửa hàng', '#/rewards/shop', 'compact')),
    h('div', { class: 'stack' }, questSection('Nhiệm vụ hôm nay') ?? h('p', { class: 'note' }, 'Nạp một bộ từ vựng để có nhiệm vụ mỗi ngày.'), swapButton(redraw)),
    treeSection(),
    h('section', null, h('h2', null, 'Đường dài'),
      h('ul', { class: 'list' },
        goalRow({ name: 'gift', title: `Học đủ ${WEEK_DAYS} ngày trong tuần`, value: Math.min(WEEK_DAYS, doneInWeek(store.days, dayKey())), target: WEEK_DAYS, reward: amount('gem', WEEK_GEMS, '+') }),
        aim && goalRow({ name: 'keep', title: `Chuỗi ${aim[0]} ngày`, value: count, target: aim[0], reward: amount('gem', aim[1], '+') }))),
    h('section', null, h('h2', null, 'Mục tiêu mỗi ngày'),
      h('div', { class: 'panel' },
        h('fieldset', null, h('legend', null, 'Số từ mới'),
          h('div', { class: 'segments' }, NEW_GOALS.map((n) => h('label', null,
            h('input', { type: 'radio', name: 'goal', value: n, checked: n === store.wallet.goal, onchange: () => setGoal(n).then(redraw, () => toast('Chưa lưu được mục tiêu.')) }),
            h('span', null, String(n)))))),
        h('p', { class: 'muted small' }, 'Càng học nhiều từ mới thì vài ngày sau càng nhiều từ phải ôn. Ôn không kịp thì giảm số này.'))),
    h('p', { class: 'muted small' }, `Mỗi thẻ được 1 vàng, mỗi câu quiz hoặc bài luyện tập đúng được 2 vàng, tối đa ${DAY_GOLD} vàng một ngày. Vàng từ nhiệm vụ tính riêng. Ngày nhân đôi thì mọi con số này gấp đôi.`),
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
        weekStrip(), purse(), today().double && h('p', { class: 'doubled' }, icon('double'), 'Hôm nay vàng được nhân đôi'),
        h('nav', { class: 'sides', 'aria-label': 'Mục thưởng' }, link('', 'Nhiệm vụ'), link(SHOP, 'Cửa hàng'))),
      page(shop ? shopSide(draw) : questsSide(draw)));
  }
  draw();
  return [root];
}

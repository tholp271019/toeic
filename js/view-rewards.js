// Trang Thưởng: khu rừng (js/view-forest.js), nhiệm vụ, thành tích (js/view-medals.js), và cửa hàng (js/view-shop.js).
import { chestReward, chestSection } from './chest.js';
import { DAY_GOLD, DAY_MOVES, EXAM, FEST, NEW_GOALS, STREAK_TICKETS, SUNDAY_CHEST, WEEK_CHEST, WEEK_DAYS } from './config.js';
import { badge } from './decor.js';
import { levelOf } from './feats.js';
import { comingFests } from './festivals.js';
import { brokenStreak, dayKey, daysTo, doneInWeek, isDouble, nextMilestone, nextSaturday, nextSunday, weekOf } from './game.js';
import { chainSection, goalRow, questSection, questTitle, sundaySection } from './pieces.js';
import { questChoices, setGoal, streak, swapQuest, today, xpNow } from './progress.js';
import * as store from './store.js';
import { examNote, examState } from './view-exam.js';
import { forestSection, levelsSection, seedsSection } from './view-forest.js';
import { meCard } from './view-me.js';
import { festCard } from './view-festival.js';
import { giftButton } from './view-gift.js';
import { medalsSide } from './view-medals.js';
import { shopSide } from './view-shop.js';
import { amount, askChoices, band, button, h, heading, icon, linkButton, page, toast } from './ui.js';
import { REPAIR } from './wares.js';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SIDES = [['', 'Khu rừng'], ['quests', 'Nhiệm vụ'], ['medals', 'Thành tích'], ['shop', 'Cửa hàng']];

/** Chuỗi, vàng và kim cương đang có. Ở trang Học thì bấm vào để tới trang Thưởng. */
export const purse = (props = {}) => h(props.href ? 'a' : 'div', { class: 'purse', ...props },
  h('b', { class: 'level-tag' }, `Cấp ${levelOf(xpNow())}`), h('span', { class: 'amount' }, amount('sprout', streak()), badge()), amount('gold', store.wallet.gold), amount('gem', store.wallet.gems));

function weekStrip() {
  const now = dayKey();
  return h('ol', { class: 'week' }, weekOf(now).map((key, i) => {
    const day = store.days.get(key);
    const [state, text, picture] = day?.done ? ['done', 'đã học', 'sprout'] : day?.leave ? ['kept', 'nghỉ phép', 'leave'] : day?.frozen ? ['kept', 'nghỉ mà vẫn giữ chuỗi', 'keep']
      : key === now ? ['', 'hôm nay'] : ['', key < now ? 'không học' : 'chưa tới'];
    return h('li', { class: `${state} ${key === now ? 'now' : ''}` }, h('span', { 'aria-hidden': 'true' }, WEEKDAYS[i]),
      h('i', { role: 'img', 'aria-label': `${WEEKDAYS[i]}: ${text}` }, picture && icon(picture)));
  }));
}

function streakText(count) {
  const day = today();
  const left = Math.max(0, DAY_MOVES - day.moves);
  if (!day.done && day.leave) return 'Hôm nay bạn nghỉ phép, chuỗi vẫn được giữ. Học thì vẫn được tính.';
  if (!day.done) return `Học ${left} lượt nữa để ${count ? 'giữ chuỗi và cho cây lớn tiếp' : 'bắt đầu chuỗi'}. Mỗi thẻ, mỗi câu là một lượt.`;
  return store.wallet.best > count ? `Hôm nay đã xong. Dài nhất: ${store.wallet.best} ngày.` : 'Hôm nay đã xong. Đây là chuỗi dài nhất của bạn.';
}

/** Nút đổi nhiệm vụ: mỗi ngày một lần miễn phí, sau đó dùng vé. */
function swapButton(redraw) {
  const { swaps } = store.wallet;
  const day = today();
  const open = day.quests.filter((q) => !q.paid);
  if ((day.swapped && !swaps) || !open.length) return null;
  const choices = questChoices();
  if (!choices.length) return null;
  const options = (list) => list.map((q) => [q.key, questTitle(q)]);
  return button([icon('swap'), day.swapped ? `Đổi một nhiệm vụ (còn ${swaps} vé)` : 'Đổi một nhiệm vụ (miễn phí)'], async () => {
    const answer = await askChoices({
      title: 'Đổi nhiệm vụ', body: `${day.swapped ? 'Dùng một vé.' : 'Mỗi ngày đổi được một nhiệm vụ mà không cần vé.'} Vàng thưởng tính theo nhiệm vụ mới.`, action: 'Đổi',
      fields: [{ name: 'from', label: 'Bỏ nhiệm vụ', options: options(open) }, { name: 'to', label: 'Làm thay', options: options(choices) }],
    });
    if (!answer) return;
    const ok = await swapQuest(answer.from, answer.to).catch(() => false);
    toast(ok ? 'Đã đổi nhiệm vụ.' : 'Chưa đổi được. Hãy thử lại.');
    redraw();
  });
}

function forestSide(redraw) {
  const broken = brokenStreak(store.days, dayKey());
  return [
    broken && h('div', { class: 'note' }, h('p', null, h('b', null, `Chuỗi ${broken.count} ngày vừa đứt. `), `Nối lại được với ${REPAIR.price} kim cương, trong vòng ${REPAIR.within} ngày kể từ ngày lỡ. Cây cũng lấy lại phần đã góp.`),
      linkButton('Tới Cửa hàng', '#/rewards/shop', 'compact')),
    meCard(), forestSection(), seedsSection(redraw), levelsSection()];
}

/** Những ngày có thưởng sắp tới: thứ Bảy, Chủ nhật và ngày kiểm tra. */
function comingSection() {
  const now = dayKey();
  const exam = examState();
  const when = (key) => {
    const left = daysTo(now, key);
    const date = key.split('-').slice(1).reverse().map(Number).join('/');
    return left <= 0 ? 'Hôm nay' : left === 1 ? `Ngày mai, ${date}` : `Ngày ${date}, còn ${left} ngày`;
  };
  const row = (name, title, detail, reward, href) => {
    const body = [h('span', { class: 'action-icon' }, icon(name)), h('span', null, h('b', null, title), h('small', null, detail), reward)];
    return h('li', null, href ? h('a', { class: 'action coming', href }, body, icon('next')) : h('div', { class: 'action coming' }, body));
  };
  const { result } = exam;
  const [fest] = comingFests(now).filter(({ start }) => start > now);
  return h('section', null, h('h2', null, 'Lịch thưởng'),
    h('ul', { class: 'list' },
      row('double', 'Thứ Bảy nhân đôi vàng', when(nextSaturday(now))),
      row('party', `Ngày lễ: ${fest.title}`, when(fest.start), chestReward(FEST.chest), '#/events'),
      row('gift', 'Nhiệm vụ Chủ nhật', when(nextSunday(now)), chestReward(SUNDAY_CHEST)),
      row('file', 'Bài kiểm tra cuối tháng', result ? `${result.passed ? 'Đã đạt' : 'Chưa đạt'}, đúng ${result.right}/${result.total} câu` : when(exam.day), chestReward(EXAM), '#/exam')));
}

function questsSide(redraw) {
  const count = streak();
  const aim = nextMilestone(count);
  return [
    chestSection(redraw), festCard(), meCard(), examNote(),
    h('div', { class: 'stack' }, questSection('Nhiệm vụ hôm nay') ?? h('p', { class: 'note' }, 'Nạp một bộ từ vựng để có nhiệm vụ mỗi ngày.'), swapButton(redraw)),
    chainSection(),
    sundaySection(),
    h('section', null, h('h2', null, 'Đường dài'),
      h('ul', { class: 'list' },
        goalRow({ name: 'gift', title: `Học đủ ${WEEK_DAYS} ngày trong tuần`, value: Math.min(WEEK_DAYS, doneInWeek(store.days, dayKey())), target: WEEK_DAYS, reward: chestReward(WEEK_CHEST) }),
        aim && goalRow({ name: 'keep', title: `Chuỗi ${aim[0]} ngày`, value: count, target: aim[0], reward: chestReward({ gems: aim[1], tickets: STREAK_TICKETS }) }))),
    comingSection(),
    h('section', null, h('h2', null, 'Mục tiêu mỗi ngày'),
      h('div', { class: 'panel' },
        h('fieldset', null, h('legend', null, 'Số từ mới'),
          h('div', { class: 'segments' }, NEW_GOALS.map((n) => h('label', null,
            h('input', { type: 'radio', name: 'goal', value: n, checked: n === store.wallet.goal, onchange: () => setGoal(n).then(redraw, () => toast('Chưa lưu được mục tiêu.')) }),
            h('span', null, String(n)))))),
        h('p', { class: 'muted small' }, 'Càng học nhiều từ mới thì vài ngày sau càng nhiều từ phải ôn. Ôn không kịp thì giảm số này.'))),
    h('p', { class: 'muted small' }, `Mỗi thẻ được 1 vàng, mỗi câu quiz hoặc bài luyện tập đúng được 2 vàng, tối đa ${DAY_GOLD} vàng một ngày. Vàng từ nhiệm vụ tính riêng. Ngày nhân đôi thì mọi con số này gấp đôi. Vàng và kim cương trong rương là ngẫu nhiên, mở ra mới biết.`),
  ];
}

/** `shelf`: quầy cần cuộn tới trong Cửa hàng, ví dụ 'seeds'. */
export function rewardsScreen(side = '', shelf = '') {
  const root = h('div');
  const link = ([to, label]) => h('a', { href: `#/rewards${to && `/${to}`}`, 'aria-current': to === side && 'page' }, h('b', null, label));
  const content = { quests: questsSide, medals: medalsSide, shop: shopSide }[side] ?? forestSide;
  function draw() {
    const count = streak();
    root.replaceChildren(
      band('', heading(count ? `Chuỗi ${count} ngày` : 'Thưởng'), h('p', null, streakText(count)),
        weekStrip(), h('div', { class: 'purse-row' }, purse(), giftButton(draw)), isDouble(today()) && h('p', { class: 'doubled' }, icon('double'), 'Hôm nay vàng được nhân đôi'),
        h('nav', { class: 'sides', 'aria-label': 'Mục thưởng' }, SIDES.map(link))),
      page(content(draw)));
  }
  draw();
  if (shelf) requestAnimationFrame(() => root.querySelector(`[data-shelf="${CSS.escape(shelf)}"]`)?.scrollIntoView());
  return [root];
}

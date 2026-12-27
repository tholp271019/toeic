// Trang Sự kiện: ngày lễ đang diễn ra, các mốc và quà của nó, rồi lịch các ngày lễ sắp tới. Luật ở js/festivals.js.
import { gearPicture } from './avatar-draw.js';
import { chestReward } from './chest.js';
import { DAY_MOVES, FEST } from './config.js';
import { comingFests, festsOn, itemsOf, progressOf } from './festivals.js';
import { dayKey, daysTo } from './game.js';
import { ALL_GEAR, avatarOf, ownsGear } from './gear.js';
import { stepTitle, stepLink } from './pieces.js';
import { today } from './progress.js';
import { sayButton } from './speech.js';
import * as store from './store.js';
import { amount, backLink, band, h, heading, icon, meter, page } from './ui.js';
import { showThing, thingTile } from './view-thing.js';

const short = (key) => key.split('-').slice(1).reverse().map(Number).join('/');
const span = ({ start, end }) => `${short(start)} – ${short(end)}`;
const leftText = (left) => (left > 0 ? `Còn ${left + 1} ngày` : 'Hôm nay là ngày cuối');
const face = (thing) => gearPicture(thing, avatarOf(store.wallet));
const nowOf = (fest) => progressOf(fest, store.wallet, store.days, dayKey());

/** Thẻ dẫn tới sự kiện đang mở, đặt ở trang Học. Không có sự kiện thì trả về null. */
export function festCard() {
  const [fest] = festsOn(dayKey());
  if (!fest) return null;
  const { steps, left, done } = nowOf(fest);
  const next = steps.find((step) => !step.paid);
  return h('a', { class: 'fest-card', href: '#/events', style: `--tone: ${fest.tone}` },
    h('span', null, h('small', null, `Sự kiện · ${leftText(left).toLowerCase()}`), h('b', null, fest.title),
      h('small', null, done ? 'Bạn đã nhận đủ quà. Học tiếp vẫn có rương mỗi ngày.' : `${stepTitle(next)}: ${next.have}/${next.target}`)),
    h('span', { class: 'fest-gifts', 'aria-hidden': 'true' }, itemsOf(fest).slice(0, 3).map((thing) => h('span', { class: 'got-face' }, face(thing)))));
}

/** Tên tiếng Anh, câu chúc và nút nghe. */
const words = (fest) => [
  h('p', { class: 'say-line' }, sayButton(fest.en), h('span', null, h('b', { class: 'en', lang: 'en' }, fest.en), h('span', { class: 'ipa' }, fest.ipa))),
  h('p', { class: 'say-line' }, sayButton(fest.wish[0]), h('span', null, h('b', { class: 'en', lang: 'en' }, fest.wish[0]), h('small', { class: 'muted' }, fest.wish[1])))];

function stepRow(step, redraw) {
  const { item, paid, have, target } = step;
  const again = item && !paid && ownsGear(store.wallet, item);
  const prize = item
    ? h('button', { type: 'button', class: `fest-prize ${paid ? 'got' : ''}`, 'aria-label': `${item.title}, xem món này`, onclick: () => showThing(item, redraw) }, h('span', { class: 'got-face' }, face(item)))
    : h('span', { class: 'fest-prize' }, h('span', { class: 'got-face' }, icon('chest')));
  return h('li', { class: paid ? 'done' : '' }, prize, h('div', { class: 'goal' },
    h('b', null, stepTitle(step)), meter(have, target), h('small', null, `${paid ? 'Đã nhận' : `${have}/${target}`}${item ? ` · ${item.title}` : ' · Mốc cuối'}`),
    again && h('small', null, 'Đã có, đổi thành ', amount('gold', FEST.again, '+'))), !paid && h('a', { class: 'btn compact', href: stepLink(step) }, 'Làm'));
}

function festPanel(fest, redraw) {
  const { steps, today: got, left, done } = nowOf(fest);
  const day = today();
  return h('section', { class: 'fest-now', style: `--tone: ${fest.tone}` },
    h('header', null, h('small', null, `${span(fest)} · ${leftText(left)}`), h('h2', null, fest.title), h('p', null, fest.about)),
    h('div', { class: 'panel' }, words(fest),
      h('div', { class: 'fest-day' }, icon(got ? 'check' : 'gift'), h('div', { class: 'goal' }, h('b', null, got ? 'Đã có rương hôm nay' : `Học đủ ${DAY_MOVES} lượt hôm nay`),
        !got && [meter(Math.min(day.moves, DAY_MOVES), DAY_MOVES), h('small', null, `${Math.min(day.moves, DAY_MOVES)}/${DAY_MOVES}`)]), chestReward(FEST.day)),
      h('h3', null, 'Các mốc của sự kiện'),
      h('ol', { class: 'fest-steps' }, steps.map((step) => stepRow(step, redraw))),
      h('div', { class: 'fest-day' }, icon(done ? 'check' : 'gift'), h('b', null, done ? 'Đã nhận rương lớn' : `Qua cả ${steps.length} mốc`), chestReward(FEST.chest))));
}

/** Một ngày lễ trong lịch, mở ra để xem các món của nó. */
function festRow(fest, redraw) {
  const items = itemsOf(fest);
  const have = items.filter((thing) => ownsGear(store.wallet, thing)).length;
  const wait = daysTo(dayKey(), fest.start);
  return h('details', { class: 'panel fest-row', style: `--tone: ${fest.tone}` },
    h('summary', null, h('b', { class: 'fest-date' }, short(fest.main)), h('span', null, h('b', null, fest.title), h('small', null, wait > 0 ? `${span(fest)}, còn ${wait} ngày` : 'Đang diễn ra')), h('b', { class: 'count' }, `${have}/${items.length}`)),
    h('p', null, fest.about), words(fest), h('ul', { class: 'album' }, items.map((thing) => thingTile(thing, redraw))));
}

export function eventsScreen() {
  const root = h('div');
  function draw() {
    const now = dayKey();
    const open = festsOn(now);
    const all = comingFests(now);
    const festive = ALL_GEAR.filter((thing) => thing.fest);
    const [next] = all;
    root.replaceChildren(
      band('', backLink('Thưởng', '#/rewards/quests'), heading('Ngày lễ'), h('p', null, open.length ? `Đang có: ${open.map((fest) => fest.title).join(', ')}.` : `Sắp tới là ${next.title}, còn ${daysTo(now, next.start)} ngày.`)),
      page(open.map((fest) => festPanel(fest, draw)),
        h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Lịch ngày lễ'), h('b', { class: 'count' }, `${festive.filter((thing) => ownsGear(store.wallet, thing)).length}/${festive.length} món`)),
          h('p', { class: 'muted small' }, 'Quà của mỗi ngày lễ năm nào cũng có lại, nên lỡ năm nay thì sang năm nhận tiếp. Tết, Rằm tháng Giêng, Giỗ Tổ và Trung thu tính theo âm lịch.'),
          h('div', { class: 'stack' }, all.map((fest) => festRow(fest, draw))))));
  }
  draw();
  return [root];
}

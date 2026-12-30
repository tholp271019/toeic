// Trang Sự kiện: ngày lễ đang diễn ra, các mốc và quà của nó, rồi lịch tháng và các ngày lễ sắp tới. Luật ở js/festivals.js.
import { gearPicture } from './avatar-draw.js';
import { chestReward } from './chest.js';
import { DAY_MOVES, EVENT_ODDS, FEST } from './config.js';
import { comingFests, festsOn, itemsOf, progressOf } from './festivals.js';
import { dayKey, daysTo } from './game.js';
import { ALL_GEAR, avatarOf, ownsGear } from './gear.js';
import { decorCard, festSwitches, stepTitle, stepLink } from './pieces.js';
import { today } from './progress.js';
import { TOWN_FESTS, decorSpan } from './town-fest.js';
import { sayButton } from './speech.js';
import * as store from './store.js';
import { amount, backLink, band, h, heading, icon, meter, page } from './ui.js';
import { calendar, short, span, waitText } from './view-calendar.js';
import { showThing, thingTile } from './view-thing.js';

const leftText = (left) => (left > 0 ? `Còn ${left + 1} ngày` : 'Hôm nay là ngày cuối');
const face = (thing) => gearPicture(thing, avatarOf(store.wallet));
const nowOf = (fest) => progressOf(fest, store.wallet, store.days, dayKey());

const gifts = (fest) => h('span', { class: 'fest-gifts', 'aria-hidden': 'true' }, itemsOf(fest).slice(0, 3).map((thing) => h('span', { class: 'got-face' }, face(thing))));

/** Thẻ dẫn tới lịch sự kiện: sự kiện đang mở, hoặc sự kiện kế tiếp nếu còn không quá `within` ngày. Không có thì trả về null. */
export function festCard(within = Infinity) {
  const now = dayKey();
  const [fest] = festsOn(now);
  if (!fest) {
    const [next] = comingFests(now);
    return daysTo(now, next.start) > within ? null : h('a', { class: 'fest-card', href: '#/events', style: `--tone: ${next.tone}` },
      h('span', null, h('small', null, `Sự kiện kế tiếp · ${waitText(next, now).toLowerCase()}`), h('b', null, next.title), h('small', null, `${span(next)}. Xem lịch`)), gifts(next));
  }
  const { steps, left, done } = nowOf(fest);
  const next = steps.find((step) => !step.paid);
  return h('a', { class: 'fest-card', href: '#/events', style: `--tone: ${fest.tone}` },
    h('span', null, h('small', null, `Sự kiện · ${leftText(left).toLowerCase()}`), h('b', null, fest.title),
      h('small', null, done ? 'Bạn đã nhận đủ quà. Học tiếp vẫn có rương mỗi ngày.' : `${stepTitle(next)}: ${next.have}/${next.target}`)),
    gifts(fest));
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
      h('div', { class: 'fest-day' }, icon(done ? 'check' : 'gift'), h('b', null, done ? 'Đã nhận rương lớn' : `Qua cả ${steps.length} mốc`), chestReward(FEST.chest)),
      h('a', { class: 'fest-day', href: '#/me/pull' }, icon('ticket'), h('b', null, `Quay thưởng: Sử thi x${EVENT_ODDS.epic}, Huyền thoại x${EVENT_ODDS.legend}`), icon('next'))));
}

/** TOEIC Town khi trang trí cho ngày lễ này: hình xem trước, ngày treo, các từ tiếng Anh và lối vào dạo thử. */
function decorView(fest) {
  const [from, to] = decorSpan(fest);
  return h('section', { class: 'fest-town' }, h('h3', null, 'TOEIC Town trang trí'),
    h('a', { class: 'fest-view', href: `#/town/${fest.id}`, 'aria-label': `Dạo thử TOEIC Town dịp ${fest.title}` }, decorCard(fest)),
    h('p', { class: 'muted small' }, `Treo từ ${short(from)} đến ${short(to)}. Mọi người dạy bạn: `, TOWN_FESTS[fest.id].words.map(([word, , vi], i) => [i > 0 && ', ', h('span', { class: 'en', lang: 'en' }, word), ` (${vi})`]), '.'),
    h('a', { class: 'btn', href: `#/town/${fest.id}` }, 'Dạo thử'));
}

/** Một ngày lễ trong lịch, mở ra để xem các món của nó. */
function festRow(fest, redraw) {
  const items = itemsOf(fest);
  const have = items.filter((thing) => ownsGear(store.wallet, thing)).length;
  let shown = false;
  // Hình thị trấn chỉ vẽ khi mở ra, vì cả năm có 13 bộ.
  const open = ({ target }) => { if (target.open && !shown) { shown = true; target.append(decorView(fest)); } };
  return h('details', { ontoggle: open, class: 'panel fest-row', 'data-fest': fest.id, style: `--tone: ${fest.tone}` },
    h('summary', null, h('b', { class: 'fest-date' }, short(fest.main)), h('span', null, h('b', null, fest.title), h('small', null, `${waitText(fest, dayKey())} · ${span(fest)}`)), h('b', { class: 'count' }, `${have}/${items.length}`)),
    h('p', null, fest.about), words(fest), h('ul', { class: 'album' }, items.map((thing) => thingTile(thing, redraw))));
}

export function eventsScreen() {
  const root = h('div');
  /** Mở phần quà của sự kiện vừa chạm trong lịch. */
  const show = (el) => el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const month = calendar(({ id }) => {
    const row = root.querySelector(`[data-fest="${id}"]`);
    row.open = true;
    row.querySelector('summary').focus({ preventScroll: true });
    show(row);
  });
  function draw() {
    const now = dayKey();
    const open = festsOn(now);
    const all = comingFests(now);
    const festive = ALL_GEAR.filter((thing) => thing.fest);
    const [next] = all;
    root.replaceChildren(
      band('', backLink('Thưởng', '#/rewards/quests'), heading('Lịch sự kiện'), h('p', null, open.length ? `Đang có: ${open.map((fest) => fest.title).join(', ')}.` : `Sắp tới là ${next.title}. ${waitText(next, now)}.`),
        open.length > 0 && h('button', { type: 'button', class: 'btn compact', onclick: () => show(month) }, 'Xem lịch tháng')),
      page(open.map((fest) => festPanel(fest, draw)),
        h('section', null, h('h2', null, 'Xem theo tháng'), month),
        h('section', null, h('div', { class: 'item-head' }, h('h2', null, 'Cả năm và quà'), h('b', { class: 'count' }, `${festive.filter((thing) => ownsGear(store.wallet, thing)).length}/${festive.length} món`)),
          h('p', { class: 'muted small' }, 'Mở từng ngày lễ để xem quà và xem trước TOEIC Town trang trí. Quà của mỗi ngày lễ năm nào cũng có lại, nên lỡ năm nay thì sang năm nhận tiếp. Tết, Rằm tháng Giêng, Giỗ Tổ và Trung thu tính theo âm lịch.'),
          h('div', { class: 'stack' }, all.map((fest) => festRow(fest, draw)))),
        h('section', null, h('h2', null, 'Trang trí TOEIC Town'), h('div', { class: 'panel' }, h('p', { class: 'muted small' }, 'Thị trấn tự trang trí trước mỗi ngày lễ vài ngày. Tắt bớt cử động nếu thấy tốn pin.'), festSwitches()))));
  }
  draw();
  return [root];
}

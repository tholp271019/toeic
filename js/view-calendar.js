// Lịch tháng của các sự kiện: ngày nào có sự kiện, còn mấy ngày nữa tới, chạm vào một ngày để xem ngày đó có gì.
import { gearPicture } from './avatar-draw.js';
import { addMonths, festsIn, itemsOf, monthDays } from './festivals.js';
import { dayKey, daysTo, examDay } from './game.js';
import { avatarOf } from './gear.js';
import { toLunar } from './lunar.js';
import * as store from './store.js';
import { h, icon } from './ui.js';

const AHEAD = 12; // xem trước được chừng này tháng
const WEEK = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const HEADS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const short = (key) => key.split('-').slice(1).reverse().map(Number).join('/');
export const span = ({ start, end }) => `${short(start)}\u00a0–\u00a0${short(end)}`;
/** Còn bao lâu tới sự kiện, tính từ ngày `now`. */
export function waitText({ start, end }, now) {
  const wait = daysTo(now, start);
  if (now > end) return 'Đã qua';
  return wait <= 0 ? 'Đang diễn ra' : wait === 1 ? 'Ngày mai bắt đầu' : `Còn ${wait} ngày`;
}
const lunarText = ({ day, month, leap }) => `${day === 15 ? 'rằm' : `${day <= 10 ? 'mùng' : 'ngày'} ${day}`} tháng ${month === 1 ? 'Giêng' : month === 12 ? 'Chạp' : month}${leap ? ' nhuận' : ''} âm lịch`;
const place = (key, fest) => (key === fest.main ? 'ngày chính' : `ngày ${daysTo(fest.start, key) + 1} trên ${daysTo(fest.start, fest.end) + 1}`);

/** Việc có thưởng của riêng ngày đó, ngoài sự kiện. */
const extras = (key, column) => [column === 5 && 'Nhân đôi vàng', column === 6 && 'Nhiệm vụ Chủ nhật', key === examDay(key) && 'Bài kiểm tra cuối tháng'].filter(Boolean);

/** `onFest(fest)`: người học chạm vào một sự kiện trong danh sách của tháng. */
export function calendar(onFest) {
  const now = dayKey();
  const [first, last] = [now.slice(0, 7), addMonths(now.slice(0, 7), AHEAD)];
  let month = first;
  let picked = now;
  const root = h('div', { class: 'panel calendar' });

  function cell(key, column, fests) {
    const here = fests.filter(({ start, end }) => start <= key && key <= end);
    const fest = here.find(({ main }) => main === key) ?? here[0];
    const classes = [fest && 'fest', fest?.main === key && 'main', key === now && 'now', key < now && 'past', key === examDay(key) && 'exam'].filter(Boolean).join(' ');
    return h('button', { type: 'button', class: classes, 'data-day': key, 'aria-pressed': String(key === picked), style: fest && `--tone: ${fest.tone}`,
      'aria-label': [`${WEEK[column]} ${short(key)}`, key === now && 'hôm nay', ...here.map((x) => `${x.title}, ${place(key, x)}`)].filter(Boolean).join(', '),
      onclick: () => { picked = key; draw(`[data-day="${key}"]`); } }, String(Number(key.slice(8))));
  }

  /** Ngày đang chọn: thứ, ngày âm, có gì trong ngày. */
  function about(key, column, fests) {
    const here = fests.filter(({ start, end }) => start <= key && key <= end);
    const lines = [...here.map((fest) => `${fest.title}, ${place(key, fest)}`), ...extras(key, column)];
    return h('div', { class: 'cal-day', role: 'status' },
      h('b', null, `${key === now ? 'Hôm nay, ' : ''}${WEEK[column]} ${short(key)}`), h('small', null, lunarText(toLunar(key))),
      h('p', null, lines.length ? `${lines.join('. ')}.` : 'Không có sự kiện.'));
  }

  function move(step) {
    month = addMonths(month, step);
    const [fest] = festsIn(...monthDays(month).range);
    picked = month === first ? now : fest && fest.main.startsWith(month) ? fest.main : `${month}-01`;
    draw(`[data-step="${step}"]`);
  }
  const arrow = (step, name, label) => h('button', { type: 'button', class: 'btn compact', 'data-step': String(step), 'aria-label': label, disabled: month === (step < 0 ? first : last), onclick: () => move(step) }, icon(name));

  function draw(focus) {
    const { blanks, days, range } = monthDays(month);
    const fests = festsIn(...range);
    const [year, number] = month.split('-').map(Number);
    const column = (key) => (blanks + Number(key.slice(8)) - 1) % 7;
    root.replaceChildren(
      h('div', { class: 'cal-head' }, arrow(-1, 'back', 'Tháng trước'), h('h3', { 'aria-live': 'polite' }, `Tháng ${number}, ${year}`), arrow(1, 'next', 'Tháng sau')),
      h('div', { class: 'cal-grid' }, HEADS.map((name) => h('span', { 'aria-hidden': 'true' }, name)), Array.from({ length: blanks }, () => h('i')), days.map((key) => cell(key, column(key), fests))),
      about(picked, column(picked), fests),
      fests.length ? h('ul', { class: 'cal-list' }, fests.map((fest) => h('li', null, h('button', { type: 'button', style: `--tone: ${fest.tone}`, onclick: () => onFest(fest) },
        h('b', { class: 'fest-date' }, short(fest.main)), h('span', null, h('b', null, fest.title), h('small', null, `${waitText(fest, now)} · ${span(fest)}`)),
        h('span', { class: 'got-face', 'aria-hidden': 'true' }, gearPicture(itemsOf(fest)[0], avatarOf(store.wallet))))))) : h('p', { class: 'muted small' }, 'Tháng này không có sự kiện.'),
      h('p', { class: 'cal-key muted' }, h('span', null, h('i', { class: 'main' }), 'Ngày chính'), h('span', null, h('i'), 'Đang mở sự kiện'), h('span', null, h('i', { class: 'exam' }), 'Kiểm tra cuối tháng')));
    // Vẽ lại làm mất nút đang chọn, nên đưa tiêu điểm về đúng nút đó.
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
  }
  draw();
  return root;
}

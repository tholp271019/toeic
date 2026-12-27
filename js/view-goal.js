// Mục tiêu điểm: kế hoạch hôm nay ở trang Học, điểm ước tính và part yếu ở trang Thống kê.
import { PARTS, shortPart } from './books.js';
import { PART_DAYS, PLAN, SCORE_MIN, TARGET } from './config.js';
import { EXAM_PARTS } from './exam.js';
import { goalRow } from './pieces.js';
import { deckOf, partResults, planBlocks, scoresByWeek, today } from './progress.js';
import { formScope } from './scope.js';
import { isKnown, missingFor, neededFor, weakest } from './score.js';
import * as store from './store.js';
import { h, icon, linkButton, meter } from './ui.js';

const WEEKS = 6;
const enc = encodeURIComponent;
const shortDate = (key) => key.split('-').slice(1).reverse().map(Number).join('/');
export const focusLink = (part) => `#/quiz/${enc(formScope(part))}/focus`;

export const rangeText = ({ low, high }) => `khoảng ${low} đến ${high}`;
/** Còn cách mục tiêu bao xa. Cả khoảng ước tính đều trên mục tiêu thì mới coi là đã đạt. */
export const gapText = ({ total, low }) => (total < TARGET ? `Còn ${TARGET - total} điểm nữa tới ${TARGET}.` : low < TARGET ? `Đang quanh mốc ${TARGET}, chưa chắc chắn.` : `Đã vượt mốc ${TARGET}.`);

/* ---------- Kế hoạch hôm nay ---------- */

const PLAN_ROWS = {
  words: () => ({ name: 'book', title: 'Từ vựng', href: deckOf('*').length ? '#/cards/*' : '#/drill/*/mix' }),
  weak: (part) => ({ name: 'practice', title: `Luyện ${shortPart(part)}${isKnown(partResults(), part) ? ', part đang yếu' : ''}`, href: focusLink(part) }),
  listen: (part) => ({ name: 'listen', title: `Nghe ${shortPart(part)}`, href: focusLink(part) }),
};
export function planSection() {
  const blocks = planBlocks();
  if (blocks.length < 2) return null; // chưa có câu hỏi thì chưa có gì để chia
  const minutes = blocks.reduce((n, block) => n + block.minutes, 0);
  const target = blocks.reduce((n, block) => n + block.target, 0);
  return h('section', null,
    h('div', { class: 'item-head' }, h('h2', null, target === 60 ? 'Kế hoạch 1 giờ' : `Kế hoạch ${target} phút`), h('b', { class: 'count-text' }, `${minutes}/${target} phút`)),
    h('ul', { class: 'list' }, blocks.map((block) => goalRow({ ...PLAN_ROWS[block.key](block.part), value: block.minutes, target: block.target, paid: block.done, unit: ' phút' }))),
    h('p', { class: 'muted small' }, `Thời gian tự cộng khi bạn học. Part yếu chọn theo kết quả ${PART_DAYS / 7} tuần gần đây, và mỗi lượt có vài câu từ sổ lỗi sai.`));
}

/* ---------- Điểm ước tính ---------- */

/** Mỗi tuần một cột, phần nghe chồng lên phần đọc, vạch ngang là điểm mục tiêu. Bấm vào cột thì xem chi tiết tuần đó. */
function weekChart(weeks) {
  const top = Math.max(TARGET, ...weeks.map((w) => w.score?.high ?? 0));
  const share = (points) => `--share: ${points / top}`;
  const detail = h('p', { class: 'week-detail', role: 'status' });
  const bars = weeks.map((week) => h('button', { type: 'button', class: 'week-bar', disabled: !week.score, onclick: () => pick(week) },
    h('span', { class: 'week-plot', 'aria-hidden': 'true' }, week.score && [
      h('b', null, String(week.score.total)),
      h('i', { class: 'c-hear', style: share(week.score.listening) }), h('i', { class: 'c-read', style: share(week.score.reading) })]),
    h('small', null, shortDate(week.start)),
    h('span', { class: 'sr-only' }, week.score ? ` ${week.score.total} điểm` : ' chưa đủ câu')));
  function pick(week) {
    bars.forEach((bar, i) => bar.setAttribute('aria-pressed', String(weeks[i] === week)));
    const { listening, reading, total } = week.score;
    detail.textContent = `Tuần từ ${shortDate(week.start)}: ${total} điểm, ${rangeText(week.score)}. Nghe ${listening}, đọc ${reading}.`;
  }
  pick(weeks.findLast((week) => week.score));
  return h('section', null, h('h2', null, 'Điểm theo tuần'),
    h('div', { class: 'panel' },
      h('div', { class: 'weeks' }, h('span', { class: 'week-aim', style: `--at: ${TARGET / top}` }, h('small', null, String(TARGET))), bars),
      h('ul', { class: 'key' }, h('li', null, h('i', { class: 'c-hear' }), 'Nghe'), h('li', null, h('i', { class: 'c-read' }), 'Đọc')),
      detail,
      h('p', { class: 'muted small' }, `Điểm tính từ các câu làm lần đầu trong tuần, cần ít nhất ${SCORE_MIN} câu nghe và ${SCORE_MIN} câu đọc. ETS không công bố bảng quy đổi, nên đây chỉ là ước tính.`)));
}

function goalCard(weeks) {
  const week = weeks.findLast((w) => w.score);
  const now = weeks.at(-1);
  const need = missingFor(now.parts);
  const more = [need.listening && `${need.listening} câu nghe`, need.reading && `${need.reading} câu đọc`].filter(Boolean).join(' và ');
  if (!week) {
    return h('div', { class: 'card goal-card' }, h('div', { class: 'stack' },
      h('p', { class: 'meaning' }, `Mục tiêu ${TARGET} điểm`),
      h('p', { class: 'muted' }, `Tuần này làm thêm ${more} mới thì có điểm ước tính. Muốn được ${TARGET}, cần đúng khoảng ${neededFor(TARGET)}% số câu.`)),
    linkButton('Thi thử bấm giờ', '#/mocks', 'primary'));
  }
  const { total } = week.score;
  return h('div', { class: 'card goal-card' },
    h('div', { class: 'stack' },
      h('p', { class: 'muted' }, 'Điểm ước tính'),
      h('p', { class: 'big-score' }, h('b', null, String(total)), h('span', { class: 'muted' }, ` mục tiêu ${TARGET}`)),
      meter(Math.min(total, TARGET), TARGET),
      h('p', null, h('b', null, gapText(week.score)), total < TARGET && ` Cần đúng khoảng ${neededFor(TARGET)}% số câu ở mỗi phần.`),
      h('p', { class: 'muted small' }, `Tính ra ${rangeText(week.score)}, từ các câu làm trong tuần bắt đầu ngày ${shortDate(week.start)}.`, week !== now && more && ` Tuần này cần thêm ${more} để có điểm mới.`)));
}

function partsSection() {
  const types = new Set([...store.units.values()].filter((unit) => !unit.phonics).flatMap((unit) => unit.questions.filter((q) => !q.format).map((q) => q.type)));
  const among = EXAM_PARTS.filter((part) => types.has(part));
  if (!among.length) return null;
  const parts = partResults();
  const weak = weakest(parts, among.filter((part) => isKnown(parts, part)));
  const row = (part) => {
    const [n, right] = parts[part] ?? [0, 0];
    return h('li', null, h('a', { class: 'unit-link part-row', href: focusLink(part) },
      h('span', null,
        h('span', { class: 'item-head' }, h('b', null, PARTS[part]), h('b', null, isKnown(parts, part) ? `${Math.round((right / n) * 100)}%` : 'Chưa đủ câu')),
        meter(isKnown(parts, part) ? right : 0, n || 1),
        h('small', { class: 'muted' }, part === weak && h('b', { class: 'weak-tag' }, 'Yếu nhất. '), `Đúng ${right}/${n} câu làm lần đầu`)),
      icon('next')));
  };
  return h('section', null, h('h2', null, 'Từng part'),
    h('ul', { class: 'list' }, among.map(row)),
    h('p', { class: 'muted small' }, `Kết quả ${PART_DAYS / 7} tuần gần đây. ${weak ? `Bấm vào ${shortPart(weak)} để luyện part yếu nhất.` : 'Bấm vào một part để luyện.'}`));
}

/** Phần đầu trang Thống kê: điểm so với mục tiêu, điểm theo tuần, kết quả từng part. */
export function goalSections() {
  if (![...store.units.values()].some((unit) => unit.questions.length)) return null;
  const weeks = scoresByWeek(WEEKS);
  return [goalCard(weeks), weeks.some((week) => week.score) && weekChart(weeks), partsSection()];
}

// Luật của chuỗi ngày, nhiệm vụ và thưởng. Không đụng tới DOM hay bộ nhớ.
import {
  DAY_GEMS, DAY_GOLD, DAY_MOVES, FREEZE, MILESTONES, NEW_GOAL, QUEST_GOLD, REVIEW_QUEST_MAX, WEEK_DAYS, WEEK_GEMS,
} from './config.js';

const pad = (n) => String(n).padStart(2, '0');
/** Ngày theo giờ của máy, dạng "2026-12-25". */
export function dayKey(time = Date.now()) {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const toDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
export function addDays(key, n) {
  const d = toDate(key);
  d.setDate(d.getDate() + n);
  return dayKey(d.getTime());
}

export const newWallet = () => ({ id: 'me', gold: 0, gems: 0, freezes: 0, best: 0, goal: NEW_GOAL, looks: [], wishes: [], spent: [] });
/** `moves`: số lượt học trong ngày. `gold`: vàng nhận từ các lượt học. Các số còn lại là tiến độ của từng loại nhiệm vụ. */
export const newDay = (day) => ({ day, moves: 0, fresh: 0, review: 0, quiz: 0, drill: 0, fixed: 0, gold: 0, quests: [], bonus: false, done: false });

/* ---------- Chuỗi ngày ---------- */

/** Số ngày liền nhau đã học, tính tới `today`. Hôm nay chưa học thì chuỗi vẫn còn. Ngày dùng thẻ giữ chuỗi không cộng thêm. */
export function streakOf(days, today) {
  let count = days.get(today)?.done ? 1 : 0;
  for (let key = addDays(today, -1); ; key = addDays(key, -1)) {
    const day = days.get(key);
    if (day?.done) count++;
    else if (!day?.frozen) return count;
  }
}

/** Các ngày bị lỡ mà thẻ giữ chuỗi cứu được. Không đủ thẻ cho cả quãng nghỉ thì không dùng thẻ nào. */
export function daysToFreeze(days, freezes, today) {
  const missed = [];
  for (let key = addDays(today, -1); missed.length <= freezes; key = addDays(key, -1)) {
    const day = days.get(key);
    if (day?.done || day?.frozen) return missed;
    missed.push(key);
  }
  return [];
}

/** Bảy ngày của tuần có `today`, bắt đầu từ thứ Hai. */
export function weekOf(today) {
  const monday = addDays(today, -((toDate(today).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
export const doneInWeek = (days, today) => weekOf(today).filter((key) => days.get(key)?.done).length;

/** Cột mốc kế tiếp: [số ngày, kim cương], hoặc undefined khi đã qua hết. */
export const nextMilestone = (streak) => MILESTONES.find(([n]) => n > streak);

/* ---------- Nhiệm vụ ---------- */

/**
 * Ba nhiệm vụ của ngày: ôn từ đến hạn, học từ mới, và một loại đổi theo ngày. Hết từ để ôn hay để học thì thay bằng loại khác.
 * `s`: những gì đang có, xem summarize trong js/scope.js.
 */
export function planQuests(day, s, goal) {
  const quest = (key, target) => target > 0 && { key, target, gold: QUEST_GOLD[key], paid: false };
  const main = [quest('review', Math.min(s.due, REVIEW_QUEST_MAX)), quest('fresh', Math.min(s.fresh, goal))].filter(Boolean);
  const others = [quest('quiz', s.questions >= 10 && 10), quest('drill', s.words >= 10 && 10), quest('fixed', s.wrong >= 5 && 5)].filter(Boolean);
  const turn = others.length && Math.round(toDate(day).getTime() / 86_400_000) % others.length;
  return [...main, ...others.slice(turn), ...others.slice(0, turn)].slice(0, 3);
}

/**
 * Ghi một lượt học. `add`: các số của ngày cần cộng thêm; `gold`: vàng cho lượt này.
 * Trả về ngày và ví mới, cùng `undo` để hoàn tác. Thưởng nhiệm vụ và chuỗi mỗi thứ chỉ trao một lần trong ngày.
 */
export function play(days, wallet, before, { add, gold }) {
  const paid = Math.min(gold, Math.max(0, DAY_GOLD - before.gold));
  const day = { ...before, gold: before.gold + paid };
  const next = { ...wallet, gold: wallet.gold + paid };
  for (const [key, n] of Object.entries(add)) day[key] += n;

  day.quests = day.quests.map((quest) => {
    if (quest.paid || day[quest.key] < quest.target) return quest;
    next.gold += quest.gold;
    return { ...quest, paid: true };
  });
  if (!day.bonus && day.quests.length && day.quests.every((quest) => quest.paid)) {
    day.bonus = true;
    next.gems += DAY_GEMS;
  }
  if (!day.done && day.moves >= DAY_MOVES) {
    day.done = true;
    const all = new Map(days).set(day.day, day);
    const streak = streakOf(all, day.day);
    next.best = Math.max(next.best, streak);
    next.gems += MILESTONES.find(([n]) => n === streak)?.[1] ?? 0;
    if (doneInWeek(all, day.day) === WEEK_DAYS) next.gems += WEEK_GEMS;
  }
  return { day, wallet: next, undo: { day: day.day, add, gold: paid } };
}

/** Bỏ một lượt vừa ghi. Thưởng nhiệm vụ đã trao thì giữ, và không trao lại lần nữa. */
export function unplay(wallet, before, { add, gold }) {
  const day = { ...before, gold: before.gold - gold };
  for (const [key, n] of Object.entries(add)) day[key] = Math.max(0, day[key] - n);
  return { day, wallet: { ...wallet, gold: Math.max(0, wallet.gold - gold) } };
}

/* ---------- Đổi thưởng ---------- */

const PURSE = { gold: 'gold', gem: 'gems' };
export const canPay = (wallet, { price, coin }) => wallet[PURSE[coin]] >= price;

/** Ví sau khi mua, hoặc null khi không đủ. `item`: { kind: 'freeze' | 'look' | 'wish', id, title, price, coin }. */
export function buy(wallet, item, now = Date.now()) {
  if (!canPay(wallet, item)) return null;
  if (item.kind === 'freeze' && wallet.freezes >= FREEZE.max) return null;
  if (item.kind === 'look' && wallet.looks.includes(item.id)) return null;
  return {
    ...wallet,
    [PURSE[item.coin]]: wallet[PURSE[item.coin]] - item.price,
    freezes: wallet.freezes + (item.kind === 'freeze' ? 1 : 0),
    looks: item.kind === 'look' ? [...wallet.looks, item.id] : wallet.looks,
    spent: [{ at: now, title: item.title, price: item.price, coin: item.coin }, ...wallet.spent].slice(0, 50),
  };
}

// Luật của chuỗi ngày, nhiệm vụ và thưởng. Không đụng tới DOM hay bộ nhớ.
import {
  DAY_GEMS, DAY_GOLD, DAY_MOVES, FREEZE, MILESTONES, NEW_GOAL, QUEST_GOLD, REVIEW_QUEST_MAX, WEEK_DAYS, WEEK_GEMS,
} from './config.js';
import { LEAVE, REPAIR, SWAP, TREE_DAYS } from './wares.js';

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

/**
 * `looks`: các giao diện màu đã mua. `items`: các món mua một lần khác. `wear`: kiểu chữ, nền thẻ, huy hiệu đang dùng.
 * `planted`: ngày trồng cây.
 */
export const newWallet = () => ({
  id: 'me', gold: 0, gems: 0, freezes: 0, swaps: 0, best: 0, goal: NEW_GOAL,
  looks: [], items: [], wear: {}, records: {}, planted: '', wishes: [], spent: [],
});
/**
 * `moves`: số lượt học trong ngày. `gold`: vàng nhận từ các lượt học. Các số còn lại là tiến độ của từng loại nhiệm vụ.
 * Có thể có thêm: `frozen` (nghỉ mà vẫn giữ chuỗi), `leave` (nghỉ có báo trước), `double` (vàng gấp đôi).
 */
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

/** Dòng nhật ký của các ngày nghỉ phép bắt đầu từ `start`, hoặc null khi trùng ngày đã học hoặc đã nghỉ. */
export function leaveFrom(days, start) {
  const keys = Array.from({ length: LEAVE.days }, (_, i) => addDays(start, i));
  if (keys.some((key) => days.get(key)?.done || days.get(key)?.frozen)) return null;
  return keys.map((key) => ({ ...(days.get(key) ?? newDay(key)), frozen: true, leave: true }));
}

/**
 * Chuỗi vừa đứt mà còn nối được: { count, days, gems }. `count` là chuỗi sau khi nối, `days` là các dòng cần ghi,
 * `gems` là thưởng của những cột mốc bị bỏ qua vì chuỗi đứt.
 */
export function brokenStreak(days, today) {
  const missed = Array.from({ length: REPAIR.within }, (_, i) => addDays(today, -1 - i)).filter((key) => !days.get(key)?.done && !days.get(key)?.frozen);
  if (!missed.length) return null;
  const rows = missed.map((key) => ({ ...(days.get(key) ?? newDay(key)), frozen: true }));
  const count = streakOf(new Map([...days, ...rows.map((row) => [row.day, row])]), today);
  const lost = streakOf(days, missed.at(-1));
  if (lost < REPAIR.min || count < lost) return null;
  return { count, days: rows, gems: MILESTONES.filter(([n]) => n > lost && n <= count).reduce((sum, [, gems]) => sum + gems, 0) };
}

/** Cây lớn theo số ngày đã học từ lúc trồng: { days, level, next }. `next` là số ngày để lên bậc kế tiếp. */
export function growth(days, planted) {
  const count = [...days.values()].filter((day) => day.done && day.day >= planted).length;
  const level = TREE_DAYS.findLastIndex((n) => n <= count);
  return { days: count, level, next: TREE_DAYS[level + 1] };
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

const quest = (key, target) => ({ key, target, gold: QUEST_GOLD[key], paid: false });
// Mọi loại nhiệm vụ làm được với những gì đang có. `day`: tiến độ đã có trong ngày.
const possible = (s, goal, day) => [
  quest('review', Math.min(day.review + s.due, REVIEW_QUEST_MAX)), quest('fresh', Math.min(goal, day.fresh + s.fresh)),
  quest('quiz', s.questions >= 10 ? 10 : 0), quest('drill', s.words >= 10 ? 10 : 0), quest('fixed', s.wrong >= 5 ? 5 : 0),
].filter((q) => q.target > day[q.key]);

/**
 * Ba nhiệm vụ của ngày: ôn từ đến hạn, học từ mới, và một loại đổi theo ngày. Hết từ để ôn hay để học thì thay bằng loại khác.
 * `s`: những gì đang có, xem summarize trong js/scope.js.
 */
export function planQuests(key, s, goal) {
  const all = possible(s, goal, newDay(key));
  const isMain = (q) => q.key === 'review' || q.key === 'fresh';
  const others = all.filter((q) => !isMain(q));
  const turn = others.length && Math.round(toDate(key).getTime() / 86_400_000) % others.length;
  return [...all.filter(isMain), ...others.slice(turn), ...others.slice(0, turn)].slice(0, 3);
}

/** Các nhiệm vụ có thể đổi sang. Luôn có ít nhất "học thêm vài lượt bất kỳ", trừ khi đang làm chính việc đó. */
export function swapChoices(day, s, goal) {
  const any = quest('moves', Math.max(20, Math.ceil((day.moves + 10) / 10) * 10));
  return [...possible(s, goal, day), any].filter((q) => !day.quests.some((x) => x.key === q.key));
}

const rateOf = (day) => (day.double ? 2 : 1);
/** Vàng của một nhiệm vụ. Đã trả rồi thì là số đã trả. */
export const questGold = (q, day) => (q.paid ? q.gold : q.gold * rateOf(day));

/**
 * Ghi một lượt học. `add`: các số của ngày cần cộng thêm; `gold`: vàng cho lượt này.
 * Trả về ngày và ví mới, cùng `undo` để hoàn tác. Thưởng nhiệm vụ và chuỗi mỗi thứ chỉ trao một lần trong ngày.
 */
export function play(days, wallet, before, { add, gold }) {
  const rate = rateOf(before);
  const paid = Math.min(gold * rate, Math.max(0, DAY_GOLD * rate - before.gold));
  const day = { ...before, gold: before.gold + paid };
  const next = { ...wallet, gold: wallet.gold + paid };
  for (const [key, n] of Object.entries(add)) day[key] += n;

  day.quests = day.quests.map((q) => {
    if (q.paid || day[q.key] < q.target) return q;
    next.gold += questGold(q, day);
    return { ...q, gold: questGold(q, day), paid: true };
  });
  if (!day.bonus && day.quests.length && day.quests.every((q) => q.paid)) {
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

const HELD = { freeze: ['freezes', FREEZE.max], swap: ['swaps', SWAP.max] }; // mua để dành, có giới hạn
const OWNED = { look: 'looks', item: 'items' }; // mua một lần

/** Ví sau khi mua, hoặc null khi không đủ tiền, đã có rồi hoặc đã đủ số được giữ. `item`: { kind, id, title, price, coin }. */
export function buy(wallet, item, now = Date.now()) {
  if (!canPay(wallet, item)) return null;
  const next = { ...wallet, [PURSE[item.coin]]: wallet[PURSE[item.coin]] - item.price };
  const [count, max] = HELD[item.kind] ?? [];
  if (count) {
    if (wallet[count] >= max) return null;
    next[count] = wallet[count] + 1;
  }
  const list = OWNED[item.kind];
  if (list) {
    if (wallet[list].includes(item.id)) return null;
    next[list] = [...wallet[list], item.id];
  }
  // Gợi ý dùng nhiều và rẻ, ghi vào thì che hết các món khác.
  if (item.kind !== 'hint') next.spent = [{ at: now, title: item.title, price: item.price, coin: item.coin }, ...wallet.spent].slice(0, 50);
  return next;
}

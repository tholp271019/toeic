// Luật của chuỗi ngày, vàng, rương và thưởng. Không đụng tới DOM hay bộ nhớ. Việc chọn nhiệm vụ nằm trong js/quests.js.
import { DAY_CHEST, DAY_GOLD, DAY_MOVES, EXAM, FIRST_TICKETS, FREEZE, GROW_DAYS, MILESTONES, NEW_GOAL, STREAK_TICKETS, SUNDAY_CHEST, TREE_LEVELS, TREE_WORDS, WEEK_CHEST, WEEK_DAYS } from './config.js';
import { FIRST_SEEDS, LEAVE, REPAIR, SWAP } from './wares.js';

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
/** Số ngày từ `from` tới `to`. */
export const daysTo = (from, to) => Math.round((toDate(to) - toDate(from)) / 86_400_000);
const [SUNDAY, SATURDAY] = [0, 6];
export const isSunday = (key) => toDate(key).getDay() === SUNDAY;
const nextWeekday = (key, weekday) => addDays(key, (weekday - toDate(key).getDay() + 7) % 7);
/** Thứ Bảy, Chủ nhật và ngày kiểm tra gần nhất, tính cả hôm nay. */
export const nextSaturday = (key) => nextWeekday(key, SATURDAY);
export const nextSunday = (key) => nextWeekday(key, SUNDAY);
export function examDay(key) {
  const d = toDate(key);
  return dayKey(new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime());
}

/**
 * `looks`: các giao diện màu đã mua. `items`: các món mua một lần khác. `wear`: khung, kiểu chữ, nền thẻ, huy hiệu đang dùng.
 * `seeds`: các lần chọn giống cây, xem seedOf. `chests`: rương chưa mở. `exams`: kết quả kiểm tra theo tháng, xem gradeExam.
 * `mocks`: kết quả các lần thi thử bấm giờ, xem finishMock trong js/progress.js. `peaks`: { mốc điểm: ngày đạt }, xem js/peaks.js.
 * `medals`: huy hiệu đã đạt và ngày đạt. `marked`: mốc cấp cao nhất đã trao rương. `bosses`: kết quả từng màn.
 * `fast`: số câu nghe nhanh đang đúng liên tiếp. Bốn mục này xem js/feats.js và js/fight.js. `passes`: thẻ mở khu ở TOEIC Town.
 * `town`: truyện, tình bạn và chuyện hôm nay ở TOEIC Town, xem js/town-life.js. `room`: phòng riêng, xem js/town-room.js.
 * `tickets`: vé quay thưởng, `pity`, `dry` và `luck`: số lần quay liền nhau chưa có món hiếm, chưa có món sử thi, chưa có món huyền thoại, `gear`: các món quay được, `avatar`: nhân vật đang mặc gì, `sets`: các bộ đã đủ. Xem js/gear.js và js/gacha.js.
 * `fests`: quà đã nhận trong từng sự kiện ngày lễ, xem js/festivals.js. `fx`: hiệu ứng của bộ huyền thoại đang dùng và các công tắc, xem fxOf trong js/gear.js.
 * `road`: đang ở chặng nào, màn nào của lộ trình, xem js/road.js. `codes`: { giftcode đã nhận: ngày nhận }, xem js/giftcode.js.
 * `chain`: chuỗi nhiệm vụ của tuần gần nhất, xem js/quests.js. `kit`: số vật phẩm đánh boss đang có, ai cũng được tặng sẵn mỗi loại một món.
 */
export const newWallet = () => ({
  id: 'me', gold: 0, gems: 0, freezes: 0, swaps: 0, best: 0, goal: NEW_GOAL,
  looks: [], items: [], wear: {}, records: {}, seeds: [], chests: [], exams: {}, mocks: [], peaks: {}, medals: {}, marked: 0, bosses: {}, fast: 0, passes: [], kit: { shield: 1, lens: 1, candy: 1 }, town: {}, room: {}, wishes: [], spent: [],
  tickets: FIRST_TICKETS, pity: 0, dry: 0, luck: 0, gear: [], avatar: {}, sets: [], fests: {}, fx: {}, road: {}, codes: {}, dungeon: {},
});
const OLD_TREE = { id: 'tree', gems: 30 };
/** Ví đọc từ máy, thêm các mục mà bản cũ chưa có. Cây từng bán trong Cửa hàng nay mọc từ từ mới, nên trả lại kim cương đã mua. */
export function openWallet(row) {
  const wallet = { ...newWallet(), ...row };
  if (!wallet.items.includes(OLD_TREE.id)) return wallet;
  return { ...wallet, items: wallet.items.filter((id) => id !== OLD_TREE.id), gems: wallet.gems + OLD_TREE.gems };
}
/**
 * `moves`: số lượt học trong ngày. `gold`: vàng nhận từ các lượt học. Các số còn lại là tiến độ của từng loại nhiệm vụ.
 * Có thể có thêm: `frozen` (nghỉ mà vẫn giữ chuỗi), `leave` (nghỉ có báo trước), `double` (vàng gấp đôi, đã mua),
 * `hear` (số bài nghe đúng), `extra` và `extraDone` (nhiệm vụ Chủ nhật, và đã trao rương chưa),
 * `parts` (số câu và số câu đúng theo part, xem js/score.js), `redo` (số câu trong sổ lỗi sai đã làm lại),
 * `plan` và `time` (kế hoạch của ngày và số giây đã học, xem js/plan.js), `xp` (điểm kinh nghiệm kiếm trong ngày),
 * `swapped` (đã dùng lượt đổi nhiệm vụ miễn phí), và các số đếm khác của nhiệm vụ, xem js/quests.js.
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
 * Chuỗi vừa đứt mà còn nối được: { count, days, chests }. `count` là chuỗi sau khi nối, `days` là các dòng cần ghi,
 * `chests` là rương của những cột mốc bị bỏ qua vì chuỗi đứt.
 */
export function brokenStreak(days, today) {
  const missed = Array.from({ length: REPAIR.within }, (_, i) => addDays(today, -1 - i)).filter((key) => !days.get(key)?.done && !days.get(key)?.frozen);
  if (!missed.length) return null;
  const rows = missed.map((key) => ({ ...(days.get(key) ?? newDay(key)), frozen: true }));
  const count = streakOf(new Map([...days, ...rows.map((row) => [row.day, row])]), today);
  const lost = streakOf(days, missed.at(-1));
  if (lost < REPAIR.min || count < lost) return null;
  return { count, days: rows, chests: MILESTONES.filter(([n]) => n > lost && n <= count).map(([n, gems]) => streakChest(n, gems, today)) };
}

/** Bảy ngày của tuần có `today`, bắt đầu từ thứ Hai. */
export function weekOf(today) {
  const monday = addDays(today, -((toDate(today).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
export const doneInWeek = (days, today) => weekOf(today).filter((key) => days.get(key)?.done).length;

/** Cột mốc kế tiếp: [số ngày, kim cương trong rương], hoặc undefined khi đã qua hết. */
export const nextMilestone = (streak) => MILESTONES.find(([n]) => n > streak);

/* ---------- Rương ---------- */

/** Một rương chưa mở. `prize`: { gold, gems, tickets, set }. Vàng và kim cương là [ít nhất, nhiều nhất], vé thì là số có sẵn. `set`: có kèm cả một bộ đồ, xem openBox trong js/progress.js. */
export const chest = (kind, day, title, prize) => ({ id: `${kind}:${day}`, title, ...prize });
const streakChest = (n, gems, day) => chest(`streak${n}`, day, `Chuỗi ${n} ngày`, { gems, tickets: STREAK_TICKETS });

/** Mở một rương: { got, wallet }, hoặc null khi không có rương đó. */
export function openChest(wallet, id, random = Math.random) {
  const box = wallet.chests.find((c) => c.id === id);
  if (!box) return null;
  const draw = ([least, most] = [0, 0]) => least + Math.floor(random() * (most - least + 1));
  const got = { gold: draw(box.gold), gems: draw(box.gems), tickets: box.tickets ?? 0 };
  return { got, wallet: { ...wallet, gold: wallet.gold + got.gold, gems: wallet.gems + got.gems, tickets: wallet.tickets + got.tickets, chests: wallet.chests.filter((c) => c !== box) } };
}

export const isPass = (right, total) => right / total > EXAM.pass;
/** Ghi kết quả bài kiểm tra của tháng có ngày `day`. Mỗi tháng chỉ trao rương một lần, ở lần đầu đạt. */
export function gradeExam(wallet, day, right, total) {
  const month = day.slice(0, 7);
  const before = wallet.exams[month] ?? { right: 0, total, passed: false };
  const passed = isPass(right, total);
  return {
    ...wallet,
    exams: { ...wallet.exams, [month]: { right: Math.max(before.right, right), total, passed: before.passed || passed } },
    chests: passed && !before.passed ? [...wallet.chests, chest('exam', month, 'Bài kiểm tra cuối tháng', { gold: EXAM.gold, gems: EXAM.gems, tickets: EXAM.tickets })] : wallet.chests,
  };
}

/* ---------- Khu rừng ---------- */

/** Các quãng học không đứt, mỗi quãng là danh sách ngày đã học. Quãng cuối là chuỗi hiện tại, rỗng khi chuỗi đã đứt. */
function runsOf(days, today) {
  const runs = [[]];
  const first = [...days.values()].filter((day) => day.done).map((day) => day.day).sort()[0];
  for (let key = first ?? today; key <= today; key = addDays(key, 1)) {
    const day = days.get(key);
    if (day?.done) runs.at(-1).push(key);
    else if (!day?.frozen && key !== today && runs.at(-1).length) runs.push([]);
  }
  return runs;
}

/** Mức của cây trồng ngày `planted`, và số ngày chuỗi đã góp cho mức kế tiếp. Đứt chuỗi thì mất phần đang góp, mức đã đạt vẫn giữ. */
function growthOf(runs, planted, today) {
  const counts = runs.map((run) => run.filter((key) => key >= planted).length);
  const level = Math.min(TREE_LEVELS, counts.reduce((sum, n) => sum + Math.floor(n / GROW_DAYS), 0));
  const grown = level === TREE_LEVELS;
  return { level, days: grown ? 0 : counts.at(-1) % GROW_DAYS, thirsty: !grown && !runs.at(-1).length && planted < today };
}

/** Giống của cây thứ `number`. `seeds`: [{ from, kinds }], mỗi lần chọn có hiệu lực từ cây thứ `from`; nhiều giống thì trồng xen kẽ. */
export function seedOf(seeds, number) {
  const kinds = seeds.findLast((choice) => choice.from <= number)?.kinds ?? FIRST_SEEDS;
  return kinds[(number - 1) % kinds.length];
}
/** Chọn giống cho cây thứ `number` trở đi. Các cây đã trồng giữ nguyên giống. */
export const chooseSeeds = (seeds, number, kinds) => [...seeds.filter((choice) => choice.from < number), { from: number, kinds }];

/**
 * Khu rừng tính từ nhật ký ngày: cứ TREE_WORDS từ mới thì có một cây, cứ GROW_DAYS ngày chuỗi thì cây lớn một mức.
 * `learned`: số từ đã học. Từ học trước khi app có nhật ký thì tính vào ngày đầu tiên của nhật ký.
 * Trả về `trees`: [{ number, species, planted, level, days, thirsty }], `words`: số từ đã góp cho cây kế tiếp, và `next`: giống của cây đó.
 */
export function forestOf(days, learned, today, seeds = []) {
  const rows = [...days.values()].filter((day) => day.moves > 0 && day.day <= today).sort((a, b) => (a.day < b.day ? -1 : 1));
  if (!rows.length) rows.push(newDay(today));
  const runs = runsOf(days, today);
  let words = Math.max(0, learned - rows.reduce((sum, day) => sum + day.fresh, 0));
  const trees = [];
  for (const { day, fresh } of rows) {
    words += fresh;
    const growth = growthOf(runs, day, today);
    while ((trees.length + 1) * TREE_WORDS <= words) trees.push({ number: trees.length + 1, species: seedOf(seeds, trees.length + 1), planted: day, ...growth });
  }
  return { trees, words: words % TREE_WORDS, next: seedOf(seeds, trees.length + 1) };
}

/* ---------- Vàng trong ngày ---------- */

/** Ngày được nhân đôi vàng: thứ Bảy hằng tuần, hoặc ngày đã mua. */
export const isDouble = (day) => Boolean(day.double) || nextSaturday(day.day) === day.day;
const rateOf = (day) => (isDouble(day) ? 2 : 1);
/** Vàng của một nhiệm vụ. Đã trả rồi thì là số đã trả. */
export const questGold = (q, day) => (q.paid ? q.gold : q.gold * rateOf(day));
/** Vàng trong ngày: đã được và tối đa, tách theo lượt học và nhiệm vụ. */
export function goldOf(day) {
  const sum = (list) => list.reduce((total, q) => total + questGold(q, day), 0);
  return { moves: day.gold, movesMax: DAY_GOLD * rateOf(day), quests: sum(day.quests.filter((q) => q.paid)), questsMax: sum(day.quests) };
}

/**
 * Ghi một lượt học. `add`: các số của ngày cần cộng thêm; `gold`: vàng cho lượt này.
 * Trả về ngày và ví mới, cùng `undo` để hoàn tác. Thưởng nhiệm vụ và rương mỗi thứ chỉ trao một lần trong ngày.
 */
export function play(days, wallet, before, { add, gold }) {
  const rate = rateOf(before);
  const paid = Math.min(gold * rate, Math.max(0, DAY_GOLD * rate - before.gold));
  const day = { ...before, gold: before.gold + paid };
  const next = { ...wallet, gold: wallet.gold + paid };
  const win = (box) => { next.chests = [...next.chests, box]; };
  for (const [key, n] of Object.entries(add)) day[key] = (day[key] ?? 0) + n;

  day.quests = day.quests.map((q) => {
    if (q.paid || (day[q.key] ?? 0) < q.target) return q;
    next.gold += questGold(q, day);
    return { ...q, gold: questGold(q, day), paid: true };
  });
  if (!day.bonus && day.quests.length && day.quests.every((q) => q.paid)) {
    day.bonus = true;
    win(chest('daily', day.day, `Xong ${day.quests.length} nhiệm vụ trong ngày`, DAY_CHEST));
  }
  if (day.extra && !day.extraDone && day.extra.every((q) => (day[q.key] ?? 0) >= q.target)) {
    day.extraDone = true;
    win(chest('sunday', day.day, 'Nhiệm vụ Chủ nhật', SUNDAY_CHEST));
  }
  if (!day.done && day.moves >= DAY_MOVES) {
    day.done = true;
    const all = new Map(days).set(day.day, day);
    const streak = streakOf(all, day.day);
    next.best = Math.max(next.best, streak);
    const reached = MILESTONES.find(([n]) => n === streak);
    if (reached) win(streakChest(...reached, day.day));
    if (doneInWeek(all, day.day) === WEEK_DAYS) win(chest('week', day.day, `Học đủ ${WEEK_DAYS} ngày trong tuần`, WEEK_CHEST));
  }
  return { day, wallet: next, undo: { day: day.day, add, gold: paid } };
}

/** Bỏ một lượt vừa ghi. Thưởng nhiệm vụ đã trao thì giữ, và không trao lại lần nữa. */
export function unplay(wallet, before, { add, gold }) {
  const day = { ...before, gold: before.gold - gold };
  for (const [key, n] of Object.entries(add)) day[key] = Math.max(0, (day[key] ?? 0) - n);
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
  if (item.kind === 'kit') {
    const have = wallet.kit[item.id] ?? 0;
    if (have >= item.max) return null;
    next.kit = { ...wallet.kit, [item.id]: have + 1 };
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

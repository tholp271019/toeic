// Nhiệm vụ ngày, nhiệm vụ Chủ nhật và chuỗi nhiệm vụ tuần. Không đụng tới DOM hay bộ nhớ.
import { CHAIN_CHEST, FRESH_QUEST_MAX, LEARNED_MIN, QUEST_GOLD, REVIEW_QUEST_MAX, STEP_GOLD, SUNDAY_QUESTS } from './config.js';
import { chest, daysTo, isSunday, weekOf } from './game.js';

const EPOCH = '2026-01-05'; // một ngày thứ Hai
const mod = (n, size) => ((n % size) + size) % size;
/** Mỗi dạng bài luyện tập là một loại nhiệm vụ riêng, tên khóa là "do_" + dạng bài. */
export const KIND = 'do_';
const KIND_TARGET = { match: 4, flip: 2, judge: 20 }; // các dạng khác là 10 bài
export const kindOf = (key) => (key.startsWith(KIND) ? key.slice(KIND.length) : null);

const quest = (key, target) => ({ key, target, gold: QUEST_GOLD[key] ?? QUEST_GOLD.kind, paid: false });
const canAsk = (s, goal) => s.seen + Math.min(goal, s.fresh) >= LEARNED_MIN; // có đủ từ đã học để hỏi

/**
 * Mọi nhiệm vụ làm được, xếp theo ba nhóm: `memory` nhớ từ, `study` làm câu và học từ mới, `play` chơi.
 * `s`: những gì đang có, xem summarize trong js/scope.js. `can`: { audio, fight, errand, race, kinds }, xem abilities trong js/progress.js.
 * `day`: tiến độ đã có, để đích luôn cao hơn chỗ đang đứng.
 */
function possible(s, goal, day, can, n) {
  const { audio = false, fight = false, errand = false, race = false, kinds = [] } = can;
  const at = (key) => day[key] ?? 0;
  const more = (key, count, ready = true) => ready && count > 0 && quest(key, count);
  const kind = (i) => {
    const type = kinds[mod(Math.floor(n / 2) + i, kinds.length)];
    return type && s.words >= 10 && quest(KIND + type, KIND_TARGET[type] ?? 10);
  };
  const open = (list) => list.filter((q) => q && q.target > at(q.key)).filter((q, i, all) => all.findIndex((x) => x.key === q.key) === i);
  const turn = (list, by) => { const from = list.length && mod(by, list.length); return [...list.slice(from), ...list.slice(0, from)]; };
  const fresh = more('fresh', Math.min(goal, FRESH_QUEST_MAX, at('fresh') + s.fresh));
  const others = open([more('quiz', 10, canAsk(s, goal)), more('hear', 8, audio && s.words >= 10), more('fixed', 5, s.wrong >= 5), more('combo', 2, s.words >= 10), more('drill', 10, s.words >= 10)]);
  return {
    memory: open([more('review', at('review') + Math.min(s.due, REVIEW_QUEST_MAX), s.due > 0), fresh]),
    // Cách một ngày lại có từ mới, ngày kia là một loại khác.
    study: open([mod(n, 2) === 0 && fresh, ...turn(others, Math.floor(n / 2)), fresh]),
    play: turn(open([kind(0), more('errand', 1, errand), kind(1), more('race', 2, race), kind(2), more('fight', 1, fight)]), n),
  };
}
const dayNumber = (key) => daysTo(EPOCH, key);

/** Ba nhiệm vụ của ngày, mỗi nhóm một nhiệm vụ, mỗi ngày một bộ khác. Nhóm nào không có gì để làm thì nhóm khác thay. */
export function planQuests(key, s, goal, can = {}) {
  const { memory, study, play } = possible(s, goal, {}, can, dayNumber(key));
  const out = [];
  const take = (list) => { const q = list.find((x) => !out.some((o) => o.key === x.key)); if (q) out.push(q); };
  for (const list of [memory, study, play]) take(list);
  while (out.length < 3) {
    const before = out.length;
    take([...study, ...play, ...memory]);
    if (out.length === before) break;
  }
  return out;
}

/** Các nhiệm vụ có thể đổi sang. Luôn có ít nhất "học thêm vài lượt bất kỳ", trừ khi đang làm chính việc đó. */
export function swapChoices(day, s, goal, can = {}) {
  const { memory, study, play } = possible(s, goal, day, can, dayNumber(day.day));
  const any = quest('moves', Math.max(20, Math.ceil((day.moves + 10) / 10) * 10));
  const all = [...memory, ...study, ...play, any];
  return all.filter((q, i) => !day.quests.some((x) => x.key === q.key) && all.findIndex((x) => x.key === q.key) === i);
}

/** Nhiệm vụ thưởng thêm của Chủ nhật, xong hết thì được một rương. Ngày khác thì trả về undefined. `audio`: máy có đọc được tiếng Anh. */
export function planExtra(key, s, goal, audio) {
  if (!isSunday(key) || s.words < 10) return undefined;
  return ['moves', canAsk(s, goal) && 'quiz', audio ? 'hear' : 'drill'].filter(Boolean).map((name) => ({ key: name, target: SUNDAY_QUESTS[name] }));
}

/** Số phút ước chừng để làm một nhiệm vụ. */
const SECONDS = { review: 8, fresh: 16, quiz: 16, drill: 14, fixed: 32, hear: 18, combo: 80, moves: 10, fight: 280, errand: 180, race: 80, [`${KIND}match`]: 40, [`${KIND}flip`]: 80, [`${KIND}judge`]: 7 };
export const minutesOf = (quests) => Math.max(1, Math.round(quests.reduce((sum, q) => sum + q.target * (SECONDS[q.key] ?? 16), 0) / 60));

/* ---------- Chuỗi nhiệm vụ tuần ---------- */

// Mỗi tuần một chuỗi năm bước. Bước nào máy không làm được thì lấy việc đứng sau nó.
const CHAINS = [
  [['days', 2], ['drill', 30], ['full', 2], ['fight', 2, 'quiz', 30], ['full', 4]],
  [['full', 1], ['hear', 20, 'drill', 30], ['days', 3], ['errand', 3, 'combo', 6], ['full', 4]],
  [['days', 2], ['quiz', 40], ['fight', 1, 'combo', 4], ['fresh', 30, 'review', 60], ['days', 5]],
  [['full', 1], ['combo', 6], ['errand', 2, 'drill', 30], ['days', 4], ['quiz', 60]],
];
/** Năm bước của tuần có ngày `today`: [{ key, target }]. */
export function planChain(today, { fight = false, errand = false, audio = false, fresh = false } = {}) {
  const can = { fight, errand, hear: audio, fresh };
  return CHAINS[mod(Math.floor(dayNumber(weekOf(today)[0]) / 7), CHAINS.length)].map(([key, target, other, instead]) => (
    other && can[key] === false ? { key: other, target: instead } : { key, target }));
}
/** Tổng của tuần: `days` số ngày đã học, `full` số ngày xong cả ba nhiệm vụ, và tổng các số khác trong nhật ký. */
export function weekTotals(days, today) {
  const rows = weekOf(today).map((key) => days.get(key)).filter(Boolean);
  const sum = (key) => rows.reduce((n, day) => n + (Number.isFinite(day[key]) ? day[key] : 0), 0);
  return (key) => (key === 'days' ? rows.filter((day) => day.done).length : key === 'full' ? rows.filter((day) => day.bonus).length : sum(key));
}
/** Chuỗi của tuần này, đang ở bước nào: { week, steps, paid }. Chưa có trong ví thì dựng mới. */
export function chainOf(wallet, today, can) {
  const [week] = weekOf(today);
  return wallet.chain?.week === week ? wallet.chain : { week, steps: planChain(today, can), paid: 0 };
}
/** Trả thưởng các bước vừa xong, theo thứ tự. Xong bước cuối thì được rương lớn. Trả về ví mới, hoặc chính ví cũ khi chưa có gì mới. */
export function payChain(wallet, days, today, can) {
  const chain = chainOf(wallet, today, can);
  const total = weekTotals(days, today);
  let { paid } = chain;
  while (paid < chain.steps.length && total(chain.steps[paid].key) >= chain.steps[paid].target) paid++;
  if (wallet.chain?.week === chain.week && paid === chain.paid) return wallet;
  const next = { ...wallet, chain: { ...chain, paid }, gold: wallet.gold + (paid - chain.paid) * STEP_GOLD };
  if (paid === chain.steps.length && paid > chain.paid) next.chests = [...next.chests, chest('chain', chain.week, 'Xong chuỗi nhiệm vụ tuần', CHAIN_CHEST)];
  return next;
}

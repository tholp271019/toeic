// Ghi mỗi lượt học: thẻ hoặc câu trả lời, cùng với nhật ký ngày, nhiệm vụ và ví.
import { MOVE_GOLD } from './config.js';
import { buy, dayKey, daysToFreeze, newDay, planQuests, play, streakOf, unplay } from './game.js';
import { memoryOf } from './memory.js';
import { summarize, wordsIn } from './scope.js';
import * as store from './store.js';
import { buildDeck, gradeCard, isDue, recordAnswer } from './study.js';

const { cards, answers, days } = store;

// Các lần ghi chạy lần lượt, để lần sau luôn tính trên số mới nhất.
let last = Promise.resolve();
function inTurn(work) {
  const job = last.then(work);
  last = job.catch(() => {});
  return job;
}

/** Nhật ký hôm nay. Nhiệm vụ được chốt khi ghi lượt học đầu tiên trong ngày. */
export function today(now = Date.now()) {
  const key = dayKey(now);
  const day = days.get(key) ?? newDay(key);
  return day.quests.length ? day : { ...day, quests: planQuests(key, summarize('*'), store.wallet.goal) };
}
export const streak = (now = Date.now()) => streakOf(days, dayKey(now));
/** Số từ mới còn lại trong mục tiêu hôm nay. */
export const newLeft = () => Math.max(0, store.wallet.goal - today().fresh);

/** Thẻ của một lượt. Lượt chung ở trang Học theo mục tiêu từ mới mỗi ngày; lượt trong một bộ sách thì không giới hạn. */
export function deckOf(scope, only) {
  const limited = scope === '*' && (only === 'new' ? newLeft() || store.wallet.goal : newLeft());
  return buildDeck(wordsIn(scope), cards, { only, ...(limited !== false && { newLimit: limited }) });
}

const isToday = (time, now) => dayKey(time) === dayKey(now);

/** Trả lời một thẻ. Mỗi từ chỉ tính công một lần trong ngày, và nhớ hay quên đều được vàng như nhau. */
export const gradeWord = (word, good) => inTurn(async () => {
  const now = Date.now();
  const before = cards.get(word.id);
  const counted = !before || !isToday(memoryOf(before).last_at, now);
  const kind = !before ? { fresh: 1 } : isDue(before, now) ? { review: 1 } : {};
  const made = play(days, store.wallet, today(now), counted ? { add: { moves: 1, ...kind }, gold: MOVE_GOLD.card } : { add: {}, gold: 0 });
  await store.saveProgress({ cards: [gradeCard(before, word.id, good ? 'good' : 'forgot', now)], day: made.day, wallet: made.wallet });
  return { id: word.id, before, undo: made.undo };
});

/** Hoàn tác một thẻ vừa trả lời, cùng với phần công của nó. */
export const undoWord = ({ id, before, undo }) => inTurn(async () => {
  const back = unplay(store.wallet, days.get(undo.day), undo);
  await store.saveProgress({ ...(before ? { cards: [before] } : { forget: [id] }), day: back.day, wallet: back.wallet });
});

/** Trả lời một câu quiz. Câu đã làm trong ngày vẫn lưu kết quả nhưng không tính công nữa. */
export const answerQuestion = (id, right) => inTurn(async () => {
  const now = Date.now();
  const before = answers.get(id);
  const counted = !before || !isToday(before.last_at, now);
  const fixed = right && before && !before.last_correct;
  const made = play(days, store.wallet, today(now), {
    add: { ...(counted && { moves: 1, quiz: right ? 1 : 0 }), ...(fixed && { fixed: 1 }) },
    gold: counted && right ? MOVE_GOLD.quiz : 0,
  });
  await store.saveProgress({ answers: [recordAnswer(before, id, right, now)], day: made.day, wallet: made.wallet });
});

/** Xong một bài luyện tập. `missed`: các từ làm sai, đã có thẻ thì đến hạn ngay. */
export const finishDrill = (type, right, missed) => inTurn(async () => {
  const now = Date.now();
  const id = `practice:${type}`;
  const made = play(days, store.wallet, today(now), { add: { moves: 1, drill: 1 }, gold: right ? MOVE_GOLD.drill : 0 });
  await store.saveProgress({
    answers: [recordAnswer(answers.get(id), id, right, now)],
    cards: missed.map((w) => cards.get(w.id)).filter((card) => card && !isDue(card, now)).map((card) => ({ ...card, ...memoryOf(card), due: now })),
    day: made.day, wallet: made.wallet,
  });
});

/* ---------- Chuỗi, mục tiêu, đổi thưởng ---------- */

/** Dùng thẻ giữ chuỗi cho những ngày bị lỡ. Trả về số thẻ đã dùng. */
export const keepStreak = () => inTurn(async () => {
  const missed = daysToFreeze(days, store.wallet.freezes, dayKey());
  for (const key of missed) {
    await store.saveProgress({
      day: { ...(days.get(key) ?? newDay(key)), frozen: true },
      wallet: { ...store.wallet, freezes: store.wallet.freezes - 1 },
    });
  }
  return missed.length;
});

export const setGoal = (goal) => inTurn(async () => {
  const day = days.get(dayKey());
  const quests = day?.quests.map((q) => (q.key === 'fresh' && !q.paid ? { ...q, target: Math.min(goal, day.fresh + summarize('*').fresh) } : q));
  await store.saveProgress({ ...(day && { day: { ...day, quests } }), wallet: { ...store.wallet, goal } });
});

/** Mua hoặc đổi. Trả về false khi không đủ. */
export const purchase = (item) => inTurn(async () => {
  const next = buy(store.wallet, item);
  if (next) await store.saveProgress({ wallet: next });
  return Boolean(next);
});
export const setWishes = (change) => inTurn(() => store.saveProgress({ wallet: { ...store.wallet, wishes: change(store.wallet.wishes) } }));

/** Số dư lúc bắt đầu một lượt học, để cuối lượt biết đã được gì. */
export const mark = () => ({ gold: store.wallet.gold, gems: store.wallet.gems, day: today() });
export function earnedSince(start) {
  const now = today();
  const paidBefore = start.day.day === now.day ? start.day.quests.filter((q) => q.paid).map((q) => q.key) : [];
  return {
    gold: Math.max(0, store.wallet.gold - start.gold),
    gems: Math.max(0, store.wallet.gems - start.gems),
    quests: now.quests.filter((q) => q.paid && !paidBefore.includes(q.key)),
    streak: now.done && !(start.day.day === now.day && start.day.done) ? streak() : 0,
  };
}

// Ghi mỗi lượt học: thẻ hoặc câu trả lời, cùng với nhật ký ngày, nhiệm vụ và ví.
import { MOCKS_KEPT, MOVE_GOLD } from './config.js';
import { EXAM_PARTS } from './exam.js';
import {
  brokenStreak, buy, chooseSeeds, dayKey, daysToFreeze, forestOf, gradeExam, isDouble, isSunday, leaveFrom, newDay, openChest, planExtra, planQuests, play, streakOf, swapChoices, unplay,
} from './game.js';
import { memoryOf } from './memory.js';
import { blocksOf, choosePlan } from './plan.js';
import { summarize, wordsIn } from './scope.js';
import { isCounted, oldTallies, recentParts, tally, weekScores } from './score.js';
import { canSpeak } from './speech.js';
import * as store from './store.js';
import { buildDeck, gradeCard, isDue, recordAnswer } from './study.js';
import { DOUBLE, LEAVE, REPAIR } from './wares.js';

const { cards, answers, days, units } = store;

// Các lần ghi chạy lần lượt, để lần sau luôn tính trên số mới nhất.
let last = Promise.resolve();
function inTurn(work) {
  const job = last.then(work);
  last = job.catch(() => {});
  return job;
}

const allQuestions = () => [...units.values()].flatMap((unit) => unit.questions);
/** Hàm trả về số liệu theo part của một ngày, gồm cả những ngày trước khi app ghi mục này. */
function partsByDay() {
  const old = oldTallies(allQuestions(), answers);
  return (key) => days.get(key)?.parts ?? old.get(key);
}
/** Chép số liệu theo part vào nhật ký của những ngày cũ, để làm lại câu cũ không làm đổi điểm các tuần trước. */
export const keepOldParts = () => inTurn(async () => {
  const partsOf = partsByDay();
  const rows = [...days.values()].filter((day) => !day.parts && partsOf(day.day)).map((day) => ({ ...day, parts: partsOf(day.day) }));
  if (rows.length) await store.saveProgress({ days: rows });
});
/** Điểm ước tính của `count` tuần gần nhất, xem weekScores trong js/score.js. */
export const scoresByWeek = (count) => weekScores(partsByDay(), dayKey(), count);
/** Kết quả từng part trong bốn tuần gần đây. */
export const partResults = () => recentParts(partsByDay(), dayKey());

/** Phần kế hoạch và số liệu theo part còn thiếu trong nhật ký hôm nay. */
function studyParts(day) {
  if (day.parts && day.plan?.weak) return null;
  const parts = day.parts ?? partsByDay()(day.day) ?? {};
  const types = new Set(allQuestions().map((q) => q.type));
  return { parts, plan: day.plan?.weak ? day.plan : choosePlan(partResults(), EXAM_PARTS.filter((part) => types.has(part))) };
}
/** Nhật ký hôm nay. Nhiệm vụ và kế hoạch được chốt khi ghi lượt học đầu tiên trong ngày. */
export function today(now = Date.now()) {
  const key = dayKey(now);
  const saved = days.get(key) ?? newDay(key);
  const day = { ...saved, ...studyParts(saved) };
  const open = !day.quests.length;
  if (!open && (day.extra || !isSunday(key))) return day;
  const s = summarize('*');
  const extra = day.extra ?? planExtra(key, s, store.wallet.goal, canSpeak());
  return { ...day, ...(open && { quests: planQuests(key, s, store.wallet.goal) }), ...(extra && { extra }) };
}
/** Các phần của kế hoạch hôm nay, xem blocksOf trong js/plan.js. */
export const planBlocks = (day = today()) => blocksOf(day, wordsIn('*').length > 0);

/** Cộng thời gian vừa học. `kind`: 'words' hoặc một part. Trả về các phần của kế hoạch vừa đủ giờ. */
export const addTime = (kind, seconds) => inTurn(async () => {
  const day = today();
  const next = { ...day, time: { ...day.time, [kind]: (day.time?.[kind] ?? 0) + seconds } };
  await store.saveProgress({ days: [next] });
  const before = planBlocks(day);
  return planBlocks(next).filter((block, i) => block.done && !before[i].done);
});
export const streak = (now = Date.now()) => streakOf(days, dayKey(now));
/** Khu rừng hiện tại, xem forestOf trong js/game.js. */
export const forest = () => forestOf(days, cards.size, dayKey(), store.wallet.seeds);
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
  await store.saveProgress({ cards: [gradeCard(before, word.id, good ? 'good' : 'forgot', now)], days: [made.day], wallet: made.wallet });
  return { id: word.id, before, undo: made.undo };
});

/** Hoàn tác một thẻ vừa trả lời, cùng với phần công của nó. */
export const undoWord = ({ id, before, undo }) => inTurn(async () => {
  const back = unplay(store.wallet, days.get(undo.day), undo);
  await store.saveProgress({ ...(before ? { cards: [before] } : { forget: [id] }), days: [back.day], wallet: back.wallet });
});

/** Công của một câu quiz. Câu đã làm trong ngày thì không tính nữa. Có dùng gợi ý thì chỉ tính lượt học. `listened`: câu thuộc phần nghe. */
function answerMove(before, right, { hinted, listened }, now) {
  const counted = !before || !isToday(before.last_at, now);
  const redo = counted && before && !before.last_correct;
  const own = right && !hinted;
  const fixed = own && before && !before.last_correct;
  return {
    add: { ...(counted && { moves: 1, quiz: own ? 1 : 0, hear: own && listened ? 1 : 0 }), ...(fixed && { fixed: 1 }), ...(redo && { redo: 1 }) },
    gold: counted && own ? MOVE_GOLD.quiz : 0,
  };
}
/** Ghi một câu vào nhật ký ngày và ví: { day, wallet, row }, `row` là dòng kết quả của câu đó. */
function answered(q, right, how, day, wallet, now) {
  const before = answers.get(q.id);
  const made = play(days, wallet, day, answerMove(before, right, how, now));
  if (!how.hinted && isCounted(q, before, now)) made.day.parts = tally(made.day.parts, q.type, right);
  return { ...made, row: recordAnswer(before, q.id, right, now) };
}
/** Trả lời một câu quiz. */
export const answerQuestion = (q, right, how = {}) => inTurn(async () => {
  const now = Date.now();
  const { row, day, wallet } = answered(q, right, how, today(now), store.wallet, now);
  await store.saveProgress({ answers: [row], days: [day], wallet });
});

/** Nộp cả bài trong một lần ghi. `results`: [{ q, right, listened }]. `settle`: ví sau khi ghi kết quả của bài. */
const handIn = (results, settle) => inTurn(async () => {
  const now = Date.now();
  let made = { day: today(now), wallet: store.wallet };
  const rows = [];
  for (const { q, right, listened } of results) {
    made = answered(q, right, { listened }, made.day, made.wallet, now);
    rows.push(made.row);
  }
  await store.saveProgress({ answers: rows, days: [made.day], wallet: settle(made.wallet) });
});
/** Nộp bài kiểm tra của tháng có ngày `examKey`. */
export const finishExam = (examKey, results) => handIn(results, (wallet) => gradeExam(wallet, examKey, results.filter((r) => r.right).length, results.length));
/** Nộp bài thi thử. `summary`: { at, kind, right, total, score }, được giữ trong ví để xem lại. */
export const finishMock = (summary, results) => handIn(results, (wallet) => ({ ...wallet, mocks: [...wallet.mocks, summary].slice(-MOCKS_KEPT) }));

/** Xong một bài luyện tập hoặc trò chơi. `missed`: các từ làm sai, đã có thẻ thì đến hạn ngay. `score`: điểm của trò chơi, để giữ kỷ lục. `learned`: bài hỏi về từ đã học, đúng thì tính vào nhiệm vụ. `listened`: bài nghe. */
export const finishDrill = (type, right, missed, { gold = right ? MOVE_GOLD.drill : 0, score, learned = false, listened = false } = {}) => inTurn(async () => {
  const now = Date.now();
  const id = `practice:${type}`;
  const made = play(days, store.wallet, today(now), { add: { moves: 1, drill: 1, quiz: learned && right ? 1 : 0, hear: listened && right ? 1 : 0 }, gold });
  const { records } = made.wallet;
  await store.saveProgress({
    answers: [recordAnswer(answers.get(id), id, right, now)],
    cards: missed.map((w) => cards.get(w.id)).filter((card) => card && !isDue(card, now)).map((card) => ({ ...card, ...memoryOf(card), due: now })),
    days: [made.day],
    wallet: score === undefined ? made.wallet : { ...made.wallet, records: { ...records, [type]: Math.max(records[type] ?? 0, score) } },
  });
});

/* ---------- Chuỗi, mục tiêu, đổi thưởng ---------- */

/** Dùng thẻ giữ chuỗi cho những ngày bị lỡ. Trả về số thẻ đã dùng. */
export const keepStreak = () => inTurn(async () => {
  const missed = daysToFreeze(days, store.wallet.freezes, dayKey());
  for (const key of missed) {
    await store.saveProgress({
      days: [{ ...(days.get(key) ?? newDay(key)), frozen: true }],
      wallet: { ...store.wallet, freezes: store.wallet.freezes - 1 },
    });
  }
  return missed.length;
});

export const setGoal = (goal) => inTurn(async () => {
  const day = days.get(dayKey());
  const quests = day?.quests.map((q) => (q.key === 'fresh' && !q.paid ? { ...q, target: Math.min(goal, day.fresh + summarize('*').fresh) } : q));
  await store.saveProgress({ ...(day && { days: [{ ...day, quests }] }), wallet: { ...store.wallet, goal } });
});

/** Mua hoặc đổi. Trả về false khi không đủ. `extra`: những gì trong ví cần đổi cùng lúc. */
export const purchase = (item, extra) => inTurn(async () => {
  const next = buy(store.wallet, item);
  if (next) await store.saveProgress({ wallet: { ...next, ...extra } });
  return Boolean(next);
});
/** Đổi khung, kiểu chữ, nền thẻ, huy hiệu hoặc hiệu ứng đang dùng. */
export const setWear = (change) => inTurn(() => store.saveProgress({ wallet: { ...store.wallet, wear: { ...store.wallet.wear, ...change } } }));

/** Phần của ví sau khi chọn giống cho cây kế tiếp trở đi. */
export const seedsFrom = (kinds) => ({ seeds: chooseSeeds(store.wallet.seeds, forest().trees.length + 1, kinds) });
export const setSeeds = (kinds) => inTurn(() => store.saveProgress({ wallet: { ...store.wallet, ...seedsFrom(kinds) } }));

// Các món ghi thẳng vào nhật ký ngày. `rows` trả về các dòng cần ghi, hoặc null khi không dùng được.
const buyDays = (item, rows) => inTurn(async () => {
  const next = buy(store.wallet, item);
  const list = next && rows();
  if (list) await store.saveProgress({ days: list, wallet: next });
  return Boolean(list);
});
export const takeLeave = (start) => buyDays(LEAVE, () => leaveFrom(days, start));
export const doubleGold = (key) => buyDays(DOUBLE, () => (isDouble(days.get(key) ?? newDay(key)) ? null : [{ ...(days.get(key) ?? newDay(key)), double: true }]));

/** Nối lại chuỗi vừa đứt. Trả về chuỗi sau khi nối, hoặc 0 khi không nối được. */
export const repairStreak = () => inTurn(async () => {
  const broken = brokenStreak(days, dayKey());
  const next = broken && buy(store.wallet, REPAIR);
  if (!next) return 0;
  await store.saveProgress({ days: broken.days, wallet: { ...next, chests: [...next.chests, ...broken.chests], best: Math.max(next.best, broken.count) } });
  return broken.count;
});

export const questChoices = () => swapChoices(today(), summarize('*'), store.wallet.goal);
/** Dùng một vé để đổi nhiệm vụ `from` sang loại `to`. */
export const swapQuest = (from, to) => inTurn(async () => {
  const day = today();
  const next = questChoices().find((q) => q.key === to);
  if (!next || store.wallet.swaps < 1 || !day.quests.some((q) => q.key === from && !q.paid)) return false;
  await store.saveProgress({ days: [{ ...day, quests: day.quests.map((q) => (q.key === from ? next : q)) }], wallet: { ...store.wallet, swaps: store.wallet.swaps - 1 } });
  return true;
});
export const setWishes = (change) => inTurn(() => store.saveProgress({ wallet: { ...store.wallet, wishes: change(store.wallet.wishes) } }));

/** Mở một rương. Trả về { gold, gems } vừa được, hoặc null khi không còn rương đó. */
export const openBox = (id) => inTurn(async () => {
  const made = openChest(store.wallet, id);
  if (made) await store.saveProgress({ wallet: made.wallet });
  return made?.got ?? null;
});

/** Số dư lúc bắt đầu một lượt học, để cuối lượt biết đã được gì. */
export const mark = () => ({ gold: store.wallet.gold, gems: store.wallet.gems, chests: store.wallet.chests, day: today(), trees: forest().trees });
export function earnedSince(start) {
  const now = today();
  const { trees } = forest();
  const blocks = start.day.day === now.day ? planBlocks(start.day) : [];
  const paidBefore = start.day.day === now.day ? start.day.quests.filter((q) => q.paid).map((q) => q.key) : [];
  return {
    gold: Math.max(0, store.wallet.gold - start.gold),
    gems: Math.max(0, store.wallet.gems - start.gems),
    chests: store.wallet.chests.filter((box) => !start.chests.some((old) => old.id === box.id)),
    quests: now.quests.filter((q) => q.paid && !paidBefore.includes(q.key)),
    streak: now.done && !(start.day.day === now.day && start.day.done) ? streak() : 0,
    planted: trees.slice(start.trees.length),
    grown: trees.filter((tree, i) => i < start.trees.length && tree.level > start.trees[i].level),
    timed: planBlocks(now).filter((block, i) => block.minutes > (blocks[i]?.minutes ?? 0)),
  };
}

// Ghi mỗi lượt học: thẻ hoặc câu trả lời, cùng với nhật ký ngày, nhiệm vụ và ví.
import { BLITZ, COMBO, FAST, FRESH_QUEST_MAX, MOVE_GOLD, TALK, TOWN } from './config.js';
import { EXAM_PARTS, isReal } from './exam.js';
import { award, featsOf, levelOf, xpGain, xpOf } from './feats.js';
import { endFight, stagesOf } from './fight.js';
import { brokenStreak, buy, chooseSeeds, dayKey, daysToFreeze, forestOf, gradeExam, isDouble, isSunday, leaveFrom, newDay, openChest, play, streakOf, unplay, weekOf } from './game.js';
import { oddsOn, payFull, pull } from './gacha.js';
import { redeem } from './giftcode.js';
import { priceToday } from './deals.js';
import { FESTIVE, dress, gearOf, giveGear, givePerfect, ownsGear, perfectOf, wearsOf } from './gear.js';
import { payFests } from './festivals.js';
import { memoryOf } from './memory.js';
import { enterMock, payPeaks } from './peaks.js';
import { blocksOf, choosePlan } from './plan.js';
import { TYPES } from './practice.js';
import { KIND, chainOf, payChain, planExtra, planQuests, swapChoices } from './quests.js';
import { enterStage, isStarted, levelNow, payRoad, returnTo, skipLevel } from './road.js';
import { PHONICS } from './phonics.js';
import { talkKey } from './say-check.js';
import { isRoad, lessons, quality, questionsIn, roadShare, soundLessons, summarize, wordsIn } from './scope.js';
import { isCounted, oldTallies, recentParts, tally, weekScores } from './score.js';
import { canSpeak, speed } from './speech.js';
import * as store from './store.js';
import { buildDeck, gradeCard, isDue, isWrong, recordAnswer, rowKind, wordKey } from './study.js';
import { befriend, endChapter, endChat, endEvent, giftsOf, openChapters, pickUp, storyOf } from './town-life.js';
import { payJob } from './town-places.js';
import { decorOf, giveDecor, goRoom, isRoomOpen, openRoom, ownsDecor, putAway, putDecor, roomNamed, turnDecor, usePaint } from './town-room.js';
import { enterCave, goDown, leaveCave, slay, slayGuard, takeCaveChest, takeSideChest } from './dungeon.js';
import { DOUBLE, LEAVE, REPAIR } from './wares.js';

const { cards, answers, days, units } = store;

// Các lần ghi chạy lần lượt, để lần sau luôn tính trên số mới nhất.
let last = Promise.resolve();
function inTurn(work) {
  const job = last.then(work);
  last = job.catch(() => {});
  return job;
}

const allQuestions = () => [...units.values()].filter((unit) => !unit.phonics).flatMap((unit) => unit.questions);

/** Điểm kinh nghiệm hiện có, xem xpOf trong js/feats.js. */
export const xpNow = () => xpOf(answers.values(), days.values());
/** Số liệu để xét huy hiệu. */
export const feats = () => featsOf(allQuestions(), answers, cards, store.wallet);

/** Số liệu để xét các việc của lộ trình, xem statusOf trong js/road.js. */
export const roadFacts = () => ({ ...(isStarted(store.wallet) ? roadShare() : {}), cards, answers, days, wallet: store.wallet, lessons: lessons(), sounds: soundLessons(),
  arena: () => stagesOf(questionsIn('*'), quality, store.wallet.bosses).filter(({ enough, state }) => enough || state === 'done').length });
async function giveAwards() {
  const wallet = award(payRoad(store.wallet, roadFacts()), feats(), levelOf(xpNow()), dayKey());
  if (wallet !== store.wallet) await store.saveProgress({ wallet });
}
const xpInWeek = (rows, day) => weekOf(day).reduce((sum, key) => sum + (rows.get(key)?.xp ?? 0), 0);
/** Ghi một lượt học kèm điểm kinh nghiệm của ngày, chuỗi nhiệm vụ tuần, chương truyện vừa đủ điểm, quà của ngày lễ và mốc điểm thi thật, rồi trao huy hiệu và rương lên cấp nếu vừa đủ điều kiện. Trao chưa được thì lần ghi sau trao tiếp. */
async function saveStudy(change) {
  const gained = xpGain(change, answers, days);
  const rows = (change.days ?? (gained > 0 ? [today()] : [])).map((day) => ({ ...day, xp: (day.xp ?? 0) + gained }));
  const all = new Map([...days, ...rows.map((day) => [day.day, day])]);
  const paid = payChain(change.wallet ?? store.wallet, all, dayKey(), abilities());
  const wallet = payPeaks(payFests(openChapters(paid, dayKey(), xpInWeek(all, dayKey())), all, dayKey()), dayKey());
  await store.saveProgress({ ...change, ...(rows.length && { days: rows }), ...(wallet !== store.wallet && { wallet }) });
  await giveAwards().catch(() => {});
}
/** Đổi chỗ trên lộ trình rồi xét ngay, vì có khi việc của màn mới đã làm từ trước. */
const moveRoad = (change) => inTurn(async () => {
  const wallet = change(store.wallet);
  if (wallet !== store.wallet) await store.saveProgress({ wallet });
  await giveAwards();
  return levelNow(store.wallet);
});
export const startStage = (stage) => moveRoad((wallet) => enterStage(wallet, stage));
export const passOver = (id) => moveRoad((wallet) => skipLevel(wallet, id));
export const comeBack = (id) => moveRoad((wallet) => returnTo(wallet, id));
/** Trao những gì đã đủ điều kiện từ trước, gọi khi mở app. Trả về số huy hiệu vừa có. */
export const catchUpAwards = () => inTurn(async () => {
  const before = Object.keys(store.wallet.medals).length;
  await saveStudy({});
  return Object.keys(store.wallet.medals).length - before;
});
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
  const types = new Set(allQuestions().filter((q) => !q.format).map((q) => q.type)); // câu trong bài ngữ pháp không vào phần luyện part
  return { parts, plan: day.plan?.weak ? day.plan : choosePlan(partResults(), EXAM_PARTS.filter((part) => types.has(part))) };
}
let known = {}; // những việc máy này làm được, tính lại khi dữ liệu trên máy đổi
/** { audio, fight, errand, race, fresh, kinds }: các loại nhiệm vụ làm được với dữ liệu đang có, xem js/quests.js. */
function abilities() {
  const words = wordsIn('*').length;
  const key = [units.size, store.media.size, words, cards.size, canSpeak(), dayKey(), Object.keys(store.wallet.bosses).length].join();
  if (known.key === key) return known.can;
  const questions = questionsIn('*').filter((q) => q.type !== PHONICS);
  known = { key, can: {
    audio: canSpeak(), fresh: words - cards.size >= 3 * FRESH_QUEST_MAX, kinds: Object.keys(TYPES).filter((type) => canSpeak() || !TYPES[type].audio),
    errand: words >= TOWN.least || questions.length >= TOWN.least, race: questions.filter((q) => q.type === 'part5' && isReal(q)).length >= BLITZ.min,
    fight: stagesOf(questions, quality, store.wallet.bosses).some(({ state, enough }) => enough && (state === 'open' || state === 'done')),
  } };
  return known.can;
}
/** Chuỗi nhiệm vụ của tuần này, xem chainOf trong js/quests.js. */
export const chain = () => chainOf(store.wallet, dayKey(), abilities());
/** Điểm kinh nghiệm kiếm được trong tuần có ngày `day`. */
export const weekXp = (day = dayKey()) => xpInWeek(days, day);

/** Nhật ký hôm nay. Nhiệm vụ và kế hoạch được chốt khi ghi lượt học đầu tiên trong ngày. */
export function today(now = Date.now()) {
  const key = dayKey(now);
  const saved = days.get(key) ?? newDay(key);
  const day = { ...saved, ...studyParts(saved) };
  const open = !day.quests.length;
  if (!open && (day.extra || !isSunday(key))) return day;
  const s = summarize('*');
  const extra = day.extra ?? planExtra(key, s, store.wallet.goal, canSpeak());
  return { ...day, ...(open && { quests: planQuests(key, s, store.wallet.goal, abilities()) }), ...(extra && { extra }) };
}
/** Các phần của kế hoạch hôm nay, xem blocksOf trong js/plan.js. */
export const planBlocks = (day = today()) => blocksOf(day, wordsIn('*').length > 0);

/** Cộng thời gian vừa học. `kind`: 'words' hoặc một part. Trả về các phần của kế hoạch vừa đủ giờ. */
export const addTime = (kind, seconds) => inTurn(async () => {
  const day = today();
  const next = { ...day, time: { ...day.time, [kind]: (day.time?.[kind] ?? 0) + seconds } };
  await saveStudy({ days: [next] });
  const before = planBlocks(day);
  return planBlocks(next).filter((block, i) => block.done && !before[i].done);
});
export const streak = (now = Date.now()) => streakOf(days, dayKey(now));
/** Khu rừng hiện tại, xem forestOf trong js/game.js. */
export const forest = () => forestOf(days, cards.size, dayKey(), store.wallet.seeds);
/** Số từ mới còn lại trong mục tiêu hôm nay. */
export const newLeft = () => Math.max(0, store.wallet.goal - today().fresh);

/** Thẻ của một lượt. Lượt chung ở trang Học và lượt của lộ trình theo mục tiêu từ mới mỗi ngày; lượt trong một bộ sách thì không giới hạn. */
export function deckOf(scope, only) {
  const limited = (scope === '*' || isRoad(scope)) && (only === 'new' ? newLeft() || store.wallet.goal : newLeft());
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
  await saveStudy({ cards: [gradeCard(before, word.id, good ? 'good' : 'forgot', now)], days: [made.day], wallet: made.wallet });
  return { id: word.id, before, undo: made.undo };
});

/** Hoàn tác một thẻ vừa trả lời, cùng với phần công của nó. */
export const undoWord = ({ id, before, undo }) => inTurn(async () => {
  const back = unplay(store.wallet, days.get(undo.day), undo);
  await store.saveProgress({ ...(before ? { cards: [before] } : { forget: [id] }), days: [back.day], wallet: back.wallet });
});

/** Công của một câu quiz. Câu đã làm trong ngày thì không tính nữa. Có dùng gợi ý thì chỉ tính lượt học. `listened`: câu thuộc phần nghe. */
function answerMove(before, right, { hinted, listened }, counted) {
  const redo = counted && isWrong(before);
  const own = right && !hinted;
  const fixed = own && isWrong(before);
  return {
    add: { ...(counted && { moves: 1, quiz: own ? 1 : 0, hear: own && listened ? 1 : 0 }), ...(fixed && { fixed: 1 }), ...(redo && { redo: 1 }) },
    gold: counted && own ? MOVE_GOLD.quiz : 0,
  };
}
/**
 * Ghi một câu vào nhật ký ngày và ví: { day, wallet, row }, `row` là dòng kết quả của câu đó.
 * `how.rushed`: trả lời trong trò chơi tính giờ, nên không tính vào điểm ước tính. `how.fast`: câu nghe ở tốc độ nhanh, tính vào huy hiệu. `how.force`: xem recordAnswer.
 */
function answered(q, right, how, day, wallet, now) {
  const before = answers.get(q.id);
  const counted = !before || !isToday(before.last_at, now);
  const made = play(days, wallet, day, answerMove(before, right, how, counted));
  if (!how.hinted && !how.rushed && isCounted(q, before, now)) made.day.parts = tally(made.day.parts, q.type, right);
  if (how.fast && counted) made.wallet = { ...made.wallet, fast: right ? made.wallet.fast + 1 : 0 };
  return { ...made, row: recordAnswer(before, q.id, right, now, how.hinted, how.force) };
}
/** Trả lời một câu quiz. */
export const answerQuestion = (q, right, how = {}) => inTurn(async () => {
  const now = Date.now();
  const fast = how.listened && speed() >= FAST.speed;
  const { row, day, wallet } = answered(q, right, { ...how, fast }, today(now), store.wallet, now);
  await saveStudy({ answers: [row], days: [day], wallet });
});

/** Nộp cả bài trong một lần ghi. `results`: [{ q, right, listened, rushed }]. `settle`: ví sau khi ghi kết quả của bài. `add`: các số đếm nhiệm vụ của cả bài. */
const handIn = (results, settle, add = {}) => inTurn(async () => {
  const now = Date.now();
  let made = { day: today(now), wallet: store.wallet };
  const rows = [];
  for (const { q, right, ...how } of results) {
    made = answered(q, right, how, made.day, made.wallet, now);
    rows.push(made.row);
  }
  made = play(days, made.wallet, made.day, { add, gold: 0 });
  await saveStudy({ answers: rows, days: [made.day], wallet: settle(made.wallet) });
});
/** Nộp bài kiểm tra của tháng có ngày `examKey`. */
export const finishExam = (examKey, results) => handIn(results, (wallet) => gradeExam(wallet, examKey, results.filter((r) => r.right).length, results.length));
/**
 * Nộp bài thi thử. `summary`: { at, kind, right, total, parts, score, fresh, known }, được giữ trong ví để xem lại. `parts`: { part: [số câu, số câu đúng] },
 * `fresh`: số câu mới trong đề, `known`: [số câu thuộc bài đã học, số câu đúng].
 */
export const finishMock = (summary, results) => handIn(results, (wallet) => enterMock(wallet, summary, dayKey(summary.at)));

const withRecord = (wallet, game, score) => ({ ...wallet, records: { ...wallet.records, [game]: Math.max(wallet.records[game] ?? 0, score) } });
/** Xong một lượt Đấu nhanh Part 5. */
export const finishBlitz = (score, results) => handIn(results.map((r) => ({ ...r, rushed: true })), (wallet) => withRecord(wallet, 'blitz', score), { race: 1 });
/** Xong một lượt luyện tập. `game`: dạng bài, `score`: điểm của lượt, `run`: chuỗi đúng dài nhất. */
export const finishRound = (game, score, run) => inTurn(() => saveStudy({ wallet: withRecord(withRecord(store.wallet, game, score), 'run', run) }));
/** Xong một trận boss. `fight`: xem fightOf trong js/fight.js. Từng câu đã được ghi ngay khi trả lời. */
export const finishFight = (id, fight, how) => inTurn(async () => {
  const { day, wallet } = play(days, store.wallet, today(), { add: { fight: 1, combo: Math.floor(fight.best / COMBO) }, gold: 0 });
  await saveStudy({ days: [day], wallet: withRecord(endFight(wallet, id, fight, how), 'run', fight.best) });
});
/** Dùng một vật phẩm trong túi. Trả về false khi đã hết. */
export const spendItem = (id) => inTurn(async () => {
  const have = store.wallet.kit[id] ?? 0;
  if (have) await store.saveProgress({ wallet: { ...store.wallet, kit: { ...store.wallet.kit, [id]: have - 1 } } });
  return have > 0;
});

const dueNow = (card, now) => ({ ...card, ...memoryOf(card), due: now });
/** Xong một bài luyện tập hoặc trò chơi. `missed`: các từ làm sai, đã có thẻ thì đến hạn ngay, và vài ngày sau thành nhiệm vụ phụ ở TOEIC Town. `score`: điểm của trò chơi, để giữ kỷ lục. `learned`: bài hỏi về từ đã học, đúng thì tính vào nhiệm vụ. `listened`: bài nghe. `run`: số bài đang đúng liên tiếp, tính cả bài này. */
export const finishDrill = (type, right, missed, { gold = right ? MOVE_GOLD.drill : 0, score, learned = false, listened = false, run = 0 } = {}) => inTurn(async () => {
  const now = Date.now();
  const id = `practice:${type}`;
  const made = play(days, store.wallet, today(now), { add: { moves: 1, drill: 1, quiz: learned && right ? 1 : 0, hear: listened && right ? 1 : 0, combo: run && run % COMBO === 0 ? 1 : 0, [KIND + type]: 1 }, gold });
  await saveStudy({
    answers: [recordAnswer(answers.get(id), id, right, now), ...missed.map((w) => recordAnswer(answers.get(wordKey(w)), wordKey(w), false, now))],
    cards: missed.map((w) => cards.get(w.id)).filter((card) => card && !isDue(card, now)).map((card) => dueNow(card, now)),
    days: [made.day],
    wallet: score === undefined ? made.wallet : withRecord(made.wallet, type, score),
  });
});

/**
 * Ghi một lần nói thử, trả về số vàng vừa được. Mỗi từ mỗi ngày tính một lần, và mỗi ngày chỉ tính TALK.daily từ.
 * Không tính vào lượt học của chuỗi ngày, vì máy chỉ đoán chữ chứ không chấm chắc chắn.
 */
export const finishTalk = (text, right) => inTurn(async () => {
  const now = Date.now();
  const id = talkKey(text);
  const before = answers.get(id);
  const day = today(now);
  const counted = right && !(before?.last_correct && isToday(before.last_at, now));
  const made = play(days, store.wallet, day, { add: counted ? { talk: 1 } : {}, gold: counted && (day.talk ?? 0) < TALK.daily ? TALK.gold : 0 });
  // Đã đúng trong hôm nay rồi mà đọc lại chưa đúng thì vẫn giữ là đúng, để không nhận vàng hai lần.
  const row = recordAnswer(before, id, right || Boolean(before?.last_correct && isToday(before.last_at, now)), now);
  await saveStudy({ answers: [row], days: [made.day], wallet: made.wallet });
  return made.undo.gold;
});
/** Số từ và câu đã nói đúng: { all, today }. */
export const talkCount = () => ({ all: [...answers.values()].filter((a) => rowKind(a.id) === 'talk' && a.correct).length, today: today().talk ?? 0 });

/* ---------- TOEIC Town ---------- */

/** Thẻ của một từ sau khi được hỏi trong trò chơi, hoặc undefined khi không đổi. Từ mới thì bắt đầu học, từ đến hạn mà đúng thì tính là đã ôn, sai thì đến hạn ngay. */
function cardAfter(card, word, right, now) {
  if (!card) return gradeCard(undefined, word.id, right ? 'good' : 'forgot', now);
  if (isDue(card, now)) return right ? gradeCard(card, word.id, 'good', now) : undefined;
  return right ? undefined : dueNow(card, now);
}
/** Trả lời một câu hỏi về một từ. Mỗi từ chỉ tính công một lần trong ngày. */
export const answerWord = (word, right, { listened = false } = {}) => inTurn(async () => {
  const now = Date.now();
  const [card, row] = [cards.get(word.id), answers.get(wordKey(word))];
  const next = cardAfter(card, word, right, now);
  const counted = !row || !isToday(row.last_at, now);
  const kind = !card ? { fresh: 1 } : right && next ? { review: 1 } : {};
  const add = { ...kind, ...(counted && { moves: 1, drill: 1, quiz: card && right ? 1 : 0, hear: listened && right ? 1 : 0 }) };
  const made = play(days, store.wallet, today(now), { add, gold: counted && right ? MOVE_GOLD.drill : 0 });
  await saveStudy({ answers: [recordAnswer(row, wordKey(word), right, now)], cards: next ? [next] : [], days: [made.day], wallet: made.wallet });
});
/** Xong một nhiệm vụ. `id`: xem planTown trong js/town.js. Số lần qua nằm ở `correct`, nên nhiệm vụ đã xong thì làm lại chưa đạt vẫn là đã xong. */
export const finishErrand = (id, passed) => inTurn(async () => {
  const { attempts = 0, correct = 0 } = answers.get(id) ?? {};
  const { day, wallet } = play(days, store.wallet, today(), { add: { errand: passed ? 1 : 0 }, gold: 0 });
  await saveStudy({ days: [day], wallet, answers: [{ id, attempts: attempts + 1, correct: correct + (passed ? 1 : 0), last_correct: passed, last_at: Date.now() }] });
});
/** Nhận thẻ mở khu. Đã nhận thì giữ luôn, kể cả khi gỡ bớt sách. */
export const takePasses = (zones) => inTurn(() => store.saveProgress({ wallet: { ...store.wallet, passes: [...new Set([...store.wallet.passes, ...zones])] } }));

/** Truyện tuần đang ở đâu, xem storyOf trong js/town-life.js. */
export const story = () => storyOf(store.wallet, dayKey(), weekXp());
/** Đổi ví theo `change(ví)`, trả về những gì vừa được, xem giftsOf. */
const changeWallet = (change) => inTurn(async () => {
  const before = store.wallet;
  const wallet = change(before);
  if (wallet !== before) await store.saveProgress({ wallet });
  return giftsOf(before, wallet);
});
/** Một câu đáp trong hội thoại. Tính như một bài luyện tập. */
export const answerTalk = (right) => finishDrill('talk', right, []);
export const finishChapter = (index, good) => changeWallet((wallet) => endChapter(wallet, dayKey(), index, good));
export const finishChat = (id, good) => changeWallet((wallet) => endChat(wallet, id, dayKey(), good));
export const finishEvent = () => changeWallet((wallet) => endEvent(wallet, dayKey()));
export const takeThing = () => changeWallet((wallet) => pickUp(wallet, dayKey()));
/** Lần đầu xong một việc ở một nơi vào được, xem payJob trong js/town-places.js. */
export const payTownJob = (job) => changeWallet((wallet) => payJob(wallet, job));
export const makeFriend = (id, points) => changeWallet((wallet) => befriend(wallet, id, points));

/** Mua một món cho phòng riêng rồi đặt luôn nếu còn chỗ. Trả về false khi không đủ tiền hoặc đã có. */
export const buyDecor = (id) => inTurn(async () => {
  const thing = decorOf(id);
  const next = !ownsDecor(store.wallet, id) && buy(store.wallet, { ...thing, price: priceToday(thing, dayKey()) });
  if (next) await store.saveProgress({ wallet: giveDecor(next, id) });
  return Boolean(next);
});
/** Mua một món ở tiệm phụ kiện hoặc một kỹ năng rồi dùng luôn. Vừa đủ bộ thì có rương. Trả về false khi không đủ tiền, đã có, hoặc món đó không bán. */
export const buyGear = (id) => inTurn(async () => {
  const thing = gearOf(id);
  const next = thing.price && !ownsGear(store.wallet, thing) && buy(store.wallet, { ...thing, price: priceToday(thing, dayKey()) });
  if (next) await store.saveProgress({ wallet: payFull(dress(giveGear(next, thing), thing.slot, id)).wallet });
  return Boolean(next);
});
/** Mở thêm một phòng trong nhà. Trả về false khi không đủ tiền hoặc đã mở. */
export const buyRoom = (id) => inTurn(async () => {
  const next = !isRoomOpen(store.wallet, id) && buy(store.wallet, roomNamed(id));
  if (next) await store.saveProgress({ wallet: openRoom(next, id) });
  return Boolean(next);
});
export const enterRoomAt = (id) => changeWallet((wallet) => goRoom(wallet, id));
export const placeDecor = (id, x, y, r) => changeWallet((wallet) => putDecor(wallet, id, x, y, r));
export const rotateDecor = (id) => changeWallet((wallet) => turnDecor(wallet, id));
export const storeDecor = (id) => changeWallet((wallet) => putAway(wallet, id));
export const paintRoom = (id) => changeWallet((wallet) => usePaint(wallet, id));

/* ---------- TOEIC Dungeon, xem js/dungeon.js ---------- */

export const startCave = () => changeWallet((wallet) => enterCave(wallet, 1 + Math.floor(Math.random() * 1e9), dayKey()));
export const quitCave = () => changeWallet(leaveCave);
/** Hạ con quái chặn đường thứ `index` của tầng, hoặc con canh rương phụ thứ `index` nếu `side`. Trả về số vàng vừa được. */
export const beatFoe = (index, side = false) => inTurn(async () => {
  const before = store.wallet.gold;
  const wallet = (side ? slayGuard : slay)(store.wallet, index, today());
  if (wallet !== store.wallet) await store.saveProgress({ wallet });
  return wallet.gold - before;
});
export const winCaveChest = () => changeWallet(takeCaveChest);
export const winSideChest = (index) => changeWallet((wallet) => takeSideChest(wallet, index));
export const nextFloor = () => changeWallet(goDown);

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
  const quests = day?.quests.map((q) => (q.key === 'fresh' && !q.paid ? { ...q, target: Math.min(goal, FRESH_QUEST_MAX, day.fresh + summarize('*').fresh) } : q));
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
/** Các giống đang chọn cho cây kế tiếp. Trống là chưa chọn lần nào. */
export const planting = () => store.wallet.seeds.findLast((choice) => choice.from <= forest().trees.length + 1)?.kinds ?? [];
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

export const questChoices = () => swapChoices(today(), summarize('*'), store.wallet.goal, abilities());
/** Đổi nhiệm vụ `from` sang loại `to`. Mỗi ngày một lần miễn phí, sau đó mỗi lần dùng một vé. */
export const swapQuest = (from, to) => inTurn(async () => {
  const day = today();
  const next = questChoices().find((q) => q.key === to);
  if (!next || (day.swapped && store.wallet.swaps < 1) || !day.quests.some((q) => q.key === from && !q.paid)) return false;
  await store.saveProgress({
    days: [{ ...day, swapped: true, quests: day.quests.map((q) => (q.key === from ? next : q)) }],
    ...(day.swapped && { wallet: { ...store.wallet, swaps: store.wallet.swaps - 1 } }),
  });
  return true;
});
export const setWishes = (change) => inTurn(() => store.saveProgress({ wallet: { ...store.wallet, wishes: change(store.wallet.wishes) } }));

/** Quay thưởng `n` lần theo tỉ lệ của hôm nay. Trả về { got, full } như pull trong js/gacha.js, hoặc null khi không đủ vé. */
export const spin = (n) => inTurn(async () => {
  const made = pull(store.wallet, n, Math.random, oddsOn(dayKey()));
  if (made) await store.saveProgress({ wallet: made.wallet });
  return made;
});
/** Nhận quà của một giftcode. Trả về { got, full } như redeem trong js/giftcode.js, hoặc null khi đã nhận rồi. */
export const takeGift = (gift) => inTurn(async () => {
  const made = redeem(store.wallet, gift, dayKey());
  if (made) await store.saveProgress({ wallet: made.wallet });
  return made;
});
/** Đổi một mục của nhân vật, xem dress trong js/gear.js. */
export const setAvatar = (key, value) => changeWallet((wallet) => dress(wallet, key, value));
/** Mặc cả bộ của mốc 990 lên người. */
export const wearPerfect = () => changeWallet((wallet) => Object.entries(wearsOf(perfectOf(wallet))).reduce((next, [slot, id]) => dress(next, slot, id), wallet));
/** Đổi hiệu ứng của một bộ đã đủ: { set, glow, steps, trail, move }, xem fxOf trong js/gear.js. */
export const setFx = (change) => changeWallet((wallet) => ({ ...wallet, fx: { ...wallet.fx, ...change } }));

/** Mở một rương. Trả về { gold, gems, tickets, set } vừa được, hoặc null khi không còn rương đó. `set`: có kèm cả bộ của mốc 990. Rương 990 của bản trước ghi là `legend`, nay cũng được cả bộ. */
export const openBox = (id) => inTurn(async () => {
  const box = store.wallet.chests.find((one) => one.id === id);
  const made = openChest(store.wallet, id);
  if (!made) return null;
  const set = Boolean(box.set || box.legend);
  await store.saveProgress({ wallet: set ? givePerfect(made.wallet) : made.wallet });
  return { ...made.got, set };
});

/** Số dư lúc bắt đầu một lượt học, để cuối lượt biết đã được gì. */
export const mark = () => ({ gold: store.wallet.gold, gems: store.wallet.gems, chests: store.wallet.chests, day: today(), trees: forest().trees, xp: xpNow(), medals: store.wallet.medals, steps: chain().paid, gear: store.wallet.gear });
export function earnedSince(start) {
  const now = today();
  const { trees } = forest();
  const blocks = start.day.day === now.day ? planBlocks(start.day) : [];
  const xp = xpNow();
  const paidBefore = start.day.day === now.day ? start.day.quests.filter((q) => q.paid).map((q) => q.key) : [];
  return {
    gold: Math.max(0, store.wallet.gold - start.gold),
    gems: Math.max(0, store.wallet.gems - start.gems),
    xp: Math.max(0, xp - start.xp),
    level: levelOf(xp) > levelOf(start.xp) ? levelOf(xp) : 0,
    medals: Object.keys(store.wallet.medals).filter((id) => !start.medals[id]),
    chests: store.wallet.chests.filter((box) => !start.chests.some((old) => old.id === box.id)),
    quests: now.quests.filter((q) => q.paid && !paidBefore.includes(q.key)),
    steps: Math.max(0, chain().paid - start.steps),
    gifts: FESTIVE.filter(({ id }) => store.wallet.gear.includes(id) && !start.gear.includes(id)),
    streak: now.done && !(start.day.day === now.day && start.day.done) ? streak() : 0,
    planted: trees.slice(start.trees.length),
    grown: trees.filter((tree, i) => i < start.trees.length && tree.level > start.trees[i].level),
    timed: planBlocks(now).filter((block, i) => block.minutes > (blocks[i]?.minutes ?? 0)),
  };
}

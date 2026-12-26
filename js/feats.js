// Điểm kinh nghiệm, cấp độ, huy hiệu và các màn boss. Không đụng tới DOM hay bộ nhớ.
import { shortPart } from './books.js';
import { BOSS, CLEAN_MIN, FAST, HITS, LEVEL_CHEST, LEVEL_MARKS, TARGET, XP, XP_STEP } from './config.js';
import { EXAM_PARTS, isReal } from './exam.js';
import { chest } from './game.js';
import { isMastered, leftOf, rowKind } from './study.js';

/* ---------- Điểm kinh nghiệm và cấp độ ---------- */

/** Điểm của một dòng trong kho answers. Nhiệm vụ ở TOEIC Town chỉ được thưởng ở lần đầu xong. */
function pointsOf({ id, correct }) {
  const kind = rowKind(id);
  return kind === 'quest' ? Math.min(1, correct) * XP.errand : correct * (kind ? XP.drill : XP.right);
}

/** Điểm kinh nghiệm tính thẳng từ kết quả và nhật ký đã có, nên những gì học trước khi có mục này cũng được tính. */
export function xpOf(answers, days) {
  let points = 0;
  let seconds = 0;
  for (const answer of answers) points += pointsOf(answer);
  for (const { time = {} } of days) seconds += Object.values(time).reduce((a, b) => a + b, 0);
  return points + Math.floor(seconds / 60) * XP.minute;
}
/** Số điểm để lên tới một cấp. Cấp càng cao càng cần nhiều. */
export const xpFor = (level) => (level - 1) ** 2 * XP_STEP;
export const levelOf = (xp) => 1 + Math.floor(Math.sqrt(xp / XP_STEP));
/** Mốc kế tiếp: [cấp, mốc điểm TOEIC], hoặc undefined khi đã qua hết. */
export const nextMark = (level) => LEVEL_MARKS.find(([n]) => n > level);

/* ---------- Huy hiệu ---------- */

/** Số liệu để xét huy hiệu. `questions`: mọi câu hỏi trên máy; `answers`, `cards`: Map theo id. */
export function featsOf(questions, answers, cards, wallet) {
  const parts = Object.fromEntries(EXAM_PARTS.map((part) => [part, { done: 0, wrong: 0 }]));
  for (const q of questions) {
    const answer = answers.get(q.id);
    if (!answer || !parts[q.type]) continue;
    parts[q.type].done++;
    if (leftOf(answer)) parts[q.type].wrong++;
  }
  const wins = Object.values(wallet.bosses).filter((b) => b.wins);
  return {
    parts, known: [...cards.values()].filter(isMastered).length, killed: killedIn(answers.values()), streak: wallet.best, fast: wallet.fast,
    bosses: wins.length, perfect: wins.filter((b) => b.lost === 0).length, blitz: wallet.records.blitz ?? 0,
    mock: Math.max(0, ...wallet.mocks.map((mock) => mock.score?.total ?? 0)),
  };
}
/** Số câu từng làm sai mà nay đã diệt. */
export const killedIn = (answers) => [...answers].filter((a) => !rowKind(a.id) && a.correct < a.attempts && !leftOf(a)).length;

const speedName = String(FAST.speed).replace('.', ',');
const reach = (key, n) => (feats) => [Math.min(n, feats[key]), n];
/** `mark`: hình hoặc chữ trên huy hiệu, `tone`: màu trong css/style.css, `at(feats)`: [đang có, cần có]. */
export const MEDALS = [
  ...EXAM_PARTS.map((part) => ({
    id: `clean-${part}`, tone: 'leaf', mark: part.at(-1), title: `Sạch lỗi ${shortPart(part)}`, detail: `Làm ít nhất ${CLEAN_MIN} câu và không còn câu nào trong sổ lỗi sai`,
    at: ({ parts: { [part]: { done, wrong } } }) => [done - wrong, Math.max(CLEAN_MIN, done)],
  })),
  ...[100, 500, 1000].map((n) => ({ id: `words-${n}`, tone: 'sky', mark: 'book', title: `${n.toLocaleString('vi-VN')} từ thuộc`, detail: 'Từ nhớ được từ 21 ngày trở lên', at: reach('known', n) })),
  ...[7, 30, 100].map((n) => ({ id: `streak-${n}`, tone: 'sun', mark: 'keep', title: `${n} ngày liên tục`, detail: 'Chuỗi ngày học dài nhất', at: reach('streak', n) })),
  { id: 'fast', tone: 'plum', mark: 'listen', title: `Nghe ${speedName}× không sai`, detail: `Đúng ${FAST.run} câu nghe liên tiếp ở tốc độ từ ${speedName}×`, at: reach('fast', FAST.run) },
  ...[10, 100].map((n) => ({ id: `hunt-${n}`, tone: 'rose', mark: 'bug', title: `Diệt ${n} lỗi sai`, detail: `Mỗi câu từng sai phải đúng ${HITS} lần liên tiếp`, at: reach('killed', n) })),
  { id: 'boss-1', tone: 'rose', mark: 'sword', title: 'Hạ boss đầu tiên', detail: 'Qua một màn bất kỳ', at: reach('bosses', 1) },
  { id: 'boss-perfect', tone: 'rose', mark: 'heart', title: 'Không mất tim nào', detail: `Hạ một boss mà không sai câu nào`, at: reach('perfect', 1) },
  { id: 'boss-7', tone: 'sun', mark: 'crown', title: 'Qua cả 7 màn', detail: 'Hạ đủ bảy boss', at: reach('bosses', EXAM_PARTS.length) },
  { id: 'blitz-10', tone: 'plum', mark: 'sprint', title: '10 câu trong 60 giây', detail: 'Một lượt Đấu nhanh Part 5', at: reach('blitz', 10) },
  { id: 'mock', tone: 'sun', mark: 'cup', title: `Thi thử đạt ${TARGET}`, detail: 'Điểm ước tính của một lần thi cả đề', at: reach('mock', TARGET) },
];

/** Ví sau khi trao huy hiệu vừa đủ điều kiện và rương của các mốc cấp vừa qua. Không có gì mới thì trả về chính ví cũ. */
export function award(wallet, feats, level, day) {
  const won = MEDALS.filter((medal) => { const [have, need] = medal.at(feats); return !wallet.medals[medal.id] && have >= need; });
  const marks = LEVEL_MARKS.filter(([n]) => n > wallet.marked && n <= level);
  if (!won.length && !marks.length) return wallet;
  return {
    ...wallet,
    medals: { ...wallet.medals, ...Object.fromEntries(won.map((medal) => [medal.id, day])) },
    marked: Math.max(wallet.marked, ...marks.map(([n]) => n)),
    chests: [...wallet.chests, ...marks.map(([n, points]) => chest('level', n, `Lên cấp ${n}, mốc ${points}`, { gems: LEVEL_CHEST }))],
  };
}

/* ---------- Các màn boss ---------- */

/** Mỗi part một màn, theo thứ tự: [{ part, number, state }]. `state`: 'done', 'open', 'locked', hoặc 'lack' khi máy chưa đủ câu. Màn thiếu câu thì không chặn các màn sau. */
export function stagesOf(questions, quality, bosses) {
  let open = true;
  return EXAM_PARTS.map((part, i) => {
    const enough = questions.filter((q) => q.type === part && isReal(q) && quality(q) > 0).length >= BOSS.size;
    const state = bosses[part]?.wins ? 'done' : !enough ? 'lack' : open ? 'open' : 'locked';
    if (state === 'open' || state === 'locked') open = false;
    return { part, number: i + 1, state, enough };
  });
}
export const HEARTS = BOSS.size - BOSS.need + 1;
/** Trận đấu sau các câu đã trả lời: { life: máu còn lại của boss, hearts: tim còn lại, won, lost }. Hạ boss trước khi hết tim cũng chính là đúng `need` trên `size` câu. */
export function fightOf(results) {
  const right = results.filter(Boolean).length;
  const [life, hearts] = [BOSS.need - right, HEARTS - (results.length - right)];
  return { life, hearts, won: life <= 0, lost: hearts <= 0 };
}
/** Ghi kết quả một trận. Mỗi boss chỉ trao rương một lần, ở lần hạ đầu tiên. */
export function endFight(wallet, part, { won, hearts }) {
  const { wins = 0, tries = 0, lost } = wallet.bosses[part] ?? {};
  const row = { wins: wins + (won ? 1 : 0), tries: tries + 1, ...(won ? { lost: Math.min(lost ?? HEARTS, HEARTS - hearts) } : lost !== undefined && { lost }) };
  return {
    ...wallet, bosses: { ...wallet.bosses, [part]: row },
    chests: won && !wins ? [...wallet.chests, chest('boss', part, `Hạ boss ${shortPart(part)}`, { gold: BOSS.gold, gems: BOSS.gems })] : wallet.chests,
  };
}

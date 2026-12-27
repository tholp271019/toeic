// Điểm kinh nghiệm, cấp độ và huy hiệu. Không đụng tới DOM hay bộ nhớ.
import { shortPart } from './books.js';
import { CLEAN_MIN, FAST, HITS, LEVEL_CHEST, LEVEL_MARKS, PEAKS, TARGET, XP, XP_STEP } from './config.js';
import { EXAM_PARTS } from './exam.js';
import { chest } from './game.js';
import { bestScore } from './peaks.js';
import { isMastered, leftOf, rowKind } from './study.js';

/* ---------- Điểm kinh nghiệm và cấp độ ---------- */

/** Điểm của một dòng trong kho answers. Nhiệm vụ ở TOEIC Town chỉ được thưởng ở lần đầu xong, từ nói thử chỉ ở lần đầu đọc đúng. */
function pointsOf({ id, correct }) {
  const kind = rowKind(id);
  if (kind === 'talk') return Math.min(1, correct) * XP.drill;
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
const minutesIn = (days) => Math.floor(days.reduce((sum, { time = {} }) => sum + Object.values(time).reduce((a, b) => a + b, 0), 0) / 60);
/** Điểm kinh nghiệm của một lần ghi. `change`: { answers, days } sắp ghi, `answers` và `days`: Map đang có. */
export function xpGain(change, answers, days) {
  const points = (change.answers ?? []).reduce((sum, row) => sum + pointsOf(row) - (answers.has(row.id) ? pointsOf(answers.get(row.id)) : 0), 0);
  const studied = change.days?.length ? minutesIn([...new Map([...days, ...change.days.map((day) => [day.day, day])]).values()]) - minutesIn([...days.values()]) : 0;
  return points + studied * XP.minute;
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
    if (!answer || q.format || !parts[q.type]) continue; // câu của bài ngữ pháp có boss và phần tiến độ riêng
    parts[q.type].done++;
    if (leftOf(answer)) parts[q.type].wrong++;
  }
  const rows = EXAM_PARTS.map((part) => wallet.bosses[part] ?? {});
  const wins = rows.filter((b) => b.wins);
  return {
    parts, known: [...cards.values()].filter(isMastered).length, killed: killedIn(answers.values()), streak: wallet.best, fast: wallet.fast,
    bosses: wins.length, perfect: wins.filter((b) => b.lost === 0).length, hard: rows.filter((b) => b.hard).length, weekly: wallet.bosses.week?.wins ?? 0, run: wallet.records.run ?? 0, blitz: wallet.records.blitz ?? 0,
    top: Math.max(bestScore(wallet), ...Object.keys(wallet.peaks).map(Number)),
    mock: Math.max(0, ...wallet.mocks.map((mock) => mock.score?.total ?? 0)),
  };
}
/** Số câu từng làm sai mà nay đã diệt. */
export const killedIn = (answers) => [...answers].filter((a) => !rowKind(a.id) && a.correct < a.attempts && !leftOf(a)).length;

const speedName = String(FAST.speed).replace('.', ',');
const reach = (key, n) => (feats) => [Math.min(n, feats[key]), n];
/** `mark`: hình hoặc chữ trên huy hiệu, `tone`: màu trong css/style.css, `at(feats)`: [đang có, cần có]. */
export const MEDALS = [
  { id: 'perfect', tone: 'crown', mark: '990', title: 'Điểm tuyệt đối', detail: 'Công nhận bạn đã thi cả đề đạt 990 điểm, đúng cả 200 câu', at: reach('top', PEAKS.at(-1)[0]) },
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
  { id: 'hard-1', tone: 'plum', mark: 'crown', title: 'Thắng chế độ khó', detail: 'Hạ một boss ở chế độ khó', at: reach('hard', 1) },
  { id: 'hard-7', tone: 'sun', mark: 'rocket', title: 'Bảy boss khó', detail: 'Hạ cả bảy boss ở chế độ khó', at: reach('hard', EXAM_PARTS.length) },
  { id: 'weekly-4', tone: 'rose', mark: 'bug', title: 'Bốn boss tuần', detail: 'Mỗi tuần có một boss dựng từ câu bạn từng sai', at: reach('weekly', 4) },
  { id: 'run-10', tone: 'leaf', mark: 'combo', title: 'Mười đòn liên tiếp', detail: 'Đúng 10 câu liền trong một trận boss hoặc một lượt luyện tập', at: reach('run', 10) },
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
    chests: [...wallet.chests, ...marks.map(([n, points]) => chest('level', n, `Lên cấp ${n}, mốc ${points}`, LEVEL_CHEST))],
  };
}

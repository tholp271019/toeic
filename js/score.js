// Ước tính điểm TOEIC từ tỉ lệ đúng, theo tuần và theo part. Không đụng tới DOM hay bộ nhớ.
import { FRESH_DAYS, PART_DAYS, PART_MIN, SCORE_MIN, TOEIC } from './config.js';
import { EXAM_PARTS, LISTENING, isReal } from './exam.js';
import { addDays, dayKey, daysTo, weekOf } from './game.js';

const READING = EXAM_PARTS.filter((part) => !LISTENING.includes(part));

// [số câu đúng trên 100, điểm của phần đó]. ETS không công bố bảng quy đổi, và mỗi đề một khác. Các mốc này lấy theo
// bảng ước tính của https://lumetest.com/blog/toeic/toeic-score-chart-conversion, dùng chung cho nghe và đọc.
const SCALE = [[0, 5], [20, 65], [30, 110], [40, 155], [50, 205], [60, 255], [70, 310], [75, 340], [80, 370], [85, 400], [90, 430], [95, 465], [100, 495]];
const TEST_ERROR = 25; // sai số đo của chính bài thi, mỗi phần
const round5 = (x) => Math.round(x / 5) * 5;

function line(points, x, from, to) {
  const i = Math.max(1, points.findIndex((p) => p[from] >= x));
  const [a, b] = [points[i - 1], points[i]];
  return a[to] + ((x - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
}
/** Điểm của một phần khi đúng `correct` câu trên 100. */
export const scaled = (correct) => line(SCALE, Math.min(100, Math.max(0, correct)), 0, 1);
/** Mỗi phần cần đúng bao nhiêu câu trên 100 để cả bài được `total` điểm, khi hai phần bằng nhau. */
export const neededFor = (total) => Math.ceil(line(SCALE, Math.min(495, Math.max(5, total / 2)), 1, 0));

/** `rate`: tỉ lệ đúng, `n`: số câu đã làm. Càng ít câu thì khoảng sai số càng rộng. */
function sectionScore(rate, n) {
  const slip = 100 * Math.sqrt(Math.max(rate * (1 - rate), 0.05) / n);
  const spread = (scaled(100 * rate + slip) - scaled(100 * rate - slip)) / 2;
  return { points: round5(scaled(100 * rate)), error: Math.hypot(TEST_ERROR, spread) };
}
function join(listening, reading) {
  const total = listening.points + reading.points;
  const error = Math.hypot(listening.error, reading.error);
  return { listening: listening.points, reading: reading.points, total, low: Math.max(10, round5(total - error)), high: Math.min(990, round5(total + error)) };
}
/** Điểm của cả một đề 200 câu. */
export const scoreOf = (heard, read) => join(sectionScore(heard / 100, 100), sectionScore(read / 100, 100));

const counted = (parts, names) => names.reduce((n, part) => n + (parts[part]?.[0] ?? 0), 0);
const right = (parts, names) => names.reduce((n, part) => n + (parts[part]?.[1] ?? 0), 0);

// Mỗi part góp theo số câu của nó trong đề thật. Part làm ít câu thì kéo về mức chung của phần, để một hai câu không làm lệch điểm.
function practiced(parts, names) {
  const n = counted(parts, names);
  const all = right(parts, names) / n;
  const rate = names.reduce((sum, part) => { const [done, good] = parts[part] ?? [0, 0]; return sum + (TOEIC[part] * (good + 5 * all)) / (done + 5); }, 0) / 100;
  return sectionScore(rate, n);
}
/** `parts`: { part: [số câu, số câu đúng] }. Trả về điểm, hoặc null khi còn thiếu câu, xem missingFor. */
export function estimate(parts) {
  if (Object.values(missingFor(parts)).some(Boolean)) return null;
  return join(practiced(parts, LISTENING), practiced(parts, READING));
}
/** Còn thiếu bao nhiêu câu nghe và đọc thì ước tính được điểm. */
export const missingFor = (parts) => ({ listening: Math.max(0, SCORE_MIN - counted(parts, LISTENING)), reading: Math.max(0, SCORE_MIN - counted(parts, READING)) });

/* ---------- Số liệu theo ngày ---------- */

/** Cộng một câu vào số liệu của ngày. */
export const tally = (parts, part, isRight) => ({ ...parts, [part]: [(parts[part]?.[0] ?? 0) + 1, (parts[part]?.[1] ?? 0) + (isRight ? 1 : 0)] });
/** Câu này có tính vào điểm ước tính không: đủ đáp án như đề thật, và chưa làm hoặc đã lâu không gặp. */
export const isCounted = (q, before, now) => isReal(q) && (!before || daysTo(dayKey(before.last_at), dayKey(now)) >= FRESH_DAYS);

/** Số câu trong `list` còn mới, tức là chưa làm hoặc đã lâu không gặp. */
export const freshIn = (list, answers, now = Date.now()) => list.filter((q) => isCounted(q, answers.get(q.id), now)).length;

/** Số liệu theo ngày của các câu làm trước khi app ghi theo part: chỉ lấy câu mới làm một lần. */
export function oldTallies(questions, answers) {
  const found = new Map();
  for (const q of questions) {
    const answer = answers.get(q.id);
    if (!answer || answer.attempts !== 1 || !isReal(q)) continue;
    const key = dayKey(answer.last_at);
    found.set(key, tally(found.get(key) ?? {}, q.type, answer.last_correct));
  }
  return found;
}

function sum(list) {
  const out = {};
  for (const parts of list) for (const [part, [n, good]] of Object.entries(parts ?? {})) out[part] = [(out[part]?.[0] ?? 0) + n, (out[part]?.[1] ?? 0) + good];
  return out;
}
/** `partsOf(ngày)`: số liệu của một ngày. Trả về `count` tuần gần nhất, tuần này đứng cuối: [{ start, parts, score }]. */
export const weekScores = (partsOf, today, count) => Array.from({ length: count }, (_, i) => {
  const days = weekOf(addDays(today, -7 * (count - 1 - i)));
  const parts = sum(days.map(partsOf));
  return { start: days[0], parts, score: estimate(parts) };
});
/** Kết quả từng part trong PART_DAYS ngày gần đây. */
export const recentParts = (partsOf, today) => sum(Array.from({ length: PART_DAYS }, (_, i) => partsOf(addDays(today, -i))));

const TRY_FIRST = ['part5', 'part2', 'part3', 'part7', 'part4', 'part6', 'part1']; // chưa có số liệu thì thử theo thứ tự này
/** Part yếu nhất trong `among`. Part làm còn ít thì coi như đúng một nửa, để sớm được thử tới. */
export function weakest(parts, among) {
  const rate = (part) => { const [n, good] = parts[part] ?? [0, 0]; return (good + 3) / (n + 6); };
  return TRY_FIRST.filter((part) => among.includes(part)).sort((a, b) => rate(a) - rate(b))[0];
}
export const isKnown = (parts, part) => (parts[part]?.[0] ?? 0) >= PART_MIN;

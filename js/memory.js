// Đường cong quên: ước tính khả năng còn nhớ một từ theo thời gian. Không đụng tới DOM hay bộ nhớ máy.
// Công thức và tham số mặc định của FSRS-6: https://github.com/open-spaced-repetition/py-fsrs
// `stability`: số ngày để khả năng nhớ giảm từ 100% xuống 90%. `difficulty`: độ khó của từ, từ 1 đến 10.
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
  1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const DECAY = -W[20];
const FACTOR = 0.9 ** (1 / DECAY) - 1;
const AGAIN = 1;
const GOOD = 3;
const EASY = 4;

const DAY = 86_400_000;
const limit = (x, low, high) => Math.min(high, Math.max(low, x));

/** Đầu ngày của `now`, cộng thêm `days` ngày, theo giờ của máy. */
export function startOfDay(now, days = 0) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}
export const daysBetween = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / DAY);

/** Khả năng còn nhớ (0 đến 1) sau `days` ngày không gặp lại. */
export const recallAfter = (stability, days) => (1 + (FACTOR * Math.max(0, days)) / stability) ** DECAY;
/** Số ngày cho đến khi khả năng nhớ giảm còn `keep`. */
export const daysUntil = (stability, keep) => (stability / FACTOR) * (keep ** (1 / DECAY) - 1);

const firstDifficulty = (grade) => W[4] - Math.exp(W[5] * (grade - 1)) + 1;
function nextDifficulty(difficulty, grade) {
  const moved = difficulty + ((10 - difficulty) * -W[6] * (grade - 3)) / 9;
  return limit(W[7] * firstDifficulty(EASY) + (1 - W[7]) * moved, 1, 10);
}

/** Trí nhớ sau lần gặp đầu tiên. */
export function firstMemory(good) {
  const grade = good ? GOOD : AGAIN;
  return { stability: W[grade - 1], difficulty: limit(firstDifficulty(grade), 1, 10) };
}

/** Trí nhớ sau khi gặp lại, `days` là số ngày kể từ lần trước. Nhớ được lúc sắp quên thì bền lên nhiều nhất. */
export function nextMemory({ stability: s, difficulty: d }, good, days) {
  const difficulty = nextDifficulty(d, good ? GOOD : AGAIN);
  const recall = recallAfter(s, days);
  if (!good) {
    const left = W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp((1 - recall) * W[14]);
    return { stability: Math.max(0.001, Math.min(left, s / Math.exp(W[17] * W[18]))), difficulty };
  }
  if (days < 1) return { stability: s * Math.max(1, Math.exp(W[17] * W[18]) * s ** -W[19]), difficulty };
  return { stability: s * (1 + Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp((1 - recall) * W[10]) - 1)), difficulty };
}

// Thẻ từ bản cũ của app chỉ có số hộp, mỗi hộp ứng với một khoảng chờ cố định.
const OLD_BOX_DAYS = [0, 0, 2, 4, 8, 16];
const OLD_FORGOT = 10 * 60_000;

/** Trí nhớ đang lưu trong thẻ: { stability, difficulty, last_at }. Thẻ cũ thì suy ra từ số hộp. */
export function memoryOf(card) {
  if (card.stability) return card;
  const wait = OLD_BOX_DAYS[card.box];
  return {
    ...firstMemory(card.box > 1),
    ...(wait && { stability: wait }),
    last_at: wait ? card.due - wait * DAY : card.due - OLD_FORGOT,
  };
}

/** Khả năng còn nhớ thẻ này lúc `now`. */
export function recallOf(card, now = Date.now()) {
  const { stability, last_at } = memoryOf(card);
  return recallAfter(stability, (now - last_at) / DAY);
}

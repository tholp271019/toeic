// Quy tắc học: lịch ôn của thẻ và cách chọn thẻ, câu hỏi cho một lượt. Không đụng tới DOM hay bộ nhớ.
import {
  CARDS_PER_SESSION, FORGOT_MINUTES, HITS, KEEP_RECALL, LEVEL_DAYS, MASTERED_BOX, MAX_WAIT_DAYS, QUESTIONS_PER_SESSION,
} from './config.js';
import { daysBetween, daysUntil, firstMemory, memoryOf, nextMemory, recallOf, startOfDay } from './memory.js';

/** Mức nhớ từ 2 đến 5 theo độ bền của trí nhớ. Mức 1 dành cho từ vừa quên. */
const levelOf = (stability) => 2 + LEVEL_DAYS.filter((days) => stability >= days).length;

/**
 * Trạng thái mới của thẻ sau khi trả lời. `card` là undefined với từ chưa học.
 * Hẹn ôn theo ngày: thẻ học tối nay đến hạn từ sáng ngày ôn.
 */
export function gradeCard(card, id, rating, now = Date.now()) {
  const good = rating !== 'forgot';
  // Gặp lại ngay trong ngày mà vẫn nhớ thì chưa nói lên điều gì mới, giữ nguyên lịch.
  const days = card && daysBetween(memoryOf(card).last_at, now);
  if (good && card && days < 1 && card.box > 1 && card.due > now) return { ...card };

  const { stability, difficulty } = card ? nextMemory(memoryOf(card), good, days) : firstMemory(good);
  const wait = Math.min(MAX_WAIT_DAYS, Math.max(1, Math.round(daysUntil(stability, KEEP_RECALL))));
  return {
    id,
    box: good ? levelOf(stability) : 1,
    due: good ? startOfDay(now, wait) : now + FORGOT_MINUTES * 60_000,
    stability,
    difficulty,
    last_at: now,
  };
}

export const isDue = (card, now = Date.now()) => Boolean(card) && card.due <= now;
export const isMastered = (card) => Boolean(card) && card.box >= MASTERED_BOX;

/** Các từ đến hạn, từ dễ quên nhất đứng đầu. */
export function dueWords(words, cards, now = Date.now()) {
  return words.filter((w) => isDue(cards.get(w.id), now))
    .map((w) => [w, recallOf(cards.get(w.id), now)]).sort((a, b) => a[1] - b[1]).map(([w]) => w);
}

/** Số thẻ đến hạn trong từng ngày của `days` ngày tới. Thẻ quá hạn tính vào hôm nay. */
export function forecast(list, days, now = Date.now()) {
  const counts = Array(days).fill(0);
  for (const card of list) {
    const day = Math.max(0, daysBetween(now, card.due));
    if (day < days) counts[day]++;
  }
  return counts;
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Thẻ cho một lượt: từ đến hạn trước, sau đó tới từ mới.
 * `only`: 'due' chỉ lấy từ đến hạn, 'new' chỉ lấy từ mới, 'ahead' ôn trước hạn từ dễ quên nhất. `newLimit`: số từ mới tối đa.
 */
export function buildDeck(words, cards, { only, newLimit = Infinity, now = Date.now() } = {}) {
  if (only === 'ahead') {
    const seen = words.filter((w) => cards.has(w.id));
    return seen.sort((a, b) => recallOf(cards.get(a.id), now) - recallOf(cards.get(b.id), now)).slice(0, CARDS_PER_SESSION);
  }
  const due = only === 'new' ? [] : dueWords(words, cards, now);
  const fresh = only === 'due' ? [] : words.filter((w) => !cards.has(w.id)).slice(0, newLimit);
  return [...due, ...fresh].slice(0, CARDS_PER_SESSION);
}

/** Còn phải đúng liên tiếp mấy lần nữa thì câu ra khỏi sổ lỗi sai; 0 là không nằm trong sổ. Kết quả ghi ở bản cũ chưa có `left`. */
export const leftOf = (answer) => (answer ? answer.left ?? (answer.last_correct ? 0 : HITS) : 0);
/** Câu đang nằm trong sổ lỗi sai. */
export const isWrong = (answer) => leftOf(answer) > 0;

/**
 * Câu hỏi cho một lượt. `mode`:
 * - 'all': cả bài theo thứ tự trong sách; 'rest': các câu chưa làm, cũng theo thứ tự
 * - 'wrong': các câu trong sổ lỗi sai
 * - không có: trộn, ưu tiên câu chưa làm rồi tới câu làm lâu nhất
 */
export function pickQuestions(questions, answers, mode) {
  if (mode === 'all') return questions;
  if (mode === 'rest') return questions.filter((q) => !answers.has(q.id));
  const pool = mode === 'wrong' ? questions.filter((q) => isWrong(answers.get(q.id))) : questions;
  const lastAt = (q) => answers.get(q.id)?.last_at ?? 0;
  return shuffle(shuffle(pool).sort((a, b) => lastAt(a) - lastAt(b)).slice(0, QUESTIONS_PER_SESSION));
}

/**
 * Ngoài kết quả từng câu hỏi, kho answers còn giữ bốn loại dòng khác, phân biệt bằng đầu id:
 * "practice:" một dạng bài luyện, "word:" một từ đã hỏi hoặc làm sai, "quest:" một nhiệm vụ ở TOEIC Town, "talk:" một từ hoặc câu đã nói thử. Dòng của câu hỏi thì trả về undefined.
 */
export const rowKind = (id) => /^(practice|word|quest|talk):/.exec(id)?.[1];
export const wordKey = (word) => `word:${word.id}`;

/** `hinted`: có dùng gợi ý thì đúng cũng không tính là một lần trúng. `force`: câu này tính bằng mấy lần trúng, chiêu cuối thì hơn một. */
export function recordAnswer(prev, id, correct, now = Date.now(), hinted = false, force = 1) {
  const left = correct ? Math.max(0, leftOf(prev) - (hinted ? 0 : force)) : HITS;
  return {
    id,
    attempts: (prev?.attempts ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
    last_correct: correct,
    last_at: now,
    ...(left > 0 && { left }),
  };
}

/** Tìm từ đang học trong câu ví dụ, kể cả khi đã chia: [phần trước, từ, phần sau], hoặc null. */
export function findWord(sentence, word) {
  // "check-in" cũng khớp với "check in" trong câu.
  const plain = word.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[- ]+/g, '[- ]');
  if (!plain) return null;
  const stem = plain.length > 4 ? plain.replace(/(?:e|y)$/, '') : plain;
  const m = new RegExp(`\\b${plain}\\b`, 'i').exec(sentence) ?? new RegExp(`\\b${stem}[a-z]*`, 'i').exec(sentence);
  return m && [sentence.slice(0, m.index), m[0], sentence.slice(m.index + m[0].length)];
}

/** Diễn đạt khoảng chờ để ghi dưới các nút đánh giá. */
export function describeWait(due, now = Date.now()) {
  const days = Math.round((due - startOfDay(now)) / 86_400_000);
  if (due - now < 3_600_000) return `${Math.max(1, Math.round((due - now) / 60_000))} phút`;
  return `${Math.max(1, days)} ngày`;
}

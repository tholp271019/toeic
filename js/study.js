// Quy tắc học: Leitner 5 hộp và cách chọn thẻ, câu hỏi cho một lượt. Không đụng tới DOM hay bộ nhớ.
import {
  BOX_DAYS, FORGOT_MINUTES, MASTERED_BOX, CARDS_PER_SESSION, QUESTIONS_PER_SESSION,
} from './config.js';

// Tính theo đầu ngày, để thẻ học tối nay vẫn đến hạn từ sáng ngày ôn.
function startOfDayAfter(now, days) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/** Trạng thái mới của thẻ sau khi bấm nút. `card` là undefined với từ chưa học. */
export function gradeCard(card, id, rating, now = Date.now()) {
  if (rating === 'forgot') return { id, box: 1, due: now + FORGOT_MINUTES * 60_000 };

  // Ôn trước hạn mà vẫn nhớ thì giữ nguyên lịch, tránh lên hộp quá nhanh.
  if (card && card.box > 1 && card.due > now) return { ...card };
  const box = Math.min(5, (card?.box ?? 1) + 1);
  return { id, box, due: startOfDayAfter(now, BOX_DAYS[box]) };
}

export const isDue = (card, now = Date.now()) => Boolean(card) && card.due <= now;
export const isMastered = (card) => Boolean(card) && card.box >= MASTERED_BOX;

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Thẻ đến hạn trước (quá hạn lâu nhất đứng đầu), sau đó tới từ mới. */
export function buildDeck(words, cards, { ahead = false, now = Date.now() } = {}) {
  const seen = words.filter((w) => cards.has(w.id)).sort((a, b) => cards.get(a.id).due - cards.get(b.id).due);
  if (ahead && seen.length) return seen.slice(0, CARDS_PER_SESSION);
  const due = seen.filter((w) => isDue(cards.get(w.id), now));
  const fresh = words.filter((w) => !cards.has(w.id));
  return [...due, ...fresh].slice(0, CARDS_PER_SESSION);
}

export const isWrong = (answer) => Boolean(answer) && !answer.last_correct;

/**
 * Câu hỏi cho một lượt. `mode`:
 * - 'all': cả bài theo thứ tự trong sách; 'rest': các câu chưa làm, cũng theo thứ tự
 * - 'wrong': các câu có lần làm gần nhất sai
 * - không có: trộn, ưu tiên câu chưa làm rồi tới câu làm lâu nhất
 */
export function pickQuestions(questions, answers, mode) {
  if (mode === 'all') return questions;
  if (mode === 'rest') return questions.filter((q) => !answers.has(q.id));
  const pool = mode === 'wrong' ? questions.filter((q) => isWrong(answers.get(q.id))) : questions;
  const lastAt = (q) => answers.get(q.id)?.last_at ?? 0;
  return shuffle(shuffle(pool).sort((a, b) => lastAt(a) - lastAt(b)).slice(0, QUESTIONS_PER_SESSION));
}

export function recordAnswer(prev, id, correct, now = Date.now()) {
  return {
    id,
    attempts: (prev?.attempts ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
    last_correct: correct,
    last_at: now,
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
  const days = Math.round((due - startOfDayAfter(now, 0)) / 86_400_000);
  if (due - now < 3_600_000) return `${Math.max(1, Math.round((due - now) / 60_000))} phút`;
  return `${Math.max(1, days)} ngày`;
}

// Kế hoạch mỗi ngày: từ vựng, part yếu, và nghe. Thời gian được cộng dù bắt đầu học từ trang nào. Không đụng tới DOM hay bộ nhớ.
import { shortPart } from './books.js';
import { PLAN } from './config.js';
import { LISTENING } from './exam.js';
import { weakest } from './score.js';

/** Chọn part yếu và part nghe cho ngày hôm nay. `parts`: kết quả gần đây, `among`: các part có câu hỏi trên máy. */
export function choosePlan(parts, among) {
  const weak = weakest(parts, among);
  const heard = among.filter((part) => LISTENING.includes(part));
  const listen = weakest(parts, heard.filter((part) => part !== weak)) ?? heard[0];
  return { ...(weak && { weak }), ...(listen && { listen }) };
}

export const blockName = ({ part }) => (part ? shortPart(part) : 'Từ vựng');
/** Ba phần của kế hoạch: [{ key, part, minutes, target, done }]. `day.time`: số giây đã học theo "words" hoặc từng part. */
export function blocksOf(day, hasWords) {
  const { time = {}, plan = {} } = day;
  const [weak, extra] = [time[plan.weak] ?? 0, LISTENING.includes(plan.weak)];
  // Part yếu là part nghe thì phần học dư của nó tính sang phần nghe.
  const heard = LISTENING.reduce((n, part) => n + (part === plan.weak ? 0 : time[part] ?? 0), 0) + (extra ? Math.max(0, weak - PLAN.weak * 60) : 0);
  const block = (key, part, seconds) => ({ key, part, target: PLAN[key], minutes: Math.min(PLAN[key], Math.floor(seconds / 60)), done: seconds >= PLAN[key] * 60 });
  return [hasWords && block('words', undefined, time.words ?? 0), plan.weak && block('weak', plan.weak, weak), plan.listen && block('listen', plan.listen, heard)].filter(Boolean);
}

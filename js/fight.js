// Luật đánh boss: máu, đòn liên tiếp, chiêu, vật phẩm, chế độ khó và boss tuần. Không đụng tới DOM hay bộ nhớ.
import { shortPart } from './books.js';
import { BOSS, ULT } from './config.js';
import { EXAM_PARTS, isReal } from './exam.js';
import { chest, daysTo, weekOf } from './game.js';
import { isWrong, shuffle } from './study.js';

export const HEARTS = BOSS.hearts;
/** Khóa của tuần có ngày `day`: ngày thứ Hai. */
export const weekKey = (day) => weekOf(day)[0];

/**
 * Luật của một trận. `hard`: chế độ khó, `shield`: có mang khiên, `ult`: có mang chiêu cuối.
 * `size` vừa đủ để trận nào cũng phân thắng bại: trừ các câu được phép sai, số câu còn lại đúng kiểu gì cũng đủ hạ boss.
 */
export function rulesOf({ hard = false, shield = false, ult = false } = {}) {
  const { size, life } = hard ? BOSS.hard : BOSS;
  return { life, hearts: HEARTS, shield, size: size + (shield ? BOSS.shieldSize : 0), rage: hard ? 1 : BOSS.rage, ult };
}

/** Sát thương của câu đúng thứ `run` trong một chuỗi đúng liên tiếp. */
export const hitOf = (run) => (run > 0 ? BOSS.hits[Math.min(run, BOSS.hits.length) - 1] : 0);

/** Câu đúng thứ `run` trong chuỗi có tung chiêu cuối không. */
export const isUlt = (run) => run > 0 && run % ULT.every === 0;

/**
 * Trận đấu sau các câu đã trả lời: { life, hearts, run, best, hit, shield, blocked, missed, rage, won, lost }.
 * `run`: số câu đang đúng liên tiếp, `best`: chuỗi dài nhất, `hit`: sát thương của câu vừa rồi, `ult`: câu vừa rồi có tung chiêu cuối, `shield`: khiên còn không,
 * `blocked`: câu vừa rồi sai nhưng khiên đỡ, `rage`: boss đang dùng chiêu.
 */
export function fightOf(results, rules = rulesOf()) {
  const at = { life: rules.life, hearts: rules.hearts, run: 0, best: 0, hit: 0, ult: false, shield: rules.shield, blocked: false, missed: 0 };
  for (const right of results) {
    at.run = right ? at.run + 1 : 0;
    at.best = Math.max(at.best, at.run);
    at.ult = Boolean(rules.ult) && isUlt(at.run);
    at.hit = hitOf(at.run) * (at.ult ? ULT.force : 1);
    at.life = Math.max(0, at.life - at.hit);
    at.blocked = !right && at.shield;
    if (right) continue;
    at.missed++;
    if (at.shield) at.shield = false; else at.hearts--;
  }
  return { ...at, rage: at.life <= rules.life * rules.rage, won: at.life === 0, lost: at.hearts <= 0 };
}

/* ---------- Các màn ---------- */

/** Mỗi part một màn, theo thứ tự: [{ part, number, state }]. `state`: 'done', 'open', 'locked', hoặc 'lack' khi máy chưa đủ câu. Màn thiếu câu thì không chặn các màn sau. */
export function stagesOf(questions, quality, bosses) {
  let open = true;
  return EXAM_PARTS.map((part, i) => {
    const count = questions.filter((q) => q.type === part && isReal(q) && quality(q) > 0).length;
    const enough = count >= BOSS.size;
    const state = bosses[part]?.wins ? 'done' : !enough ? 'lack' : open ? 'open' : 'locked';
    if (state === 'open' || state === 'locked') open = false;
    return { part, number: i + 1, state, enough, hard: count >= BOSS.hard.size };
  });
}

const FIRST_WEEK = '2026-01-05';
/** Mỗi tuần một boss, xoay vòng trong `count` con. */
export const weekTurn = (week, count) => ((Math.round(daysTo(FIRST_WEEK, week) / 7) % count) + count) % count;

/**
 * Đề của boss tuần: câu trong sổ lỗi sai trước (để lâu nhất), rồi câu từng sai, rồi câu bất kỳ cho đủ `size`.
 * Câu do máy đọc thay file nghe chỉ được lấy khi các câu khác không đủ `size`.
 * Trả về null khi chưa có tới BOSS.week.least câu từng sai, hoặc máy không đủ câu.
 */
export function weekList(questions, answers, quality, size) {
  const usable = questions.filter((q) => isReal(q) && quality(q) > 0);
  const row = (q) => answers.get(q.id);
  const isHurt = (q) => row(q) && row(q).correct < row(q).attempts;
  if (usable.filter(isHurt).length < BOSS.week.least || usable.length < size) return null;
  const lastAt = (q) => row(q).last_at;
  const inTurn = (list) => [
    ...shuffle(list.filter(isHurt)).sort((a, b) => isWrong(row(b)) - isWrong(row(a)) || lastAt(a) - lastAt(b)),
    ...shuffle(list.filter((q) => !isHurt(q)))];
  const list = [...inTurn(usable.filter((q) => quality(q) > 1)), ...inTurn(usable.filter((q) => quality(q) === 1))].slice(0, size);
  // Xếp theo part và theo đoạn văn, để câu chung một đoạn đứng cạnh nhau.
  const place = (q) => `${q.type}\n${q.passage ?? q.audio ?? ''}`;
  return list.sort((a, b) => (place(a) < place(b) ? -1 : place(a) > place(b) ? 1 : 0));
}
/** Boss tuần đã bị hạ trong tuần này chưa. */
export const isWeekDone = (bosses, week) => bosses.week?.week === week;

/* ---------- Kết quả ---------- */

const grown = (n = 0, more) => n + (more ? 1 : 0);
/**
 * Ghi kết quả một trận. `id`: một part, hoặc 'week'. `fight`: { won, missed }. Mỗi boss trao rương một lần, chế độ khó một lần nữa, boss tuần mỗi tuần một lần.
 * `title`, `prize`: tên rương và phần thưởng của boss một bài ngữ pháp, `id` khi đó là mã bài.
 * Trong ví: `wins`, `tries`, `lost` (số câu sai ít nhất trong một trận thắng), `hard` (số trận khó đã thắng), `week` (tuần đã hạ boss tuần).
 */
export function endFight(wallet, id, { won, missed }, { hard = false, week, title, prize = BOSS } = {}) {
  const before = wallet.bosses[id] ?? {};
  const row = { ...before, wins: grown(before.wins, won && !hard), tries: grown(before.tries, true) };
  if (won && !hard) row.lost = Math.min(before.lost ?? missed, missed);
  if (won && hard) row.hard = grown(before.hard, true);
  if (won && id === 'week') row.week = week;
  const box = !won ? null
    : id === 'week' ? before.week !== week && chest('week-boss', week, 'Hạ boss tuần', BOSS.week)
      : hard ? !before.hard && chest('boss-hard', id, `Hạ boss ${shortPart(id)}, chế độ khó`, BOSS.hard)
        : !before.wins && chest('boss', id, title ?? `Hạ boss ${shortPart(id)}`, prize);
  return {
    ...wallet, bosses: { ...wallet.bosses, [id]: row },
    chests: box ? [...wallet.chests, { id: box.id, title: box.title, gold: box.gold, gems: box.gems, tickets: box.tickets }] : wallet.chests,
  };
}

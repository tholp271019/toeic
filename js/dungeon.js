// Luật của TOEIC Dungeon: dựng ba tầng hang, chỗ quái núp, chọn câu hỏi, và phần thưởng. Không đụng tới DOM hay bộ nhớ.
import { DUNGEON } from './config.js';
import { chest, isDouble } from './game.js';
import { PHONICS } from './phonics.js';
import { isDue, isWrong, shuffle, wordKey } from './study.js';

export const FLOORS = DUNGEON.floors.length;
const [COLS, ROWS] = DUNGEON.maze;
/** Cỡ của một tầng, tính theo ô. */
export const CAVE = { w: COLS * 2 + 1, h: ROWS * 2 + 1 };
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const keyOf = (x, y) => `${x},${y}`;

/** Dãy số ngẫu nhiên lặp lại được theo `seed`, để thoát ra vào lại vẫn đúng cái hang đó. */
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Đường đi duy nhất giữa hai ô trong hang, gồm cả hai đầu. Không tới được thì trả về null. */
export function pathIn(open, from, to) {
  const came = new Map([[keyOf(from.x, from.y), null]]);
  const queue = [from];
  for (const at of queue) {
    if (at.x === to.x && at.y === to.y) {
      const path = [];
      for (let one = at; one; one = came.get(keyOf(one.x, one.y))) path.unshift({ x: one.x, y: one.y });
      return path;
    }
    for (const [dx, dy] of STEPS) {
      const next = { x: at.x + dx, y: at.y + dy };
      if (!open.has(keyOf(next.x, next.y)) || came.has(keyOf(next.x, next.y))) continue;
      came.set(keyOf(next.x, next.y), at);
      queue.push(next);
    }
  }
  return null;
}

/**
 * Tầng `floor` (từ 1) của chuyến có `seed`: { open, start, chest, path, foes, ends }.
 * `open`: các ô đi được, không có đường vòng nên từ cửa tới rương chỉ có một lối, `path`. `foes`: [{ x, y, kind, step }], chỗ quái núp trên lối đó, `step` là bước thứ mấy.
 * `ends`: các ngõ cụt, để bày đồ trang trí.
 */
export function makeFloor(seed, floor) {
  const roll = dice(seed * 31 + floor * 7919);
  const pick = (n) => Math.floor(roll() * n);
  const open = new Set();
  const start = { x: 1, y: 1 };
  const trail = [start];
  open.add(keyOf(1, 1));
  while (trail.length) {
    const at = trail.at(-1);
    const ways = STEPS.filter(([dx, dy]) => { const [x, y] = [at.x + dx * 2, at.y + dy * 2]; return x > 0 && y > 0 && x < CAVE.w && y < CAVE.h && !open.has(keyOf(x, y)); });
    if (!ways.length) { trail.pop(); continue; }
    const [dx, dy] = ways[pick(ways.length)];
    open.add(keyOf(at.x + dx, at.y + dy));
    const next = { x: at.x + dx * 2, y: at.y + dy * 2 };
    open.add(keyOf(next.x, next.y));
    trail.push(next);
  }
  const cells = [...open].map((key) => { const [x, y] = key.split(',').map(Number); return { x, y }; });
  const ends = cells.filter(({ x, y }) => (x !== 1 || y !== 1) && STEPS.filter(([dx, dy]) => open.has(keyOf(x + dx, y + dy))).length === 1);
  // Rương nằm ở ngõ cụt xa cửa nhất.
  const path = ends.map((end) => pathIn(open, start, end)).reduce((far, one) => (one.length > far.length ? one : far));
  const goal = path.at(-1);
  const { foes: [least, most], kinds } = DUNGEON.floors[floor - 1];
  const count = least + pick(most - least + 1);
  // Mỗi con núp đâu đó trong một khúc của lối đi, không con nào sát cửa, sát rương hay sát nhau.
  const room = path.length - 4;
  let last = -1;
  const foes = Array.from({ length: count }, (_, i) => {
    const [from, to] = [Math.floor((room * i) / count), Math.floor((room * (i + 1)) / count) - 1];
    const step = 2 + from + pick(to - from);
    let kind = pick(kinds.length);
    if (kinds[kind] === last) kind = (kind + 1) % kinds.length;
    last = kinds[kind];
    return { ...path[step], step, kind: last };
  });
  return { open, start, chest: goal, path, foes, ends: ends.filter((end) => end.x !== goal.x || end.y !== goal.y) };
}

/* ---------- Chọn câu ---------- */

/** Câu ôn trước: 0 là đang sai hoặc đến hạn ôn, 1 là đã học, 2 là chưa gặp. */
export const rankWord = (word, { cards, answers, now = Date.now() }) => (isDue(cards.get(word.id), now) || isWrong(answers.get(wordKey(word))) ? 0 : cards.has(word.id) || answers.has(wordKey(word)) ? 1 : 2);
export const rankQuestion = (q, { answers }) => (isWrong(answers.get(q.id)) ? 0 : answers.has(q.id) ? 1 : 2);

/**
 * Ba câu cho một lượt đấu: [{ word } hoặc { q }], trộn từ và câu hỏi. Hết câu đang sai và từ đến hạn mới tới thứ đã học, hết thứ đã học mới tới thứ chưa gặp.
 * `used`: mã những thứ đã hỏi trong chuyến này, chỉ hỏi lại khi không còn gì khác. `makes(word)`: dựng được câu hỏi về từ đó không. Thiếu câu thì danh sách ngắn hơn.
 */
export function chooseAsks({ words, questions, cards, answers, used = new Set(), makes = () => true, now = Date.now() }, size = DUNGEON.ask) {
  const facts = { cards, answers, now };
  const rows = (list, rank, wrap, idOf) => {
    const tiers = [[], [], [], [], [], []]; // ba mức còn mới trong chuyến, rồi ba mức đã hỏi
    for (const one of list) tiers[rank(one, facts) + (used.has(idOf(one)) ? 3 : 0)].push(one);
    return { tiers, wrap, idOf };
  };
  const lanes = [rows(words, rankWord, (word) => ({ word, id: wordKey(word) }), wordKey), rows(questions.filter((q) => q.type !== PHONICS), rankQuestion, (q) => ({ q, id: q.id }), (q) => q.id)];
  const take = (lane, tier) => {
    const list = lane.tiers[tier];
    while (list.length) {
      const [one] = list.splice(Math.floor(Math.random() * list.length), 1);
      const row = lane.wrap(one);
      if (!row.word || makes(one)) return row;
    }
    return null;
  };
  // Lượt nào cũng có cả từ lẫn câu hỏi, khi cả hai cùng đáng ôn như nhau.
  const turns = shuffle([0, 1, Math.random() < 0.5 ? 0 : 1, ...Array.from({ length: Math.max(0, size - 3) }, (_, i) => i % 2)]);
  const out = [];
  while (out.length < size) {
    const first = lanes[turns[out.length]];
    const second = lanes.find((lane) => lane !== first);
    let got = null;
    for (let tier = 0; tier < 6 && !got; tier++) got = take(first, tier) ?? take(second, tier);
    if (!got) break;
    out.push(got);
  }
  return out;
}

/* ---------- Chuyến đi và phần thưởng, ghi trong wallet.dungeon ---------- */

/** { run, wins, slain }. `run`: chuyến đang đi { seed, floor, down, opened, gold }, `down`: đã hạ mấy con ở tầng này, `opened`: đã mở rương tầng này, `gold`: vàng quái rơi trong chuyến. */
export const dungeonOf = (wallet) => ({ run: null, wins: 0, slain: 0, ...wallet.dungeon });
const put = (wallet, change) => ({ ...wallet, dungeon: { ...dungeonOf(wallet), ...change } });
/** Chuyến mới. Đang đi dở thì giữ chuyến cũ. */
export const enterCave = (wallet, seed) => (dungeonOf(wallet).run ? wallet : put(wallet, { run: { seed, floor: 1, down: 0, opened: false, gold: 0 } }));
export const leaveCave = (wallet) => (dungeonOf(wallet).run ? put(wallet, { run: null }) : wallet);
/** Hạ con quái thứ `index` (từ 0) của tầng đang đi. Mỗi con chỉ trả vàng một lần. `day`: dòng nhật ký hôm nay, để biết có được gấp đôi vàng không. */
export function slay(wallet, index, day) {
  const { run, slain } = dungeonOf(wallet);
  if (!run || run.down !== index || index >= makeFloor(run.seed, run.floor).foes.length) return wallet;
  const gold = DUNGEON.floors[run.floor - 1].gold * (isDouble(day) ? 2 : 1);
  return put({ ...wallet, gold: wallet.gold + gold }, { slain: slain + 1, run: { ...run, down: index + 1, gold: run.gold + gold } });
}
/** Lấy rương của tầng, khi đã hạ hết quái. Rương tầng cuối thì tính là xong chuyến. */
export function takeCaveChest(wallet) {
  const { run, wins } = dungeonOf(wallet);
  if (!run || run.opened || run.down < makeFloor(run.seed, run.floor).foes.length) return wallet;
  const box = chest('dungeon', `${run.seed}-${run.floor}`, `TOEIC Dungeon, tầng ${run.floor}`, DUNGEON.floors[run.floor - 1].chest);
  return put({ ...wallet, chests: [...wallet.chests, box] }, { wins: wins + (run.floor === FLOORS ? 1 : 0), run: { ...run, opened: true } });
}
/** Xuống tầng dưới, hoặc kết thúc chuyến khi đã ở tầng cuối. */
export function goDown(wallet) {
  const { run } = dungeonOf(wallet);
  if (!run?.opened) return wallet;
  return run.floor === FLOORS ? leaveCave(wallet) : put(wallet, { run: { ...run, floor: run.floor + 1, down: 0, opened: false } });
}

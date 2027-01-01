// Luật của TOEIC Dungeon: dựng ba tầng hang, chỗ quái núp, chọn câu hỏi, và phần thưởng. Không đụng tới DOM hay bộ nhớ.
import { DUNGEON } from './config.js';
import { chest, isDouble } from './game.js';
import { PHONICS } from './phonics.js';
import { isDue, isWrong, shuffle, wordKey } from './study.js';

export const FLOORS = DUNGEON.floors.length;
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

/** Đường đi ngắn nhất giữa hai ô trong hang, gồm cả hai đầu. Không tới được thì trả về null. */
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

const spotOf = (key) => { const [x, y] = key.split(',').map(Number); return { x, y }; };
const around = ({ x, y }) => STEPS.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
const FAR = 8; // đục tường ở chỗ mà đi vòng phải mất ít nhất chừng này ô, để lối mới là một lối khác thật

/** Đào một tầng: ngách rẽ nhiều nhánh, vài phòng rộng ba ô, vài bức tường đục thông. Trả về { open, rooms }, `rooms` là ô giữa của từng phòng. */
function dig(roll, { maze: [cols, rows], rooms }, loops) {
  const pick = (n) => Math.floor(roll() * n);
  const open = new Set([keyOf(1, 1)]);
  const live = [{ x: 1, y: 1 }];
  while (live.length) {
    const at = roll() < 0.7 ? live.length - 1 : pick(live.length); // thỉnh thoảng rẽ từ một chỗ cũ, cho nhiều ngã ba
    const { x, y } = live[at];
    const ways = STEPS.filter(([dx, dy]) => { const [i, j] = [x + dx * 2, y + dy * 2]; return i > 0 && j > 0 && i < cols * 2 && j < rows * 2 && !open.has(keyOf(i, j)); });
    if (!ways.length) { live.splice(at, 1); continue; }
    const [dx, dy] = ways[pick(ways.length)];
    open.add(keyOf(x + dx, y + dy)).add(keyOf(x + dx * 2, y + dy * 2));
    live.push({ x: x + dx * 2, y: y + dy * 2 });
  }
  const halls = [];
  for (let n = 0; n < 20 && halls.length < rooms; n++) {
    const hall = { x: 2 + pick(cols - 1) * 2, y: 2 + pick(rows - 1) * 2 };
    if (hall.x + hall.y < 8 || halls.some((one) => Math.abs(one.x - hall.x) < 5 && Math.abs(one.y - hall.y) < 5)) continue;
    halls.push(hall);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) open.add(keyOf(hall.x + i, hall.y + j));
  }
  for (let n = 0, made = 0; n < 60 && made < loops; n++) {
    const wall = { x: 1 + pick(cols * 2 - 1), y: 1 + pick(rows * 2 - 1) };
    if ((wall.x + wall.y) % 2 === 0 || open.has(keyOf(wall.x, wall.y))) continue;
    const [a, b] = wall.x % 2 ? [{ x: wall.x, y: wall.y - 1 }, { x: wall.x, y: wall.y + 1 }] : [{ x: wall.x - 1, y: wall.y }, { x: wall.x + 1, y: wall.y }];
    if (pathIn(open, a, b).length < FAR) continue;
    open.add(keyOf(wall.x, wall.y));
    made++;
  }
  return { open, rooms: halls };
}

/** Từ `from` tới mỗi ô mất mấy bước. */
function stepsFrom(open, from) {
  const far = new Map([[keyOf(from.x, from.y), 0]]);
  const queue = [from];
  for (const at of queue) for (const next of around(at)) {
    const key = keyOf(next.x, next.y);
    if (!open.has(key) || far.has(key)) continue;
    far.set(key, far.get(keyOf(at.x, at.y)) + 1);
    queue.push(next);
  }
  return far;
}

/** Những bước của `path` mà mọi lối tới cuối đường đều phải qua. */
function gatesOf(open, path) {
  const steps = new Map(path.map((spot, step) => [keyOf(spot.x, spot.y), step]));
  const seen = new Set();
  const gates = new Set();
  let reach = 0; // đi vòng từ những bước đã xét thì ra tới bước nào xa nhất
  path.forEach((spot, step) => {
    if (reach <= step) gates.add(step);
    const queue = [spot];
    for (const at of queue) for (const next of around(at)) {
      const key = keyOf(next.x, next.y);
      if (!open.has(key) || seen.has(key)) continue;
      if (steps.has(key)) { reach = Math.max(reach, steps.get(key)); continue; }
      seen.add(key);
      queue.push(next);
    }
  });
  return gates;
}

const made = new Map(); // vài tầng vừa dựng, vì mỗi lần ghi thưởng đều phải xem lại tầng đó
/**
 * Tầng `floor` (từ 1) của chuyến có `seed`: { w, h, open, start, chest, path, foes, sides, rooms, ends }. `w`, `h`: cỡ của tầng, tính theo ô.
 * `open`: các ô đi được. Có nhiều lối vòng, `path` là lối ngắn nhất từ cửa tới rương lớn.
 * `foes`: [{ x, y, kind, step }], quái chặn đường: lối nào tới rương lớn cũng phải qua chỗ nó, `step` là bước thứ mấy trên `path`. Tầng có boss thì con cuối là boss (`boss`), đứng ngay trước rương.
 * `sides`: rương phụ [{ x, y, at, guard, mimic }] ở các ngõ cụt. `at`: ô đứng để mở, `guard`: loài quái canh nếu có, `mimic`: chính cái rương là quái.
 * `rooms`: ô giữa của các phòng, `ends`: những ngõ cụt còn trống, để bày đồ trang trí.
 */
export function makeFloor(seed, floor) {
  const name = keyOf(seed, floor);
  if (!made.has(name)) {
    if (made.size > 8) made.clear();
    made.set(name, buildFloor(dice(seed * 31 + floor * 7919), DUNGEON.floors[floor - 1]));
  }
  return made.get(name);
}
function buildFloor(roll, plan) {
  // Có hang đào ra không đủ chỗ cho quái và rương thì đào lại; lâu quá thì bớt lối vòng.
  for (let n = 0; ; n++) { const got = tryFloor(roll, plan, Math.max(0, plan.loops - Math.floor(n / 15))); if (got) return got; }
}
function tryFloor(roll, plan, loops) {
  const pick = (n) => Math.floor(roll() * n);
  const { foes: [least, most], kinds, boss, free, held, maze } = plan;
  const { open, rooms } = dig(roll, plan, loops);
  const start = { x: 1, y: 1 };
  const ends = [...open].map(spotOf).filter((spot) => (spot.x !== 1 || spot.y !== 1) && around(spot).filter((one) => open.has(keyOf(one.x, one.y))).length === 1);
  if (ends.length < free.count + held.count + 1) return null;
  // Rương lớn nằm ở ngõ cụt xa cửa nhất.
  const far = stepsFrom(open, start);
  const goal = ends.reduce((best, one) => (far.get(keyOf(one.x, one.y)) > far.get(keyOf(best.x, best.y)) ? one : best));
  const path = pathIn(open, start, goal);
  const gate = gatesOf(open, path);
  const guardAt = path.length - 3;
  if (boss && !gate.has(guardAt)) return null;
  let last = -1;
  const kindOf = () => { let kind = pick(kinds.length); if (kinds[kind] === last) kind = (kind + 1) % kinds.length; last = kinds[kind]; return last; };
  // Mỗi con núp đâu đó trong một khúc của lối đi, không con nào sát cửa, sát rương hay sát nhau.
  const count = least + pick(most - least + 1);
  const room = path.length - (boss ? 6 : 4);
  const gates = path.map((_, step) => step).filter((step) => step >= 3 && step < room + 2 && gate.has(step));
  if (loops && room - gates.length < 6) return null; // phải có một đoạn đáng kể đi được lối khác
  const foes = [];
  for (let i = 0; i < count; i++) {
    const [from, to] = [2 + Math.floor((room * i) / count), 2 + Math.floor((room * (i + 1)) / count)];
    const fit = gates.filter((step) => step >= from && step < to && step - (foes.at(-1)?.step ?? 0) >= 3);
    if (!fit.length) return null;
    const step = fit[pick(fit.length)];
    foes.push({ ...path[step], step, kind: kindOf() });
  }
  if (boss) foes.push({ ...path[guardAt], step: guardAt, kind: boss.kind, boss: true });
  // Rương phụ: chỗ có quái canh thì ở xa hơn. Không sát quái chặn đường hay chỗ đứng trước rương lớn.
  const busy = [start, path.at(-2), ...foes];
  const nooks = ends.filter((end) => end !== goal && keyOf(end.x, end.y) !== keyOf(goal.x, goal.y)).map((end) => ({ ...end, at: around(end).find((one) => open.has(keyOf(one.x, one.y))) }))
    .filter(({ at }) => busy.every((one) => Math.abs(one.x - at.x) + Math.abs(one.y - at.y) > 1));
  if (nooks.length < free.count + held.count) return null;
  while (nooks.length > free.count + held.count) nooks.splice(pick(nooks.length), 1);
  nooks.sort((a, b) => far.get(keyOf(b.x, b.y)) - far.get(keyOf(a.x, a.y)));
  const mimic = roll() < DUNGEON.mimic ? pick(held.count) : -1;
  const sides = nooks.map((nook, i) => ({ ...nook, guard: i >= held.count ? null : i === mimic ? 'mimic' : kindOf(), mimic: i === mimic }));
  return { w: maze[0] * 2 + 1, h: maze[1] * 2 + 1, open, start, chest: goal, path, foes, sides, rooms, ends: ends.filter((end) => ![goal, ...sides].some((one) => one.x === end.x && one.y === end.y)) };
}

/* ---------- Chọn câu ---------- */

const SAMPLES = 24; // trận boss: bốc chừng này câu rồi lấy câu khó nhất

/** Câu ôn trước: 0 là đang sai hoặc đến hạn ôn, 1 là đã học, 2 là chưa gặp. */
export const rankWord = (word, { cards, answers, now = Date.now() }) => (isDue(cards.get(word.id), now) || isWrong(answers.get(wordKey(word))) ? 0 : cards.has(word.id) || answers.has(wordKey(word)) ? 1 : 2);
export const rankQuestion = (q, { answers }) => (isWrong(answers.get(q.id)) ? 0 : answers.has(q.id) ? 1 : 2);

/**
 * Ba câu cho một lượt đấu: [{ word } hoặc { q }], trộn từ và câu hỏi. Hết câu đang sai và từ đến hạn mới tới thứ đã học, hết thứ đã học mới tới thứ chưa gặp.
 * `hard(mã)`: độ khó, trận boss thì trong cùng một mức lấy câu khó trước, và câu hỏi nhiều hơn từ.
 * `used`: mã những thứ đã hỏi trong chuyến này, chỉ hỏi lại khi không còn gì khác. `makes(word)`: dựng được câu hỏi về từ đó không. Thiếu câu thì danh sách ngắn hơn.
 */
export function chooseAsks({ words, questions, cards, answers, used = new Set(), makes = () => true, hard, now = Date.now() }, size = DUNGEON.ask) {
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
      let at = Math.floor(Math.random() * list.length);
      if (hard) for (let i = 0; i < SAMPLES; i++) { const other = Math.floor(Math.random() * list.length); if (hard(lane.idOf(list[other])) > hard(lane.idOf(list[at]))) at = other; }
      const [one] = list.splice(at, 1);
      const row = lane.wrap(one);
      if (!row.word || makes(one)) return row;
    }
    return null;
  };
  // Lượt nào cũng có cả từ lẫn câu hỏi, khi cả hai cùng đáng ôn như nhau.
  const turns = shuffle([0, 1, hard || Math.random() < 0.5 ? 1 : 0, ...Array.from({ length: Math.max(0, size - 3) }, (_, i) => (i + (hard ? 1 : 0)) % 2)]);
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

/**
 * { run, wins, slain, day, runs }. `day`, `runs`: ngày vào hang gần nhất và số chuyến đã mở trong ngày đó.
 * `run`: chuyến đang đi { seed, floor, down, opened, gold, beaten, boxes }. `down`: đã hạ mấy con chặn đường ở tầng này, `opened`: đã mở rương lớn tầng này, `gold`: vàng quái rơi trong chuyến, `beaten`, `boxes`: số thứ tự các rương phụ đã hạ quái canh và đã mở.
 */
export const dungeonOf = (wallet) => {
  const mine = { run: null, wins: 0, slain: 0, day: '', runs: 0, ...wallet.dungeon };
  // Chuyến bắt đầu từ bản cũ: hang nay đã khác, nên đi lại tầng đó từ cửa. Rương đã mở thì vẫn là đã mở.
  return mine.run && !mine.run.boxes ? { ...mine, run: { ...mine.run, down: mine.run.opened ? 99 : 0, beaten: [], boxes: [] } } : mine;
};
const put = (wallet, change) => ({ ...wallet, dungeon: { ...dungeonOf(wallet), ...change } });
const FRESH = { down: 0, opened: false, beaten: [], boxes: [] };
/** Chuyến kế tiếp: { left, cost, can }. `left`: hôm nay còn mấy chuyến miễn phí, `cost`: tốn mấy vé, `can`: vào được không. */
export function entryOf(wallet, day) {
  const mine = dungeonOf(wallet);
  const left = Math.max(0, DUNGEON.free - (mine.day === day ? mine.runs : 0));
  const cost = left ? 0 : DUNGEON.cost;
  return { left, cost, can: wallet.tickets >= cost };
}
/** Chuyến mới. Đang đi dở thì giữ chuyến cũ; hết chuyến miễn phí mà không đủ vé thì thôi. */
export function enterCave(wallet, seed, day) {
  const mine = dungeonOf(wallet);
  const { cost, can } = entryOf(wallet, day);
  if (mine.run || !can) return wallet;
  return put({ ...wallet, tickets: wallet.tickets - cost }, { day, runs: (mine.day === day ? mine.runs : 0) + 1, run: { seed, floor: 1, gold: 0, ...FRESH } });
}
export const leaveCave = (wallet) => (dungeonOf(wallet).run ? put(wallet, { run: null }) : wallet);
const pay = (wallet, run, gold, day, change) => {
  const sum = gold * (isDouble(day) ? 2 : 1);
  return put({ ...wallet, gold: wallet.gold + sum }, { slain: dungeonOf(wallet).slain + 1, run: { ...run, gold: run.gold + sum, ...change } });
};
/** Hạ con quái chặn đường thứ `index` (từ 0) của tầng đang đi. Mỗi con chỉ trả vàng một lần. `day`: dòng nhật ký hôm nay, để biết có được gấp đôi vàng không. */
export function slay(wallet, index, day) {
  const { run } = dungeonOf(wallet);
  const foe = run && run.down === index && makeFloor(run.seed, run.floor).foes[index];
  if (!foe) return wallet;
  const floor = DUNGEON.floors[run.floor - 1];
  return pay(wallet, run, foe.boss ? floor.boss.gold : floor.gold, day, { down: index + 1 });
}
/** Hạ con canh rương phụ thứ `index`. */
export function slayGuard(wallet, index, day) {
  const { run } = dungeonOf(wallet);
  if (!run || run.beaten.includes(index) || !makeFloor(run.seed, run.floor).sides[index]?.guard) return wallet;
  return pay(wallet, run, DUNGEON.floors[run.floor - 1].gold, day, { beaten: [...run.beaten, index] });
}
/** Lấy rương phụ thứ `index`, khi không còn ai canh. */
export function takeSideChest(wallet, index) {
  const { run } = dungeonOf(wallet);
  const side = run && makeFloor(run.seed, run.floor).sides[index];
  if (!side || run.boxes.includes(index) || (side.guard && !run.beaten.includes(index))) return wallet;
  const floor = DUNGEON.floors[run.floor - 1];
  const box = chest('dungeon', `${run.seed}-${run.floor}-${index}`, `TOEIC Dungeon, rương phụ tầng ${run.floor}`, (side.guard ? floor.held : floor.free).chest);
  return put({ ...wallet, chests: [...wallet.chests, box] }, { run: { ...run, boxes: [...run.boxes, index] } });
}
/** Lấy rương lớn của tầng, khi đã hạ hết quái chặn đường. Rương tầng cuối thì tính là xong chuyến. */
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
  return run.floor === FLOORS ? leaveCave(wallet) : put(wallet, { run: { ...run, floor: run.floor + 1, ...FRESH } });
}

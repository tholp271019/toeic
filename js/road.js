// Luật của lộ trình: chia từ và câu trên máy cho từng màn, việc nào xong, khi nào qua màn, qua chặng. Không đụng tới DOM hay bộ nhớ.
import { ROAD } from './config.js';
import { EXAM_PARTS, LISTENING, groupsOf } from './exam.js';
import { chest, dayKey } from './game.js';
import { isRanked } from './peaks.js';
import { isFinished, nextSound } from './phonics.js';
import { STAGES } from './roadmap.js';
import { scaled } from './score.js';
import { isWrong, rowKind } from './study.js';

const SOON = ['dictation', 'shadowing', 'reading'];
const seenLessons = new Set();

/** Một việc của màn: { id, kind, times, ... }. `id` cũng là tên phạm vi học, xem js/scope.js. */
function taskOf(text, id, weeks, isGate) {
  const [, name, times = 1] = /^(\S+)(?: x(\d+))?$/.exec(text);
  const [head, tail = ''] = name.split(':');
  const base = { id, times: Number(times) };
  if (SOON.includes(head)) return { ...base, kind: 'soon', name: head };
  if (head === 'phonics') return { ...base, kind: 'sounds' };
  if (head === 'vocab') {
    const [from, to] = name.split(':')[2]?.split('-').map(Number) ?? [];
    return { ...base, kind: 'words', need: from ? to - from + 1 : ROAD.words * weeks, from, to };
  }
  if (head === 'grammar' && tail !== 'weak') {
    const lesson = Number(tail);
    const again = seenLessons.has(lesson);
    seenLessons.add(lesson);
    return { ...base, kind: 'lesson', lesson, again };
  }
  if (name === 'grammar:weak') return { ...base, kind: 'weak', need: ROAD.weak * weeks };
  if (name === 'mistakes') return { ...base, kind: 'fix', need: ROAD.fix * weeks };
  if (head === 'boss') return { ...base, kind: 'boss', who: tail };
  if (/_test$/.test(name)) return { ...base, kind: isGate ? 'gate' : 'test', test: head.split('_')[0] };
  if (tail === 'paper') return { ...base, kind: 'paper', book: head };
  const part = head === 'basics' ? 'part5' : tail.startsWith('part') ? tail : head;
  const parts = tail === 'listening' ? LISTENING : [part];
  return { ...base, kind: 'part', parts, basics: head === 'basics', book: head.startsWith('bigstep') ? head : '', passages: ['single', 'multi'].includes(tail) ? tail : '',
    need: weeks * (parts.length > 1 ? ROAD.listening : ROAD.parts[part]) };
}

/** Mọi màn theo thứ tự: { id: 's3-2', stage: 2, number: 2, weeks, focus, tasks, jobs, last }. `last`: màn kiểm tra để qua chặng. */
export const LEVELS = STAGES.flatMap(({ levels }, stage) => levels.map((level, i) => {
  const id = `s${stage + 1}-${i + 1}`;
  const last = i === levels.length - 1;
  return { ...level, id, stage, number: i + 1, last, jobs: level.content.map((text, n) => taskOf(text, `r:${id}:${n}`, level.weeks.length, last)) };
}));
export const levelOf = (id) => LEVELS.find((level) => level.id === id);
export const levelsIn = (stage) => LEVELS.filter((level) => level.stage === stage);

/* ---------- Chia từ và câu cho các màn ---------- */

// Các gói mới ghi sẵn `stage`. Sách nạp từ trước thì nhận ra qua mã phần.
const OLD = [[/^600-tu-vung|^unit-/, 1], [/^bigstep1/, 2], [/^bigstep2/, 3], [/^bigstep3/, 4]];
export const stageOf = ({ unit_id: id, stage }) => stage ?? OLD.find(([pattern]) => pattern.test(id))?.[1] ?? 2;
/** Đề mà phần này thuộc về, như "bigstep3-test2", hoặc chuỗi rỗng. */
const paperOf = ({ unit_id: id }) => /^(?:bigstep\d|ets\d*)-test\d*(?=-part)/.exec(id)?.[0] ?? '';
export const plainWord = ({ word }) => word.trim().toLowerCase();

/**
 * Chia nội dung trên máy cho từng việc, không màn nào trùng màn nào: Map mã việc → { words } hoặc { questions, units }.
 * Ưu tiên đúng sách ghi trong lộ trình, rồi sách cùng chặng, rồi sách của chặng gần nhất. Các đề hoàn chỉnh để dành cho việc làm đề.
 * `rows`: [{ unit, questions }] theo thứ tự trong sách, `ok(q)`: máy này ra được câu đó không.
 */
export function deal(rows, ok = () => true) {
  const books = rows.filter(({ unit }) => !unit.grammar && !unit.phonics);
  const words = books.flatMap(({ unit }) => unit.vocabulary.map((word) => ({ word, text: plainWord(word), stage: stageOf(unit) })));
  const groups = books.flatMap(({ unit, questions }) => groupsOf(questions.filter((q) => EXAM_PARTS.includes(q.type) && !q.format && ok(q)))
    .map((list) => ({ list, unit, type: list[0].type, stage: stageOf(unit), paper: paperOf(unit) })));
  const usedWords = new Set();
  const used = new Set();
  const out = new Map();
  const near = (list, rank) => list.map((item) => [item, rank(item)]).sort((a, b) => a[1] - b[1]).map(([item]) => item);

  // Đề hoàn chỉnh chia trước, để các việc luyện từng part không lấy mất câu của đề.
  const papers = new Map();
  for (const job of LEVELS.flatMap(({ jobs }) => jobs).filter(({ kind }) => kind === 'paper')) {
    const names = [...new Set(groups.filter((g) => g.paper.startsWith(job.book) && !used.has(g)).map((g) => g.paper))].slice(0, job.times);
    papers.set(job.id, groups.filter((g) => names.includes(g.paper)));
    papers.get(job.id).forEach((g) => used.add(g));
  }
  for (const { jobs, stage } of LEVELS) {
    const far = (item) => Math.abs(item.stage - stage - 1);
    for (const job of jobs) {
      if (job.kind === 'words') {
        const picked = [];
        for (const { word, text } of near(words.filter((w) => !usedWords.has(w.text)), far)) {
          if (picked.length === job.need) break;
          if (usedWords.has(text)) continue;
          usedWords.add(text);
          picked.push(word);
        }
        out.set(job.id, { words: picked });
      } else if (job.kind === 'part' || job.kind === 'paper') {
        const picked = papers.get(job.id) ?? [];
        if (job.kind === 'part') {
          const fits = groups.filter((g) => !used.has(g) && job.parts.includes(g.type) && (!job.passages || (g.list.length > ROAD.single) === (job.passages === 'multi')));
          let count = 0;
          for (const group of near(fits, (g) => (job.book && g.unit.unit_id.startsWith(job.book) ? 0 : 10) + far(g) + (g.paper ? (g.paper.startsWith('ets') ? 200 : 100) : 0))) {
            if (count >= job.need) break;
            used.add(group);
            picked.push(group);
            count += group.list.length;
          }
        }
        out.set(job.id, { questions: picked.flatMap((g) => g.list), units: [...new Set(picked.map((g) => g.unit))] });
      }
    }
  }
  return out;
}

/* ---------- Việc nào đã xong ---------- */

const PASS = 80; // bài ngữ pháp gặp lại ở chặng sau thì phải đúng chừng này phần trăm
const rightIn = (questions, answers) => questions.filter((q) => answers.get(q.id)?.last_correct).length;

/**
 * Tình trạng một việc: { state, value, target }. `state`: 'done', 'open', 'soon' là app chưa có, 'lack' là máy chưa nạp sách cho việc này.
 * `facts`: { dealt, twins, cards, answers, days, wallet, lessons, sounds, arena() }. `twins`: Map từ → các mã thẻ cùng một từ, `sounds`: các bài phát âm, `arena()`: số boss part đủ câu để đánh.
 * Việc đếm theo thời gian (sổ lỗi, thi thử, ngữ pháp yếu) chỉ tính từ lúc vào màn, `since`.
 */
export function statusOf(job, facts, since = 0) {
  const { dealt, twins, cards, answers, days, wallet, lessons, sounds = [] } = facts;
  const row = (value, target) => ({ value: Math.min(value, target), target, state: value >= target ? 'done' : 'open' });
  const lack = { state: 'lack', value: 0, target: 0 };
  switch (job.kind) {
    case 'soon': return { ...lack, state: 'soon' };
    case 'words': {
      const { words } = dealt.get(job.id);
      return words.length ? row(words.filter((w) => (twins.get(plainWord(w)) ?? [w.id]).some((id) => cards.has(id))).length, words.length) : lack;
    }
    case 'part':
    case 'paper': {
      const { questions } = dealt.get(job.id);
      return questions.length ? row(questions.filter((q) => answers.has(q.id)).length, questions.length) : lack;
    }
    case 'sounds': return sounds.length ? { ...row(sounds.filter((unit) => isFinished(unit, answers)).length, sounds.length), unit: nextSound(sounds, answers) } : lack;
    case 'lesson': {
      const unit = lessons.find(({ grammar }) => grammar.lesson === job.lesson);
      if (!unit) return lack;
      const done = unit.questions.filter((q) => answers.has(q.id)).length;
      if (!job.again || done < unit.questions.length) return { ...row(done, unit.questions.length), unit };
      return { ...row(rightIn(unit.questions, answers), Math.ceil((unit.questions.length * PASS) / 100)), unit };
    }
    case 'weak': {
      if (!lessons.length) return lack;
      return row(lessons.flatMap((unit) => unit.questions).filter((q) => answers.get(q.id)?.last_correct && answers.get(q.id).last_at >= since).length, job.need);
    }
    case 'fix': {
      const from = dayKey(since);
      const fixed = [...days.values()].reduce((sum, day) => sum + (day.day >= from ? day.fixed : 0), 0);
      const empty = ![...answers.values()].some((a) => !rowKind(a.id) && isWrong(a));
      return empty ? row(job.need, job.need) : row(fixed, job.need);
    }
    case 'boss': {
      const own = job.who === 'part' ? EXAM_PARTS : lessons.map((unit) => unit.unit_id);
      const most = job.who === 'part' ? facts.arena() : lessons.length;
      return most ? row(own.filter((id) => wallet.bosses[id]?.wins).length, Math.min(job.times, most)) : lack;
    }
    case 'test': return row(wallet.mocks.filter((mock) => mock.kind === job.test && mock.at >= since).length, job.times);
    default: { // cửa qua chặng
      const { run, need } = gateOf(levelOf(job.id.split(':')[1]).stage, facts);
      return row(run, need);
    }
  }
}
export const statesOf = (level, facts, since) => level.jobs.map((job) => ({ job, ...statusOf(job, facts, since) }));
/** Xong màn khi mọi việc làm được trên máy này đều xong. Không có việc nào làm được thì chưa tính. */
const isClear = (rows) => {
  const real = rows.filter(({ state }) => state === 'open' || state === 'done');
  return real.length > 0 && real.every(({ state }) => state === 'done');
};

/* ---------- Cửa qua chặng ---------- */

/** Phần trăm đúng của những part này trong một lần thi, hoặc null khi lần đó không ghi theo part. */
export function percentIn({ parts }, among) {
  const [n, right] = among.reduce(([a, b], part) => [a + (parts?.[part]?.[0] ?? 0), b + (parts?.[part]?.[1] ?? 0)], [0, 0]);
  return n ? (right / n) * 100 : null;
}
const READING = EXAM_PARTS.filter((part) => !LISTENING.includes(part));
/** Các điều kiện của một lần thi: [{ key, have, need, ok }]. */
export function checksOf(mock, { score, listening, reading, part5 }) {
  const all = [score && ['score', mock.score?.total ?? 0, score], ['listening', percentIn(mock, LISTENING), listening], ['reading', percentIn(mock, READING), reading], part5 && ['part5', percentIn(mock, ['part5']), part5]];
  return all.filter(Boolean).map(([key, have, need]) => ({ key, have: Math.floor(have ?? 0), need, ok: (have ?? 0) >= need }));
}
/**
 * Cửa của một chặng: { run, need, last, words, open }. `run`: số lần đạt liên tiếp tính tới lần thi gần nhất, `last`: các điều kiện của lần đó,
 * `words`: { have, need } khi chặng đòi số từ đã nhớ. Cả đề 120 phút chỉ tính khi đủ câu mới, như mốc thưởng.
 */
export function gateOf(stage, { wallet, cards }) {
  const { gate } = STAGES[stage];
  const mocks = wallet.mocks.filter((mock) => mock.kind === gate.kind && (gate.kind !== 'full' || isRanked(mock)));
  const missed = mocks.findLastIndex((mock) => checksOf(mock, gate).some(({ ok }) => !ok));
  const run = Math.min(gate.times, mocks.length - 1 - missed);
  const words = gate.words && { have: Math.min(gate.words, [...cards.values()].filter((card) => card.box > 1).length), need: gate.words };
  return { run, need: gate.times, words, last: mocks.length ? checksOf(mocks.at(-1), gate) : null, open: run >= gate.times && (!words || words.have >= words.need) };
}

/* ---------- Đang ở đâu ---------- */

/**
 * `wallet.road`: { stage, since, cleared: { mã màn: ngày qua }, skips: [mã màn đã bỏ qua], stages: { chặng: ngày qua } }.
 * Trống là chưa bắt đầu. `stage` bằng số chặng là đã xong cả lộ trình. `since`: lúc vào màn hiện tại.
 */
const EMPTY = { cleared: {}, skips: [], stages: {} };
export const roadOf = (wallet) => ({ ...EMPTY, ...wallet.road });
export const isStarted = (wallet) => wallet.road?.stage !== undefined;
const isPast = ({ cleared, skips }, { id }) => Boolean(cleared[id]) || skips.includes(id);
/** Màn đang chơi, hoặc undefined khi chưa bắt đầu hay đã xong hết. */
export function levelNow(wallet) {
  const road = roadOf(wallet);
  return levelsIn(road.stage).find((level) => level.last || !isPast(road, level));
}
/** 'done', 'skip', 'now', 'locked', hoặc 'free' là màn của chặng thấp hơn, xem và làm lúc nào cũng được. */
export function stateOf(wallet, level) {
  const road = roadOf(wallet);
  if (road.cleared[level.id]) return 'done';
  if (levelNow(wallet) === level) return 'now';
  if (road.skips.includes(level.id)) return 'skip';
  return isStarted(wallet) && level.stage < road.stage ? 'free' : 'locked';
}

/** Vào một chặng, hoặc đổi sang chặng khác. */
export const enterStage = (wallet, stage, now = Date.now()) => ({ ...wallet, road: { ...roadOf(wallet), stage, since: now } });
/** Bỏ qua một màn, không có thưởng. Màn kiểm tra thì không bỏ qua được. */
export function skipLevel(wallet, id, now = Date.now()) {
  const level = levelNow(wallet);
  return level?.id === id && !level.last ? { ...wallet, road: { ...roadOf(wallet), skips: [...roadOf(wallet).skips, id], since: now } } : wallet;
}
/** Quay lại một màn đã bỏ qua trong chặng này. */
export function returnTo(wallet, id, now = Date.now()) {
  const road = roadOf(wallet);
  return road.skips.includes(id) && levelOf(id).stage === road.stage ? { ...wallet, road: { ...road, skips: road.skips.filter((one) => one !== id), since: now } } : wallet;
}

/** Cho qua mọi màn và chặng đã đủ điều kiện, mỗi màn, mỗi chặng trao rương một lần. Không có gì mới thì trả về chính ví cũ. */
export function payRoad(wallet, facts, now = Date.now()) {
  let next = wallet;
  for (let level = levelNow(next); level; level = levelNow(next)) {
    const road = roadOf(next);
    const day = dayKey(now);
    if (gateOf(level.stage, { ...facts, wallet: next }).open) {
      const paid = road.stages[level.stage + 1];
      const after = STAGES.findIndex((_, i) => i > level.stage && !road.stages[i + 1]);
      const gate = levelsIn(level.stage).at(-1);
      next = {
        ...next, road: { ...road, stage: after < 0 ? STAGES.length : after, since: now, cleared: { ...road.cleared, [gate.id]: day }, stages: { ...road.stages, [level.stage + 1]: paid ?? day } },
        chests: paid ? next.chests : [...next.chests, chest('road-stage', String(level.stage + 1), `Qua Chặng ${level.stage + 1} của lộ trình`, ROAD.stageChest)],
      };
    } else if (!level.last && isClear(statesOf(level, { ...facts, wallet: next }, road.since))) {
      next = { ...next, road: { ...road, since: now, cleared: { ...road.cleared, [level.id]: day } }, chests: [...next.chests, chest('road', level.id, `Qua màn ${level.number}, Chặng ${level.stage + 1}`, ROAD.levelChest)] };
    } else return next;
  }
  return next;
}

/* ---------- Xếp chặng ---------- */

/** Điểm ước chừng của một lần thi: điểm của cả đề, hoặc quy đổi từ phần trăm đúng của bài ngắn. Thiếu số liệu thì null. */
export function roughScore(mock) {
  if (mock.score) return mock.score.total;
  const [heard, read] = [percentIn(mock, LISTENING), percentIn(mock, READING)];
  return heard === null || read === null ? null : Math.round((scaled(heard) + scaled(read)) / 5) * 5;
}
/** Chặng hợp với một mức điểm. */
export const placeFor = (score) => { const at = STAGES.findIndex(({ to }) => score < to); return at < 0 ? STAGES.length - 1 : at; };
/** Lần thi gần nhất dùng để xếp chặng: { mock, score, stage }, hoặc undefined. */
export function placement({ mocks }) {
  const mock = mocks.findLast((one) => ['short', 'full'].includes(one.kind) && roughScore(one) !== null);
  return mock && { mock, score: roughScore(mock), stage: placeFor(roughScore(mock)) };
}

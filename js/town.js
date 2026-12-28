// TOEIC Town: gom các phần thành bài, giao bài cho nhân vật, cắt bài thành nhiệm vụ và ra câu hỏi. Không đụng tới DOM hay bộ nhớ.
// Mọi thứ tính lại từ dữ liệu đang có, nên tài liệu nạp thêm tự có nhiệm vụ.
import { bookOf } from './books.js';
import { TOWN } from './config.js';
import { EXAM_PARTS, groupsOf } from './exam.js';
import { dayKey, daysTo } from './game.js';
import { recallOf } from './memory.js';
import { GRAMMAR, OTHER, partKey } from './notebook.js';
import { askWord } from './practice.js';
import { isMastered, leftOf, shuffle, wordKey } from './study.js';
import { PEOPLE, TOPIC_ORDER, ZONES } from './town-cast.js';

/** Số câu phải đúng để qua một nhiệm vụ có `size` câu. */
export const needOf = (size) => Math.ceil(size * TOWN.pass - 1e-9);

/* ---------- Bài học ---------- */

// "LC 1. Tên bài - Part 1" và "LC 1. Tên bài" là phần bài tập và phần từ vựng của cùng một bài.
const PART_TAIL = /\s+[-–—:]\s+(?:part\s*\d.*|từ vựng(?=\s|$).*|chọn từ|vocabulary|words|exercises?|bài tập)$/iu;
export const lessonTitle = (title) => title.normalize('NFC').replace(PART_TAIL, '').trim();

/** Gom các nhóm câu thành nhiệm vụ: đủ `enough` câu thì sang nhiệm vụ mới. Nhóm chung một đoạn văn không bị tách. */
function pack(groups, enough) {
  const out = [];
  for (const group of groups) {
    if (out.length && out.at(-1).length < enough) out.at(-1).push(...group);
    else out.push([...group]);
  }
  return out;
}

/** Các nhiệm vụ của một bài: từ vựng trước, rồi tới câu hỏi theo từng part. Phần lẻ quá ít thì gộp vào nhiệm vụ đứng trước. */
function errandsOf({ words, questions }) {
  const blocks = pack(words.map((w) => [w]), TOWN.size).map((list) => ({ words: list, questions: [] }));
  for (const part of [GRAMMAR, ...EXAM_PARTS, OTHER]) {
    const groups = groupsOf(questions.filter((q) => partKey(q) === part));
    const enough = groups.some((group) => group.length > 1) ? TOWN.least : TOWN.size;
    blocks.push(...pack(groups, enough).map((list) => ({ words: [], questions: list })));
  }
  const out = [];
  for (const block of blocks) {
    const small = (x) => x && x.words.length + x.questions.length < TOWN.least;
    // Cộng dồn vào nhiệm vụ trước khi một trong hai còn quá ít câu.
    if (small(block) && out.length || small(out.at(-1))) {
      out.at(-1).words.push(...block.words);
      out.at(-1).questions.push(...block.questions);
    } else out.push(block);
  }
  return out;
}

/** Tên nhiệm vụ gắn với từ hoặc câu đầu tiên của nó, nên thêm bài hay chuyển phần không làm mất kết quả. */
const errandId = ({ words, questions }) => `quest:${(words[0] ?? questions[0]).id}`;

/** Các bài: [{ id, book, title, units, words, questions, errands }]. `units`: các phần, câu hỏi đã kèm đoạn văn. */
export function lessonsOf(units) {
  const lessons = new Map();
  for (const unit of units) {
    if (!unit.vocabulary.length && !unit.questions.length) continue;
    const [book, title] = [bookOf(unit), lessonTitle(unit.title)];
    const key = `${book}\n${title}`;
    if (!lessons.has(key)) lessons.set(key, { id: unit.unit_id, book, title, units: [], words: [], questions: [] });
    const lesson = lessons.get(key);
    lesson.units.push(unit.unit_id);
    lesson.words.push(...unit.vocabulary);
    lesson.questions.push(...unit.questions);
  }
  return [...lessons.values()].map((lesson) => {
    const list = errandsOf(lesson);
    lesson.errands = list.map((errand, i) => ({ ...errand, id: errandId(errand), lesson, number: i + 1, total: list.length }));
    return lesson;
  });
}

/* ---------- Giao bài cho nhân vật ---------- */

// Dấu * ở cuối: phía sau còn chữ cũng nhận, như "airline*" nhận "airlines".
const matcher = (topics) => new RegExp(`(?:^|[^\\p{L}])(?:${topics.map((t) => (t.endsWith('*') ? t.slice(0, -1) : `${t}(?!\\p{L})`)).join('|')})`, 'iu');
const byId = new Map(PEOPLE.map((person) => [person.id, person]));
const TOPICS = TOPIC_ORDER.map((id) => [byId.get(id), matcher(byId.get(id).topics)]);
/** Nhân vật hợp với chủ đề trong tên bài hoặc tên sách, hoặc undefined. */
export const personFor = (name) => TOPICS.find(([, test]) => test.test(name.normalize('NFC')))?.[0];

const OPEN_FIRST = PEOPLE.filter((person) => !ZONES[person.zone].pass).length;
const spread = (text) => [...text].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) % 9973, 7);

/**
 * Kế hoạch của cả thị trấn: { lessons, people }, `people`: Map id nhân vật → các bài. Bài được gắn thêm `person`.
 * Bài không có chủ đề thì chia lần lượt theo thứ tự trong sách, bắt đầu từ một nhân vật ở khu đã mở sẵn.
 */
export function planTown(units) {
  const lessons = lessonsOf(units);
  const people = new Map(PEOPLE.map((person) => [person.id, []]));
  const turns = new Map();
  for (const lesson of lessons) {
    lesson.person = personFor(lesson.title) ?? personFor(lesson.book);
    if (!lesson.person) {
      const turn = turns.get(lesson.book) ?? spread(lesson.book) % OPEN_FIRST;
      turns.set(lesson.book, turn + 1);
      lesson.person = PEOPLE[turn % PEOPLE.length];
    }
    people.get(lesson.person.id).push(lesson);
  }
  return { lessons, people };
}
export const lessonsIn = (plan, zone) => plan.lessons.filter((lesson) => lesson.person.zone === zone);

/* ---------- Tiến độ. `at`: { answers, cards, passes, usable, day }, `usable(q)`: máy này ra được câu đó không ---------- */

export const isDone = (errand, at) => (at.answers.get(errand.id)?.correct ?? 0) > 0;
const canDo = (errand, at) => errand.words.length > 0 || errand.questions.some(at.usable);
const waiting = (lesson, at) => lesson.errands.filter((errand) => !isDone(errand, at) && canDo(errand, at));

/** Việc đã xong trên số việc làm được trên máy này. */
export function countErrands(lessons, at) {
  let [done, total] = [0, 0];
  for (const lesson of lessons) {
    for (const errand of lesson.errands) {
      if (isDone(errand, at)) { done++; total++; } else if (canDo(errand, at)) total++;
    }
  }
  return { done, total };
}

/** Việc kế tiếp của một bài. Bài đã xong hết thì làm lại việc để lâu nhất. */
export function nextIn(lesson, at) {
  const lastAt = (errand) => at.answers.get(errand.id)?.last_at ?? 0;
  return waiting(lesson, at)[0] ?? lesson.errands.filter((errand) => canDo(errand, at)).sort((a, b) => lastAt(a) - lastAt(b))[0];
}
/** Việc một nhân vật sẽ nhờ: bài đang làm dở, rồi tới bài có nhiều từ đang học nhất, rồi theo thứ tự trong sách. undefined khi đã xong hết. */
export function nextErrand(lessons, at) {
  const open = lessons.filter((lesson) => waiting(lesson, at).length);
  const touched = (lesson) => Math.max(0, ...lesson.errands.map((errand) => at.answers.get(errand.id)?.last_at ?? 0));
  const known = (lesson) => (lesson.words.length ? lesson.words.filter((w) => at.cards.has(w.id)).length / lesson.words.length : 0);
  const [best] = open.map((lesson) => ({ lesson, touched: touched(lesson), known: known(lesson) })).sort((a, b) => b.touched - a.touched || b.known - a.known);
  return best && waiting(best.lesson, at)[0];
}

/* ---------- Thẻ mở khu ---------- */

export const isOpen = (zone, passes) => !ZONES[zone].pass || passes.includes(zone);
/** Đường tới một thẻ: { done, need }. Dữ liệu ít hơn số việc cần thì chỉ cần làm hết những việc đang có. */
export function passGoal(plan, zone, at) {
  const { done, total } = countErrands(ZONES[zone].pass.from.flatMap((from) => lessonsIn(plan, from)), at);
  const need = Math.min(TOWN.gate, total);
  return { done: Math.min(done, need), need };
}
/** Các khu vừa đủ điều kiện nhận thẻ. */
export function newPasses(plan, at) {
  const passes = [...at.passes];
  const won = [];
  for (const [zone, { pass }] of Object.entries(ZONES)) {
    if (isOpen(zone, passes) || !pass.from.every((from) => isOpen(from, passes))) continue;
    const { done, need } = passGoal(plan, zone, at);
    if (done < need) continue;
    passes.push(zone);
    won.push(zone);
  }
  return won;
}
/** Thẻ đang làm để lấy, hoặc undefined khi đã có đủ. */
export const nextPass = (passes) => Object.keys(ZONES).find((zone) => !isOpen(zone, passes));

/* ---------- Nhiệm vụ phụ ---------- */

/**
 * Các từ và câu từng sai, đã qua TOWN.sideDays ngày, theo khu có bảng tin: { khu: { words, questions } }.
 * Câu lấy từ sổ lỗi sai chung của app. Mỗi lần đúng thì hẹn lại, đủ số lần liên tiếp mới thôi. Khu chưa mở thì việc nằm ở văn phòng.
 */
export function sideWork(plan, at) {
  const out = Object.fromEntries(Object.keys(ZONES).filter((zone) => PEOPLE.some((who) => who.zone === zone)).map((zone) => [zone, { words: [], questions: [] }]));
  const ready = (row) => leftOf(row) > 0 && daysTo(dayKey(row.last_at), at.day) >= TOWN.sideDays;
  for (const { person: { zone }, words, questions } of plan.lessons) {
    const board = out[isOpen(zone, at.passes) ? zone : 'office'];
    board.words.push(...words.filter((w) => ready(at.answers.get(wordKey(w))) && !isMastered(at.cards.get(w.id))));
    board.questions.push(...questions.filter((q) => ready(at.answers.get(q.id)) && at.usable(q)));
  }
  return out;
}
/** Các câu đang chờ quay lại: { count, days }, `days`: còn mấy ngày nữa thì câu sớm nhất quay lại. */
export function sideSoon(plan, at) {
  const waits = plan.lessons.flatMap(({ words, questions }) => [
    ...words.filter((w) => !isMastered(at.cards.get(w.id))).map((w) => at.answers.get(wordKey(w))),
    ...questions.filter((q) => leftOf(at.answers.get(q.id)) && at.usable(q)).map((q) => at.answers.get(q.id))])
    .filter((row) => leftOf(row) > 0).map((row) => TOWN.sideDays - daysTo(dayKey(row.last_at), at.day)).filter((n) => n > 0);
  return { count: waits.length, days: waits.length ? Math.min(...waits) : 0 };
}
export const sizeOf = ({ words, questions }) => words.length + questions.length;

/** Một nhiệm vụ phụ từ `work` của một khu: các câu để lâu nhất, ít quá thì thêm vài từ sắp quên của khu đó. */
export function sideErrand(zone, work, plan, at) {
  const lastAt = (item) => at.answers.get(item.id)?.last_at ?? at.answers.get(wordKey(item))?.last_at ?? 0;
  const picked = new Set([...work.words, ...work.questions].sort((a, b) => lastAt(a) - lastAt(b)).slice(0, TOWN.size));
  const words = work.words.filter((w) => picked.has(w));
  const questions = work.questions.filter((q) => picked.has(q));
  if (picked.size < TOWN.least) {
    const weak = lessonsIn(plan, zone).flatMap((lesson) => lesson.words).filter((w) => at.cards.has(w.id) && !picked.has(w));
    words.push(...weak.sort((a, b) => recallOf(at.cards.get(a.id)) - recallOf(at.cards.get(b.id))).slice(0, TOWN.least - picked.size));
  }
  return { id: `quest:side:${at.day}:${zone}`, side: true, words, questions };
}

/* ---------- Câu hỏi ---------- */

const POOL = 500; // số từ lấy ra để chọn đáp án sai: đủ đa dạng mà điện thoại vẫn dựng câu tức thì

/**
 * Các câu của một nhiệm vụ: mỗi từ một câu, đổi lần lượt giữa nghĩa của từ, điền vào câu ví dụ và nghe rồi chọn từ; sau đó là câu trong sách.
 * Một câu về từ: { kind, type, word, choices, answer, parts }. Một câu trong sách: { kind: 'book', q }. `audio`: máy có đọc được tiếng Anh.
 */
export function buildErrand({ words, questions }, pool, { audio = true, usable = () => true } = {}) {
  const kinds = shuffle(['sense', 'cloze', audio ? 'pick' : 'recall']);
  const near = pool.length > POOL ? shuffle(pool).slice(0, POOL) : pool;
  const book = questions.filter(usable).map((q) => ({ kind: 'book', q }));
  const out = [];
  const asked = new Set();
  let before;
  do {
    before = out.length;
    for (const word of words) {
      if (asked.size >= words.length && out.length + book.length >= TOWN.least) break;
      for (let i = 0; i < kinds.length; i++) {
        const kind = kinds[(out.length + i) % kinds.length];
        const made = !out.some((step) => step.word === word && step.kind === kind) && askWord(kind, word, near);
        if (made) { out.push({ ...made, kind }); break; }
      }
      asked.add(word);
    }
  } while (out.length + book.length < TOWN.least && out.length > before); // tài liệu quá ngắn: hỏi lại từ đó bằng dạng khác
  return [...out, ...book];
}

const SMALL_WORDS = ['preposition', 'conjunction', 'pronoun'];
/** Các dạng thường gặp của một từ: số nhiều, thì quá khứ, thêm -ing. */
function formsOf(word) {
  const stem = word.replace(/e$/, '');
  return [word, `${word}s`, `${word}es`, `${word}d`, `${word}ed`, `${word}ing`, `${stem}ing`, ...(/[^aeiou]y$/.test(word) ? [`${word.slice(0, -1)}ies`, `${word.slice(0, -1)}ied`] : [])];
}
/** Tra từ: các từ trong kho từ vựng có mặt trong `text`, theo thứ tự xuất hiện. */
export function glossary(text, words, limit = 12) {
  const plain = ` ${text.toLowerCase().replace(/[^a-z'-]+/g, ' ')} `;
  const known = new Set(words.map((w) => w.word.trim().toLowerCase()));
  const found = new Map();
  for (const w of words) {
    const key = w.word.trim().toLowerCase();
    if (key.length < 4 || found.has(key) || SMALL_WORDS.includes(w.pos)) continue;
    const at = Math.min(...formsOf(key).filter((form) => form === key || !known.has(form)).map((form) => plain.indexOf(` ${form} `)).filter((i) => i >= 0));
    if (at < Infinity) found.set(key, { word: w, at });
  }
  return [...found.values()].sort((a, b) => a.at - b.at).slice(0, limit).map((x) => x.word);
}

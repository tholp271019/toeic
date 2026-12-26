// Dựng bài tập từ danh sách từ vựng. Không đụng tới DOM hay bộ nhớ.
import { FLIP, JUDGE, MATCH_BOARDS, MATCH_PAIRS, PRACTICE_SIZE } from './config.js';
import { findWord, shuffle } from './study.js';

/** Các dạng bài, theo thứ tự hiện trên trang Luyện tập. */
export const TYPES = {
  listen: { title: 'Nghe, chọn nghĩa', detail: 'Nghe một từ, chọn nghĩa đúng', audio: true },
  hear: { title: 'Nghe câu, điền từ', detail: 'Tìm từ còn thiếu trong câu', audio: true },
  dictate: { title: 'Nghe, ghép chữ', detail: 'Nghe một từ rồi ghép cách viết', audio: true },
  typing: { title: 'Nghe, gõ lại', detail: 'Nghe một từ rồi tự gõ bằng bàn phím', audio: true },
  cloze: { title: 'Điền vào câu', detail: 'Chọn từ hợp với chỗ trống' },
  match: { title: 'Nối cặp', detail: 'Nối từ với nghĩa' },
  spell: { title: 'Ghép chữ', detail: 'Nhìn nghĩa, ghép thành từ' },
  order: { title: 'Xếp câu', detail: 'Sắp các từ thành câu đúng' },
  judge: { title: 'Đúng hay sai', detail: `${JUDGE.size} câu thật nhanh, mỗi câu ${JUDGE.seconds} giây` },
  odd: { title: 'Từ khác loại', detail: 'Ba từ cùng từ loại, tìm từ còn lại' },
  flip: { title: 'Lật thẻ', detail: 'Nhớ vị trí, lật đúng từ và nghĩa' },
};

const keyOf = (w) => w.word.trim().toLowerCase();
const meanings = (w) => w.meaning_vi.toLowerCase().split(/[,;/()]/).map((s) => s.trim()).filter(Boolean);
export const sameMeaning = (a, b) => meanings(a).some((m) => meanings(b).includes(m));

function scramble(list) {
  if (new Set(list).size < 2) return [...list];
  let out;
  do out = shuffle(list); while (out.every((x, i) => x === list[i]));
  return out;
}

/** Từ yếu nhất trong số đã học đứng trước, rồi tới từ chưa học. Từ lặp ở nhiều phần chỉ lấy một lần. */
export function practiceOrder(words, cards) {
  const unique = new Map();
  for (const w of words) {
    const known = unique.get(keyOf(w));
    if (!known || (!cards.has(known.id) && cards.has(w.id))) unique.set(keyOf(w), w);
  }
  const all = [...unique.values()];
  const seen = shuffle(all.filter((w) => cards.has(w.id))).sort((a, b) => cards.get(a.id).box - cards.get(b.id).box);
  const fresh = all.filter((w) => !cards.has(w.id));
  const mixHead = (list) => [...shuffle(list.slice(0, 3 * PRACTICE_SIZE)), ...list.slice(3 * PRACTICE_SIZE)];
  return [...mixHead(seen), ...mixHead(fresh)];
}

/** Các từ dùng làm lựa chọn sai: khác nghĩa, và không phải gốc của chính từ cần tìm. */
function others(word, pool, hit = word.word) {
  const used = new Set([keyOf(word), hit.toLowerCase()]);
  return shuffle(pool).filter((w) => {
    if (used.has(keyOf(w)) || sameMeaning(w, word) || findWord(hit, w.word)) return false;
    used.add(keyOf(w));
    return true;
  });
}

const samePos = (word) => (a, b) => (b.pos === word.pos) - (a.pos === word.pos);

// Bài nghe câu: lựa chọn sai là các từ viết gần giống, để phải nghe kỹ.
function lookalike(word) {
  const target = keyOf(word);
  const shared = (a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n++; return n; };
  const reversed = (s) => [...s].reverse().join('');
  const score = (w) => 2 * shared(keyOf(w), target) + shared(reversed(keyOf(w)), reversed(target)) - Math.abs(keyOf(w).length - target.length);
  return (a, b) => score(b) - score(a);
}

function choice(type, word, wrong, text, extra) {
  if (!wrong.length) return null;
  const options = shuffle([word, ...wrong]);
  return { type, word, choices: options.map(text), answer: options.indexOf(word), ...extra };
}

function sentence(type, word, pool, pickWrong) {
  const parts = findWord(word.example_en, word.word);
  return parts && choice(type, word, pickWrong(others(word, pool, parts[1])), (w) => w.word, { parts });
}

const isLetter = (c) => /\p{L}/u.test(c);
// `slots`: null là ô cần điền, còn lại là ký tự cho sẵn (dấu cách, gạch nối).
function letters(type, word) {
  const target = [...word.word.trim()];
  const need = target.filter(isLetter);
  if (need.length < 2) return null;
  const extra = shuffle([...'aeiourstnlcdmp'].filter((c) => !need.includes(c))).slice(0, 2);
  return { type, word, target, slots: target.map((c) => (isLetter(c) ? null : c)), bank: scramble([...need, ...extra]) };
}

/* Từ khác loại: chỉ ra đề khi đuôi từ cho biết chắc từ lạc không thể thuộc từ loại của ba từ kia. */
const NOUN = /(tion|sion|ment|ness|ity|ance|ence|ship|ism|cy)$/;
const ADJECTIVE = /(ous|able|ible|ful|less|al|ive|ary|ory|ic)$/;
/** `SURE[a][b]`: đuôi của một từ loại `a` mà chắc chắn không dùng được như từ loại `b`. */
const SURE = {
  noun: { adjective: NOUN, adverb: NOUN, verb: /(ness|ity|ship|ism|cy)$/ },
  verb: { noun: /(ize|ify)$/, adjective: /(ize|ify)$/, adverb: /(ize|ify|ate)$/ },
  adjective: { noun: /(ous|ful|less|able|ible)$/, verb: ADJECTIVE, adverb: ADJECTIVE },
  adverb: { noun: /ly$/, verb: /ly$/, adjective: /ly$/ },
};
// Các từ tuy có đuôi đó mà dùng được ở nhiều từ loại.
const DOUBLE = new Set(['early', 'daily', 'weekly', 'monthly', 'yearly', 'quarterly', 'likely', 'only', 'variable', 'valuable', 'deductible', 'perishable', 'receivable', 'collectible']);
export const posOf = (w) => w.pos.trim().toLowerCase();
function oddOne(word, pool) {
  const [own, text] = [posOf(word), keyOf(word)];
  if (!SURE[own] || DOUBLE.has(text)) return null;
  const both = new Set(pool.filter((w) => keyOf(w) === text).map(posOf));
  for (const pos of shuffle(Object.keys(SURE[own]))) {
    if (!SURE[own][pos].test(text) || both.has(pos)) continue;
    const same = others(word, pool.filter((w) => posOf(w) === pos && (pos !== 'adverb' || /ly$/.test(keyOf(w))))).slice(0, 3);
    if (same.length === 3) return choice('odd', word, same, (w) => w.word, { pos, own, others: same });
  }
  return null;
}
/** Một câu đúng hay sai: từ này có nghĩa là `shown` không. */
function judge(word, pool) {
  const [wrong] = shuffle(others(word, pool).sort(samePos(word)).slice(0, 6));
  const truth = !wrong || Math.random() < 0.5;
  return { type: 'judge', word, truth, shown: truth ? word.meaning_vi : wrong.meaning_vi };
}

const MAKERS = {
  listen: (word, pool) => choice('listen', word, others(word, pool).sort(samePos(word)).slice(0, 3), (w) => w.meaning_vi),
  hear: (word, pool) => sentence('hear', word, pool, (list) => shuffle(list.sort(lookalike(word)).slice(0, 6)).slice(0, 3)),
  cloze: (word, pool) => sentence('cloze', word, pool, (list) => list.sort(samePos(word)).slice(0, 3)),
  dictate: (word) => letters('dictate', word),
  typing: (word) => (keyOf(word).length > 2 ? { type: 'typing', word } : null),
  judge,
  odd: oddOne,
  spell: (word) => letters('spell', word),
  order(word) {
    const [, body, end] = /^(.*?)([.!?]*)$/s.exec(word.example_en.trim());
    const target = body.split(/\s+/);
    if (target.length < 4 || target.length > 10) return null;
    return { type: 'order', word, target, end, slots: target.map(() => null), bank: scramble(target) };
  },
};

/**
 * Một câu hỏi về một từ cho TOEIC Town, hoặc null khi không dựng được. `kind`: 'sense' đọc từ rồi chọn nghĩa,
 * 'cloze' điền từ vào câu ví dụ, 'pick' nghe rồi chọn từ, 'recall' đọc nghĩa rồi chọn từ.
 */
export function askWord(kind, word, pool) {
  if (kind === 'cloze') return MAKERS.cloze(word, pool);
  const wrong = others(word, pool);
  if (kind === 'pick') return choice(kind, word, shuffle(wrong.sort(lookalike(word)).slice(0, 6)).slice(0, 3), (w) => w.word);
  return choice(kind, word, wrong.sort(samePos(word)).slice(0, 3), (w) => (kind === 'sense' ? w.meaning_vi : w.word));
}

/** Một câu chọn nghĩa cho thử thách tính giờ, hoặc null khi không đủ lựa chọn sai. */
export const quickChoice = (word, pool) => MAKERS.listen(word, pool);

function board(words, type = 'match') {
  const pairs = type === 'flip' ? FLIP.pairs : MATCH_PAIRS;
  const picked = [];
  for (const w of words) {
    if (picked.length < pairs && !picked.some((p) => sameMeaning(p, w) || keyOf(p) === keyOf(w))) picked.push(w);
  }
  if (picked.length < 2) return null;
  return type === 'flip' ? { type, words: picked, cards: scramble(picked.flatMap((word) => [{ word, side: 'en' }, { word, side: 'vi' }])) }
    : { type, words: picked, meanings: scramble(picked) };
}
/** Nghĩa ngắn của một từ, để vừa một thẻ nhỏ. */
export const shortMeaning = (w) => w.meaning_vi.split(/[;,(]/)[0].trim() || w.meaning_vi;

/**
 * Một lượt bài tập. `type` là một dạng trong TYPES hoặc "mix"; `pool` là nguồn cho các lựa chọn sai.
 * `repeat`: ít từ thì hỏi lại từ đó bằng dạng khác cho đủ lượt.
 */
export function buildPractice(type, words, pool, { cards = new Map(), audio = true, repeat = false } = {}) {
  let list = practiceOrder(words, cards);
  if (type === 'match' || type === 'flip') {
    const boards = [];
    while (boards.length < (type === 'flip' ? FLIP.boards : MATCH_BOARDS)) {
      const next = board(list, type);
      if (!next) break;
      boards.push(next);
      list = list.filter((w) => !next.words.includes(w));
    }
    return boards;
  }

  const mixed = type === 'mix';
  // Lượt trộn không bắt gõ bàn phím.
  const types = mixed ? shuffle(Object.keys(MAKERS).filter((t) => t !== 'typing' && (audio || !TYPES[t].audio))) : [type];
  const paired = mixed && list.length >= (repeat ? MATCH_PAIRS : PRACTICE_SIZE);
  const size = paired ? PRACTICE_SIZE - 1 : type === 'judge' ? JUDGE.size : PRACTICE_SIZE;
  const out = [];
  const asked = new Set();
  let before;
  do {
    before = out.length;
    for (const word of list) {
      if (out.length === size) break;
      for (let i = 0; i < types.length; i++) {
        const next = types[(out.length + i) % types.length];
        const made = !asked.has(next + word.id) && MAKERS[next](word, pool);
        if (made) { out.push(made); asked.add(next + word.id); break; }
      }
    }
  } while (repeat && out.length < size && out.length > before);
  // Lượt trộn khép lại bằng một bảng nối cặp, ôn lại chính các từ vừa gặp.
  if (paired && out.length === size) out.push(board(out.map((ex) => ex.word)));
  return out.filter(Boolean);
}

const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Từ gõ vào có đúng không: bỏ qua chữ hoa, dấu gạch nối và khoảng trắng thừa. */
export const isTyped = (word, text) => plain(word.word) === plain(text);

/* ---------- Điểm của một lượt ---------- */

/** Hệ số của bài đúng thứ `run` liên tiếp: cứ ba bài liền thì tăng một, tối đa 4. */
export const timesOf = (run) => Math.min(4, 1 + Math.floor(run / 3));
/** { score, run, best }: điểm, số bài đang đúng liên tiếp, và chuỗi dài nhất. `results`: đúng hay sai của các bài đã làm. */
export function scoreOf(results) {
  const at = { score: 0, run: 0, best: 0 };
  for (const right of results) {
    at.run = right ? at.run + 1 : 0;
    at.best = Math.max(at.best, at.run);
    if (right) at.score += 10 * timesOf(at.run);
  }
  return at;
}

/** Bài thay thế khi không nghe được. */
export const withoutAudio = (exercise, pool) => (TYPES[exercise.type].audio
  ? MAKERS.cloze(exercise.word, pool) ?? MAKERS.spell(exercise.word) ?? exercise : exercise);

/** `placed`: chỉ số các mảnh trong `bank`, theo thứ tự đã đặt. */
export function isArranged(exercise, placed) {
  let next = 0;
  const made = exercise.slots.map((slot) => slot ?? exercise.bank[placed[next++]]);
  return made.every((piece, i) => piece === exercise.target[i]);
}

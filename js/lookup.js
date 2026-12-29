// Tra nghĩa của một từ trong câu: tìm từ gốc, cụm từ chứa nó, và câu chứa nó. Không đụng tới DOM hay bộ nhớ.

const WORD = /[a-zà-ÿ]+(?:['’][a-z]+)*/gi;
const POS = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb', p: 'preposition', c: 'conjunction', o: 'pronoun', h: 'phrase' };
const plain = (text) => text.toLowerCase().replace(/’/g, "'");

// Dạng bất quy tắc: "gốc dạng dạng", mỗi nhóm cách nhau dấu phẩy.
const ODD = new Map();
for (const group of `be am is are was were been being,have has had having,do does did done,go goes went gone,make made,take took taken,get got gotten,give gave given,come came,see saw seen,know knew known,think thought,say said,
tell told,find found,leave left,feel felt,keep kept,hold held,bring brought,buy bought,sell sold,send sent,spend spent,build built,lend lent,bend bent,lose lost,pay paid,lay laid,lie lay lain lying,meet met,read read,lead led,run ran,sit sat,stand stood,
understand understood,write wrote written,speak spoke spoken,break broke broken,choose chose chosen,drive drove driven,ride rode ridden,rise rose risen,fly flew flown,grow grew grown,draw drew drawn,show shown,throw threw thrown,begin began begun,drink drank drunk,
sing sang sung,swim swam swum,ring rang rung,eat ate eaten,fall fell fallen,forget forgot forgotten,wear wore worn,tear tore torn,teach taught,catch caught,hang hung,win won,sleep slept,sweep swept,hear heard,mean meant,deal dealt,become became,
wake woke woken,hide hid hidden,shake shook shaken,seek sought,prove proven,withdraw withdrew withdrawn,overlook overlooked,undergo underwent undergone,undertake undertook undertaken,oversee oversaw overseen,tie tying,die dying,fight fought,feed fed,shoot shot,
man men,woman women,child children,person people,foot feet,tooth teeth,shelf shelves,knife knives,life lives,wife wives,half halves,leaf leaves,good better best,bad worse worst,far farther further farthest furthest,little less least,analysis analyses,criterion criteria`.split(/,\s*/)) {
  const [root, ...forms] = group.split(' ');
  for (const form of forms) ODD.set(form, [...(ODD.get(form) ?? []), root]);
}

const ENDINGS = [['ies', 'y'], ['ied', 'y'], ['s', ''], ['es', ''], ['ed', 'e'], ['ed', ''], ['ing', 'e'], ['ing', ''], ['ily', 'y'], ['ly', ''], ['ly', 'le']];
const DEGREES = [['ier', 'y'], ['iest', 'y'], ['er', 'e'], ['er', ''], ['est', 'e'], ['est', '']]; // chỉ đúng với tính từ: "officer" không phải là "office"
const undouble = (stem) => (/([b-df-hj-np-tv-z])\1$/.test(stem) ? stem.slice(0, -1) : null);

function cutBy(list, word) {
  return list.filter(([end]) => word.endsWith(end) && word.length - end.length > 1 && !(end === 's' && word.endsWith('ss'))).flatMap(([end, back]) => {
    const stem = word.slice(0, -end.length);
    return [stem + back, !back && end !== 's' ? undouble(stem) : null].filter(Boolean);
  });
}

/** Các dạng gốc có thể có của một từ, dạng chắc nhất đứng đầu: { odd, even, degree }. */
export function rootsOf(text) {
  const word = plain(text).replace(/'(?:s|ll|re|ve|d|m)$/, '');
  return { word, odd: ODD.get(word) ?? [], even: cutBy(ENDINGS, word), degree: cutBy(DEGREES, word) };
}

const readCommon = (text) => text.split('\n').map((line) => line.split('|')).map(([word, pos, meaning_vi]) => ({ word, pos: POS[pos], meaning_vi, ipa: '' }));

/** Mục lục để tra. `words`: từ vựng trong app, đứng trước; `common`: từ điển đi kèm, xem js/common-words.js. */
export function makeIndex(words, common = '') {
  const singles = new Map();
  const phrases = new Map(); // từ đầu của cụm → các cụm
  for (const entry of [...words, ...(common ? readCommon(common) : [])]) {
    const tokens = (plain(entry.word).match(WORD) ?? []);
    if (tokens.length > 2 && tokens[0] === 'be') tokens.shift(); // "be eligible for" thì tìm "eligible for"
    if (!tokens.length) continue;
    const [map, value] = tokens.length === 1 ? [singles, entry] : [phrases, { entry, tokens }];
    map.set(tokens[0], [...(map.get(tokens[0]) ?? []), value]);
  }
  return { singles, phrases };
}

const once = (list) => list.filter((a, i) => list.findIndex((b) => plain(a.word) === plain(b.word) && a.pos === b.pos && a.meaning_vi === b.meaning_vi) === i);
const allRoots = (text) => { const { word, odd, even } = rootsOf(text); return [plain(text), word, ...odd, ...even]; };
const MOST = 5;

/** Nghĩa của từ thứ `at` trong dãy `tokens`: cụm từ chứa nó trước, rồi tới chính nó, rồi tới dạng gốc. Không có thì trả về mảng rỗng. */
export function lookUp({ singles, phrases }, tokens, at) {
  const found = [];
  for (let start = Math.max(0, at - 4); start <= at; start += 1) {
    for (const first of new Set(allRoots(tokens[start]))) {
      for (const { entry, tokens: parts } of phrases.get(first) ?? []) {
        if (start + parts.length > at && parts.every((part, i) => tokens[start + i] && allRoots(tokens[start + i]).includes(part))) found.push(entry);
      }
    }
  }
  const { word, odd, even, degree } = rootsOf(tokens[at]);
  const get = (key) => singles.get(key) ?? [];
  const exact = [...get(plain(tokens[at])), ...(word === plain(tokens[at]) ? [] : get(word)), ...odd.flatMap(get)];
  const guess = () => even.map(get).find((list) => list.length) ?? degree.map((key) => get(key).filter((e) => /^adj/i.test(e.pos))).find((list) => list.length) ?? [];
  return once([...found, ...(exact.length ? exact : guess())]).slice(0, MOST);
}

/** Nghĩa của đúng cụm từ thứ `from` tới `to`. Một từ thì tra như thường. */
export function lookPhrase(index, tokens, from, to) {
  if (from === to) return lookUp(index, tokens, from);
  const fits = (start) => allRoots(tokens[start]).flatMap((first) => index.phrases.get(first) ?? [])
    .filter(({ tokens: parts }) => parts.length === to - start + 1 && parts.every((part, i) => allRoots(tokens[start + i]).includes(part))).map(({ entry }) => entry);
  const be = to - from > 1 && allRoots(tokens[from]).includes('be'); // "are eligible for" là "be eligible for"
  return once([...fits(from), ...(be ? fits(from + 1).filter((entry) => /^be /i.test(entry.word)) : [])]).slice(0, MOST);
}

const REACH = 5;
/** Đoạn chữ quanh từ thứ `at` có thể ghép thành cụm: [từ đầu, từ cuối]. Dừng ở dấu câu, chữ số, chỗ trống và chỗ xuống dòng. */
export function reachOf(text, words, at) {
  const joined = (i) => /^(?:[^\S\n]+|-)$/.test(text.slice(words[i].end, words[i + 1].start));
  let [from, to] = [at, at];
  while (from > 0 && at - from < REACH && joined(from - 1)) from -= 1;
  while (to < words.length - 1 && to - at < REACH && joined(to)) to += 1;
  return [from, to];
}

/** Các từ trong đoạn chữ: [{ text, start, end }]. */
export const wordsAt = (text) => [...text.matchAll(WORD)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }));

/** Câu có nhắc tới từ này không, kể cả dạng đã chia. */
export const mentions = (text, word) => { const [first] = plain(word).match(WORD) ?? []; return wordsAt(text).some((w) => allRoots(w.text).includes(first)); };

/** Câu chứa vị trí `at`. Chỗ còn trống thì điền `fill`, không có thì thay bằng dấu ba chấm. */
export function sentenceAt(text, at, fill) {
  let [start, end] = [0, text.length];
  for (const m of text.matchAll(/[.!?]["”)]?\s+|\n+/g)) {
    if (/\b(?:Mr|Ms|Mrs|Dr|St|No|Inc|Ltd|Co|[ap]\.m|[A-Z])$/.test(text.slice(0, m.index)) && !m[0].includes('\n')) continue; // dấu chấm của chữ viết tắt
    if (m.index + m[0].length <= at) start = m.index + m[0].length;
    else if (m.index >= at) { end = m.index + m[0].trimEnd().length; break; }
  }
  return text.slice(start, end).replace(/_{2,}(?:\s*\(\d+\))?/g, fill ?? '…').replace(/^\s*[WM]\d?:\s*/, '').replace(/\s+/g, ' ').trim();
}

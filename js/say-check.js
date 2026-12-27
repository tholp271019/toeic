// Luật chấm của Nói thử: so chữ máy nghe ra với từ hoặc câu đúng, tìm chỗ lệch và âm cần luyện. Không đụng tới DOM hay bộ nhớ.

/* ---------- Đưa hai bên về cùng một cách viết ---------- */

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const numberWords = (n) => (n < 20 ? ONES[n] : n === 100 ? 'one hundred' : TENS[Math.floor(n / 10) - 2] + (n % 10 ? ` ${ONES[n % 10]}` : ''));

// Đọc giống hệt nhau, hoặc chỉ khác cách viết Anh và Mỹ. Máy nghe ra chữ nào trong nhóm cũng là đúng.
const SAME = `to two too|for four|one won|eight ate|see sea|meet meat|week weak|right write|know no|knew new|here hear|there their they're|buy by bye|son sun|hour our|sale sail|mail male|wait weight|way weigh|whole hole
  piece peace|plane plain|pair pear|wear where|weather whether|would wood|road rode|read red|flour flower|break brake|cell sell|cent sent scent|site sight cite|steel steal|principal principle|stationary stationery|be bee|sea see|eye i|aisle isle
  board bored|brake break|dear deer|fair fare|great grate|heel heal|made maid|pail pale|passed past|poor pour|rain reign|role roll|root route|sew so sow|some sum|tale tail|waist waste|which witch|wine whine|allowed aloud|higher hire|led lead|threw through|blew blue
  color colour|center centre|favorite favourite|organize organise|realize realise|check cheque|program programme|theater theatre|labor labour|gray grey|okay ok|mister mr|doctor dr|missus mrs`
  .split(/[|\n]/).map((group) => group.trim().split(/\s+/));
const HEAD = new Map();
for (const group of SAME) for (const word of group) if (!HEAD.has(word)) HEAD.set(word, HEAD.get(group.find((w) => HEAD.has(w))) ?? group[0]);
const headOf = (word) => HEAD.get(word) ?? word;

/** Các từ của một đoạn, viết thường, không dấu câu, số từ 0 tới 100 viết bằng chữ. */
export const wordsOf = (text) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/%/g, ' percent ').replace(/&/g, ' and ')
  .replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have')
  .replace(/(?<![\d.,:])\d{1,3}(?![\d.,:]*\d)/g, (n) => (Number(n) <= 100 ? numberWords(Number(n)) : n))
  .replace(/[^a-z0-9']+/g, ' ').replace(/(^|\s)'+|'+(?=\s|$)/g, '$1').trim().split(/\s+/).filter(Boolean);
/** Mã của một từ hoặc câu trong kho kết quả. */
export const talkKey = (text) => `talk:${wordsOf(text).join(' ')}`;

/* ---------- Dóng hai dãy với nhau ---------- */

/** Dãy con chung dài nhất: các cặp [vị trí bên a, vị trí bên b]. */
function align(a, b) {
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) pairs.push([i++, j++]);
    else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

const LETTERS = /tch|sch|th|sh|ch|ph|ck|ng|qu|wh|ee|ea|oo|ou|ow|oa|ai|ay|oy|oi|au|aw|ie|([bcdfghjklmnpqrstvwxz])\1|./g;
const chunks = (word) => word.match(LETTERS) ?? [];

// [chữ trong từ đúng, chữ máy nghe ra, âm cần luyện]. Hàng đứng trước được xét trước.
const MIXES = [
  [/^th$/, /^(?:s|ss|t|tt|f|c)$/, 'θ'], [/^th$/, /^(?:d|z|v)$/, 'ð'], [/^sh$/, /^(?:s|ss|c|ch)$/, 'ʃ'], [/^t?ch$/, /^(?:sh|s|t|j)$/, 'tʃ'], [/^(?:j|g)$/, /^(?:z|ch|y|s)$/, 'dʒ'],
  [/^(?:s|ss|c)$/, /^(?:sh|th|z)$/, 's'], [/^z$/, /^(?:s|ss|j)$/, 'z'], [/^v$/, /^(?:b|w|f|d|y)$/, 'v'], [/^(?:w|wh)$/, /^(?:v|g|r)$/, 'w'], [/^(?:f|ph)$/, /^(?:p|v|h)$/, 'f'],
  [/^r+$/, /^(?:l+|z|w|d)$/, 'r'], [/^l+$/, /^(?:r+|n+)$/, 'l'], [/^n+$/, /^(?:l+|m|ng)$/, 'n'], [/^ng$/, /^n$/, 'ŋ'], [/^p+$/, /^(?:b|f)$/, 'p'], [/^b+$/, /^(?:p|v)$/, 'b'], [/^t+$/, /^(?:d|th|ch)$/, 't'], [/^d+$/, /^(?:t|th)$/, 'd'], [/^(?:k|ck)$/, /^g$/, 'k'], [/^g$/, /^(?:k|c|ck)$/, 'ɡ'],
  [/^(?:ee|ea|ie)$/, /^(?:i|e)$/, 'iː'], [/^i$/, /^(?:ee|ea|e|ie)$/, 'ɪ'], [/^a$/, /^(?:e|u|o)$/, 'æ'], [/^e$/, /^(?:a|i|ai)$/, 'e'], [/^u$/, /^(?:a|o|oo)$/, 'ʌ'], [/^oo$/, /^(?:u|o)$/, 'uː'], [/^oa$/, /^(?:o|au|aw|ou)$/, 'oʊ'], [/^(?:ai|ay)$/, /^(?:e|a|i)$/, 'eɪ'],
];

/** Chỗ lệch của một từ: { bits: [[chữ, đúng không]], ipa, end }. `ipa`: âm cần luyện, `end`: phần cuối từ bị nuốt. */
export function wordGap(word, heard) {
  const [a, b] = [chunks(word), chunks(heard)];
  const pairs = align(a, b);
  const met = new Set(pairs.map(([i]) => i));
  const bits = a.map((text, i) => [text, met.has(i)]);
  const tail = heard.length > 1 && word.startsWith(heard) ? word.slice(heard.length) : '';
  if (/^(?:e?s|e?d|[^aeiou]{1,3}e?)$/.test(tail)) return { bits: [[heard, true], [tail, false]], end: tail };
  if (pairs.length < a.length / 2) return { bits: a.map((text) => [text, true]) }; // nghe ra một từ khác hẳn thì không đoán âm nào
  // Chỗ lệch đầu tiên: các chữ nằm giữa hai cặp khớp liền nhau.
  let [i, j] = [0, 0];
  for (const [x, y] of [...pairs, [a.length, b.length]]) {
    if (x > i || y > j) {
      const [want, got] = [a[i], b[j]];
      const mix = x > i && y > j && MIXES.find(([left, right]) => left.test(want) && right.test(got));
      if (mix) return { bits, ipa: mix[2] };
      if (x > i) break;
    }
    [i, j] = [x + 1, y + 1];
  }
  return { bits };
}

/* ---------- Chấm ---------- */

const LONG = 4;    // từ chừng này từ trở lên là câu, chấm theo từng từ
const NEARLY = 0.7; // câu khớp từ chừng này thì là gần đúng
const heads = (words) => words.map(headOf);
/** Trong đoạn nghe được có trọn cụm cần đọc không, thừa tối đa hai từ, như "a sheep". */
function holds(want, got) {
  if (got.length > want.length + 2) return want.join('') === got.join('');
  return want.join('') === got.join('') || got.some((_, i) => want.every((word, n) => got[i + n] === word));
}

/**
 * Chấm một lần đọc. `texts`: những gì máy nghe ra, chắc nhất đứng đầu. `rival`: từ dễ lẫn đang học cùng cặp.
 * Trả về { state, heard, marks, gap }. `state`: 'right', 'close' hoặc 'wrong'. `marks`: [[từ, đúng không]] của câu, `gap`: xem wordGap, chỉ có với một từ.
 */
export function judge(target, texts, rival) {
  const words = wordsOf(target);
  const want = heads(words);
  const said = texts.map((text) => ({ text: text.trim(), words: wordsOf(text) })).filter((one) => one.words.length);
  if (!said.length || !want.length) return null;
  const [first] = said;
  if (words.length >= LONG) {
    const tries = said.map((one) => ({ ...one, met: new Set(align(want, heads(one.words)).map(([i]) => i)) }));
    const best = tries.reduce((a, b) => (b.met.size > a.met.size ? b : a));
    const share = best.met.size / want.length;
    return { state: share === 1 ? 'right' : share >= NEARLY ? 'close' : 'wrong', heard: best.text, marks: words.map((word, i) => [word, best.met.has(i)]) };
  }
  const mixed = rival && holds(heads(wordsOf(rival)), heads(first.words)); // máy nghe rõ ra từ kia thì không châm chước
  if (holds(want, heads(first.words)) && !mixed) return { state: 'right', heard: first.text };
  const close = !mixed && said.some((one) => holds(want, heads(one.words)));
  const gap = words.length === 1 && first.words.length === 1 ? wordGap(words[0], first.words[0]) : undefined;
  return { state: close ? 'close' : 'wrong', heard: first.text, ...(gap && { gap }), ...(words.length > 1 && { marks: words.map((word, i) => [word, align(want, heads(first.words)).some(([x]) => x === i)]) }) };
}

const TIPS = {
  θ: 'Đặt đầu lưỡi giữa hai hàm răng rồi thổi hơi, cổ họng không rung.', ð: 'Đặt đầu lưỡi giữa hai hàm răng, cổ họng rung.', ʃ: 'Chu môi, thổi hơi dài như ra hiệu im lặng.', tʃ: 'Chặn hơi rồi bật ra, môi hơi chu.', dʒ: 'Như /tʃ/ nhưng cổ họng rung.',
  s: 'Răng khép hờ, xì hơi thẳng, môi không chu.', z: 'Như /s/ nhưng cổ họng rung.', v: 'Răng trên chạm môi dưới, cổ họng rung.', w: 'Chu tròn môi rồi mở nhanh, răng không chạm môi.', f: 'Răng trên chạm môi dưới rồi thổi hơi.',
  r: 'Cong lưỡi về sau, lưỡi không chạm vòm miệng.', l: 'Đầu lưỡi chạm sau răng cửa trên.', n: 'Đầu lưỡi chạm sau răng cửa trên, hơi ra mũi.', ŋ: 'Cuống lưỡi nâng lên, hơi ra mũi.', p: 'Mím môi rồi bật hơi mạnh, cổ họng không rung.', b: 'Mím môi rồi bật ra, cổ họng rung.',
  t: 'Đầu lưỡi chạm sau răng cửa trên rồi bật hơi.', d: 'Như /t/ nhưng cổ họng rung.', k: 'Cuống lưỡi chặn hơi rồi bật ra, cổ họng không rung.', ɡ: 'Như /k/ nhưng cổ họng rung.',
  iː: 'Kéo hai khóe miệng sang hai bên, đọc dài.', ɪ: 'Thả lỏng môi, đọc thật ngắn, nằm giữa "i" và "ê".', æ: 'Mở miệng rộng, nằm giữa "a" và "e".', e: 'Miệng mở vừa, đọc ngắn như "e".', ʌ: 'Miệng mở nhẹ, đọc ngắn như "ă" hoặc "â".', uː: 'Chu tròn môi, đọc dài.', oʊ: 'Bắt đầu từ "ô" rồi khép tròn môi về "u".', eɪ: 'Bắt đầu từ "ê" rồi lướt về "i".',
};
/** Lời khuyên cho chỗ lệch: { title, text, ipa }, hoặc null khi không rõ lệch ở âm nào. */
export function adviceFor({ ipa, end } = {}) {
  if (ipa) return { ipa, title: `Luyện âm /${ipa}/`, text: TIPS[ipa] };
  if (!end) return null;
  if (/^e?s$/.test(end)) return { title: 'Thiếu âm cuối s', text: 'Đọc rõ /s/, /z/ hoặc /ɪz/ ở cuối từ. TOEIC hay hỏi số ít, số nhiều ở chỗ này.' };
  if (/^e?d$/.test(end)) return { title: 'Thiếu âm cuối ed', text: 'Đọc rõ /t/, /d/ hoặc /ɪd/ ở cuối từ.' };
  return { title: `Thiếu âm cuối "${end}"`, text: 'Tiếng Việt hay nuốt âm cuối. Bật nhẹ hơi ở cuối từ.' };
}

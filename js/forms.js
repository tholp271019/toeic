// Dạng câu hỏi trong từng part, suy ra từ câu hỏi và các đáp án. Không đụng tới DOM hay bộ nhớ.

const words = (text) => text.split(/\s+/).filter(Boolean);
const set = (text) => new Set(words(text));

/* ---------- Part 5 và 6: các đáp án khác nhau ở điểm nào ---------- */

const PRONOUNS = set(`i me my mine myself you your yours yourself yourselves he him his himself she her hers herself it its itself we us our ours ourselves
  they them their theirs themselves one ones oneself one's other others another each-other one-another the-other the-others this that these those
  someone somebody anyone anybody everyone everybody no-one nobody none something anything everything nothing it's who's they're`);
const RELATIVES = set('who whom whose which that what where when why how whoever whomever whichever whatever whenever wherever however in-which to-which for-which with-whom of-which of-whom by-which at-which on-which from-which');
const AMOUNTS = set(`every each all any some few a-few little a-little many much several most almost both either neither enough a-lot a-lot-of lots-of a-number-of the-number-of
  a-great-deal a-great-deal-of fewer less more least half none no most-of all-of each-of some-of any-of many-of much-of one-of plenty-of whole entire`);
const PREPOSITIONS = set(`about above across after against along alongside amid among around as at before behind below beneath beside besides between beyond by concerning despite down during
  except for from in inside into like near of off on onto opposite out outside over past per regarding since through throughout till to toward towards under underneath until unto up upon versus via with within without
  according-to ahead-of apart-from aside-from as-for as-of as-to because-of by-means-of close-to due-to except-for in-addition-to in-case-of in-charge-of in-front-of in-favor-of in-spite-of in-terms-of in-place-of in-accordance-with
  in-light-of in-response-to in-regard-to in-regards-to in-compliance-with in-the-event-of instead-of next-to on-account-of on-behalf-of on-top-of out-of owing-to prior-to pursuant-to regardless-of thanks-to up-to with-regard-to with-respect-to
  as-a-result-of along-with together-with such-as rather-than other-than contrary-to on-to in-to following including excluding notwithstanding subsequent-to by-way-of for-the-sake-of at-the-end-of from-now-on`);
const LINKERS = set(`and but or nor so yet because although though even-though whereas while if unless whether once when as-soon-as as-long-as as-if as-though so-that so-as-to in-order-to in-order-that such-that provided provided-that providing
  given-that assuming assuming-that considering considering-that supposing now-that in-case in-that except-that even-if only-if but-also not-only both either neither not as-well-as as-well both-and then than
  however therefore moreover furthermore nevertheless nonetheless otherwise meanwhile consequently accordingly thus hence likewise similarly besides instead in-addition in-contrast on-the-other-hand for-example for-instance in-fact
  as-a-result in-other-words afterward afterwards by-the-time every-time each-time the-moment in-the-meantime above-all after-all even-so if-so if-not lest whenever wherever whatever whoever no-matter as-far-as in-conclusion still
  since after before until till as that which what how where who whom whose also too indeed additionally finally because-of despite in-spite-of`);

const plain = (choice) => choice.trim().toLowerCase().replace(/[’]/g, "'").replace(/^[.,;:]+|[.,;:]+$/g, '');
const keyed = (choice) => plain(choice).replace(/\s*(?:\.\.\.|…|~|-)\s*/g, ' ').trim().replace(/\s+/g, '-');

const AUXILIARY = set('am is are was were be been being has have had having do does did will would shall should can could may might must to not having get got');
const IRREGULAR = [
  'begin began begun beginning', 'break broke broken', 'bring brought', 'build built', 'buy bought', 'catch caught', 'choose chose chosen choice', 'come came', 'cost costs', 'cut cuts', 'deal dealt', 'draw drew drawn', 'drive drove driven',
  'eat ate eaten', 'fall fell fallen', 'feel felt', 'find found', 'fly flew flown', 'forget forgot forgotten', 'get got gotten', 'give gave given', 'go went gone goes', 'grow grew grown growth', 'hold held', 'keep kept', 'know knew known',
  'lead led', 'leave left', 'lend lent', 'lose lost loss', 'make made', 'mean meant', 'meet met', 'pay paid', 'put puts', 'read reads', 'rise rose risen', 'run ran', 'say said', 'see saw seen', 'sell sold', 'send sent', 'set sets', 'show shown',
  'speak spoke spoken', 'spend spent', 'stand stood', 'take took taken', 'teach taught', 'tell told', 'think thought', 'understand understood', 'win won', 'write wrote written', 'wear wore worn', 'arise arose arisen', 'become became', 'strike struck', 'seek sought',
].map(words);
const VERB_ENDINGS = /(?:ed|ing|s|es)$/;
// Đuôi của danh từ, tính từ, trạng từ: có đuôi này trong các đáp án cùng gốc thì câu hỏi về từ loại.
const NAMED_ENDINGS = /(?:ly|tion|sion|ment|ness|ity|ance|ence|ancy|ency|ship|ive|ives|ous|ful|less|able|ible|al|als|ic|ics|ant|ent|er|ers|or|ors|ist|ists|ary|ory|ure|ism|tions|sions|ments|ances|ences|ities)$/;

const irregularOf = (word) => IRREGULAR.find((forms) => forms.some((form) => word === form || (VERB_ENDINGS.test(word) && word.startsWith(form.replace(/e$/, '')) && word.length - form.length <= 4)));
const shared = (a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n++; return n; };
/** Từ mang nghĩa trong một đáp án: bỏ các trợ động từ đứng trước ("has been sent" còn "sent"). */
function core(choice) {
  const list = plain(choice).split(/\s+/);
  const kept = list.filter((w) => !AUXILIARY.has(w));
  return kept.length ? kept.at(-1) : list.at(-1);
}
function sameRoot(a, b) {
  if (a === b) return true;
  const [x, y] = [irregularOf(a), irregularOf(b)];
  if (x && x === y) return true;
  const need = Math.max(3, Math.min(a.length, b.length) - 3);
  return shared(a, b) >= Math.min(need, 6);
}

function grammarOf({ choices, answer_index: right }) {
  const keys = choices.map(keyed);
  const plains = choices.map(plain);
  const all = (group) => keys.every((key) => group.has(key));
  const count = (group) => keys.filter((key) => group.has(key)).length;
  const auxOnly = plains.every((c) => c.split(/\s+/).every((w) => AUXILIARY.has(w)));
  if (auxOnly) return 'verb';

  const cores = plains.map(core);
  // Bốn đáp án thì cho phép một từ lệch gốc, như "clarity" cạnh "clear", "clearly", "clearance".
  const oneRoot = cores.some((base) => cores.filter((c) => sameRoot(base, c)).length >= Math.min(cores.length, 3));
  if (oneRoot && !all(PRONOUNS) && !all(RELATIVES)) {
    const compares = plains.map((c) => /^(?:the )?(?:more|most|less|least|as)\s|(?:er|est)$/.test(c));
    if (compares[right] && compares.filter(Boolean).length >= 2 && !plains.some((c) => /^to /.test(c))) return 'compare'; // có "to deliver" thì là chia động từ
    const helped = plains.filter((c) => c.split(/\s+/).length > 1).length; // "has sent", "to send"
    const named = cores.filter((c) => NAMED_ENDINGS.test(c) && !irregularOf(c) && !VERB_ENDINGS.test(c.replace(/(?:ives|ics|ers|ors|ists|tions|sions|ments|ances|ences|ities|als)$/, ''))).length;
    return named && !helped ? 'family' : 'verb';
  }
  if (keys.every((key) => PRONOUNS.has(key) || RELATIVES.has(key))) return RELATIVES.has(keys[right]) ? 'relative' : 'pronoun';
  if (all(AMOUNTS)) return 'amount';
  if (all(PREPOSITIONS)) return 'preposition';
  const joined = keys.filter((key) => LINKERS.has(key) || PREPOSITIONS.has(key) || RELATIVES.has(key)).length;
  if (count(RELATIVES) >= 3 && joined === keys.length) return 'relative';
  if (joined >= Math.max(2, keys.length - 1)) return 'linker';
  if (count(PRONOUNS) >= Math.max(2, keys.length - 1)) return 'pronoun';
  if (keys.filter((key) => AMOUNTS.has(key) || PRONOUNS.has(key)).length >= Math.max(2, keys.length - 1)) return 'amount';
  return 'meaning';
}

/* ---------- Các part khác: câu hỏi hỏi gì ---------- */

const PERSON = /\b(?:man|men|woman|women|people|person|persons|they|he|she|boy|girl|child|children|worker|workers|customer|customers|passenger|passengers|speaker|audience|couple|crowd|everyone|someone|somebody|one of them|presenter|clerk|waiter|chef|musician|musicians|pedestrians?|cyclists?|diners?|shoppers?|tourists?|students?|doctor|patient|employees?|staff)\b/i;
const picture = (q) => (PERSON.test(q.choices[q.answer_index].split(/\s+/).slice(0, 4).join(' ')) ? 'people' : 'things');

const TAG = /,\s*(?:is|are|was|were|do|does|did|has|have|had|will|would|can|could|should|shall|must|am|might|ought)(?:n['’]t|\s+not)?\s+(?:i|you|he|she|it|we|they|there|this|that)(?:\s+not)?\s*\?\s*$|,\s*(?:right|correct|huh|okay|ok)\s*\?\s*$/i;
const INVITES = /^(?:(?:well|so|oh|excuse me|please|say|hey|hi|hello)[,.!]?\s+)*(?:would you\b|why don['’]t (?:you|we|i)|how about|what about|what do you say|let['’]s|shall (?:we|i)|could (?:you|i|we)|can (?:you|i|we)|may i|do you mind|will you please|do you want (?:me|to)|should (?:we|i)|please)\b/i;
const ASKED = /^(?:(?:well|so|oh|excuse me|by the way|actually|hey|hi|hello|and|but|sorry|say)[,.!]?\s+|[^?]*[,.]\s+(?=(?:who|what|when|where|which|why|how)\b[^,]*\?\s*$))*(who|whom|whose|what|when|where|which|why|how)\b(?!['’]s about)/i;
const INDIRECT = /\b(?:tell me|let me know|know|remember|explain|show me|see|find out|heard?|idea|decided?|wonder(?:ing)?|sure|think|suppose|mentioned?|say)\b[^?.]*?\b(who|whom|whose|what|when|where|which|why|how|if|whether)\b/i;
const NEGATIVE = /^(?:(?:well|so|oh)[,.!]?\s+)*(?:is|are|was|were|do|does|did|has|have|had|will|would|can|could|should)n['’]t\b/i;

function replyOf(q) {
  const text = q.question.trim();
  if (TAG.test(text)) return 'tag';
  if (/\?/.test(text) && /\bor\b/i.test(text) && !/\bor (?:not|so|something|anything)\b/i.test(text) && !/^(?:why|who|when)\b/i.test(text)) return 'either';
  const asked = ASKED.exec(text)?.[1].toLowerCase();
  if (INVITES.test(text) && !(/^(?:could|can|do|would)/i.test(text) && INDIRECT.test(text))) return 'invite';
  if (asked) return { whom: 'who', whose: 'who', which: 'what' }[asked] ?? asked;
  if (INDIRECT.test(text) && /\?/.test(text)) return 'indirect';
  if (NEGATIVE.test(text)) return 'negative';
  return /\?\s*$/.test(text) ? 'yesno' : 'statement';
}

const NOT = /\b(?:NOT|EXCEPT)\b|\bnot\b.*\b(?:mentioned|stated|included|indicated|listed|true|offered|provided|required|a (?:reason|feature|requirement|benefit))\b|\bexcept\b/;
const SYNONYM = /\b(?:closest in meaning|same meaning|similar in meaning|means? (?:the same|nearly))\b/i;
const IMPLIED = /\b(?:impl(?:y|ied|ies)|infer(?:red)?|suggest(?:ed|s)?(?: about)?|most likely|most probably|probably|likely|indicated? about|can be (?:said|assumed|concluded|learned))\b/i;
const WHAT = /^(?:(?:according to|in|on|at|after|before|if)\b[^,]*,\s*)?what\b/i;
const NEXT = /\bnext\b|\bwill .*\b(?:do|happen)\b|\bgoing to do\b|\bplan(?:ning|s)? to do\b/i;
const ACTION = /\b(?:asks?|asked|advised?|told|tells?|requests?|requested|recommends?|recommended|supposed|instructed|encouraged?|urged?|invited?|required|offers?) .*\bdo\b|\b(?:requests?|recommends?|recommended|required)\?$|\bshould .*\b(?:do|call|contact|visit)\b|\b(?:have|has|need|needs) to\b|\bdoes .* suggest\b(?!.*\babout\b)|\bsuggested? (?:doing|that|as)\b/i;
const MAIN = /\bmain(?:ly)?\b(?! dut)|\bpurpose\b|\bmostly about|\bprimarily\b|\btopic\b|\bsubject\b|\b(?:is|are|was) .*\babout\?$|\bdiscuss(?:ing|ed)?\b|\bbeing (?:advertised|announced|reported|introduced|described|offered|sold)\b|\bbest title\b|^why (?:was|is|did) .*\b(?:letter|e-?mail|memo|notice|article|message|announcement|advertisement|call|calling|write|written|sent)\b|\bcalling (?:about|for)\b/i;
const TROUBLE = /\bproblem\b|\bconcern(?:ed)?\b|\bcomplain/i;
const PLACE = /^who\b.*\b(?:is|are|was|were|speakers?|audience|listeners?)\b|^where\b.*\b(?:conversation|speakers?|talk|announcement|speech|message|report|heard|works?|employed)\b|^what .*\b(?:job|occupation|profession)\b|^what (?:kind|type|sort) of (?:business|company|store|organization|work)\b|^for whom\b/i;
const READER = /^(?:who|for whom)\b.*\b(?:intended|interested|audience|written|wrote|sent|addressed|for\?|target)|^where\b.*\b(?:found|posted|seen|appear|published)\b/i;

function askedAbout(q) {
  const text = q.question.trim();
  const reading = q.type === 'part7';
  if (SYNONYM.test(text) || /^the (?:word|phrase)\b/i.test(text)) return 'synonym';
  if (NOT.test(text)) return 'except';
  if ((reading ? READER : PLACE).test(text)) return 'place';
  if (MAIN.test(text) || (!reading && TROUBLE.test(text))) return 'main';
  if (WHAT.test(text) && ACTION.test(text)) return 'action';
  if (!reading && WHAT.test(text) && NEXT.test(text)) return 'next';
  if (IMPLIED.test(text)) return 'implied';
  return 'detail';
}

/* ---------- Tên các dạng, theo thứ tự hiện ra ---------- */

const GRAMMAR = {
  verb: 'Thì và dạng động từ', family: 'Từ loại', preposition: 'Giới từ', linker: 'Liên từ, từ nối', pronoun: 'Đại từ', relative: 'Đại từ quan hệ',
  amount: 'Lượng từ', compare: 'So sánh', meaning: 'Từ vựng',
};
const TALK = {
  main: 'Chủ đề, vấn đề', place: 'Người nói, địa điểm', detail: 'Chi tiết', action: 'Yêu cầu, đề nghị', next: 'Việc sắp làm', implied: 'Suy luận', except: 'Câu hỏi NOT', synonym: 'Từ đồng nghĩa',
};
export const FORMS = {
  part1: { people: 'Câu tả người', things: 'Câu tả đồ vật, cảnh' },
  part2: {
    who: 'Hỏi Who', where: 'Hỏi Where', when: 'Hỏi When', what: 'Hỏi What, Which', why: 'Hỏi Why', how: 'Hỏi How', yesno: 'Hỏi Yes/No', negative: 'Hỏi phủ định', tag: 'Câu hỏi đuôi',
    either: 'Hỏi lựa chọn (or)', invite: 'Mời, nhờ, đề nghị', indirect: 'Hỏi gián tiếp', statement: 'Câu kể',
  },
  part3: TALK, part4: TALK, part5: GRAMMAR, part6: GRAMMAR,
  part7: { ...TALK, main: 'Chủ đề, mục đích', place: 'Người đọc, nơi đăng' },
};
const READERS = { part1: picture, part2: replyOf, part3: askedAbout, part4: askedAbout, part5: grammarOf, part6: grammarOf, part7: askedAbout };

/** Dạng của một câu, là một khóa trong FORMS[q.type]; undefined khi câu không thuộc part nào. */
export const formOf = (q) => READERS[q.type]?.(q);
export const formName = (part, form) => FORMS[part]?.[form] ?? 'Dạng khác';

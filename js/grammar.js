// Ngữ pháp: chủ đề của từng bài, và cách nhận ra một câu Part 5, Part 6 thuộc chủ đề nào. Không đụng tới DOM hay bộ nhớ.
import { formOf } from './forms.js';

/**
 * Các chủ đề, nhận ra qua tên tiếng Anh của bài. Tên khớp nhiều chủ đề thì lấy chủ đề đứng trước.
 * `boss`, `sign`, `habit`: tên, tấm biển cầm trên tay và lời giới thiệu của boss canh bài đó.
 */
const TOPICS = [
  ['tenses', /all tenses|review of/i, 'Loạn Thì', 'WHEN?', 'Trộn mười hai thì vào một nồi. Tìm dấu hiệu thời gian trước khi chọn.'],
  ['futureperfect', /future perfect/i, 'Hạn Chót', 'BY 5PM', 'Canh đúng giờ hẹn. Thấy by với một mốc tương lai thì nghĩ tới will have V3.'],
  ['future', /future/i, 'Hẹn Mai', 'WILL', 'Việc gì cũng để ngày mai, khi thì will, khi thì be going to.'],
  ['pastperfect', /past perfect/i, 'Tiền Sử', 'HAD', 'Sống trước cả hôm qua. Việc nào xảy ra trước thì mang had.'],
  ['perfect', /present perfect/i, 'Chưa Xong', 'HAVE', 'Việc từ hôm qua tới giờ vẫn chưa xong. Để ý since, for, already, yet.'],
  ['past', /past (?:simple|continuous)|simple past/i, 'Hôm Qua', 'DID', 'Chỉ nhớ chuyện cũ. Thấy ago, last, yesterday là nó xuất hiện.'],
  ['present', /present (?:simple|continuous)|simple present/i, 'Y Như Cũ', 'AM/IS', 'Ngày nào cũng làm y một việc, thỉnh thoảng mới đổi vì right now.'],
  ['participle', /participle/i, 'Chán Ngắt', '-ING/-ED', 'Bản thân nó boring, còn ai gặp nó thì bored.'],
  ['reduced', /reduced/i, 'Cắt Gọn', 'SNIP', 'Cắt mất who, which rồi bỏ lại mỗi V-ing, V3 hoặc to V.'],
  ['relative', /relative/i, 'Nối Đuôi', 'WHO', 'Bám theo một danh từ rồi kể mãi không thôi: who, which, whose, that.'],
  ['nounclause', /noun clause/i, 'Hai Lớp', 'THAT', 'Giấu cả một câu vào chỗ của một danh từ.'],
  ['adverbial', /adverbial/i, 'Bởi Vì', 'SINCE', 'Lúc nào cũng có lý do: because, although, when, so that.'],
  ['conjunction', /conjunction|linking/i, 'Gãy Cầu', 'AND/BUT', 'Phá cây cầu nối hai vế. Chọn đúng từ nối thì cầu liền lại.'],
  ['pronoun', /pronoun/i, 'Ai Đó', 'HE/HIM', 'Không bao giờ gọi tên, chỉ nói he, him, his, himself.'],
  ['article', /article/i, 'Mạo Danh', 'A/THE', 'Lúc nhận là một ai đó, lúc nhận là chính người ấy.'],
  ['noun', /\bnouns?\b/i, 'Đếm Nhầm', 'MANY?', 'Đếm cả information lẫn furniture, nên lúc nào cũng nhầm.'],
  ['question', /question/i, 'Hỏi Dồn', 'WH-?', 'Hỏi liên tục, mà câu nào cũng đảo trợ động từ lên trước.'],
  ['compare', /compar/i, 'Hơn Thua', '-ER/-EST', 'Gặp ai cũng so cao thấp. Có than thì so hơn, có the thì so nhất.'],
  ['adjective', /adjective|\badverbs?\b/i, 'Thêm Đuôi', '-LY', 'Gắn -ly vào mọi thứ, kể cả chỗ cần tính từ.'],
  ['preposition', /preposition/i, 'Lạc Chỗ', 'IN/ON/AT', 'Không biết mình đang ở in, on hay at.'],
  ['passive', /passive/i, 'Nằm Ì', 'BE + V3', 'Không tự làm gì cả, chỉ chờ được người khác làm cho.'],
  ['agreement', /agreement/i, 'Lệch Pha', 'IS/ARE', 'Che chủ ngữ thật bằng một cụm dài, để bạn chia nhầm động từ.'],
  ['conditional', /conditional/i, 'Giá Như', 'IF', 'Suốt ngày ngồi tiếc: nếu biết trước thì đã khác.'],
  ['modal', /modal/i, 'Có Lẽ', 'MUST', 'Vừa phải, vừa nên, vừa có thể. Sau nó luôn là động từ nguyên mẫu.'],
  ['pattern', /verb patterns?|gerund|infinitive/i, 'Đuôi Dài', 'TO/-ING', 'Mỗi động từ thích một cái đuôi: to V, V-ing hoặc V.'],
  ['subjunctive', /subjunctive/i, 'Ra Lệnh', 'THAT HE BE', 'Yêu cầu, đề nghị, đòi hỏi. Sau that là động từ nguyên mẫu, ai cũng như ai.'],
].map(([key, title, boss, sign, habit]) => ({ key, title, boss, sign, habit }));

/** Chủ đề của một bài, là một mục trong TOPICS. Bài lạ thì trả về undefined. */
export const topicOf = ({ title_en: title }) => TOPICS.find((topic) => topic.title.test(title));

/** Các bài theo thứ tự. */
export const inOrder = (units) => units.filter((unit) => unit.grammar).sort((a, b) => a.grammar.lesson - b.grammar.lesson);

/** Câu chỉ hợp để hỏi ngay trong bài, vì tách ra thì không rõ đang hỏi gì, như "Forgiveness" với các loại danh từ. */
export const isLessonOnly = (q) => q.format === 'classify'
  || (Boolean(q.format) && !/_{2,}/.test(q.question) && q.question.trim().split(/\s+/).length < 4);

/* ---------- Câu Part 5, Part 6 thuộc chủ đề nào ---------- */

const plain = (text) => text.trim().toLowerCase().replace(/[’]/g, "'").replace(/^[.,;:]+|[.,;:]+$/g, '');
const every = (list, pattern) => list.every((text) => pattern.test(text));
const some = (list, pattern) => list.some((text) => pattern.test(text));

/** Câu có chỗ trống. Part 6 thì lấy đúng câu đang hỏi trong đoạn văn. */
function sentenceOf(q) {
  const number = q.passage && /^\D*\((\d+)\)\W*$/.exec(q.question)?.[1];
  const found = number && new RegExp(`[^.!?\\n]*(?:_{2,}\\s*\\(${number}\\)|\\(${number}\\)\\s*_{2,})[^.!?\\n]*`).exec(q.passage);
  return (found ? found[0] : q.question).replace(/[’]/g, "'");
}

const V3 = String.raw`(?:\w+ed|\w+en|sent|made|held|kept|paid|sold|told|built|bought|brought|found|left|lost|met|put|read|set|cut|done|gone|begun|run|led|held|taught|understood|won|shown|known|grown|drawn|worn|born|shut|hit|spent|dealt|felt|heard|said|thought)`;
const ARTICLES = /^(?:an?|the|none|no article|x|ø|-|every|one|any|some)$/;
const MODALS = /^(?:can|could|may|might|must|shall|should|will|would|ought to|have to|has to|had to|needn't|need to|don't have to|(?:can|could|must|should|may|might|will|would|shall)(?: not|n't)?(?: \w+)?)$/;
const DEMANDS = /\b(?:recommend|suggest|insist|request|require|propos|demand|advis|ask|urg|order|command|prefer|stipulat|mandat)\w*\s+(?:that\s)|\b(?:essential|important|imperative|necessary|vital|crucial|advisable|mandatory|desirable|urgent)\s+that\b|\b(?:recommendation|suggestion|request|requirement|proposal|demand)\s+(?:is |was )?that\b|\b(?:i|we|he|she|they|john|everyone)\s+wish(?:es|ed)?\b|\bas (?:if|though)\b|\bwould rather\b|\bif only\b|\bit(?:'s| is) (?:high |about )?time\b/i;
const NOUN_WORDS = /(?:tion|sion|ment|ness|ity|ance|ence|ancy|ency|ship|ism|age|ure|er|or|ist|ee|ant|al|s)$/;
const QUANTITY = /\b(?:many|much|few|little|several|a number of|an amount of|amount|number|deal|both|each|every|plenty)\b/;
const WH = /^(?:what|whether|if|how|why|where|when|that|whatever|whoever|whichever|which|who|how (?:much|many|long|often|far))$/;
const TIME_LINKS = /^(?:because|although|though|even though|while|whereas|when|whenever|before|after|until|till|as soon as|as long as|since|once|so that|in order that|in case|as if|as though|by the time|as|unless|if|provided that|because of|despite|in spite of|so|such|such that|so as to|in order to)$/;

const BE = String.raw`(?:be|is|are|am|was|were|been|being)`;
const PASSIVE = new RegExp(`(?:^|\\s)${BE}(?: not| \\w+ly)? ${V3}$`);
const AFTER_BE = new RegExp(`\\b${BE}(?: \\w+ly| not)? _{2,}`, 'i');
const FINITE = /\b(?:is|are|was|were|has|have|had|will|would|can|could|should|must|may|do|does|did|please)\b/i;
const MODAL_FIRST = /\b(?:can|could|may|might|must|shall|should|will|would|cannot)(?: not| \w+ly| soon| also| always| never)? _{2,}/i;
const TAKES_VERB = /\b(?:enjoy|avoid|consider|finish|mind|postpone|delay|quit|deny|admit|practice|risk|decide|want|hope|plan|agree|refuse|offer|promise|manage|fail|afford|expect|intend|let|make|made|help|would like|look(?:ing)? forward to|worth|busy|before|after|without|instead of|by|for|of|about|from|good at|interested in)(?:s|d|ed|ing)?\s+(?:\w+\s)?_{2,}/i;
const OLD_TIME = /\b(?:ago|yesterday|last (?:night|week|month|year|\w+day)|in (?:19|20)\d\d)\b/i;
const NOW_TIME = /\b(?:every|always|usually|often|normally|frequently|generally|sometimes|now|currently|at the moment|each)\b/i;
const COMING = /\bby (?:the end|next|then|this time|the time|\d|tomorrow|20)/i;
const TRICKY_SUBJECT = /\b(?:either|neither|not only|number of|each of|one of|none of|most of|all of|along with|together with|as well as)\b/i;

/** Dạng động từ: xét lần lượt các dấu hiệu, dấu hiệu rõ nhất đứng trước. */
function verbTopic(text, picks, right) {
  const simple = every(picks, /^(?:to )?\S+$/);
  const [ing, done] = [some(picks, /^\w+ing$/), some(picks, /^\w+(?:ed|en)$/)];
  if (/\b(?:if|unless)\b|^(?:had|were|should) (?:i|he|she|they|we|it|you|the)\b/i.test(text) && some([...picks, text.toLowerCase()], /\b(?:would|could|might|will|had|won't)\b/)) return 'conditional';
  // be đi với V-ing là thì tiếp diễn, xem be đang ở thì nào.
  if (/ing$/.test(right) && AFTER_BE.test(text)) return /\b(?:will|shall) be(?: \w+ly)? _{2,}/i.test(text) ? 'future' : /\b(?:was|were)(?: \w+ly| not)? _{2,}/i.test(text) ? 'past' : /\bbeen(?: \w+ly)? _{2,}/i.test(text) ? 'perfect' : 'present';
  const heads = new Set(picks.filter((p) => MODALS.test(p)).map((p) => p.split(' ')[0]).filter((head) => !/^(?:will|would|shall|have|has|had)$/.test(head)));
  if (MODALS.test(right) && heads.size) return 'modal';
  if (PASSIVE.test(right) || (AFTER_BE.test(text) && new RegExp(`^${V3}$`).test(right))) return 'passive';
  if (MODAL_FIRST.test(text) && /^\w+$/.test(right)) return 'modal';
  if (/\bdid(?:n't| not) _{2,}/i.test(text)) return 'past';
  if (/\bdo(?:es)?(?:n't| not) _{2,}/i.test(text)) return 'present';
  if (/\bplease _{2,}/i.test(text)) return 'pattern';
  if (OLD_TIME.test(text) && some(picks, /^(?:will|is|are|has|have)\b/) && !/^(?:to |\w+ing$|had )/.test(right)) return 'past';
  if (/\b(?:has|have|had|hasn't|haven't)(?: \w+ly| not| already| just| never| ever)? _{2,}/i.test(text) && !/ing$|^to /.test(right)) return /\bhad(?: \w+)? _{2,}/i.test(text) ? 'pastperfect' : 'perfect';
  if ((some(picks, /^to \w+$/) && (/^to |ing$/.test(right) || TAKES_VERB.test(text))) || (ing && TAKES_VERB.test(text))) return /^(?:[^,]*[.!?]\s+)?_{2,}[^,]*,/.test(text.trim()) ? 'participle' : 'pattern';
  if (ing && done && /^\w+(?:ing|ed|en)$/.test(right)) return /^_{2,}/.test(text.trim()) || /\b(?:an?|the|very|so|seems?|feels?|looks?|becomes?)\s+_{2,}/i.test(text) ? 'participle' : FINITE.test(text) ? 'reduced' : 'tenses';
  if (/^will have\b/.test(right) || (COMING.test(text) && /^will\b/.test(right))) return 'futureperfect';
  if (/^(?:will|shall|won't|(?:is|are|am) going to)\b/.test(right)) return 'future';
  // Các đáp án chỉ khác nhau số ít và số nhiều, hoặc chủ ngữ dài dễ nhầm, thì là bài hòa hợp chủ ngữ.
  if (every(picks, /^(?:(?:is|are|was|were|has|have|do|does|am)(?: been| being)?|be|been|being|having|to be|to have)$/) || (TRICKY_SUBJECT.test(text) && some(picks, /^\w+s$|^(?:is|has)\b/))) return 'agreement';
  if (NOW_TIME.test(text) && /^\w+$/.test(right) && !/(?:ing|ed)$/.test(right)) return 'present';
  if (simple && (picks.includes(`${right}s`) || (/s$/.test(right) && picks.includes(right.slice(0, -1))))) return 'agreement';
  if (/^had\b/.test(right)) return 'pastperfect';
  if (/^(?:has|have|hasn't|haven't)\b/.test(right)) return 'perfect';
  if (OLD_TIME.test(text) || /^(?:was|were|did)\b/.test(right)) return 'past';
  if (/^(?:is|are|am) \w+ing$/.test(right) || (NOW_TIME.test(text) && !/ed$/.test(right))) return 'present';
  if (/^\w+ing$/.test(right)) return 'pattern';
  return 'tenses';
}

const ADJECTIVE_ONLY = /(?:[bcdfghjklmnpqrstuvwxyz](?:ous|ful|ible|able|ical|ional)|[st]ive)$/;
const NOUN_ONLY = /(?:tion|sion|ment|ness|ity|ance|ence|ancy|ency|ship|ism)s?$/;
const LY = /(?<!app|rep|supp|comp|re|multip|assemb|fami)ly$/;
const ADJECTIVE = /(?:al|ive|ous|ful|ble|ic|less|ary|ant|ent|ish|ate|ing|ed)$/;
const NOUN_SPOT = /\b(?:an?|the|this|that|these|those|my|your|his|her|its|our|their|\w+[’']s?|of|for|in|with|without|by|any|some|no|every|each|offer(?:ing)?|seek|give|provide|receive|improve|increase|official|further)(?: \w+(?:al|ive|ous|ful|ble|ic|ed|ing|ent|ant|er|new|high|low))? _{2,}\s*(?:[.,?]|(?:of|to|for|in|on|at|from|by|with|and|is|are|was|were|has|have|will|that|before|after|about|during|than)\b)/i;
/** Chỗ trống đứng sau trợ động từ, be, have, to, hoặc sau please, và đáp án không phải trạng từ hay tính từ thì cần một dạng động từ. */
function isVerbHere(text, right) {
  if (LY.test(right)) return false;
  if (MODAL_FIRST.test(text)) return true;
  if (/\b(?:has|have|had)(?: \w+ly| not| already| just| been)? _{2,}/i.test(text)) return !/(?:al|ive|ous|ful|ble|ic|tion|ment)$/.test(right);
  if (AFTER_BE.test(text)) return /(?:ing|ed)$/.test(right) || new RegExp(`^${V3}$`).test(right);
  return /\b(?:to|please|let's|don't|didn't|doesn't|not) _{2,}/i.test(text) && !ADJECTIVE.test(right.replace(/ate$/, '')) && !NOUN_WORDS.test(right.replace(/(?:ate|er|ist|ure|age|ant)$/, ''));
}
const base = (word) => word.replace(/(?:ying|ied)$/, 'y').replace(/(?:e?ing|ed|s)$/, '').replace(/e$/, '');
/** Khóa chủ đề của một câu Part 5 hoặc Part 6, hoặc undefined khi câu hỏi về nghĩa của từ. */
export function topicFor(q) {
  if (q.type !== 'part5' && q.type !== 'part6') return undefined;
  const picks = q.choices.map(plain);
  const right = picks[q.answer_index];
  const text = sentenceOf(q).trim();
  const form = formOf(q);
  if (every(picks, ARTICLES) && some(picks, /^(?:an?|the)$/)) return 'article';
  if (/,\s*_{2,}\s*\?/.test(text)) return 'question';
  if (/\bas _{2,} as\b/i.test(text) || (/_{2,}(?: \w+)? than\b/i.test(text) && some(picks, /er$|^(?:more|less|much|far)\b/))) return 'compare';
  if (['verb', 'family'].includes(form)) {
    if (DEMANDS.test(text) && /^(?:be\b.*|not \w+|(?!\w*(?:s|ing|ly)$)\w+)$/.test(right)) return 'subjunctive';
    if (ADJECTIVE_ONLY.test(right)) return 'adjective';
    if (/[a-z]\s+_{2,} (?:has|have|must|is|are|was|were|will|can|should)\b/i.test(text) && !/(?:ly|ed)$/.test(right) && !AFTER_BE.test(text)) return 'noun';
    const twins = picks.filter((p) => /(?:ing|ed)$/.test(p) && picks.some((x) => x !== p && base(x) === base(p) && /(?:ing|ed)$/.test(x)));
    if (form === 'verb' && /(?:ing|ed)$/.test(right) && /\b(?:an?|the) _{2,} [a-z]+/i.test(text)) return 'participle';
    if (twins.includes(right) && /\b(?:very|so|too|quite|more|most|feel|felt|seem\w*|an?|the)\s+_{2,}/i.test(text)) return 'participle';
    if (/\b(?:some|additional|useful|many|much|several|a few|a little|further|our|your|their|his|her|its|the|this|these)\s+(?:\w+(?:al|ful|ive|ous|ble|ic|ty)\s)?_{2,}(?:\s*[.,]|\s+(?:of|to|for|in|on|is|are|was|were|will|has|have|from|by|at|and|that|with|about|before|after)\b)/i.test(text) && !/(?:ing|ed|ly)$/.test(right)) return 'noun';
  }
  switch (form) {
    case 'verb': return verbTopic(text, picks, right);
    case 'compare': return 'compare';
    case 'preposition':
      return /^(?:until|till|since|before|after|as)$/.test(right) && /_{2,}(?: [\w']+){1,4} (?:is|are|was|were|has|have|had|will|can)\b|_{2,} (?:he|she|they|we|i|you|it) \w/i.test(text) ? 'adverbial' : 'preposition';
    case 'pronoun': return 'pronoun';
    case 'amount': return 'noun';
    case 'relative':
      if (/^_{2,} (?:do|does|did|is|are|was|were|will|can|should|has|have|\w+ (?:do|does|did|would|is|are))\b.*\?/i.test(text)) return 'question';
      return /^(?:what|whether|how|why|whatever|whoever)$/.test(right) || (every(picks, WH) && /^_{2,}/.test(text)) ? 'nounclause' : 'relative';
    case 'linker':
      if (/^(?:for|since)$/.test(right) && /\b(?:has|have)\b/i.test(text) && /_{2,}[^,.]*(?:\d{4}|years?|months?|weeks?|days?|hours?|last)\b/i.test(text)) return 'perfect';
      if (/^(?:during|for|by|at|in|on|with|within|from|to|through|throughout)$/.test(right)) return 'preposition';
      if (/^(?:which|who|whom|whose|where|in which|for which|at which|on which)$/.test(right)) return 'relative';
      if (/^(?:what|whether|how|that|if|whatever)$/.test(right) && some(picks, /^(?:whether|what|that|which|no matter what)$/)) return 'nounclause';
      if (/^(?:according to|instead of|next to|in addition to|prior to|along with|as|regarding|except|without)$/.test(right)) return 'preposition';
      return TIME_LINKS.test(right) || right === 'due to' ? 'adverbial' : 'conjunction';
    case 'family':
      // Các đáp án khác từ loại: chỗ trống cần động từ thì xét như câu chia động từ, cần danh từ thì về bài danh từ.
      if (isVerbHere(text, right)) return verbTopic(text, picks.filter((p) => !NOUN_WORDS.test(p) || p === right || p === `${right}s`), right);
      if (/s$/.test(right) && !NOUN_ONLY.test(right) && !NOUN_SPOT.test(text) && some(picks, /ing$/)) return 'agreement';
      return NOUN_ONLY.test(right) || (!LY.test(right) && NOUN_SPOT.test(text)) || (!LY.test(right) && !ADJECTIVE.test(right) && NOUN_WORDS.test(right)) ? 'noun' : 'adjective';
    default: return undefined;
  }
}

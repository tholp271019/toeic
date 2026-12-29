// Dạng của câu, và bẫy thấy được trong chính câu đó. Câu không có bẫy riêng thì không nêu gì. Không đụng tới DOM hay bộ nhớ.
import { formName, formOf } from './forms.js';

const COMMON = new Set(`about after again also another before could does doing done don't down from have haven't having here i'll into isn't just know like make many more much need next please really should
  some take than that that's their them then there there's they they're think this those time today tomorrow want we'll were what what's when where which will with would you'll your you're didn't doesn't aren't wasn't can't won't
  very over it's going been being because`.split(/\s+/));
const contentWords = (text) => [...new Set(text.replace(/[’]/g, "'").match(/[a-z][a-z'-]{3,}/gi) ?? [])].filter((w) => !COMMON.has(w.toLowerCase()));
const WH = { who: 'Who', where: 'Where', when: 'When', what: 'What, Which', why: 'Why', how: 'How' };
const YES_NO = /^(yes|no)\b(?! one)/i;

/** Từ trong đáp án nghe giống một từ của câu hỏi: [từ trong đáp án, từ trong câu hỏi], hoặc undefined. */
function echo(choice, question) {
  for (const w of contentWords(choice)) {
    const [mine, start] = [w.toLowerCase(), w.toLowerCase().slice(0, 5)];
    const near = contentWords(question).find((x) => x.toLowerCase() === mine || (start.length === 5 && x.toLowerCase().startsWith(start)));
    if (near) return [w, near];
  }
  return undefined;
}

function trapIn(q, form) {
  if (q.type !== 'part2') return undefined;
  const wrong = q.choices.map((text, i) => ({ text, letter: 'ABCD'[i], i })).filter((c) => c.i !== q.answer_index);
  const yes = WH[form] && !YES_NO.test(q.choices[q.answer_index]) && wrong.find((c) => YES_NO.test(c.text));
  if (yes) return `${yes.letter} mở đầu bằng ${YES_NO.exec(yes.text)[1]}. Hỏi ${WH[form]} thì không trả lời bằng Yes hay No.`;
  if (echo(q.choices[q.answer_index], q.question)) return undefined; // câu đúng cũng lặp từ thì quy tắc này không giúp gì
  for (const c of wrong) {
    const [mine, theirs] = echo(c.text, q.question) ?? [];
    if (mine) return mine.toLowerCase() === theirs.toLowerCase() ? `${c.letter} lặp lại từ "${mine}" của câu hỏi nhưng trả lời sang chuyện khác.` : `${c.letter} có "${mine}", nghe giống "${theirs}" trong câu hỏi.`;
  }
  return undefined;
}

/** { form, trap }: tên dạng câu và bẫy riêng của câu nếu có, hoặc null khi câu không thuộc part nào. Lời giải đã nói tới bẫy thì không nêu lần nữa. */
export function noteOf(q) {
  if (q.lesson) return { form: q.topic };
  const form = formOf(q);
  if (!form) return null;
  return { form: formName(q.type, form), trap: /bẫy/i.test(q.explanation_vi ?? '') ? undefined : trapIn(q, form) };
}

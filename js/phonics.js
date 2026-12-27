// Luật của phần Phát âm: thứ tự bài, bài nào mở, cách ghi phiên âm. Không đụng tới DOM hay bộ nhớ.

/** Câu của bài phát âm mang loại riêng, để không lẫn vào Part 5, đề thi, boss hay điểm ước tính. */
export const PHONICS = 'phonics';
/** Các bài phát âm theo thứ tự. */
export const inSoundOrder = (units) => units.filter((unit) => unit.phonics).sort((a, b) => a.phonics.lesson - b.phonics.lesson);

const doneIn = (unit, answers) => unit.questions.filter((q) => answers.has(q.id)).length;
/** Xong một bài là đã trả lời hết các câu, đúng hay sai đều được: câu sai đã có sổ lỗi sai lo. */
export const isFinished = (unit, answers) => doneIn(unit, answers) === unit.questions.length;
/**
 * Tình trạng các bài đã xếp thứ tự: [{ unit, state, done }]. `state`: 'done', 'open' hoặc 'locked'.
 * Xong bài trước thì mở bài sau. Bài đã làm dở từ trước thì luôn mở.
 */
export const soundStates = (units, answers) => units.map((unit, i) => {
  const done = doneIn(unit, answers);
  const state = isFinished(unit, answers) ? 'done' : done || !i || isFinished(units[i - 1], answers) ? 'open' : 'locked';
  return { unit, state, done };
});
/** Bài nên học tiếp, hoặc undefined khi đã xong hết. */
export const nextSound = (units, answers) => units.find((unit) => !isFinished(unit, answers));

/** Phiên âm luôn nằm giữa hai dấu gạch chéo, dù gói ghi là iː hay /iː/. */
export const slashed = (ipa = '') => (ipa.trim() ? `/${ipa.trim().replace(/^[/[]+|[/\]]+$/g, '')}/` : '');

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Phiên âm của một từ, nếu bài có dạy từ đó; không có thì trả về chuỗi rỗng. */
export function ipaIn({ sounds = [], minimal_pairs: pairs = [] }, word) {
  const known = [...sounds.flatMap(({ examples = [] }) => examples.map((e) => [e.word, e.ipa])), ...pairs.flatMap((p) => [[p.a, p.a_ipa], [p.b, p.b_ipa]])];
  return slashed(known.find(([text, ipa]) => text && ipa && same(text, word))?.[1]);
}

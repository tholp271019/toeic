// Một nhiệm vụ ở TOEIC Town: xem trước từ mới, trả lời từng câu, rồi tới kết quả. Mọi thứ hiện trong hộp thoại do js/view-town.js đưa vào.
import { PARTS, shortPart } from './books.js';
import { studying } from './clock.js';
import { TOWN } from './config.js';
import { listening, picture, stopListening, unlockAudio } from './listening.js';
import { GRAMMAR, OTHER, partKey } from './notebook.js';
import { earnings, wordRow } from './pieces.js';
import { answerQuestion, answerTalk, answerWord, earnedSince, finishErrand, mark, xpNow } from './progress.js';
import { usable } from './scope.js';
import { play } from './sfx.js';
import * as store from './store.js';
import { autoTalk, canSpeak, hush, newVoice, sayButton, setAutoTalk, speak, speakScript, speedPicker } from './speech.js';
import { buildErrand, glossary, needOf } from './town.js';
import { FAILED } from './town-cast.js';
import { button, h, icon, ipa, posName, toast } from './ui.js';
import { lookable } from './view-lookup.js';
import { answerNote, askLine, answerStrip, choiceList, exampleLines, markSound, missedSection, passageBox, questionText, scriptBox, sourceOf } from './view-session.js';

const blanks = (text) => text.replace(/_{2,}\s*(?:\(\d+\))?/g, ' blank ');

/** Một câu tiếng Anh của nhân vật, có nút Nghe, nút Dịch và công tắc tự đọc. Hộp thoại mới mở thì sayLine đọc câu này. */
export const spokenLine = ({ en, vi }) => h('div', { class: 'town-line' },
  h('p', { class: 'en', lang: 'en' }, en), toolRow(sayButton(en, { label: 'Nghe' }), translate('Dịch', () => h('p', null, vi)), autoSwitch()));
/** Đọc lời của nhân vật trong `box`, khi công tắc tự đọc đang bật. */
export function sayLine(box) {
  const line = autoTalk() && canSpeak() && box.querySelector('.town-line');
  if (line) speak(line.querySelector('.en').textContent, { el: line.querySelector('.say') });
}
const autoSwitch = () => canSpeak() && h('label', { class: 'switch small-switch' }, h('span', null, 'Tự đọc'), h('input', {
  type: 'checkbox', role: 'switch', checked: autoTalk(),
  onchange: (e) => {
    setAutoTalk(e.target.checked);
    if (e.target.checked) sayLine(e.target.closest('.town-body')); else hush();
  },
}));

const toolRow = (...tools) => (tools.some(Boolean) ? h('div', { class: 'town-tools' }, tools) : null);

/** Nút mở phần dịch, đặt ngay dưới hàng nút. `make()`: nội dung, chỉ dựng khi bấm. */
function translate(label, make) {
  let box;
  const el = button(label, () => {
    if (!box) { box = h('div', { class: 'town-vi' }, make()); el.parentElement.after(box); } else box.hidden = !box.hidden;
    el.setAttribute('aria-expanded', String(!box.hidden));
    el.textContent = box.hidden ? label : 'Ẩn dịch';
  }, 'compact');
  el.setAttribute('aria-expanded', 'false');
  return el;
}

/** Nút đọc cả đoạn văn rồi tới câu hỏi, bấm lần nữa thì dừng. */
function readButton(text) {
  if (!canSpeak()) return null;
  let on = false;
  const mark = (value) => { on = value; el.classList.toggle('playing', on); el.lastChild.textContent = on ? 'Dừng' : 'Nghe'; };
  const el = h('button', { type: 'button', class: 'say wide', onclick: () => {
    if (on) { hush(); mark(false); } else { mark(true); speakScript(text, () => mark(false)); }
  } }, icon('sound'), h('span', null, 'Nghe'));
  return el;
}

/** Gồm những gì: "6 từ, 3 câu Part 5". */
function describe({ words, questions }) {
  const asked = questions.filter(usable);
  const parts = [...new Set(asked.map(partKey))].map((part) => `${asked.filter((q) => partKey(q) === part).length} câu ${part === GRAMMAR ? 'ngữ pháp' : PARTS[part] && part !== OTHER ? shortPart(part) : 'hỏi'}`);
  return [words.length && `${words.length} từ`, ...parts].filter(Boolean).join(', ');
}

const TITLES = { sense: 'Từ này có nghĩa là gì?', cloze: 'Từ nào còn thiếu?', pick: 'Bạn nghe thấy từ nào?', recall: 'Từ nào có nghĩa này?' };

/** Phần hỏi về một từ. */
export function wordFace({ kind, word, parts }, answered) {
  const title = h('p', { class: 'town-ask' }, TITLES[kind]);
  if (kind === 'cloze') {
    return [title, h('h2', { class: 'question', lang: 'en', tabindex: '-1' }, parts[0],
      answered ? h('mark', null, parts[1]) : h('span', { class: 'gap', role: 'img', 'aria-label': 'chỗ trống' }), parts[2]),
    !answered && toolRow(sayButton(`${parts[0]} blank ${parts[2]}`, { label: 'Nghe' }), word.example_vi && translate('Dịch', () => h('p', null, word.example_vi))),
    !answered && parts[1].toLowerCase() !== word.word.toLowerCase() && h('p', { class: 'muted small' }, 'Các lựa chọn ở dạng gốc, trong câu từ có thể được chia.')];
  }
  if (kind === 'pick') {
    return [title, h('h2', { class: 'question town-heard', lang: 'en', tabindex: '-1' }, answered && word.word),
      !answered && toolRow(sayButton(word.word, { label: 'Nghe lại', kind: 'strong' }), sayButton(word.word, { label: 'Chậm', slow: true }), speedPicker(word.word))];
  }
  if (kind === 'recall') return [title, h('h2', { class: 'question vi', tabindex: '-1' }, word.meaning_vi, ' ', h('span', { class: 'muted small' }, posName(word.pos)))];
  return [title, h('h2', { class: 'question town-word', lang: 'en', tabindex: '-1' }, word.word, ' ', ipa(word)),
    !answered && word.example_en && h('p', { class: 'en town-example', lang: 'en' }, word.example_en),
    !answered && toolRow(sayButton(word.example_en ? `${word.word}. ${word.example_en}` : word.word, { label: 'Nghe' }))];
}

/** Lời chữa cho câu hỏi về một từ. `picked`: đáp án đã chọn. */
export function wordNote({ kind, word, choices, answer }, picked, pool, gain) {
  const right = picked === answer;
  const other = !right && pool.find((w) => (kind === 'sense' ? w.meaning_vi : w.word) === choices[picked]);
  return h('div', { class: `note answer ${right ? 'good' : 'bad'}`, tabindex: '-1' },
    h('b', null, right ? 'Đúng' : `Sai. Đáp án đúng là ${'ABCD'[answer]}`), gain,
    h('div', { class: 'row says' }, sayButton(word.word), h('p', null, h('b', { class: 'en', lang: 'en' }, word.word), ipa(word), h('span', { class: 'muted' }, `${posName(word.pos)}. `), word.meaning_vi)),
    other && h('p', { class: 'small' }, h('b', { class: 'en', lang: 'en' }, other.word), ` nghĩa là ${other.meaning_vi}.`),
    exampleLines(word));
}

/** Phần hỏi của một câu trong sách. */
export function bookFace(q, answered, pool) {
  const hear = listening(q);
  if (!hear) stopListening();
  const hidden = hear?.prompt && !answered;
  // Sách không có bản dịch câu, nên chỉ dịch các từ có trong kho từ vựng. Chưa trả lời thì không dịch từ nằm trong đáp án.
  const text = hidden ? '' : [!hear && q.passage, q.question, answered && q.choices.join(' '), answered && hear && q.passage].filter(Boolean).join(' ');
  const words = glossary(text, pool.filter((w) => answered || !q.choices.some((c) => c.trim().toLowerCase() === w.word.trim().toLowerCase())));
  return [
    q.image && picture(q.image),
    hear ? hear.player : q.passage && lookable(passageBox(q, answered), sourceOf(q)),
    askLine(q),
    hidden ? h('h2', { class: 'question', tabindex: '-1' }, h('span', { class: 'prompt', lang: 'vi' }, hear.prompt))
      : lookable(h('h2', { class: 'question', lang: 'en', tabindex: '-1' }, questionText(q, answered)), sourceOf(q)),
    !hidden && toolRow(!hear && !answered && readButton(blanks([q.passage, q.question].filter(Boolean).join('\n'))), words.length > 0 && translate('Dịch từ', () => h('ul', { class: 'town-words' }, words.map((w) => h('li', null, h('b', { class: 'en', lang: 'en' }, w.word), ` ${w.meaning_vi}`)))))];
}

/**
 * Chạy một nhiệm vụ. `show({ body, foot, right, tall, onclose })` thay nội dung hộp thoại, `pool`: mọi từ trong kho.
 * `cheer` đưa vào `show`: vừa trả lời đúng hay sai, để nhân vật nhảy mừng hoặc lắc đầu. `errand.preview`: việc phụ mà vẫn cho xem trước từ.
 * `after(passed)`: ghi thêm sau khi xong, trả về { news, foot } cho trang kết quả. `leave()`: đóng hộp thoại.
 */
export function runErrand({ errand, pool, thanks, show, after, leave }) {
  const start = mark();
  const steps = buildErrand(errand, pool, { audio: canSpeak(), usable });
  if (!steps.length) { toast('Kho từ còn quá ít để ra câu hỏi. Hãy nạp thêm từ vựng.'); return leave(); }
  const need = needOf(steps.length);
  const results = [];
  const again = () => runErrand({ errand, pool, thanks, show, after, leave });
  const fresh = errand.words.filter((w) => !store.cards.has(w.id));

  function preview() {
    studying('words');
    show({
      right: `${fresh.length} từ mới`, onclose: leave,
      body: [h('h2', { tabindex: '-1' }, 'Xem trước từ mới'), h('p', { class: 'muted' }, 'Đọc và nghe qua các từ này, lát nữa sẽ hỏi.'),
        h('ul', { class: 'list town-study' }, fresh.map((w) => { const row = wordRow(w); row.lastChild.append(exampleLines(w) ?? ''); return row; }))],
      foot: [button('Vào việc', () => { unlockAudio(); ask(0); }, 'primary')],
    });
  }

  function ask(index, picked) {
    const step = steps[index];
    const { q, word } = step;
    const answered = picked !== undefined;
    const right = results[index];
    studying(q ? q.type : 'words');
    let busy = false;

    async function pick(i) {
      if (busy) return;
      busy = true;
      const before = xpNow();
      try {
        const ok = i === (q ? q.answer_index : step.answer);
        // Từ của thị trấn không nằm trong sách nào thì tính công như một bài luyện, không tạo thẻ ôn.
        await (q ? answerQuestion(q, ok, { listened: Boolean(listening(q)) }) : word.town ? answerTalk(ok) : answerWord(word, ok, { listened: step.kind === 'pick' }));
        results.push(ok);
        step.gain = xpNow() - before;
        ask(index, i);
        markSound(results);
      } catch {
        toast('Chưa lưu được kết quả. Hãy chọn lại.');
        busy = false;
      }
    }

    const hidden = q && !answered && listening(q)?.prompt;
    const gain = step.gain > 0 && h('p', { class: 'town-gain' }, icon('xp'), `+${step.gain} điểm kinh nghiệm`);
    const last = index === steps.length - 1;
    if (!q && !answered) { stopListening(); newVoice(); }
    show({
      cheer: answered ? right : undefined, keep: answered || (index > 0 && q?.passage && steps[index - 1].q?.passage === q.passage),
      right: answerStrip(results, steps.length, index), count: `Câu ${index + 1} trên ${steps.length}`, onclose: () => leave(results.length > 0),
      body: [
        q ? bookFace(q, answered, pool) : wordFace(step, answered),
        q ? choiceList(hidden ? q.choices.map(() => '') : q.choices, q.answer_index, picked, pick, 'en', sourceOf(q))
          : choiceList(step.choices, step.answer, picked, pick, step.kind === 'sense' ? 'vi' : 'en'),
        answered && (q ? answerNote(q, right, gain) : wordNote(step, picked, pool, gain)),
        answered && q && listening(q) && scriptBox(q)],
      foot: answered ? [button(last ? 'Xem kết quả' : 'Câu tiếp theo', () => (last ? end() : ask(index + 1)), 'primary')] : [],
    });
    if (step.kind === 'pick' && !answered) speak(word.word);
  }

  async function end() {
    stopListening();
    studying(null);
    const right = results.filter(Boolean).length;
    const passed = right >= need;
    let next = {};
    try {
      await finishErrand(errand.id, passed);
      next = await after(passed);
    } catch { toast('Chưa lưu được kết quả nhiệm vụ.'); }
    play('finish', { share: passed ? 1 : 0 });
    const missed = steps.filter((_, i) => !results[i]);
    const words = [...new Set(missed.map((step) => step.word).filter(Boolean))];
    show({
      onclose: leave, cheer: passed,
      body: [
        h('div', { class: `town-end ${passed ? '' : 'failed'}` },
          h('h2', { tabindex: '-1' }, passed ? 'Xong việc' : 'Chưa đạt'),
          h('p', null, `Đúng ${right} trong ${steps.length} câu. `, passed ? '' : `Cần đúng ${need} câu.`),
          earnings(earnedSince(start)), next.news),
        spokenLine(passed ? thanks : FAILED),
        words.length > 0 && h('section', null, h('h3', null, 'Từ cần xem lại'), h('ul', { class: 'list' }, words.map((w) => wordRow(w)))),
        missedSection(missed.map((step) => step.q).filter(Boolean)),
        missed.length > 0 && !errand.side && h('p', { class: 'muted small' }, 'Các câu sai sẽ quay lại thành nhiệm vụ phụ trên bảng tin sau 3 ngày.')],
      foot: passed ? next.foot : [button('Làm lại', again, 'primary'), button('Để sau', leave)],
    });
  }

  if (fresh.length && (!errand.side || errand.preview)) return preview();
  unlockAudio();
  ask(0);
}

/** Báo trước khi nhận việc: gồm những gì, mấy câu, đúng mấy câu thì xong. */
export function sizeText(errand) {
  const asked = Math.max(TOWN.least, errand.words.length + errand.questions.filter(usable).length);
  return `Gồm ${describe(errand)}. Trả lời ${asked} câu, đúng ${needOf(asked)} câu là xong.`;
}

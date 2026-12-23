// Hai kiểu lượt học: flashcard và quiz.
import { homeOf, questionsIn, summarize, wordsIn } from './scope.js';
import * as store from './store.js';
import { autoSpeak, newVoice, sayButton, speak } from './speech.js';
import { buildDeck, describeWait, findWord, gradeCard, pickQuestions, recordAnswer } from './study.js';
import { band, bigWord, button, go, h, heading, icon, linkButton, meter, toast } from './ui.js';
import { missingScreen } from './view-home.js';

const { cards, answers } = store;
const LETTERS = 'ABCD';
const enc = encodeURIComponent;

export const sessionHead = (scope, title, middle, right, exit = homeOf(scope)) => h('div', { class: 'session-head' },
  h('a', { class: 'close', href: exit, 'aria-label': 'Thoát' }, icon('close')), heading(title),
  middle ?? h('span'), h('span', null, right));

/** Màn hình kết thúc hoặc thông báo trên nền xanh. */
export const notice = (scope, title, text, ...rest) => h('div', { class: 'session on-band' }, h('div', { class: 'wrap' },
  sessionHead(scope, title, null, ''),
  h('div', { class: 'finish' }, h('div', { class: 'stack' }, h('h2', null, title), h('p', null, text)), rest)));

/** Một chấm cho mỗi câu. `results`: đúng hay sai của các câu đã làm. */
export const answerStrip = (results, total, current) => h('div', { class: 'answer-strip', 'aria-hidden': 'true' },
  Array.from({ length: total }, (_, i) =>
    h('i', { class: i < results.length ? (results[i] ? 'right' : 'wrong') : i === current && 'now' })));

export const choiceList = (choices, answer, picked, onpick, lang = 'en') => h('div', { class: 'choices' }, choices.map((text, i) => {
  const answered = picked !== undefined;
  const right = answered && i === answer;
  const wrong = answered && i === picked && !right;
  return h('button', {
    type: 'button', disabled: answered, onclick: () => onpick(i),
    class: `choice ${lang} ${right ? 'right' : ''} ${wrong ? 'wrong' : ''} ${i === picked ? 'picked' : ''}`,
  },
  h('span', { class: 'bubble' }, LETTERS[i]), h('span', { lang }, text),
  right && h('span', { class: 'verdict' }, 'Đáp án đúng'), wrong && h('span', { class: 'verdict' }, 'Bạn chọn'));
}));

/* ---------- Flashcard ---------- */

const GRADES = [['forgot', 'Quên'], ['hard', 'Khó'], ['good', 'Nhớ']];

/** Câu ví dụ có đánh dấu từ đang học, kèm câu dịch. */
export function exampleLines(word) {
  if (!word.example_en && !word.example_vi) return null;
  const found = findWord(word.example_en, word.word);
  return h('span', { class: 'example' },
    h('span', { class: 'en', lang: 'en' }, found ? [found[0], h('mark', null, found[1]), found[2]] : word.example_en),
    h('span', { class: 'muted' }, word.example_vi));
}

export function cardsScreen(scope, option) {
  const words = wordsIn(scope);
  if (!words.length) return missingScreen();
  const queue = buildDeck(words, cards, { ahead: option === 'ahead' });
  const total = queue.length;
  if (!total) {
    const next = Math.min(...words.map((w) => cards.get(w.id).due));
    return [notice(scope, 'Đã ôn hết', `Thẻ tiếp theo đến hạn sau ${describeWait(next)}.`,
      h('div', { class: 'stack' }, linkButton('Ôn trước hạn', `#/cards/${enc(scope)}/ahead`, 'marker'), linkButton('Xong', homeOf(scope))))];
  }

  const root = h('div', { class: 'session on-band' });
  const tally = { forgot: 0, hard: 0, good: 0 };
  let busy = false;

  async function grade(word, rating) {
    if (busy) return;
    busy = true;
    try {
      await store.saveCard(gradeCard(cards.get(word.id), word.id, rating));
      queue.shift();
      if (rating === 'forgot') queue.push(word); // gặp lại ngay trong lượt này
      tally[rating]++;
      show(false, 'dealt');
    } catch {
      toast('Chưa lưu được tiến độ. Hãy bấm lại.');
    } finally {
      busy = false;
    }
  }

  function show(open, motion = '') {
    const word = queue[0];
    if (!word) return finish();
    const card = cards.get(word.id);
    root.replaceChildren(h('div', { class: 'wrap' },
      sessionHead(scope, 'Flashcard', meter(total - queue.length, total), `Còn ${queue.length}`),
      h('div', { class: 'stage' },
        queue.length > 2 && h('span', { class: 'peek' }), queue.length > 1 && h('span', { class: 'peek' }),
        h('button', { type: 'button', class: `card ${motion}`, onclick: () => show(!open, 'turned') },
          h('span', { class: 'card-top' }, h('span', null, word.pos), h('span', null, card ? `Hộp ${card.box}` : 'Từ mới')),
          h('span', { class: 'card-body' }, bigWord(word.word),
            open && [h('span', { class: 'meaning' }, word.meaning_vi), exampleLines(word)]),
          !open && h('span', { class: 'hint' }, 'Chạm để lật')),
        h('div', { class: 'card-audio' }, sayButton(word.word, { label: 'Nghe từ' }),
          open && word.example_en && sayButton(word.example_en, { label: 'Nghe câu' }))),
      h('div', { class: 'session-foot' }, open
        ? h('div', { class: 'grades' }, GRADES.map(([rating, label]) =>
          h('button', { type: 'button', class: `btn g-${rating}`, onclick: () => grade(word, rating) },
            label, h('small', null, describeWait(gradeCard(card, word.id, rating).due)))))
        : button('Xem nghĩa', () => show(true, 'turned'), 'marker'))));
    root.querySelector('.card').focus({ preventScroll: true, focusVisible: false });
    if (motion !== 'turned') {
      newVoice();
      if (autoSpeak()) speak(word.word);
    }
  }

  function finish() {
    const s = summarize(scope);
    const more = s.due + s.fresh;
    root.replaceChildren(...notice(scope, `Xong ${total} thẻ`,
      more ? `Còn ${more} thẻ đang chờ. Học tiếp hoặc nghỉ một lát đều được.` : 'Bạn đã ôn hết thẻ đến hạn.',
      h('ul', { class: 'tally' }, GRADES.map(([rating, label]) => h('li', { class: `g-${rating}` }, h('b', null, String(tally[rating])), label))),
      h('div', { class: 'stack' },
        more > 0 && button('Học tiếp', () => go(`#/cards/${enc(scope)}`), 'marker'),
        linkButton('Xong', homeOf(scope)))).childNodes);
    root.querySelector('h1').focus();
  }

  show(false);
  return [root];
}

/* ---------- Quiz ---------- */

// Trả lời xong thì điền đáp án đúng vào chỗ trống của câu.
function questionText(q, answered) {
  const parts = q.question.split(/_{2,}/);
  return answered && parts.length === 2 ? [parts[0], h('mark', null, q.choices[q.answer_index]), parts[1]] : q.question;
}

export function quizScreen(scope, option) {
  const wrongOnly = option === 'wrong';
  const pool = questionsIn(scope);
  if (!pool.length) return missingScreen();
  const title = wrongOnly ? 'Câu đã sai' : 'Quiz';
  const list = pickQuestions(pool, answers, wrongOnly);
  if (!list.length) {
    return [notice(scope, 'Hết câu sai', 'Không còn câu sai nào cần làm lại.',
      h('div', { class: 'stack' }, linkButton('Làm quiz', `#/quiz/${enc(scope)}`, 'marker'), linkButton('Xong', homeOf(scope))))];
  }

  const root = h('div', { class: 'session' });
  const results = []; // chỉ số đáp án đã chọn, theo thứ tự câu
  const isRight = (i) => results[i] === list[i].answer_index;

  const strip = (current) => answerStrip(results.map((_, i) => isRight(i)), list.length, current);

  function show(index) {
    const q = list[index];
    const picked = results[index];
    const answered = picked !== undefined;
    const last = index === list.length - 1;
    const parts = questionText(q, true);
    const spoken = Array.isArray(parts) && parts[0] + q.choices[q.answer_index] + parts[2];
    let busy = false;

    async function pick(i) {
      if (busy) return;
      busy = true;
      try {
        await store.saveAnswer(recordAnswer(answers.get(q.id), q.id, i === q.answer_index));
        results.push(i);
        show(index);
      } catch {
        toast('Chưa lưu được kết quả. Hãy chọn lại.');
        busy = false;
      }
    }

    root.replaceChildren(
      band('slim', sessionHead(scope, title, strip(index), `${index + 1}/${list.length}`)),
      h('div', { class: 'wrap fill quiz' },
        h('h2', { class: 'question', lang: 'en', tabindex: '-1' }, questionText(q, answered)),
        choiceList(q.choices, q.answer_index, picked, pick),
        answered && h('div', { class: `note answer ${isRight(index) ? 'good' : 'bad'}`, tabindex: '-1' },
          h('b', null, isRight(index) ? 'Đúng' : `Sai. Đáp án đúng là ${LETTERS[q.answer_index]}`),
          q.explanation_vi && h('p', null, q.explanation_vi),
          spoken && h('div', { class: 'row says' }, sayButton(spoken, { label: 'Nghe câu' }))),
        answered && h('div', { class: 'session-foot' },
          button(last ? 'Xem kết quả' : 'Câu tiếp theo', () => (last ? finish() : show(index + 1)), 'primary'))));

    if (answered) root.querySelector('.note').focus();
    else {
      root.querySelector('.question').focus({ preventScroll: true });
      scrollTo(0, 0);
    }
  }

  function finish() {
    const missed = list.filter((_, i) => !isRight(i));
    root.replaceChildren(
      band('', sessionHead(scope, 'Kết quả', null, ''),
        h('p', { class: 'score' }, `${list.length - missed.length}/${list.length}`),
        strip(-1),
        h('p', null, missed.length ? 'Các câu sai được giữ lại đến khi bạn làm đúng.' : 'Bạn làm đúng tất cả.')),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' },
          missed.length > 0 && button('Làm lại câu sai', () => go(`#/quiz/${enc(scope)}/wrong`), 'primary'),
          button('Làm lượt mới', () => go(`#/quiz/${enc(scope)}`), missed.length ? '' : 'primary'),
          linkButton('Xong', homeOf(scope))),
        missed.length > 0 && h('section', null, h('h2', null, 'Xem lại câu sai'),
          h('ul', { class: 'list' }, missed.map((q) => h('li', { class: 'item' },
            h('p', { class: 'en', lang: 'en' }, questionText(q, true)),
            !/_{2,}/.test(q.question) && h('p', null, `${LETTERS[q.answer_index]}. `, h('b', { class: 'en', lang: 'en' }, q.choices[q.answer_index])),
            h('p', { class: 'muted small' }, q.explanation_vi)))))));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  show(0);
  return [root];
}

import { DEFAULT_INDEX_URL, MASTERED_BOX } from './config.js';
import * as store from './store.js';
import { buildDeck, describeWait, gradeCard, isDue, isMastered, isWrong, pickQuestions, recordAnswer } from './study.js';
import { ask, button, filePicker, h, heading, linkButton, saveFile, toast } from './ui.js';
import { pdfScreen } from './pdf-screen.js';

const { units, cards, answers } = store;
const screen = document.getElementById('screen');
const LETTERS = 'ABCD';
const enc = encodeURIComponent;

// localStorage chỉ giữ vài tùy chọn nhỏ của máy này.
const FLAG_SEEDED = 'toeic.seeded';
const FLAG_HINT = 'toeic.installHintClosed';
const KEY_URL = 'toeic.indexUrl';

/* ---------- Dữ liệu cho màn hình ---------- */

// Phạm vi học: một phần, hoặc tất cả ("*").
const unitsIn = (scope) => (scope === '*' ? store.sortedUnits() : units.has(scope) ? [units.get(scope)] : []);
const wordsIn = (scope) => unitsIn(scope).flatMap((u) => u.vocabulary);
const questionsIn = (scope) => unitsIn(scope).flatMap((u) => u.questions);

function summarize(scope) {
  const words = wordsIn(scope);
  const questions = questionsIn(scope);
  const done = questions.map((q) => answers.get(q.id)).filter(Boolean);
  const attempts = done.reduce((n, a) => n + a.attempts, 0);
  const correct = done.reduce((n, a) => n + a.correct, 0);
  return {
    words: words.length,
    questions: questions.length,
    due: words.filter((w) => isDue(cards.get(w.id))).length,
    fresh: words.filter((w) => !cards.has(w.id)).length,
    mastered: words.filter((w) => isMastered(cards.get(w.id))).length,
    wrong: done.filter(isWrong).length,
    attempts,
    correct,
    percent: attempts ? Math.round((correct / attempts) * 100) : null,
  };
}

/* ---------- Mảnh giao diện dùng chung ---------- */

const meter = (value, max, kind = '') => {
  const bar = h('i');
  bar.style.width = `${max ? (value / max) * 100 : 0}%`;
  return h('div', { class: `meter ${kind}`, 'aria-hidden': 'true' }, bar);
};

function studyActions(scope, s) {
  const id = enc(scope);
  return h('div', { class: 'stack' },
    s.words > 0 && linkButton('Học flashcard', `#/cards/${id}`, 'primary'),
    s.questions > 0 && h('div', { class: 'row' },
      linkButton('Làm quiz', `#/quiz/${id}`),
      s.wrong > 0 && linkButton(`Làm lại câu sai (${s.wrong})`, `#/quiz/${id}/wrong`)));
}

function todayText(s) {
  if (!s.words) return 'Chưa có từ vựng trong phần này.';
  if (!s.due && !s.fresh) return 'Bạn đã ôn hết thẻ đến hạn.';
  return [s.due && `${s.due} thẻ đến hạn`, s.fresh && `${s.fresh} từ mới`].filter(Boolean).join(', ');
}

/* ---------- Màn hình chính ---------- */

function installHint() {
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (!isIos || installed || localStorage.getItem(FLAG_HINT)) return null;
  const note = h('div', { class: 'note' },
    h('p', null, h('b', null, 'Cài app trước khi học. '),
      'Trong Safari, bấm Chia sẻ rồi chọn "Thêm vào MH chính". Tiến độ học trong Safari không tự chuyển sang app đã cài.'),
    button('Đã hiểu', () => { localStorage.setItem(FLAG_HINT, '1'); note.remove(); }, 'compact'));
  return note;
}

function homeScreen() {
  if (!units.size) {
    return [heading('Chưa có dữ liệu'),
      h('p', null, 'Nạp một bộ từ vựng và câu hỏi để bắt đầu.'),
      linkButton('Mở trang Dữ liệu', '#/data', 'primary')];
  }
  const all = summarize('*');
  const words = wordsIn('*');
  return [
    installHint(),
    h('section', null, heading('Hôm nay'), h('p', { class: 'muted' }, todayText(all)), studyActions('*', all)),
    h('section', null,
      h('h2', null, 'Hộp thẻ của bạn'),
      h('ol', { class: 'boxes' }, [1, 2, 3, 4, 5].map((box) =>
        h('li', { class: box >= MASTERED_BOX && 'known' },
          h('b', null, String(words.filter((w) => cards.get(w.id)?.box === box).length)),
          h('span', null, `Hộp ${box}`)))),
      h('p', { class: 'muted small' }, `Bấm "Nhớ" để đưa thẻ lên hộp cao hơn. Từ hộp ${MASTERED_BOX} được tính là đã thuộc.`)),
    h('section', null,
      h('h2', null, 'Các phần'),
      h('ul', { class: 'list' }, store.sortedUnits().map((u) => {
        const s = summarize(u.unit_id);
        return h('li', null, h('a', { class: 'item', href: `#/unit/${enc(u.unit_id)}` },
          h('h3', null, u.title),
          h('p', { class: 'muted small' }, u.source_pages && `Trang ${u.source_pages}, `, `${s.words} từ, ${s.questions} câu hỏi`)));
      }))),
  ];
}

function unitScreen(id) {
  const unit = units.get(id);
  if (!unit) return missingScreen();
  const s = summarize(id);
  return [
    h('section', null,
      h('a', { class: 'link', href: '#/' }, '‹ Các phần'),
      heading(unit.title),
      h('p', { class: 'muted' }, unit.source_pages && `Trang ${unit.source_pages}. `, todayText(s)),
      studyActions(id, s)),
    s.words > 0 && h('section', null,
      h('h2', null, 'Từ vựng'),
      h('ul', { class: 'list' }, unit.vocabulary.map((w) => {
        const card = cards.get(w.id);
        return h('li', { class: 'item' },
          h('div', { class: 'item-head' },
            h('h3', { class: 'en', lang: 'en' }, w.word),
            h('span', { class: 'muted small' }, card ? `Hộp ${card.box}` : 'Từ mới')),
          h('p', null, h('span', { class: 'muted' }, `${w.pos}: `), w.meaning_vi));
      }))),
    button('Lưu phần này thành file JSON', () =>
      saveFile(`${unit.unit_id.replace(/[^\w.-]+/g, '-')}.json`, `${JSON.stringify(unit, null, 2)}\n`)
        .catch(() => toast('Không lưu được file. Hãy thử lại.'))),
  ];
}

const missingScreen = () => [heading('Không tìm thấy phần này'), linkButton('Về trang Học', '#/', 'primary')];

/* ---------- Lượt học: khung chung ---------- */

const homeOf = (scope) => (scope === '*' ? '#/' : `#/unit/${enc(scope)}`);

function sessionHead(scope, title, right) {
  return h('header', { class: 'session-head' },
    h('a', { class: 'close', href: homeOf(scope) }, 'Thoát'), heading(title),
    h('span', { class: 'muted small' }, right));
}

function sessionNotice(scope, title, text, ...actions) {
  return h('div', { class: 'session' }, sessionHead(scope, title, ''),
    h('p', null, text), actions, linkButton('Xong', homeOf(scope)));
}

/* ---------- Flashcard ---------- */

function cardsScreen(scope, option) {
  const words = wordsIn(scope);
  if (!words.length) return missingScreen();
  const queue = buildDeck(words, cards, { ahead: option === 'ahead' });
  const total = queue.length;
  const root = h('div', { class: 'session' });
  const tally = { forgot: 0, hard: 0, good: 0 };
  let busy = false;

  if (!total) {
    const next = Math.min(...words.map((w) => cards.get(w.id).due));
    return [sessionNotice(scope, 'Flashcard', `Bạn đã ôn hết thẻ đến hạn. Thẻ tiếp theo đến hạn sau ${describeWait(next)}.`,
      linkButton('Ôn trước hạn', `#/cards/${enc(scope)}/ahead`, 'primary'))];
  }

  async function grade(word, rating) {
    if (busy) return;
    busy = true;
    try {
      const next = gradeCard(cards.get(word.id), word.id, rating);
      await store.saveCard(next);
      queue.shift();
      if (rating === 'forgot') queue.push(word); // gặp lại ngay trong lượt này
      tally[rating]++;
      show(false);
    } catch {
      toast('Chưa lưu được tiến độ. Hãy bấm lại.');
    } finally {
      busy = false;
    }
  }

  function show(turned) {
    const word = queue[0];
    if (!word) return finish();
    const card = cards.get(word.id);
    const grades = [['forgot', 'Quên'], ['hard', 'Khó'], ['good', 'Nhớ']];

    root.replaceChildren(
      sessionHead(scope, 'Flashcard', `Còn ${queue.length} thẻ`),
      meter(total - queue.length, total),
      h('button', { type: 'button', class: `flashcard ${turned ? 'turned' : ''}`, onclick: () => show(!turned) },
        h('span', { class: 'card-top' }, h('span', null, word.pos), h('span', null, card ? `Hộp ${card.box}` : 'Từ mới')),
        h('span', { class: 'card-body' },
          h('span', { class: 'word', lang: 'en' }, word.word),
          turned && [
            h('span', { class: 'meaning' }, word.meaning_vi),
            (word.example_en || word.example_vi) && h('span', { class: 'example' },
              h('span', { class: 'en', lang: 'en' }, word.example_en),
              h('span', { class: 'muted' }, word.example_vi)),
          ])),
      h('div', { class: 'session-foot' }, turned
        ? h('div', { class: 'grades' }, grades.map(([rating, label]) =>
          h('button', { type: 'button', class: `btn g-${rating}`, onclick: () => grade(word, rating) },
            label, h('small', null, describeWait(gradeCard(card, word.id, rating).due)))))
        : button('Xem nghĩa', () => show(true), 'primary')));
    root.querySelector('.flashcard').focus({ preventScroll: true, focusVisible: false });
  }

  function finish() {
    const s = summarize(scope);
    const more = s.due + s.fresh;
    root.replaceChildren(...sessionNotice(scope, 'Flashcard',
      `Bạn đã học ${total} thẻ: ${tally.good} lần nhớ, ${tally.hard} lần khó, ${tally.forgot} lần quên.`,
      more > 0 && button(`Học tiếp (còn ${more} thẻ)`, () => go(`#/cards/${enc(scope)}`), 'primary')).childNodes);
    root.querySelector('h1').focus();
  }

  show(false);
  return [root];
}

/* ---------- Quiz ---------- */

function quizScreen(scope, option) {
  const wrongOnly = option === 'wrong';
  const pool = questionsIn(scope);
  if (!pool.length) return missingScreen();
  const title = wrongOnly ? 'Câu đã sai' : 'Quiz';
  const list = pickQuestions(pool, answers, wrongOnly);
  if (!list.length) {
    return [sessionNotice(scope, title, 'Không còn câu sai nào cần làm lại.',
      linkButton('Làm quiz', `#/quiz/${enc(scope)}`, 'primary'))];
  }

  const root = h('div', { class: 'session' });
  const results = []; // chỉ số đáp án đã chọn, theo thứ tự câu
  const isRight = (i) => results[i] === list[i].answer_index;

  const strip = (current) => h('div', { class: 'answer-strip', 'aria-hidden': 'true' }, list.map((_, i) =>
    h('i', { class: i < results.length ? (isRight(i) ? 'right' : 'wrong') : i === current && 'now' })));

  const choiceList = (q, picked, onpick) => h('div', { class: 'choices' }, q.choices.map((text, i) => {
    const answered = picked !== undefined;
    const right = answered && i === q.answer_index;
    const wrong = answered && i === picked && !right;
    return h('button', {
      type: 'button', disabled: answered, onclick: () => onpick(i),
      class: `choice ${right ? 'right' : ''} ${wrong ? 'wrong' : ''} ${i === picked ? 'picked' : ''}`,
    },
    h('span', { class: 'bubble' }, LETTERS[i]), h('span', { lang: 'en' }, text),
    right && h('span', { class: 'verdict' }, 'Đáp án đúng'), wrong && h('span', { class: 'verdict' }, 'Bạn chọn'));
  }));

  function show(index) {
    const q = list[index];
    const picked = results[index];
    const answered = picked !== undefined;
    const last = index === list.length - 1;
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

    root.replaceChildren(...[
      sessionHead(scope, title, `Câu ${index + 1}/${list.length}`),
      strip(index),
      h('h2', { class: 'question', lang: 'en', tabindex: '-1' }, q.question),
      choiceList(q, picked, pick),
      answered && h('div', { class: `note ${isRight(index) ? 'good' : 'bad'}`, tabindex: '-1' },
        h('b', null, isRight(index) ? 'Đúng' : `Sai. Đáp án đúng là ${LETTERS[q.answer_index]}`),
        q.explanation_vi && h('p', null, q.explanation_vi)),
      answered && h('div', { class: 'session-foot' },
        button(last ? 'Xem kết quả' : 'Câu tiếp theo', () => (last ? finish() : show(index + 1)), 'primary')),
    ].filter(Boolean));

    if (answered) root.querySelector('.note').focus();
    else {
      root.querySelector('.question').focus({ preventScroll: true });
      scrollTo(0, 0);
    }
  }

  function finish() {
    const right = list.filter((_, i) => isRight(i)).length;
    const missed = list.filter((_, i) => !isRight(i));
    root.replaceChildren(...[
      sessionHead(scope, 'Kết quả', ''),
      h('div', null,
        h('p', { class: 'score' }, `${right}/${list.length}`),
        h('p', { class: 'muted' }, missed.length ? 'Các câu sai được giữ lại đến khi bạn làm đúng.' : 'Bạn làm đúng tất cả.')),
      strip(-1),
      h('div', { class: 'stack' },
        missed.length > 0 && button('Làm lại câu sai', () => go(`#/quiz/${enc(scope)}/wrong`), 'primary'),
        button('Làm lượt mới', () => go(`#/quiz/${enc(scope)}`)),
        linkButton('Xong', homeOf(scope))),
      missed.length > 0 && h('section', null,
        h('h2', null, 'Xem lại câu sai'),
        h('ul', { class: 'list' }, missed.map((q) => h('li', { class: 'item' },
          h('p', { class: 'en', lang: 'en' }, q.question),
          h('p', null, h('b', null, `${LETTERS[q.answer_index]}. `), h('b', { class: 'en', lang: 'en' }, q.choices[q.answer_index])),
          h('p', { class: 'muted small' }, q.explanation_vi))))),
    ].filter(Boolean));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  show(0);
  return [root];
}

/* ---------- Thống kê ---------- */

function statsScreen() {
  const all = summarize('*');
  return [
    heading('Thống kê'),
    h('dl', { class: 'figures' },
      h('div', null, h('dt', null, `trong ${all.words} từ đã thuộc`), h('dd', null, String(all.mastered))),
      h('div', null, h('dt', null, all.attempts ? `đúng trong ${all.attempts} lượt trả lời` : 'chưa làm câu quiz nào'),
        h('dd', null, all.percent === null ? '0' : `${all.percent}%`))),
    units.size > 0 && h('section', null,
      h('h2', null, 'Theo từng phần'),
      h('ul', { class: 'list' }, store.sortedUnits().map((u) => {
        const s = summarize(u.unit_id);
        return h('li', { class: 'item' },
          h('h3', null, u.title),
          h('div', { class: 'item-head small' }, h('span', null, 'Từ đã thuộc'), h('span', null, `${s.mastered}/${s.words}`)),
          meter(s.mastered, s.words, 'good'),
          h('div', { class: 'item-head small' }, h('span', null, 'Quiz đúng'),
            h('span', null, s.percent === null ? 'Chưa làm' : `${s.percent}% (${s.correct}/${s.attempts} lượt)`)),
          meter(s.correct, s.attempts));
      }))),
    h('p', { class: 'muted small' }, `Từ được tính là đã thuộc khi thẻ ở hộp ${MASTERED_BOX} hoặc 5.`),
  ];
}

/* ---------- Dữ liệu ---------- */

const MAX_ERRORS = 8;

function reportView(report) {
  return report.map((r) => {
    if (!r.errors.length) {
      return h('div', { class: 'note good' }, h('p', null, h('b', null, `${r.replaced ? 'Đã cập nhật' : 'Đã nạp'} ${r.name}: `),
        `${r.unit.title} (${r.unit.vocabulary.length} từ, ${r.unit.questions.length} câu hỏi)`));
    }
    const rest = r.errors.length - MAX_ERRORS;
    return h('div', { class: 'note bad' },
      h('p', null, h('b', null, `Không nạp ${r.name}. `), 'Dữ liệu đang có không thay đổi.'),
      h('ul', null, r.errors.slice(0, MAX_ERRORS).map((e) => h('li', null, e)), rest > 0 && h('li', null, `và ${rest} lỗi khác`)));
  });
}

function dataScreen() {
  const report = h('div', { class: 'stack', role: 'status' });
  const unitList = h('section');
  const url = h('input', {
    type: 'text', id: 'index-url', inputmode: 'url', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
    value: localStorage.getItem(KEY_URL) ?? DEFAULT_INDEX_URL,
  });

  function drawUnits() {
    unitList.replaceChildren(h('h2', null, `Đã nạp ${units.size} phần`), ...(units.size ? [h('ul', { class: 'list' },
      store.sortedUnits().map((u) => h('li', { class: 'unit-tools' },
        h('div', null, h('h3', null, u.title),
          h('p', { class: 'muted small' }, `${u.unit_id}, ${u.vocabulary.length} từ, ${u.questions.length} câu hỏi`)),
        h('button', { type: 'button', class: 'btn compact danger', 'aria-label': `Xóa ${u.title}`, onclick: () => removeUnit(u) }, 'Xóa'))))] : []));
  }

  async function removeUnit(u) {
    const ok = await ask({
      title: 'Xóa phần này?', body: `"${u.title}" sẽ bị gỡ khỏi máy. Tiến độ học được giữ lại, nạp lại phần này là học tiếp được.`,
      action: 'Xóa', danger: true,
    });
    if (!ok) return;
    try {
      await store.deleteUnit(u.unit_id);
      drawUnits();
    } catch {
      toast('Không xóa được. Hãy thử lại.');
    }
  }

  async function run(work) {
    report.replaceChildren(h('p', { class: 'muted' }, 'Đang nạp…'));
    const result = await work();
    report.replaceChildren(...reportView(result));
    drawUnits();
    return result;
  }

  async function loadUrl(event) {
    event.preventDefault();
    const address = url.value.trim();
    if (!address) return toast('Hãy nhập địa chỉ file.');
    const submit = event.submitter;
    if (submit) submit.disabled = true;
    const result = await run(() => store.importFromUrl(address));
    if (result.some((r) => !r.errors.length)) localStorage.setItem(KEY_URL, address);
    if (submit) submit.disabled = false;
  }

  async function exportBackup() {
    const d = new Date();
    const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    try {
      await saveFile(`toeic-sao-luu-${day}.json`, JSON.stringify(store.makeBackup()));
    } catch {
      toast('Không xuất được bản sao lưu. Hãy thử lại.');
    }
  }

  async function importBackup([file]) {
    let backup;
    try {
      backup = await store.readBackup(file);
    } catch (err) {
      backup = { errors: [err.message] };
    }
    if (backup.errors.length) return report.replaceChildren(...reportView([{ name: file.name, errors: backup.errors }]));

    const { data } = backup;
    const ok = await ask({
      title: 'Thay bằng bản sao lưu?',
      body: `Bản sao lưu có ${data.units.length} phần, tiến độ của ${data.cards.length} thẻ và ${data.answers.length} câu quiz. Toàn bộ dữ liệu và tiến độ trên máy này sẽ bị thay thế.`,
      action: 'Thay thế', danger: true,
    });
    if (!ok) return;
    try {
      await store.restoreBackup(data);
      report.replaceChildren(h('div', { class: 'note good' }, h('p', null, 'Đã khôi phục bản sao lưu.')));
      drawUnits();
    } catch {
      report.replaceChildren(h('div', { class: 'note bad' }, h('p', null, 'Không khôi phục được. Dữ liệu đang có không thay đổi.')));
    }
  }

  drawUnits();
  return [
    heading('Dữ liệu'),
    report,
    unitList,
    h('section', null,
      h('h2', null, 'Nạp thêm phần'),
      h('p', { class: 'muted small' }, 'Nạp lại một phần đã có sẽ cập nhật nội dung và giữ nguyên tiến độ.'),
      filePicker('Chọn file JSON', { multiple: true, primary: true, onfiles: (files) => run(() => store.importFiles(files)) }),
      h('form', { class: 'stack', onsubmit: loadUrl },
        h('label', { for: 'index-url' }, 'Hoặc tải từ địa chỉ'), url,
        h('button', { class: 'btn' }, 'Tải từ địa chỉ này')),
      h('h3', null, 'Hoặc soạn từ sách của bạn'),
      linkButton('Tạo từ PDF', '#/pdf')),
    h('section', null,
      h('h2', null, 'Sao lưu'),
      h('p', { class: 'muted small' }, 'Bản sao lưu gồm nội dung các phần và toàn bộ tiến độ học.'),
      button('Xuất bản sao lưu', exportBackup),
      filePicker('Nhập bản sao lưu', { onfiles: importBackup })),
  ];
}

/* ---------- Điều hướng ---------- */

const ROUTES = {
  '': { view: homeScreen, tab: '#/' },
  unit: { view: unitScreen, tab: '#/' },
  stats: { view: statsScreen, tab: '#/stats' },
  data: { view: dataScreen, tab: '#/data' },
  pdf: { view: pdfScreen, tab: '#/data' },
  cards: { view: cardsScreen, session: true },
  quiz: { view: quizScreen, session: true },
};

function parseRoute() {
  try {
    const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    return { route: ROUTES[name] ?? ROUTES[''], args };
  } catch {
    return { route: ROUTES[''], args: [] };
  }
}

function render() {
  const { route, args } = parseRoute();
  document.body.classList.toggle('in-session', Boolean(route.session));
  for (const a of document.querySelectorAll('#tabs a')) {
    if (a.getAttribute('href') === route.tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  screen.replaceChildren(...route.view(...args).filter(Boolean));
  scrollTo(0, 0);
}

// Đi tới một địa chỉ, kể cả khi đang ở đúng địa chỉ đó (bắt đầu lượt mới).
function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

addEventListener('hashchange', () => {
  render();
  screen.querySelector('h1')?.focus({ preventScroll: true });
});
// Mở lại app sau một thời gian: cập nhật số thẻ đến hạn.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ['', '#/'].includes(location.hash)) render();
});

/* ---------- Khởi động ---------- */

async function start() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Không bật được chế độ offline:', err));
  }
  try {
    await store.loadState();
  } catch (err) {
    console.error(err);
    screen.replaceChildren(heading('Không mở được bộ nhớ'),
      h('p', null, 'App cần lưu dữ liệu trên máy. Hãy tắt chế độ duyệt web riêng tư, rồi mở lại app.'));
    return;
  }
  navigator.storage?.persist?.().catch(() => {});

  // Lần mở đầu tiên: nạp sẵn bộ dữ liệu đi kèm.
  if (!units.size && !localStorage.getItem(FLAG_SEEDED)) {
    const report = await store.importFromUrl(DEFAULT_INDEX_URL);
    for (const r of report) if (r.errors.length) console.warn(r.name, r.errors);
  }
  if (units.size) localStorage.setItem(FLAG_SEEDED, '1');
  render();
}

start();

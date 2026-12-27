// Các trò chơi: thử thách 60 giây và ô chữ (mở bằng vàng, chỉ dùng từ đã học), và Đấu nhanh với các câu Part 5.
import { studying } from './clock.js';
import { BLITZ } from './config.js';
import { buildCrossword, cellsOf, crosswordWords } from './crossword.js';
import { has } from './decor.js';
import { isReal } from './exam.js';
import { earnings, wordRow } from './pieces.js';
import { practiceOrder, quickChoice } from './practice.js';
import { earnedSince, finishBlitz, finishDrill, mark } from './progress.js';
import { questionsIn, wordsIn } from './scope.js';
import { play as sound } from './sfx.js';
import * as store from './store.js';
import { shuffle } from './study.js';
import { band, bigWord, button, go, h, icon, ipa, linkButton, meter, posName, toast } from './ui.js';
import { choiceList, markSound, missedSection, notice, sessionHead } from './view-session.js';
import { CROSS, SPRINT } from './wares.js';

const EXIT = '#/practice';
export const BLITZ_TITLE = 'Đấu nhanh Part 5';
/** Các từ đã học, từ yếu đứng trước. */
const learnedWords = () => practiceOrder(wordsIn('*').filter((w) => store.cards.has(w.id)), store.cards);

/** Màn hình báo chưa chơi được, hoặc null. */
function blocked(item, count) {
  if (!has(item)) return [notice('*', item.title, 'Trò chơi này mở bằng vàng trong Cửa hàng.', linkButton('Tới Cửa hàng', '#/rewards/shop', 'marker'))];
  if (count < item.words) return [notice('*', 'Chưa đủ từ', `Cần ít nhất ${item.words} từ đã học hợp với trò này. Bạn đang có ${count}.`, linkButton('Học từ mới', '#/cards/*/new', 'marker'))];
  return null;
}

const save = (...args) => finishDrill(...args).catch(() => toast('Chưa lưu được kết quả.'));

/* ---------- Trò chơi tính giờ ---------- */

const SHOW_RIGHT = 160; // mili giây dừng lại sau khi chọn đúng
const SHOW_WRONG = 1100; // chọn sai thì dừng lâu hơn, đủ để đọc đáp án
const GOOD_SCORE = 10;

/**
 * Trả lời càng nhiều càng tốt cho tới khi hết giờ.
 * `game`: tên trong wallet.records, `unit`: 'từ' hoặc 'câu', `kind`: loại giờ học để cộng vào kế hoạch.
 * `deal()`: bắt đầu một lượt, trả về hàm cho câu kế tiếp { item, face, choices, answer, lang }.
 * `save(score, log)`: ghi kết quả, `log` là [{ item, right }]. `review(log)`: phần xem lại ở trang kết quả.
 */
function race({ game, title, about, seconds, unit, kind, deal, save, review }) {
  const root = h('div', { class: 'session' });
  const record = () => store.wallet.records[game] ?? 0;
  let timer;

  function ready() {
    root.className = 'session on-band';
    root.replaceChildren(...notice('*', title, about,
      record() > 0 && h('p', null, `Kỷ lục của bạn: ${record()} ${unit}.`),
      button('Bắt đầu', play, 'marker')).childNodes);
    root.querySelector('.close').setAttribute('href', EXIT);
  }

  function play() {
    const start = mark();
    studying(kind);
    const before = record();
    const take = deal();
    const log = [];
    let score = 0;
    let over = false;
    let beat = seconds; // số giây đang hiện, mười giây cuối thì nghe tích tắc
    const end = Date.now() + seconds * 1000;
    const clock = h('b', { class: 'clock' });
    const count = h('span', null, `0 ${unit}`);
    const time = meter(1, 1);
    const body = h('div', { class: 'wrap fill quiz sprint' });
    root.className = 'session';
    root.replaceChildren(band('slim', sessionHead('*', title, time, count, EXIT)), body);

    const tick = () => {
      if (!root.isConnected) return clearInterval(timer);
      const left = Math.max(0, end - Date.now());
      time.firstChild.style.width = `${left / seconds / 10}%`;
      const now = Math.ceil(left / 1000);
      if (now < beat && now <= 10 && now) sound('tick', { left: now });
      beat = now;
      clock.textContent = `${now} giây`;
      if (!left) finish();
    };
    clearInterval(timer);
    timer = setInterval(tick, 100);

    function next() {
      if (over) return;
      const { item, face, choices, answer, lang } = take();
      const draw = (picked) => body.replaceChildren(
        h('div', { class: 'sprint-word' }, clock, face),
        choiceList(choices, answer, picked, (i) => {
          if (over) return;
          const right = i === answer;
          log.push({ item, right });
          markSound(log.map((x) => x.right));
          if (right) count.textContent = `${++score} ${unit}`;
          draw(i);
          setTimeout(next, right ? SHOW_RIGHT : SHOW_WRONG);
        }, lang));
      draw();
    }

    async function finish() {
      if (over) return;
      over = true;
      clearInterval(timer);
      studying(null);
      await save(score, log).catch(() => toast('Chưa lưu được kết quả.'));
      if (!root.isConnected) return;
      sound('finish', { share: score > before ? 1 : 0.6 });
      root.replaceChildren(
        band('', sessionHead('*', 'Kết quả', null, '', EXIT),
          h('p', { class: 'score' }, String(score)),
          h('p', null, `${unit} đúng trong ${seconds} giây. `, score > before ? 'Kỷ lục mới!' : `Kỷ lục: ${before} ${unit}.`),
          earnings(earnedSince(start))),
        h('div', { class: 'wrap page' },
          h('div', { class: 'stack' }, button('Chơi lại', play, 'primary'), linkButton('Xong', EXIT)),
          review(log)));
      scrollTo(0, 0);
      root.querySelector('h1').focus();
    }

    tick();
    next();
  }

  ready();
  return [root];
}

export function sprintScreen() {
  const learned = learnedWords();
  const stop = blocked(SPRINT, learned.length);
  if (stop) return stop;
  const pool = wordsIn('*');
  const missedIn = (log) => [...new Set(log.filter((x) => !x.right).map((x) => x.item))];
  return race({
    game: 'sprint', title: SPRINT.title, seconds: SPRINT.seconds, unit: 'từ', kind: 'words',
    about: 'Chọn nghĩa đúng của từng từ, càng nhiều càng tốt. Chọn sai thì mất thêm một giây để xem đáp án.',
    deal() {
      let queue = [];
      return () => {
        let ex;
        while (!ex) {
          if (!queue.length) queue = learnedWords();
          ex = quickChoice(queue.shift(), pool);
        }
        return { item: ex.word, face: [bigWord(ex.word.word), ipa(ex.word) ?? ''], choices: ex.choices, answer: ex.answer, lang: 'vi' };
      };
    },
    save: (score, log) => finishDrill('sprint', score >= GOOD_SCORE, missedIn(log), { gold: Math.floor(score / 2), score }),
    review: (log) => missedIn(log).length > 0 && h('section', null, h('h2', null, 'Từ cần xem lại'), h('ul', { class: 'list' }, missedIn(log).map((w) => wordRow(w)))),
  });
}

/** Đấu nhanh Part 5: câu lấy từ các bộ sách, câu sai vào sổ lỗi sai như làm quiz. */
export function blitzScreen() {
  const pool = questionsIn('*').filter((q) => q.type === 'part5' && isReal(q));
  if (pool.length < BLITZ.min) {
    return [notice('*', 'Chưa đủ câu', `Cần ít nhất ${BLITZ.min} câu Part 5, máy này có ${pool.length}. Nạp gói ZIP của sách ở trang Dữ liệu.`, linkButton('Mở trang Dữ liệu', '#/data', 'marker'))];
  }
  const lastAt = (q) => store.answers.get(q.id)?.last_at ?? 0;
  return race({
    game: 'blitz', title: BLITZ_TITLE, seconds: BLITZ.seconds, unit: 'câu', kind: 'part5',
    about: `Trả lời càng nhiều câu Part 5 càng tốt trong ${BLITZ.seconds} giây. Chọn sai thì mất thêm một giây, và câu đó vào sổ lỗi sai.`,
    deal() {
      const queue = shuffle(pool).sort((a, b) => lastAt(a) - lastAt(b)); // câu chưa làm trước, rồi tới câu làm lâu nhất
      return () => {
        const q = queue.shift();
        queue.push(q);
        return { item: q, face: h('h2', { class: 'question', lang: 'en' }, q.question), choices: q.choices, answer: q.answer_index };
      };
    },
    save: (score, log) => finishBlitz(score, log.map(({ item, right }) => ({ q: item, right }))),
    review: (log) => missedSection(log.filter((x) => !x.right).map((x) => x.item)),
  });
}

/* ---------- Ô chữ ---------- */

const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
let game = null; // ô chữ đang chơi dở, còn giữ tới khi đóng app

function newGame(list) {
  const puzzle = buildCrossword(list.slice(0, 40), { size: CROSS.size });
  if (!puzzle) return null;
  const cells = new Map(); // ô -> { letter: chữ đúng, entries: các từ đi qua }
  for (const entry of puzzle.entries) {
    entry.cells = cellsOf(entry);
    entry.cells.forEach((cell, i) => cells.set(cell, { letter: entry.text[i], entries: [...(cells.get(cell)?.entries ?? []), entry] }));
  }
  return { ...puzzle, cells, typed: new Map(), solved: new Set(), helped: new Set(), entry: puzzle.entries[0], at: puzzle.entries[0].cells[0], start: mark() };
}

export function crossScreen() {
  const list = crosswordWords(learnedWords(), CROSS.size);
  const stop = blocked(CROSS, list.length);
  if (stop) return stop;
  game ??= newGame(list);
  if (!game) return [notice('*', 'Chưa ghép được', 'Các từ đã học chưa đủ chữ cái chung để xếp thành ô chữ. Học thêm vài từ rồi quay lại.', linkButton('Học từ mới', '#/cards/*/new', 'marker'))];

  const root = h('div', { class: 'session' });
  const { rows, cols, cells, entries, typed, solved, helped, start } = game;
  let saving;
  const isLocked = (cell) => cells.get(cell).entries.some((e) => solved.has(e));
  const isFull = (entry) => entry.cells.every((cell) => typed.has(cell));
  const isRight = (entry) => entry.cells.every((cell) => typed.get(cell) === cells.get(cell).letter);

  /* Lưới: vẽ một lần, sau đó chỉ đổi chữ và màu. */
  const boxes = new Map();
  const grid = h('div', { class: 'cross', role: 'group', 'aria-label': 'Ô chữ' });
  grid.style.setProperty('--cols', cols);
  grid.style.setProperty('--rows', rows);
  for (const [cell, { entries: through }] of cells) {
    const [row, col] = cell.split(',').map(Number);
    const first = through.find((e) => e.cells[0] === cell);
    const box = h('button', { type: 'button', onclick: () => tap(cell) }, first && h('small', { 'aria-hidden': 'true' }, String(first.number)), h('b'));
    box.style.gridArea = `${row + 1} / ${col + 1}`;
    box.dataset.place = `Hàng ${row + 1}, cột ${col + 1}`;
    boxes.set(cell, box);
    grid.append(box);
  }
  const top = h('div');
  const clue = h('div', { class: 'clue' });
  const helpButton = h('button', { type: 'button', class: 'side', 'aria-label': 'Mở một chữ', onclick: help }, icon('hint'));
  const keys = h('div', { class: 'keys', role: 'group', 'aria-label': 'Bàn phím' }, KEYS.map((row, i) => h('div', null,
    i === 2 && helpButton,
    [...row].map((letter) => h('button', { type: 'button', onclick: () => type(letter) }, letter)),
    i === 2 && h('button', { type: 'button', class: 'side', 'aria-label': 'Xóa', onclick: erase }, icon('erase')))));

  function draw() {
    const { entry, at } = game;
    for (const [cell, box] of boxes) {
      const letter = typed.get(cell) ?? '';
      const wrong = letter && !isLocked(cell) && cells.get(cell).entries.some((e) => isFull(e) && !isRight(e)) && letter !== cells.get(cell).letter;
      box.className = [isLocked(cell) ? 'solved' : wrong ? 'wrong' : '', entry.cells.includes(cell) && 'on', cell === at && 'at'].filter(Boolean).join(' ');
      box.lastChild.textContent = letter;
      box.setAttribute('aria-label', `${box.dataset.place}, ${letter ? `chữ ${letter}` : 'trống'}${wrong ? ', chưa đúng' : ''}`);
    }
    top.replaceChildren(band('slim', sessionHead('*', CROSS.title, meter(solved.size, entries.length), `${solved.size}/${entries.length}`, EXIT)));
    const step = (by, label, name) => h('button', { type: 'button', class: 'step', 'aria-label': label, onclick: () => { move(by); draw(); } }, icon(name));
    clue.replaceChildren(step(-1, 'Từ trước', 'back'),
      h('div', { 'aria-live': 'polite' },
        h('p', { class: 'muted small' }, `${entry.number} ${entry.down ? 'dọc' : 'ngang'}, ${entry.text.length} chữ cái, ${posName(entry.word.pos)}${helped.has(entry) ? ', đã gợi ý' : ''}`),
        h('p', { class: 'clue-text' }, entry.word.meaning_vi)),
      step(1, 'Từ sau', 'next'));
    helpButton.disabled = solved.has(entry);
  }

  /** Chọn một từ, đứng ở ô trống đầu tiên của nó. */
  function choose(entry) {
    game.entry = entry;
    game.at = entry.cells.find((cell) => !typed.has(cell)) ?? entry.cells.find((cell) => !isLocked(cell)) ?? entry.cells[0];
  }
  /** Sang từ chưa giải kế tiếp hoặc trước đó. */
  function move(by) {
    let i = entries.indexOf(game.entry);
    for (let n = 0; n < entries.length; n++) {
      i = (i + by + entries.length) % entries.length;
      if (!solved.has(entries[i])) return choose(entries[i]);
    }
  }
  function tap(cell) {
    const through = cells.get(cell).entries;
    // Bấm lại vào ô giao nhau thì đổi giữa ngang và dọc.
    const other = through.find((e) => e !== game.entry);
    if (!through.includes(game.entry) || (cell === game.at && other)) game.entry = through.find((e) => e !== game.entry && !solved.has(e)) ?? other ?? game.entry;
    game.at = cell;
    draw();
  }

  /** Sau khi điền một ô: khóa các từ vừa đúng, lưu, rồi đi tiếp. */
  function settle(cell) {
    for (const entry of cells.get(cell).entries) {
      if (solved.has(entry) || !isFull(entry) || !isRight(entry)) continue;
      solved.add(entry);
      if (solved.size < entries.length) sound('right', { run: solved.size });
      const own = !helped.has(entry);
      saving = save('cross', own, own ? [] : [entry.word]);
    }
    if (solved.size === entries.length) return finish();
    if (solved.has(game.entry)) move(1);
    else if (!isFull(game.entry)) {
      const line = game.entry.cells;
      const i = line.indexOf(cell);
      game.at = [...line.slice(i + 1), ...line.slice(0, i)].find((c) => !typed.has(c)) ?? cell;
    } // điền kín mà sai thì đứng yên, bấm Xóa là lùi dần
    draw();
  }
  function type(letter) {
    const { entry } = game;
    let { at } = game;
    if (solved.has(entry)) return;
    if (isLocked(at)) at = entry.cells.slice(entry.cells.indexOf(at)).find((c) => !isLocked(c)) ?? entry.cells.find((c) => !isLocked(c));
    typed.set(at, letter);
    settle(at);
  }
  function erase() {
    const { entry, at } = game;
    if (typed.has(at) && !isLocked(at)) typed.delete(at);
    else {
      const filled = (c) => typed.has(c) && !isLocked(c);
      const before = entry.cells.slice(0, entry.cells.indexOf(at)).findLast(filled) ?? entry.cells.findLast(filled);
      if (before) { typed.delete(before); game.at = before; }
    }
    draw();
  }
  function help() {
    const { entry, at } = game;
    const off = (c) => typed.get(c) !== cells.get(c).letter;
    const cell = off(at) ? at : entry.cells.find(off);
    if (!cell) return;
    helped.add(entry);
    typed.set(cell, cells.get(cell).letter);
    settle(cell);
  }

  async function finish() {
    game = null;
    studying(null);
    await saving;
    if (!root.isConnected) return;
    const own = entries.length - helped.size;
    sound('finish', { share: own / entries.length });
    root.replaceChildren(
      band('', sessionHead('*', 'Kết quả', null, '', EXIT),
        h('p', { class: 'score' }, `${own}/${entries.length}`),
        h('p', null, helped.size ? 'từ bạn tự giải. Từ phải gợi ý sẽ quay lại trong lượt thẻ kế tiếp.' : 'từ, bạn tự giải hết.'),
        earnings(earnedSince(start))),
      h('div', { class: 'wrap page' },
        h('div', { class: 'stack' }, button('Ô chữ mới', () => go('#/cross'), 'primary'), linkButton('Xong', EXIT)),
        h('section', null, h('h2', null, 'Các từ trong ô chữ'), h('ul', { class: 'list' }, entries.map(({ word }) => wordRow(word))))));
    scrollTo(0, 0);
    root.querySelector('h1').focus();
  }

  root.append(top, h('div', { class: 'wrap fill cross-page' }, h('div', { class: 'cross-room' }, grid), clue, keys));
  document.addEventListener('keydown', function onkey(e) {
    if (!root.isConnected) return document.removeEventListener('keydown', onkey);
    if (!grid.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') erase();
    else if (/^[a-z]$/i.test(e.key)) type(e.key.toLowerCase());
    else return;
    e.preventDefault();
  });
  studying('words');
  draw();
  return [root];
}

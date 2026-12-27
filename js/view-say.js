// Nói thử: bảng trượt lên từ dưới, đọc một từ hoặc câu rồi xem máy nghe ra gì. Luật chấm ở js/say-check.js, phần micro ở js/voice-in.js.
import { TALK } from './config.js';
import { slashed } from './phonics.js';
import { finishTalk } from './progress.js';
import { adviceFor, judge } from './say-check.js';
import { homeOf, soundLessons } from './scope.js';
import { play as sound } from './sfx.js';
import { hush, sayButton, speak } from './speech.js';
import { canJudge, canRecord, canTalk, hasJudge, listenOnce, recordOnce, setJudge } from './voice-in.js';
import { amount, button, h, icon, toast } from './ui.js';

const WHY = {
  denied: 'App chưa được dùng micro. Trên iPhone: mở Cài đặt, tìm Safari, vào Micrô rồi chọn Cho phép. Sau đó mở lại app.',
  blocked: 'Máy này không cho app nhận dạng giọng nói. iPhone thường chặn việc này khi mở app từ màn hình chính.',
  silent: 'Máy không nghe thấy gì. Đưa micro lại gần và đọc to hơn.',
  network: 'Nhận dạng giọng nói cần có mạng. Kiểm tra mạng rồi thử lại.',
};
const WORDS = { right: 'Đúng rồi', close: 'Gần đúng', wrong: 'Chưa đúng' };
const WAY = {
  judge: 'Giọng của bạn được dịch vụ nhận dạng của trình duyệt (Apple, Google hoặc Microsoft) xử lý. App không lưu lại.',
  record: 'Đoạn ghi chỉ nằm trên máy này và mất khi bạn đóng bảng.',
};

/** Bài phát âm có dạy âm này trên máy: { mouth, unit }, hoặc undefined. */
function taught(ipa) {
  const plain = slashed(ipa);
  for (const unit of soundLessons()) {
    const found = (unit.phonics.sounds ?? []).find((one) => slashed(one.ipa) === plain);
    if (found) return { mouth: found.mouth_vi, unit };
  }
  return undefined;
}
function advice(gap) {
  const tip = adviceFor(gap);
  if (!tip) return null;
  const lesson = tip.ipa && taught(tip.ipa);
  return h('div', { class: 'say-tip' }, h('b', null, tip.title), h('p', null, lesson?.mouth || tip.text),
    lesson && h('a', { class: 'link small', href: homeOf(lesson.unit.unit_id) }, `Mở bài ${lesson.unit.phonics.lesson}: ${lesson.unit.phonics.title_vi}`));
}
/** Giữ chữ hoa và dấu câu như trong sách khi tô từng từ của câu. */
function asPrinted(text, marks) {
  const words = text.split(/\s+/);
  return words.length === marks.length ? marks.map(([, ok], i) => [words[i], ok]) : marks;
}
const marked = (bits, gap = '') => bits.flatMap(([text, ok], i) => [i > 0 && gap, ok ? text : h('mark', { class: 'off' }, text)]).filter(Boolean);

/** Mở bảng. `items`: [{ text, ipa, vi, rival }], `rival`: từ dễ lẫn đang học cùng. */
function openTalk(items) {
  let at = 0;
  let way = canJudge() ? 'judge' : 'record';
  let work = null; // lượt nghe hoặc ghi đang chạy
  let url = null;  // đoạn vừa ghi
  let shut = false;
  const good = new Set();
  const player = new Audio();
  const close = () => dialog.close();
  const head = h('h2', { tabindex: '-1' }, 'Nói thử');
  const body = h('div', { class: 'lesson-body page say-body' });
  const dialog = h('dialog', { class: 'lesson-dialog road-sheet say-sheet', 'aria-label': 'Nói thử', onclick: (e) => { if (e.target === dialog) close(); } },
    h('div', { class: 'lesson-top' }, head, h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: close }, icon('close'))), body);

  const drop = () => { player.pause(); player.removeAttribute('src'); if (url) URL.revokeObjectURL(url); url = null; };
  const halt = () => { const now = work; work = null; now?.stop(); };
  const pickItem = (i) => { halt(); drop(); hush(); at = i; draw(); };

  /** `now`: { live, heard } khi đang nghe, { result, gold } khi đã chấm, { mine } khi đã ghi xong, { error }. */
  function draw(now = {}) {
    const item = items[at];
    const { result } = now;
    const word = result?.gap && result.state !== 'right' ? marked(result.gap.bits) : result?.marks ? marked(asPrinted(item.text, result.marks), ' ') : item.text;
    const more = items.length > 1 && at < items.length - 1 && (result?.state === 'right' || now.graded);
    const onMic = document.activeElement?.classList.contains('mic'); // vẽ lại thì giữ con trỏ bàn phím ở nút micro
    const mic = h('button', { type: 'button', class: `mic ${now.live ? 'live' : ''}`, 'aria-label': now.live ? 'Dừng' : 'Bắt đầu nói', onclick: () => (now.live ? work?.stop() : begin()) }, icon(now.live ? 'pause' : 'mic'));
    body.replaceChildren(...[
      items.length > 1 && h('div', { class: 'say-tabs' }, items.map((one, i) => h('button', { type: 'button', class: good.has(i) ? 'done' : '', 'aria-pressed': String(i === at), onclick: () => pickItem(i) }, good.has(i) && icon('check'), h('span', { lang: 'en' }, one.short ?? one.text)))),
      h('div', { class: `say-target ${item.text.length > 24 ? 'long' : ''}` }, h('p', { class: 'say-word', lang: 'en' }, word), item.ipa && h('p', { class: 'ipa' }, slashed(item.ipa)), item.vi && h('p', { class: 'muted' }, item.vi)),
      h('div', { class: 'row say-model' }, sayButton(item.text, { label: 'Nghe mẫu', clear: true }), sayButton(item.text, { label: 'Nghe chậm', clear: true, slow: true })),
      way && h('div', { class: 'say-mic' }, mic, h('p', { role: 'status' }, now.live ? now.heard || (now.open ? 'Đang nghe, bạn đọc đi' : 'Đang mở micro') : way === 'judge' ? 'Bấm micro rồi đọc' : url ? 'Bấm micro để ghi lại' : 'Bấm micro, đọc, rồi bấm lần nữa để dừng')),
      now.error && h('p', { class: 'note bad' }, WHY[now.error] ?? WHY.blocked, now.moved && ' Bạn ghi âm rồi tự nghe so với mẫu nhé.'),
      result && h('div', { class: `note answer ${result.state === 'wrong' ? 'bad' : 'good'}` },
        h('b', null, WORDS[result.state]), now.gold > 0 && h('span', { class: 'gain' }, amount('gold', now.gold, '+')),
        result.state !== 'right' && h('p', null, 'Máy nghe ra: ', h('b', { lang: 'en' }, result.heard)),
        result.state === 'close' && !result.marks && h('p', { class: 'small' }, 'Từ đúng có trong các khả năng máy đoán, nhưng chưa phải khả năng đầu tiên. Đọc rõ hơn một chút.'),
        result.state !== 'right' && advice(result.gap)),
      url && way === 'record' && !now.live && compare(now, item),
      more && button(`Tiếp: ${items[at + 1].short ?? items[at + 1].text}`, () => pickItem(at + 1), 'primary'),
      h('div', { class: 'say-foot' },
        way === 'judge' && canRecord() && !now.live && h('button', { type: 'button', class: 'link small', onclick: () => change('record') }, 'Ghi âm rồi tự nghe lại'),
        way === 'record' && hasJudge() && !now.live && h('button', { type: 'button', class: 'link small', onclick: () => { setJudge(true); change('judge'); } }, 'Thử để máy chấm'),
        way && h('p', { class: 'muted small' }, WAY[way], way === 'judge' && ' Máy chỉ đoán ra từ, không chấm được từng âm.')),
    ].filter(Boolean));
    if (onMic) mic.focus({ preventScroll: true });
  }
  const change = (next) => { halt(); drop(); way = next; draw(); };

  const playMine = () => { hush(); player.src = url; player.play().catch(() => toast('Chưa phát được đoạn ghi. Bấm lại lần nữa.')); };
  const compare = (now, item) => h('div', { class: 'note answer' }, h('b', null, now.graded ? 'Đã ghi nhận' : 'Nghe lại và so với mẫu'), now.gold > 0 && h('span', { class: 'gain' }, amount('gold', now.gold, '+')),
    h('div', { class: 'row says' }, h('button', { type: 'button', class: 'say wide', onclick: playMine }, icon('mic'), 'Giọng của bạn'), sayButton(item.text, { label: 'Giọng mẫu', clear: true })),
    !now.graded && h('div', { class: 'row' }, button('Chưa giống', () => grade(false)), button('Giống rồi', () => grade(true), 'primary')));

  async function save(right) {
    try { return await finishTalk(items[at].text, right); } catch { toast('Chưa lưu được kết quả nói.'); return 0; }
  }
  async function grade(right) {
    player.pause();
    if (right) good.add(at);
    const now = at;
    const gold = await save(right);
    if (!shut && now === at) draw({ graded: right, gold });
    if (!right) speak(items[at].text, { clear: true });
  }

  async function begin() {
    halt();
    drop();
    hush();
    const item = items[at];
    const onlive = (heard) => { if (work === mine) draw({ live: true, open: true, heard }); };
    let mine;
    mine = way === 'judge' ? listenOnce({ onlive }) : recordOnce({ onlive, most: Math.min(TALK.longest, TALK.shortest + item.text.length * TALK.perLetter) });
    work = mine;
    draw({ live: true });
    const got = await mine.done;
    if (shut || work !== mine) { if (got.url) URL.revokeObjectURL(got.url); return; }
    work = null;
    if (got.error === 'stopped') return draw();
    if (got.error) {
      const moved = got.error === 'blocked' && way === 'judge' && canRecord();
      if (got.error === 'blocked' && way === 'judge') { setJudge(false); way = moved ? 'record' : null; }
      return draw({ error: got.error, moved });
    }
    if (got.url) { url = got.url; draw(); return playMine(); }
    const result = judge(item.text, got.texts, item.rival);
    if (!result) return draw({ error: 'silent' });
    const right = result.state === 'right';
    if (right) good.add(at);
    draw({ result });
    sound(result.state === 'wrong' ? 'wrong' : 'right');
    const spot = at;
    const gold = await save(right);
    if (gold && !shut && !work && spot === at) draw({ result, gold });
    return undefined;
  }

  const leave = () => { if (document.hidden) { halt(); hush(); if (!shut) draw(); } };
  dialog.addEventListener('close', () => {
    shut = true;
    halt(); drop(); hush();
    removeEventListener('hashchange', close);
    document.removeEventListener('visibilitychange', leave);
    dialog.remove();
  });
  addEventListener('hashchange', close);
  document.addEventListener('visibilitychange', leave);
  draw();
  document.body.append(dialog);
  dialog.showModal();
  head.focus();
}

/** Nút micro mở bảng Nói thử, hoặc null khi máy không dùng được cách nào. Không có `label` thì chỉ hiện biểu tượng. */
export function talkButton(items, { label } = {}) {
  const list = items.filter((item) => item?.text);
  if (!list.length || !canTalk()) return null;
  return h('button', { type: 'button', class: `say talk ${label ? 'wide' : ''}`, 'aria-label': label ? undefined : `Nói thử: ${list[0].text}`, onclick: () => openTalk(list) }, icon('mic'), label);
}

// TOEIC Town: đi lại trong thị trấn, gặp nhân vật để nhận nhiệm vụ. Luật ở js/town.js, bản đồ ở js/town-map.js, cách vẽ ở js/town-draw.js.
import { TOWN } from './config.js';
import { levelOf, xpFor } from './feats.js';
import { dayKey } from './game.js';
import { stopListening } from './listening.js';
import { streak, takePasses, xpNow } from './progress.js';
import { questionsIn, unitsIn } from './scope.js';
import * as store from './store.js';
import { studying } from './clock.js';
import { countErrands, isDone, isOpen, lessonsIn, newPasses, nextErrand, nextIn, nextPass, passGoal, planTown, sideErrand, sideSoon, sideWork, sizeOf } from './town.js';
import { ALL_DONE, BOARDS, BOARD_TASK, NOTHING, PEOPLE, ZONES } from './town-cast.js';
import { TILE, drawTown, isDark, paintTown, portrait } from './town-draw.js';
import { SIZE, START, STEP, around, facing, findPath, gateAt, isFree, placeOf, whoAt, zoneAt } from './town-map.js';
import { ask, button, h, icon, linkButton, meter, toast } from './ui.js';
import { runErrand, sizeText, spokenLine, usable } from './view-errand.js';
import { notice } from './view-session.js';

const EXIT = '#/practice';
const KEY_PLACE = 'toeic.town.place';
const KEY_INTRO = 'toeic.town.intro';
const PACE = 0.15; // giây cho một ô
const IDLE = 90; // mili giây giữa hai lần vẽ khi đứng yên, để đỡ tốn pin
const NEAR = 0.8; // chạm cách nhân vật chừng này ô vẫn tính là chạm trúng
const ARROWS = { up: 'Đi lên', left: 'Sang trái', right: 'Sang phải', down: 'Đi xuống' };
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const byId = new Map([...PEOPLE, ...BOARDS].map((who) => [who.id, who]));
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* bộ nhớ đầy thì lần sau đứng ở chỗ cũ */ } };

function savedPlace(open) {
  try {
    const { x, y, dir } = JSON.parse(localStorage.getItem(KEY_PLACE));
    if (isFree(x, y, open) && Object.hasOwn(STEP, dir)) return { x, y, dir };
  } catch { /* chưa lưu lần nào */ }
  return { ...START };
}

export function townScreen() {
  const plan = planTown(unitsIn('*').map((unit) => ({ ...unit, questions: questionsIn(unit.unit_id) })));
  if (!plan.lessons.length) return [notice('*', 'TOEIC Town', 'Thị trấn cần có từ vựng hoặc câu hỏi thì mới có việc để làm.', linkButton('Mở trang Dữ liệu', '#/data', 'marker'))];

  const pool = plan.lessons.flatMap((lesson) => lesson.words);
  const at = () => ({ answers: store.answers, cards: store.cards, passes: store.wallet.passes, usable, day: dayKey() });
  const open = (zone) => isOpen(zone, store.wallet.passes);
  const off = new AbortController();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Khung màn hình ---------- */

  const canvas = h('canvas', { class: 'town-map', tabindex: '0', role: 'img', 'aria-label': 'Bản đồ thị trấn. Dùng phím mũi tên để đi, phím cách để nói chuyện.' });
  const ctx = canvas.getContext('2d');
  const level = h('div', { class: 'town-level' });
  const days = h('span', { class: 'town-chip' });
  const goal = h('button', { type: 'button', class: 'town-goal', onclick: () => goalTo?.() });
  const zoneName = h('p', { class: 'town-zone', role: 'status' });
  const top = h('div', { class: 'town-top' },
    h('div', { class: 'town-bar' }, h('a', { class: 'town-round', href: EXIT, 'aria-label': 'Rời thị trấn' }, icon('close')), level, days,
      h('button', { type: 'button', class: 'town-round', 'aria-label': 'Túi đồ', onclick: openBag }, icon('bag'))),
    goal, zoneName);
  const pad = h('div', { class: 'town-pad', role: 'group', 'aria-label': 'Nút đi' }, Object.entries(ARROWS).map(([dir, name]) =>
    h('button', { type: 'button', class: dir, 'data-dir': dir, 'aria-label': name, onclick: (e) => { if (!e.detail) nudge(dir); } }, icon('next'))));
  const act = h('button', { type: 'button', class: 'town-act', onclick: () => useFront() });
  const controls = h('div', { class: 'town-controls' }, pad, act);
  const sheet = h('section', { class: 'town-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'town-who', hidden: true });
  const root = h('div', { class: 'town' }, canvas, top, controls, sheet);

  /* ---------- Đi lại ---------- */

  const me = { ...savedPlace(open), t: 0, moving: false, steps: 0 };
  [me.fromX, me.fromY] = [me.x, me.y];
  const looks = new Map(); // nhân vật đang quay mặt về phía người chơi
  let held = null; // hướng đang giữ
  let path = [];
  let target = null; // ô đang đi tới, vẽ bốn góc trắng
  let arrive = null; // việc làm khi tới nơi
  let busy = false; // đang mở hộp thoại
  let goalTo = null;
  let bubbles = new Map();
  let closeSheet = null; // hàm của nút đóng, và phím Escape

  function stopWalk() { path = []; target = null; arrive = null; }
  function step(dir) {
    me.dir = dir;
    const [x, y] = [me.x + STEP[dir][0], me.y + STEP[dir][1]];
    if (!isFree(x, y, open)) return false;
    Object.assign(me, { fromX: me.x, fromY: me.y, x, y, moving: true, steps: me.steps + 1 });
    return true;
  }
  function nudge(dir) {
    if (busy) return;
    stopWalk();
    if (!me.moving) step(dir);
    showFront();
  }
  function walk(goals, spot, then) {
    const found = findPath(me, goals, open);
    if (!found) return false;
    path = found;
    target = found.length ? spot : null;
    arrive = then;
    if (!found.length && !me.moving) finishWalk();
    return true;
  }
  function finishWalk() {
    const then = arrive;
    stopWalk();
    then?.();
  }
  function walkTo(id, then) {
    const spot = byId.has(id) ? placeOf(id) : id;
    return walk(around(spot, open), spot, () => { me.dir = facing(me, spot); showFront(); then(); });
  }
  const front = () => ({ x: me.x + STEP[me.dir][0], y: me.y + STEP[me.dir][1] });
  function meet({ x, y }) {
    const id = whoAt(x, y);
    const gate = gateAt(x, y);
    if (id) return () => talk(byId.get(id));
    return gate && !open(gate.zone) ? () => locked(gate.zone) : null;
  }
  function useFront() {
    if (!busy && !me.moving) meet(front())?.();
  }
  function showFront() {
    const spot = front();
    const who = byId.get(whoAt(spot.x, spot.y));
    act.classList.toggle('ready', Boolean(meet(spot)));
    act.replaceChildren(...(who?.look ? [h('b', null, 'Nói'), h('small', null, who.name)] : meet(spot) ? [h('b', null, 'Xem')] : [h('b', null, 'Nói')]));
    const zone = zoneAt(me.x, me.y);
    const name = zone ? ZONES[zone].name : 'Đường phố';
    if (zoneName.textContent !== name) zoneName.textContent = name;
  }

  function tap(event) {
    if (busy) return;
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) * view.dpr / view.scale + view.cam.x) / TILE;
    const y = ((event.clientY - box.top) * view.dpr / view.scale + view.cam.y) / TILE;
    // Chạm vào người, bảng tin hoặc cổng đang khóa thì tới gần rồi bắt chuyện.
    const near = [...byId.keys()].map((id) => ({ id, ...placeOf(id) })).map((spot) => ({ ...spot, far: Math.hypot(spot.x + 0.5 - x, spot.y + 0.3 - y) })).sort((a, b) => a.far - b.far)[0];
    if (near.far < NEAR) {
      const who = byId.get(near.id);
      if (!walkTo(near.id, () => talk(who)) && !open(who.zone)) locked(who.zone);
      return;
    }
    const spot = { x: Math.floor(x), y: Math.floor(y) };
    const gate = gateAt(spot.x, spot.y);
    if (gate && !open(gate.zone)) walkTo(gate, () => locked(gate.zone));
    else if (isFree(spot.x, spot.y, open)) walk([[spot.x, spot.y]], spot, null);
    else if (zoneAt(spot.x, spot.y) && !open(zoneAt(spot.x, spot.y))) locked(zoneAt(spot.x, spot.y));
  }

  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); canvas.focus({ preventScroll: true }); tap(e); });
  function press(event) {
    const box = pad.getBoundingClientRect();
    const [dx, dy] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
    if (Math.hypot(dx, dy) < 10) return; // giữa bốn nút thì giữ hướng cũ
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (dir === held) return;
    held = dir;
    for (const el of pad.children) el.classList.toggle('on', el.dataset.dir === dir);
    nudge(dir);
  }
  function release() {
    held = null;
    for (const el of pad.children) el.classList.remove('on');
  }
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); press(e); });
  pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) press(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, release);
  root.addEventListener('contextmenu', (e) => { if (!sheet.contains(e.target)) e.preventDefault(); });

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (busy) {
      if (e.key === 'Escape') return closeSheet?.();
      if (e.key === 'Enter' && !e.target.closest?.('button, a, select, input, summary')) return sheet.querySelector('.town-foot .primary')?.click();
      if (e.target.closest?.('select, input')) return;
      const i = /^[1-4]$/.test(e.key) ? e.key - 1 : 'abcd'.indexOf(e.key.toLowerCase());
      if (i >= 0) sheet.querySelectorAll('.choice')[i]?.click();
      return;
    }
    const dir = KEYS[e.code];
    if (dir) {
      e.preventDefault();
      if (!e.repeat) { held = dir; nudge(dir); }
    } else if (['Space', 'Enter', 'KeyE'].includes(e.code) && !e.target.closest?.('button, a')) {
      e.preventDefault();
      useFront();
    }
  }, { signal: off.signal });
  addEventListener('keyup', (e) => { if (KEYS[e.code] === held) release(); }, { signal: off.signal });
  addEventListener('blur', release, { signal: off.signal });
  addEventListener('hashchange', () => { off.abort(); cancelAnimationFrame(frameId); size.disconnect(); }, { signal: off.signal });

  /* ---------- Vẽ ---------- */

  const base = paintTown();
  const view = { dpr: 1, scale: 2, cam: { x: 0, y: 0 }, pads: [0, 0] };
  let frameId = 0;
  let before = 0;
  let drawnAt = 0;

  function fit() {
    const [w, hgt] = [root.clientWidth, root.clientHeight];
    if (!w || !hgt) return;
    view.dpr = Math.min(devicePixelRatio || 1, 3);
    // Một ô rộng khoảng 1/9,5 màn hình dọc, và luôn là số nguyên điểm ảnh để nét vẽ không bị nhòe.
    const tile = Math.min(56, Math.max(30, Math.min(w / 9.5, hgt / 10)));
    view.scale = Math.max(1, Math.round((tile * view.dpr) / TILE));
    [canvas.width, canvas.height] = [Math.round(w * view.dpr), Math.round(hgt * view.dpr)];
    view.pads = [top.getBoundingClientRect().height, w < 700 ? root.getBoundingClientRect().bottom - pad.getBoundingClientRect().top + 12 : 0].map((px) => (px * view.dpr) / view.scale);
    draw(performance.now());
  }
  const size = new ResizeObserver(fit);

  function look() {
    const x = me.fromX + (me.x - me.fromX) * me.t;
    const y = me.fromY + (me.y - me.fromY) * me.t;
    return me.moving ? { x, y } : { x: me.x, y: me.y };
  }
  /** Người chơi luôn nằm giữa phần bản đồ không bị nút che. */
  function follow(spot) {
    const [vw, vh] = [canvas.width / view.scale, canvas.height / view.scale];
    const [above, below] = view.pads;
    const [w, hgt] = [SIZE.w * TILE, SIZE.h * TILE];
    const clamp = (value, min, max) => (min > max ? (min + max) / 2 : Math.min(max, Math.max(min, value)));
    view.cam = {
      x: clamp(spot.x * TILE + 8 - vw / 2, 0, w - vw),
      y: clamp(spot.y * TILE + 8 - (above + vh - below) / 2, -above, hgt - vh + below),
    };
  }
  function draw(now) {
    const spot = look();
    follow(spot);
    drawnAt = now;
    drawTown(ctx, {
      base, scale: view.scale, cam: view.cam, isOpen: open, target, still, time: now / 1000, dark: isDark(),
      people: PEOPLE.map((p) => ({ ...placeOf(p.id), look: p.look, name: p.name, dir: looks.get(p.id) ?? 'down', bubble: bubbles.get(p.id) })),
      boards: BOARDS.map((b) => ({ ...placeOf(b.id), bubble: bubbles.get(b.id) })),
      player: { ...spot, dir: me.dir, step: me.moving ? 1 + (me.steps % 2) : 0 },
    });
  }
  function frame(now) {
    if (off.signal.aborted || busy) return;
    frameId = requestAnimationFrame(frame);
    const passed = Math.min(0.05, (now - before) / 1000);
    before = now;
    const moved = me.moving;
    if (me.moving) {
      me.t += passed / PACE;
      if (me.t >= 1) {
        me.t -= 1;
        me.moving = false;
        save(KEY_PLACE, JSON.stringify({ x: me.x, y: me.y, dir: me.dir }));
        if (held) step(held);
        else if (path.length) next();
        else finishWalk();
        if (!me.moving) me.t = 0;
        if (!busy) showFront();
      }
    } else if (held) step(held);
    else if (path.length) next();
    if (busy) return;
    if (moved || me.moving || now - drawnAt >= IDLE) draw(now);
  }
  function next() {
    const [x, y] = path.shift();
    if (!step(facing(me, { x, y }))) stopWalk();
  }
  function run() {
    before = performance.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(frame);
  }

  /* ---------- Hộp thoại ---------- */

  function show({ who, tag, right, count, body, foot = [], onclose = close, keep = false }) {
    if (!busy) {
      busy = true;
      release();
      stopWalk();
      top.inert = controls.inert = true;
      draw(performance.now());
    }
    const scroller = sheet.querySelector('.town-body');
    const passageAt = sheet.querySelector('.passage')?.scrollTop ?? 0;
    const bodyAt = scroller?.scrollTop ?? 0;
    closeSheet = () => onclose();
    const content = h('div', { class: 'town-body' }, body);
    sheet.replaceChildren(
      h('div', { class: 'town-who' }, who?.id && portrait(who), h('div', null, h('b', { id: 'town-who' }, who?.name ?? 'TOEIC Town'), tag && h('small', null, tag)),
        right && h('div', { class: 'town-right' }, right, count && h('span', { class: 'sr-only' }, count)),
        h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: () => closeSheet() }, icon('close'))),
      content, foot.length ? h('div', { class: `town-foot ${foot.length > 1 ? 'two' : ''}` }, foot) : '');
    sheet.hidden = false;
    // Câu sau chung đoạn văn, hoặc vừa trả lời xong: giữ nguyên chỗ đang đọc.
    if (keep) {
      content.scrollTop = bodyAt;
      const passage = content.querySelector('.passage');
      if (passage) passage.scrollTop = passageAt;
    }
    const note = content.querySelector('.note.answer');
    if (note) {
      note.focus({ preventScroll: true });
      note.scrollIntoView({ block: note.offsetHeight > content.clientHeight ? 'start' : 'nearest' });
    } else (content.querySelector('h2') ?? sheet.querySelector('.town-foot .btn'))?.focus({ preventScroll: true });
  }
  function close() {
    stopListening();
    studying(null);
    sheet.hidden = true;
    sheet.replaceChildren();
    looks.clear();
    busy = false;
    top.inert = controls.inert = false;
    refresh();
    showFront();
    canvas.focus({ preventScroll: true });
    run();
  }
  /** Rời giữa chừng một nhiệm vụ: các câu đã làm vẫn được ghi, nhưng nhiệm vụ phải làm lại từ đầu. */
  async function leave(started) {
    if (started === true && !await ask({ title: 'Bỏ dở việc này?', body: 'Các câu đã trả lời vẫn được ghi lại. Lần sau nhiệm vụ này bắt đầu lại từ đầu.', action: 'Bỏ dở' })) return;
    if (!off.signal.aborted) close();
  }

  /* ---------- Nhiệm vụ ---------- */

  const progress = (lessons) => { const { done, total } = countErrands(lessons, at()); return `${done}/${total} việc`; };
  const lessonsOfPerson = (person) => plan.people.get(person.id);
  const helloOf = (person, errand) => person.hello[(errand.number + errand.lesson.title.length) % person.hello.length];

  function talk(who) {
    if (!who.look) return board(who);
    looks.set(who.id, facing(placeOf(who.id), me));
    const lessons = lessonsOfPerson(who);
    const errand = nextErrand(lessons, at());
    if (errand) return offer(who, errand);
    const some = lessons.some((lesson) => nextIn(lesson, at()));
    show({
      who, tag: who.role, body: [h('h2', { class: 'sr-only', tabindex: '-1' }, who.name), spokenLine(some ? ALL_DONE : NOTHING)],
      foot: [some && button('Ôn lại một bài', () => pickLesson(who), 'primary'), button('Đóng', close)].filter(Boolean),
    });
  }

  function offer(who, errand) {
    const { lesson } = errand;
    const redo = isDone(errand, at());
    show({
      who, tag: who.role, right: progress(lessonsOfPerson(who)),
      body: [
        spokenLine(helloOf(who, errand)),
        h('div', { class: 'town-task' },
          h('h2', { tabindex: '-1' }, lesson.title),
          h('p', { class: 'muted small' }, `${lesson.book}. Việc ${errand.number} trong ${errand.total} của bài${redo ? ', đã xong, làm lại để ôn' : ''}.`),
          h('p', null, sizeText(errand)),
          meter(countErrands([lesson], at()).done, countErrands([lesson], at()).total))],
      foot: [button('Nhận việc', () => begin(who, errand), 'primary'), lessonsOfPerson(who).length > 1 ? button('Bài khác', () => pickLesson(who)) : button('Để sau', close)],
    });
  }

  function lessonRow(lesson, onpick) {
    const { done, total } = countErrands([lesson], at());
    return h('li', null, h('button', { type: 'button', class: 'action fold', disabled: !total, onclick: () => onpick(lesson) },
      h('span', null, h('b', null, lesson.title), h('small', null, total ? `${lesson.book}, ${done}/${total} việc` : 'Máy này thiếu file nghe hoặc hình của bài')),
      icon(total && done === total ? 'check' : 'next')));
  }
  function pickLesson(who) {
    show({
      who, tag: who.role, right: progress(lessonsOfPerson(who)),
      body: [h('h2', { tabindex: '-1' }, 'Chọn một bài'), h('ul', { class: 'list' }, lessonsOfPerson(who).map((lesson) => lessonRow(lesson, () => offer(who, nextIn(lesson, at())))))],
      foot: [button('Để sau', close)],
    });
  }

  function begin(who, errand) {
    runErrand({
      errand, pool, leave, thanks: who.thanks ?? BOARD_THANKS,
      show: (content) => show({ who, tag: errand.side ? 'Nhiệm vụ phụ' : errand.lesson.title, ...content }),
      after: async (passed) => {
        const won = passed ? newPasses(plan, at()) : [];
        if (won.length) await takePasses(won);
        refresh();
        if (won.length) return { news: won.map((zone) => h('div', { class: 'won' }, icon('pass'), h('span', null, h('b', null, 'Thẻ mới'), h('small', null, ZONES[zone].pass.title)))), foot: [button('Xem lời nhắn', () => givePasses(won), 'primary')] };
        const more = errand.side ? null : nextErrand([errand.lesson], at()) ?? nextErrand(lessonsOfPerson(who), at());
        return { foot: [more && button('Việc tiếp theo', () => offer(who, more), 'primary'), button(more ? 'Đi dạo tiếp' : 'Đóng', close, more ? '' : 'primary')].filter(Boolean) };
      },
    });
  }
  const BOARD_THANKS = { en: 'Well done! Keep coming back until you know them all.', vi: 'Làm tốt lắm! Cứ quay lại đến khi thuộc hết nhé.' };

  function givePasses([zone, ...rest]) {
    const { pass, name } = ZONES[zone];
    show({
      who: byId.get(pass.by), tag: 'Gọi điện cho bạn', onclose: () => (rest.length ? givePasses(rest) : close()),
      body: [h('h2', { tabindex: '-1' }, `Đã mở ${name[0].toLowerCase()}${name.slice(1)}`), spokenLine(pass), h('p', { class: 'muted' }, `${pass.title} nằm trong túi đồ của bạn và dùng được mãi.`)],
      foot: [rest.length ? button('Tiếp', () => givePasses(rest), 'primary') : button('Đi thôi', close, 'primary')],
    });
  }

  function board(who) {
    const work = sideWork(plan, at())[who.zone];
    const total = sizeOf(work);
    const soon = sideSoon(plan, at());
    if (!total) {
      show({
        who, tag: 'Nhiệm vụ phụ',
        body: [h('h2', { tabindex: '-1' }, 'Chưa có nhiệm vụ phụ'),
          h('p', null, `Từ và câu bạn làm sai ở bất cứ đâu trong app sẽ quay lại bảng tin sau ${TOWN.sideDays} ngày, đến khi đúng ba lần liên tiếp.`),
          soon.count > 0 && h('p', { class: 'muted' }, `Đang có ${soon.count} câu chờ quay lại, sớm nhất là ${soon.days > 1 ? `${soon.days} ngày nữa` : 'ngày mai'}.`)],
        foot: [button('Đóng', close, 'primary')],
      });
      return;
    }
    const errand = sideErrand(who.zone, work, plan, at());
    show({
      who, tag: 'Nhiệm vụ phụ', right: `${total} câu`,
      body: [spokenLine(BOARD_TASK), h('div', { class: 'town-task' }, h('h2', { tabindex: '-1' }, 'Sửa lại câu sai'),
        h('p', null, sizeText(errand)),
        h('p', { class: 'muted small' }, 'Câu nào đúng ba lần liên tiếp, mỗi lần cách nhau vài ngày, thì ra khỏi bảng tin.'))],
      foot: [button('Nhận việc', () => begin(who, errand), 'primary'), button('Để sau', close)],
    });
  }

  const from = (pass) => pass.from.map((zone) => ZONES[zone].name.toLowerCase()).join(' hoặc ');
  function locked(zone) {
    const { name, pass } = ZONES[zone];
    if (pass.from.some((id) => !open(id))) return locked(pass.from.find((id) => !open(id)));
    const { done, need } = passGoal(plan, zone, at());
    show({
      body: [h('h2', { tabindex: '-1' }, `${name} chưa mở`), h('p', null, `Xong ${need} việc ở ${from(pass)} để được ${pass.title[0].toLowerCase()}${pass.title.slice(1)}. Bạn đã xong ${done} việc.`), meter(done, need)],
      foot: [button('Đã hiểu', close, 'primary')],
    });
  }

  /* ---------- Túi đồ ---------- */

  function guide(who, then) {
    close();
    if (!walkTo(who.id, then ?? (() => talk(who)))) toast('Chưa có đường tới đó.');
  }
  function personRow(person) {
    const lessons = lessonsOfPerson(person);
    if (!lessons.length) return null;
    return h('li', null, h('details', null,
      h('summary', { class: 'action' }, portrait(person), h('span', null, h('b', null, person.name), h('small', null, `${person.role}, ${progress(lessons)}`)), icon('next')),
      h('ul', null, lessons.map((lesson) => lessonRow(lesson, () => guide(person, () => { looks.set(person.id, facing(placeOf(person.id), me)); offer(person, nextIn(lesson, at())); }))))));
  }
  function openBag() {
    const side = sideWork(plan, at());
    const xp = xpNow();
    const { done, total } = countErrands(plan.lessons, at());
    const box = (value, name) => h('div', null, h('dd', null, String(value)), h('dt', null, name));
    show({
      who: { name: 'Túi đồ' }, tag: `${xp.toLocaleString('vi-VN')} điểm kinh nghiệm`,
      body: [
        h('h2', { class: 'sr-only', tabindex: '-1' }, 'Túi đồ'),
        h('dl', { class: 'town-stats' }, box(levelOf(xp), 'Cấp độ'), box(streak(), 'Ngày liên tiếp'), box(done, `trên ${total} việc`)),
        h('section', null, h('h3', null, 'Thẻ mở khu'), h('ul', { class: 'list' }, Object.entries(ZONES).filter(([, zone]) => zone.pass).map(([id, { pass }]) => {
          const { done: got, need } = passGoal(plan, id, at());
          return h('li', { class: 'item town-pass' }, h('span', { class: `action-icon ${open(id) ? 'on' : ''}` }, icon(open(id) ? 'pass' : 'lock')),
            h('div', null, h('b', null, pass.title), open(id) ? h('p', { class: 'muted small' }, 'Đã có') : [h('p', { class: 'muted small' }, `Xong ${got}/${need} việc ở ${from(pass)}`), meter(got, need)]));
        }))),
        BOARDS.some((b) => sizeOf(side[b.zone])) && h('section', null, h('h3', null, 'Nhiệm vụ phụ'), h('ul', { class: 'list' }, BOARDS.filter((b) => sizeOf(side[b.zone])).map((b) =>
          h('li', null, h('button', { type: 'button', class: 'action', onclick: () => guide(b) }, portrait(b), h('span', null, h('b', null, b.name), h('small', null, `${sizeOf(side[b.zone])} câu từng sai`)), icon('next')))))),
        Object.entries(ZONES).map(([id, zone]) => lessonsIn(plan, id).length > 0 && h('section', null,
          h('div', { class: 'item-head' }, h('h3', null, zone.name), h('span', { class: 'muted small' }, open(id) ? progress(lessonsIn(plan, id)) : 'Chưa mở')),
          open(id) && h('ul', { class: 'list' }, PEOPLE.filter((p) => p.zone === id).map(personRow))))],
      foot: [button('Cách chơi', () => intro()), button('Đóng', close, 'primary')],
    });
  }

  /* ---------- Lời chào lần đầu ---------- */

  function intro(first = false) {
    show({
      who: byId.get('linda'), tag: 'Quản lý văn phòng',
      onclose: () => { save(KEY_INTRO, '1'); close(); },
      body: [h('h2', { tabindex: '-1' }, first ? 'Chào mừng đến TOEIC Town' : 'Cách chơi'),
        first && spokenLine({ en: "Welcome! You're our new assistant. Walk around, talk to people and help them with their work.", vi: 'Chào mừng bạn! Bạn là trợ lý mới. Hãy đi quanh thị trấn, nói chuyện và giúp mọi người.' }),
        h('ul', { class: 'town-how' },
          h('li', null, h('b', null, 'Đi: '), 'giữ nút mũi tên, hoặc chạm vào nơi muốn tới.'),
          h('li', null, h('b', null, 'Nhận việc: '), 'chạm vào người có dấu chấm than. Câu hỏi lấy từ sách và từ vựng bạn đã nạp.'),
          h('li', null, h('b', null, 'Qua việc: '), 'đúng từ 2 phần 3 số câu trở lên.'),
          h('li', null, h('b', null, 'Mở khu mới: '), 'làm đủ việc thì được thẻ vào sân bay, rồi khách sạn.'),
          h('li', null, h('b', null, 'Câu sai: '), `quay lại trên bảng tin sau ${TOWN.sideDays} ngày.`))],
      foot: [button(first ? 'Bắt đầu' : 'Đã hiểu', () => { save(KEY_INTRO, '1'); close(); }, 'primary')],
    });
  }

  /* ---------- Cập nhật ---------- */

  function refresh() {
    const now = at();
    const xp = xpNow();
    const lv = levelOf(xp);
    level.replaceChildren(h('b', null, `Cấp ${lv}`), meter(xp - xpFor(lv), xpFor(lv + 1) - xpFor(lv)));
    days.replaceChildren(icon('sprout'), h('b', null, String(streak())), h('span', { class: 'sr-only' }, 'ngày liên tiếp'));
    const toPass = nextPass(now.passes);
    const zones = Object.keys(ZONES).filter(open);
    const workIn = (list) => nextErrand(plan.lessons.filter((lesson) => list.includes(lesson.person.zone)), now);
    const unseen = zones.filter((zone) => ZONES[zone].pass && !countErrands(lessonsIn(plan, zone), now).done);
    // Khu vừa mở đứng trước, rồi tới việc giúp mở khu kế tiếp.
    const best = workIn(unseen) || (toPass && workIn(zones.filter((zone) => ZONES[toPass].pass.from.includes(zone)))) || workIn(zones);
    const side = sideWork(plan, now);
    bubbles = new Map();
    for (const person of PEOPLE) if (open(person.zone) && nextErrand(lessonsOfPerson(person), now)) bubbles.set(person.id, 'work');
    for (const b of BOARDS) if (sizeOf(side[b.zone])) bubbles.set(b.id, 'side');
    const { done, need } = toPass ? passGoal(plan, toPass, now) : {};
    const passText = toPass && `${ZONES[toPass].pass.title}: ${done}/${need} việc`;
    if (best) {
      const { person } = best.lesson;
      bubbles.set(person.id, 'next');
      goalTo = () => walkTo(person.id, () => talk(person));
      goal.replaceChildren(icon('walk'), h('span', null, h('b', null, `Gặp ${person.name}: ${best.lesson.title}`), h('small', null, passText || ZONES[person.zone].name)));
    } else {
      const left = BOARDS.find((b) => sizeOf(side[b.zone]));
      goalTo = left ? () => walkTo(left.id, () => talk(left)) : openBag;
      goal.replaceChildren(icon(left ? 'walk' : 'check'), h('span', null, h('b', null, left ? `Xem ${left.name.toLowerCase()}` : 'Đã xong hết việc'), h('small', null, left ? 'Có câu từng sai cần làm lại' : 'Nạp thêm sách để có việc mới')));
    }
  }

  refresh();
  showFront();
  size.observe(root);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => draw(performance.now()), { signal: off.signal });
  // Dữ liệu ít quá thì có khu không có việc nào: thẻ của khu sau được trao luôn.
  const owed = newPasses(plan, at());
  if (owed.length) takePasses(owed).then(refresh).catch(() => {});
  let seen = false;
  try { seen = Boolean(localStorage.getItem(KEY_INTRO)); } catch { /* coi như lần đầu */ }
  requestAnimationFrame(() => (seen ? run() : intro(true)));
  return [h('h1', { class: 'sr-only' }, 'TOEIC Town'), root];
}

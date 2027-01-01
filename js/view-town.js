// TOEIC Town: đi lại trong thị trấn, gặp nhân vật để nhận nhiệm vụ. Luật ở js/town.js, bản đồ ở js/town-map.js, cách vẽ ở js/town-draw.js.
import { FRIEND, STORY, TOWN } from './config.js';
import { levelOf, xpFor } from './feats.js';
import { dayKey } from './game.js';
import { stopListening } from './listening.js';
import { startMusic, stopMusic } from './music.js';
import { earnings, festSwitches, storyText } from './pieces.js';
import { earnedSince, finishChapter, finishChat, finishEvent, makeFriend, mark, story, streak, takePasses, takeThing, xpNow } from './progress.js';
import { questionsIn, unitsIn, usable } from './scope.js';
import { play } from './sfx.js';
import * as store from './store.js';
import { studying } from './clock.js';
import { countErrands, isDone, isOpen, lessonsIn, newPasses, nextErrand, nextIn, nextPass, passGoal, planTown, sideErrand, sideSoon, sideWork, sizeOf } from './town.js';
import { ALL_DONE, BOARDS, BOARD_TASK, NOTHING, PEOPLE, SPOTS, ZONES } from './town-cast.js';
import { chatOf, eventOf, friendOf, hasChatted, isEventDone, isHolding } from './town-life.js';
import { CHAPTERS, GUEST_BYE, HAROLD, NOT_MINE } from './town-story.js';
import { townLook } from './avatar-draw.js';
import { makeWake } from './effects.js';
import { festsOn } from './festivals.js';
import { TOWN_FESTS, decorFor, festOn, greetingOf, townFest } from './town-fest.js';
import { withHat } from './town-fest-draw.js';
import { TILE, clockOn, drawTown, isDark, isDusk, paintTown, portrait, setClockOn } from './town-draw.js';
import { LOCALS, isPlaceOpen, placeNamed, roomOf } from './town-places.js';
import { paintPlace } from './town-place-draw.js';
import { STAND, WAVE, breath, idlePose, isBlink, makeTail, matePose, sitPose, walkPose, wavePose } from './poses.js';
import { isLessonOnly } from './grammar.js';
import { DOORS, START, STEP, around, benchAt, decorate, doorAt, enterRoom, facing, findPath, gateAt, houseAt, isFree, placeOf, sizeNow, visit, whoAt, zoneAt } from './town-map.js';
import { ask, button, h, icon, latin, linkButton, meter, toast } from './ui.js';
import { hush, newVoice, sayButton } from './speech.js';
import { runErrand, sayLine, sizeText, spokenLine } from './view-errand.js';
import { notice } from './view-session.js';
import { giftText, newGift, openGift } from './view-gift.js';
import { mascot, placeTalks } from './view-place.js';
import { giftNews, heartRow, runTalk } from './view-talk.js';

const EXIT = '#/practice';
const KEY_PLACE = 'toeic.town.place';
const KEY_INTRO = 'toeic.town.intro';
const PACE = 0.15; // giây cho một ô
const IDLE = 90; // mili giây giữa hai lần vẽ khi đứng yên, để đỡ tốn pin
const MOVING = 32; // mili giây giữa hai lần vẽ khi có người vẫy tay hoặc máy quay đang lướt
const PASSING = 66; // và khi chỉ có khách qua đường, vẽ thưa hơn cho đỡ tốn pin
const DOZE = 40000; // không chạm gì lâu chừng này thì vẽ thưa hẳn
const SLOW = 250;
const NEAR = 0.8; // chạm cách nhân vật chừng này ô vẫn tính là chạm trúng
const ARROWS = { up: 'Đi lên', left: 'Sang trái', right: 'Sang phải', down: 'Đi xuống' };
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
/** Hai nhà mở ra trang riêng. Các nơi khác thì đi vào ngay trong thị trấn, xem js/town-places.js. */
const HOUSES = { home: ['#/room', 'Phòng bạn'], tower: ['#/tower', 'Tháp Ngữ pháp'], cave: ['#/dungeon', 'TOEIC Dungeon'] };
/** Khách qua đường: đi tới đi lui trên phố. `x`: từ ô nào tới ô nào, `go`, `back`: hàng của lượt đi và lượt về. */
const STROLLERS = [
  { x: [2, 39], go: 11, back: 10, speed: 1.5, look: { skin: '#e8b78f', hair: '#4a2f1c', shirt: '#5cc97a', pants: '#33406a', long: true } },
  { x: [4, 38], go: 11, back: 10, speed: 1.9, lead: 31, look: { skin: '#8d5a3a', hair: '#17120f', shirt: '#f4f1ea', pants: '#7a4f26', cap: '#d1453b' } },
  { x: [3, 37], go: 11, back: 10, speed: 1.25, lead: 52, look: { skin: '#f6d6b8', hair: '#9aa0a8', shirt: '#8f6be0', pants: '#4a4f57' } },
];
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* bộ nhớ đầy thì lần sau đứng ở chỗ cũ */ } };

function savedPlace(open) {
  try {
    const { x, y, dir } = JSON.parse(localStorage.getItem(KEY_PLACE));
    if (isFree(x, y, open) && Object.hasOwn(STEP, dir)) return { x, y, dir };
  } catch { /* chưa lưu lần nào */ }
  return { ...START };
}

/** `trying`: mã ngày lễ đang xem thử, từ trang Lịch sự kiện. */
export function townScreen(trying) {
  enterRoom(null);
  const plan = planTown(unitsIn('*').filter((unit) => !unit.phonics).map((unit) => ({ ...unit, questions: questionsIn(unit.unit_id).filter((q) => !isLessonOnly(q)) })));
  if (!plan.lessons.length) return [notice('*', 'TOEIC Town', 'Thị trấn cần có từ vựng hoặc câu hỏi thì mới có việc để làm.', linkButton('Mở trang Dữ liệu', '#/data', 'marker'))];

  const pool = plan.lessons.flatMap((lesson) => lesson.words);
  const at = () => ({ answers: store.answers, cards: store.cards, passes: store.wallet.passes, usable, day: dayKey() });
  const open = (zone) => isOpen(zone, store.wallet.passes);
  const byId = new Map([...PEOPLE, ...BOARDS, ...SPOTS, ...LOCALS].map((who) => [who.id, who]));
  const today = dayKey();
  const event = eventOf(today); // chuyện bất ngờ của hôm nay
  const eventDone = () => isEventDone(store.wallet, today);
  const holding = () => event.kind === 'lost' && isHolding(store.wallet, today);
  /** Khách hoặc món đồ rơi chỉ có trên bản đồ khi chuyện hôm nay chưa xong. */
  function placeEvent() {
    const here = Boolean(event.spot) && !eventDone() && !holding();
    visit(here ? event.spot : null);
    if (here) byId.set('guest', event.kind === 'lost' ? { id: 'guest', name: event.name, thing: event.thing, zone: 'office' } : { ...event.guest, zone: 'office' });
    else byId.delete('guest');
  }
  placeEvent();
  const tried = decorFor(trying, today);
  let decor; // ngày lễ đang trang trí
  let base;
  /** Treo hoặc gỡ đồ theo công tắc. Gọi trước khi đặt người chơi lên bản đồ, vì có đồ thì có ô không vào được. */
  function dress() {
    decor = tried ?? townFest(today);
    decorate(Boolean(decor));
    base = paintTown(decor);
  }
  dress();
  const nth = (id) => PEOPLE.findIndex((person) => person.id === id) + 1;
  const dressed = (who) => (who?.look ? { ...who, look: withHat(who.look, decor?.id, nth(who.id)) } : who);
  const greeted = new Set(); // những người đã chào trong lần vào này
  const off = new AbortController();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Khung màn hình ---------- */

  const canvas = h('canvas', { class: 'town-map', tabindex: '0', role: 'img', 'aria-label': 'Bản đồ thị trấn. Dùng phím mũi tên để đi, phím cách để nói chuyện.' });
  const ctx = canvas.getContext('2d');
  const level = h('div', { class: 'town-level' });
  const days = h('span', { class: 'town-chip' });
  const goal = h('button', { type: 'button', class: 'town-goal', onclick: () => outside(() => goalTo?.()) });
  const news = h('button', { type: 'button', class: 'town-news', onclick: () => outside(() => newsTo?.()) });
  const zoneName = h('p', { class: 'town-zone', role: 'status' });
  const top = h('div', { class: 'town-top' },
    h('div', { class: 'town-bar' }, h('a', { class: 'town-round', href: tried ? '#/events' : EXIT, 'aria-label': 'Rời thị trấn' }, icon('close')), level, days,
      h('button', { type: 'button', class: 'town-round', 'aria-label': 'Túi đồ', onclick: openBag }, icon('bag'))),
    goal, news, zoneName);
  const pad = h('div', { class: 'town-pad', role: 'group', 'aria-label': 'Nút đi' }, Object.entries(ARROWS).map(([dir, name]) =>
    h('button', { type: 'button', class: dir, 'data-dir': dir, 'aria-label': name, onclick: (e) => { if (!e.detail) nudge(dir); } }, icon('next'))));
  const act = h('button', { type: 'button', class: 'town-act', onclick: () => useFront() });
  const controls = h('div', { class: 'town-controls' }, pad, act);
  const sheet = h('section', { class: 'town-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'town-who', hidden: true });
  const veil = h('div', { class: 'town-veil', 'aria-hidden': 'true' });
  const root = h('div', { class: 'town' }, canvas, veil, top, controls, sheet);

  /* ---------- Đi lại ---------- */

  const me = { ...savedPlace(open), t: 0, moving: false, steps: 0, sit: null, wave: -9 }; // `sit`: ô ghế đang ngồi, `wave`: lúc bắt đầu vẫy tay
  const myLook = townLook(store.wallet);
  const wake = !still && myLook.wake && makeWake(myLook.wake);
  const [fest] = festsOn(today);
  const raining = event.kind === 'rain' && !tried;
  [me.fromX, me.fromY] = [me.x, me.y];
  const looks = new Map(); // nhân vật đang quay mặt về phía người chơi
  let held = null; // hướng đang giữ
  let path = [];
  let target = null; // ô đang đi tới, vẽ bốn góc trắng
  let arrive = null; // việc làm khi tới nơi
  let busy = false; // đang mở hộp thoại
  let goalTo = null;
  let newsTo = null;
  let storyLater = false; // đã hẹn đọc truyện sau, nên lần vào này không mời nữa. Vẫn đọc được từ túi đồ.
  let bubbles = new Map();
  let inside = null; // nơi đang ở trong, null là ngoài phố
  let hidden = false; // màn che đang đóng để chuyển chỗ, chưa nhận nút bấm
  let touched = performance.now(); // lần cuối người chơi bấm gì đó
  let liveUntil = 0; // mở hộp thoại rồi vẫn vẽ thêm tới lúc này, cho kịp vẫy tay
  let lastMet = null; // người đang đứng trước mặt, để mỗi lần gặp chỉ vẫy một lần
  const waves = new Map(); // nhân vật → lúc bắt đầu vẫy tay
  const near = new Set(); // những người đang ở gần, để mỗi lần lại gần chỉ chào một lần
  const tail = makeTail();
  const startTail = () => tail.reset(me.x, me.y, STEP[{ up: 'down', down: 'up', left: 'right', right: 'left' }[me.dir]]);
  startTail();
  const crowd = () => (inside ? LOCALS.filter((who) => who.place === inside.id) : [...byId.values()].filter((who) => !who.place));
  let closeSheet = null; // hàm của nút đóng, và phím Escape

  function stopWalk() { path = []; target = null; arrive = null; }
  function step(dir) {
    me.dir = dir;
    me.sit = null;
    if (doorAt(me.x + STEP[dir][0], me.y + STEP[dir][1]) === 'out') { release(); comeOut(); return false; }
    const [x, y] = [me.x + STEP[dir][0], me.y + STEP[dir][1]];
    if (!isFree(x, y, open)) return false;
    if (wake) wake.step(me.x * TILE, me.y * TILE, dir, performance.now() / 1000);
    Object.assign(me, { fromX: me.x, fromY: me.y, x, y, moving: true, steps: me.steps + 1 });
    return true;
  }
  function nudge(dir) {
    if (busy || hidden) return;
    touched = performance.now();
    stopWalk();
    if (!me.moving) step(dir);
    showFront();
  }
  function walk(goals, spot, then) {
    me.sit = null;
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
    if (doorAt(x, y) === 'out') return () => comeOut();
    if (doorAt(x, y)) return () => enter(doorAt(x, y));
    if (benchAt(x, y)) return () => sitDown({ x, y });
    return gate && !open(gate.zone) ? () => locked(gate.zone) : null;
  }
  const keepPlace = () => save(KEY_PLACE, JSON.stringify({ x: me.x, y: me.y, dir: me.dir }));
  function enter(house) {
    const place = placeNamed(house);
    if (!place) { keepPlace(); location.hash = HOUSES[house][0]; return; }
    if (!isPlaceOpen(place, store.wallet)) return places.locked(place);
    keepPlace();
    const from = { x: me.x, y: me.y };
    swap(() => { inside = place; const room = roomOf(place); enterRoom(room); Object.assign(me, { ...room.exit, dir: 'up', back: from }); });
  }
  /** Ra khỏi phòng, đứng lại đúng chỗ trước cửa. */
  const leaveRoom = () => { inside = null; enterRoom(null); Object.assign(me, { ...(isFree(me.back.x, me.back.y, open) ? me.back : START), dir: 'down' }); };
  const comeOut = () => swap(leaveRoom);
  /** Làm một việc ở ngoài phố: đang trong phòng thì ra trước. */
  function outside(then) { if (inside) swap(leaveRoom, then); else then(); }
  function settle() {
    Object.assign(me, { t: 0, moving: false, fromX: me.x, fromY: me.y, sit: null });
    lastMet = null;
    near.clear();
    startTail();
    refresh();
    showFront();
    draw(performance.now());
  }
  /** Màn che khép lại, đổi chỗ, rồi mở ra. */
  function swap(change, then) {
    if (hidden) return;
    hidden = true;
    stopWalk();
    release();
    veil.classList.add('on');
    setTimeout(() => {
      if (off.signal.aborted) return;
      change();
      settle();
      veil.classList.remove('on');
      hidden = false;
      then?.();
    }, still ? 0 : 200);
  }
  const doorOf = (house) => DOORS.find(({ id }) => id === house);
  const walkIn = (house) => outside(() => walkTo(doorOf(house), () => enter(house)));
  function sitDown(spot) {
    stopWalk();
    me.sit = spot;
    me.dir = 'down';
    showFront();
  }
  function useFront() {
    touched = performance.now();
    if (me.sit) { me.sit = null; return showFront(); }
    if (!busy && !hidden && !me.moving) meet(front())?.();
  }
  function showFront() {
    const spot = front();
    const who = byId.get(whoAt(spot.x, spot.y));
    const door = doorAt(spot.x, spot.y);
    const bench = benchAt(spot.x, spot.y);
    act.classList.toggle('ready', Boolean(me.sit || meet(spot)));
    act.replaceChildren(...(me.sit ? [h('b', null, 'Đứng'), h('small', null, 'Rời ghế')] : door === 'out' ? [h('b', null, 'Ra'), h('small', null, 'Ra phố')] : door ? [h('b', null, 'Vào'), h('small', null, HOUSES[door]?.[1] ?? placeNamed(door).name)]
      : who?.look ? [h('b', null, 'Nói'), h('small', null, who.name)] : bench ? [h('b', null, 'Ngồi'), h('small', null, 'Ghế đá')] : meet(spot) ? [h('b', null, 'Xem')] : [h('b', null, 'Nói')]));
    // Vừa đứng trước mặt ai thì vẫy tay chào, và người đó chào lại.
    if (who?.look && who.id !== lastMet && !me.moving && !me.sit && !path.length) greetEach(who.id);
    lastMet = who?.look ? who.id : null;
    const zone = zoneAt(me.x, me.y);
    const name = inside ? inside.name : zone ? ZONES[zone].name : 'Đường phố';
    if (zoneName.textContent !== name) zoneName.textContent = name;
  }
  function greetEach(id) {
    const now = performance.now() / 1000;
    me.wave = now;
    if (!(now - waves.get(id) < WAVE)) waves.set(id, now + 0.15);
  }

  function tap(event) {
    if (busy || hidden) return;
    touched = performance.now();
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) * view.dpr / view.scale + view.cam.x) / TILE;
    const y = ((event.clientY - box.top) * view.dpr / view.scale + view.cam.y) / TILE;
    // Chạm vào người, bảng tin hoặc cổng đang khóa thì tới gần rồi bắt chuyện.
    const [hit] = crowd().map(({ id }) => ({ id, ...placeOf(id) })).map((spot) => ({ ...spot, far: Math.hypot(spot.x + 0.5 - x, spot.y + 0.3 - y) })).sort((a, b) => a.far - b.far);
    if (hit.far < NEAR) {
      const who = byId.get(hit.id);
      if (!walkTo(hit.id, () => talk(who)) && !open(who.zone)) locked(who.zone);
      return;
    }
    const spot = { x: Math.floor(x), y: Math.floor(y) };
    const gate = gateAt(spot.x, spot.y);
    const house = houseAt(spot.x, spot.y);
    if (house) walkIn(house);
    else if (inside && y >= sizeNow().h - 0.2) walk([[me.x, me.y]], spot, comeOut);
    else if (benchAt(spot.x, spot.y)) walkTo(spot, () => sitDown(spot));
    else if (gate && !open(gate.zone)) walkTo(gate, () => locked(gate.zone));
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

  const view = { dpr: 1, scale: 2, cam: { x: 0, y: 0 }, pads: [0, 0], sheet: 0, glide: 0 }; // `sheet`: phần bị hộp thoại che, `glide`: máy quay đang lướt tới lúc này
  let frameId = 0;
  let before = 0;
  let drawnAt = 0;

  function fit() {
    const [w, hgt] = [root.clientWidth, root.clientHeight];
    if (!w || !hgt) return;
    view.dpr = Math.min(devicePixelRatio || 1, 3);
    // Một ô rộng khoảng 1/9,5 màn hình dọc, và luôn là số nguyên điểm ảnh để nét vẽ không bị nhòe.
    const tile = Math.min(56, Math.max(30, Math.min(w / 9.5, hgt / 10)));
    view.scale = 2 * Math.max(1, Math.round((tile * view.dpr) / TILE / 2)); // số chẵn, vì cảnh có nét rộng nửa đơn vị
    [canvas.width, canvas.height] = [Math.round(w * view.dpr), Math.round(hgt * view.dpr)];
    view.pads = [top.getBoundingClientRect().height, w < 700 ? root.getBoundingClientRect().bottom - pad.getBoundingClientRect().top + 12 : 0].map((px) => (px * view.dpr) / view.scale);
    draw(performance.now());
  }
  const size = new ResizeObserver(fit);

  function look() {
    if (me.sit) return { x: me.sit.x, y: me.sit.y - 0.12 };
    const x = me.fromX + (me.x - me.fromX) * me.t;
    const y = me.fromY + (me.y - me.fromY) * me.t;
    return me.moving ? { x, y } : { x: me.x, y: me.y };
  }
  /** Người chơi luôn nằm giữa phần bản đồ không bị nút hay hộp thoại che. */
  function follow(spot, now) {
    const [vw, vh] = [canvas.width / view.scale, canvas.height / view.scale];
    const [above, pad] = view.pads;
    // Hộp thoại cao quá thì không còn chỗ để thấy người, khi đó giữ nguyên chỗ nhìn.
    const below = view.sheet && vh - above - view.sheet > 34 ? view.sheet : pad;
    const { w: cols, h: rows } = sizeNow();
    const [w, hgt] = [cols * TILE, rows * TILE];
    const clamp = (value, min, max) => (min > max ? (min + max) / 2 : Math.min(max, Math.max(min, value)));
    const to = {
      x: clamp(spot.x * TILE + 8 - vw / 2, 0, w - vw),
      y: view.sheet ? spot.y * TILE + 4 - (above + vh - below) / 2 : clamp(spot.y * TILE + 8 - (above + vh - below) / 2, -above, hgt - vh + below),
    };
    const k = now < view.glide && !still ? 0.16 : 1;
    view.cam = { x: view.cam.x + (to.x - view.cam.x) * k, y: view.cam.y + (to.y - view.cam.y) * k };
  }
  /** Dáng của người chơi lúc này. */
  function poseNow(time) {
    if (me.moving) return walkPose(me.steps - 1 + me.t, me.dir);
    if (me.sit) return still ? { ...sitPose(0.6), flow: -1 } : sitPose(time);
    if (still) return STAND;
    return time - me.wave < WAVE ? wavePose(time - me.wave, time) : idlePose(time, { look: me.dir === 'down' });
  }
  /** Mặt của một người đứng yên: nhìn người chơi khi ở gần, không thì chốc chốc ngó quanh. */
  function faceOf(id, spot, n, time) {
    if (looks.has(id)) return looks.get(id);
    const [dx, dy] = [spot.x - placeOf(id).x, spot.y - placeOf(id).y];
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    if (far > 3.5) near.delete(id);
    if (far < 2.6) {
      if (!near.has(id) && !busy && far < 2.1) { near.add(id); if (!(time - waves.get(id) < 8)) waves.set(id, time); }
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 && Math.abs(dx) < 0.5 ? 'up' : 'down';
    }
    if (still) return 'down';
    const t = (time + n * 2.3) % 9;
    return t < 1.1 ? 'left' : t > 4.6 && t < 5.7 ? 'right' : 'down';
  }
  const someone = (id, n, time) => {
    const wave = time - waves.get(id);
    return still ? undefined : { bob: breath(time, n), blink: isBlink(time, n), wave: wave >= 0 && wave < WAVE ? Math.floor(wave * 7) % 2 : -1 };
  };
  /** Khách qua đường. Gặp người chơi đứng ngay trước mặt thì dừng lại chờ. */
  const strollers = still ? [] : STROLLERS.map((who) => ({ ...who, far: who.lead ?? 0, look: withHat(who.look, decor?.id, who.speed * 10) }));
  function stroll(passed, spot) {
    for (const who of strollers) {
      const [from, to] = who.x;
      const long = to - from;
      const lap = who.far % (long * 2 + 2);
      const right = lap < long;
      who.x0 = right ? from + lap : lap < long + 1 ? to : lap < long * 2 + 1 ? to - (lap - long - 1) : from;
      who.y0 = right ? who.go : lap < long + 1 ? who.go + (who.back - who.go) * (lap - long) : lap < long * 2 + 1 ? who.back : who.back + (who.go - who.back) * (lap - long * 2 - 1);
      who.dir = right ? 'right' : lap < long + 1 ? 'up' : lap < long * 2 + 1 ? 'left' : 'down';
      const [ax, ay] = [spot.x - who.x0, spot.y - who.y0];
      who.wait = Math.abs(ay) < 0.8 && ax * (who.dir === 'left' ? -1 : 1) > 0 && Math.abs(ax) < 1.3;
      if (!who.wait) who.far += passed * who.speed;
    }
  }
  const strollersSeen = () => {
    if (inside) return [];
    const [vw, vh] = [canvas.width / view.scale / TILE, canvas.height / view.scale / TILE];
    const [cx, cy] = [view.cam.x / TILE, view.cam.y / TILE];
    return strollers.filter((who) => who.x0 > cx - 1.5 && who.x0 < cx + vw + 0.5 && who.y0 > cy - 1.5 && who.y0 < cy + vh + 0.5);
  };
  /** Còn ai đang cử động nhanh trên màn hình không, để biết phải vẽ dày hay thưa. */
  const lively = (time) => time - me.wave < WAVE || [...waves.values()].some((from) => time - from < WAVE) || performance.now() < view.glide;
  function draw(now) {
    const spot = look();
    follow(spot, now);
    const passed = Math.min(0.3, (now - drawnAt) / 1000);
    drawnAt = now;
    const time = now / 1000;
    stroll(passed, spot);
    if (wake) wake.stand(spot.x * TILE, spot.y * TILE, time);
    const pet = myLook.mate && tail.move(spot.x, spot.y);
    const festive = inside ? null : decor;
    const doors = inside ? [] : [...DOORS].filter(({ id }, i, all) => bubbles.has(`door:${id}`) && all.findIndex((one) => one.id === id) === i)
      .map(({ id, x, y }) => ({ x: x + (DOORS.filter((one) => one.id === id).length - 1) / 2, y, bubble: bubbles.get(`door:${id}`) }));
    drawTown(ctx, {
      base: inside ? paintPlace(inside) : base, room: Boolean(inside), scale: view.scale, cam: view.cam, isOpen: open, target, still, time, dark: !inside && (isDark() || Boolean(decor && TOWN_FESTS[decor.id].night)), dusk: isDusk(), lively: festOn('air'),
      sign: festive && { text: TOWN_FESTS[decor.id].sign, back: decor.tone },
      people: [...crowd().filter((p) => p.look).map((p, i) => ({ ...placeOf(p.id), look: withHat(p.look, decor?.id, nth(p.id)), name: p.name, dir: faceOf(p.id, spot, i, time), pose: someone(p.id, i, time), bubble: bubbles.get(p.id) })),
        ...(inside ? [] : strollers.map((who) => ({ x: who.x0, y: who.y0, look: who.look, dir: who.wait && !still ? 'down' : who.dir, pose: who.wait ? { wave: Math.floor(time * 6) % 2 } : { walk: Math.floor(who.far * 4.5) % 8 } })))],
      thing: !inside && byId.get('guest')?.thing && { ...event.spot, id: event.thing, bubble: 'event' }, rain: raining, air: !raining && festOn('air') && (decor ?? fest)?.air, wake: wake || null,
      boards: inside ? [] : [...[...BOARDS, ...SPOTS].map((b) => ({ ...placeOf(b.id), bubble: bubbles.get(b.id) })).map((b, i, all) => (i === all.length - 1 ? { ...b, x: b.x - 0.5 } : b)), ...doors],
      player: { ...spot, dir: me.sit ? 'down' : me.dir, pose: poseNow(time), look: myLook },
      mate: pet && { ...pet, ...(still ? {} : matePose(time, pet.far, pet.moving, myLook.lively)) },
    });
  }
  function frame(now) {
    if (off.signal.aborted) return;
    if (busy) {
      // Hộp thoại vừa mở: vẽ thêm một lát cho xong cái vẫy tay và máy quay lướt tới, rồi nghỉ hẳn.
      if (still || now > liveUntil) return;
      frameId = requestAnimationFrame(frame);
      if (now - drawnAt >= MOVING) draw(now);
      return;
    }
    frameId = requestAnimationFrame(frame);
    const passed = Math.min(0.05, (now - before) / 1000);
    before = now;
    if (hidden) return;
    const moved = me.moving;
    if (me.moving) {
      me.t += passed / PACE;
      if (me.t >= 1) {
        me.t -= 1;
        me.moving = false;
        if (!inside) keepPlace();
        if (held) step(held);
        else if (path.length) next();
        else finishWalk();
        if (!me.moving) me.t = 0;
        if (!busy) showFront();
      }
    } else if (held) step(held);
    else if (path.length) next();
    if (busy || hidden) return;
    if (moved || me.moving) { touched = now; draw(now); return; }
    const rest = now - drawnAt;
    const pace = now - touched > DOZE ? SLOW : lively(now / 1000) ? MOVING : strollersSeen().length ? PASSING : IDLE;
    if (rest >= pace) draw(now);
  }
  function next() {
    const [x, y] = path.shift();
    if (!step(facing(me, { x, y }))) stopWalk();
  }
  /** Nhạc ngày lễ: chỉ khi đang đi dạo, mở hộp thoại thì im để còn nghe và đọc. */
  function playTune() {
    if (decor && festOn('music')) startMusic(TOWN_FESTS[decor.id].tune, { el: root }); else stopMusic();
  }
  function run() {
    playTune();
    before = performance.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(frame);
  }

  /* ---------- Hộp thoại ---------- */

  /** `cheer`: vừa trả lời đúng (true) hay sai (false), để nhân vật đứng cạnh nút nhảy mừng hoặc lắc đầu. */
  function show({ who, tag, right, count, body, foot = [], onclose = close, keep = false, cheer }) {
    if (!busy) {
      busy = true;
      release();
      stopWalk();
      stopMusic();
      top.inert = controls.inert = true;
      if (who?.look && who.id !== lastMet) greetEach(who.id);
    }
    const scroller = sheet.querySelector('.town-body');
    const passageAt = sheet.querySelector('.passage')?.scrollTop ?? 0;
    const bodyAt = scroller?.scrollTop ?? 0;
    closeSheet = () => onclose();
    const content = h('div', { class: 'town-body' }, body);
    sheet.replaceChildren(
      h('div', { class: 'town-who' }, who?.id && portrait(dressed(who)), h('div', null, h('b', { id: 'town-who', class: latin(who?.name ?? 'TOEIC Town') }, who?.name ?? 'TOEIC Town'), tag && h('small', null, tag)),
        right && h('div', { class: 'town-right' }, right, count && h('span', { class: 'sr-only' }, count)),
        h('button', { type: 'button', class: 'close', 'aria-label': 'Đóng', onclick: () => closeSheet() }, icon('close'))),
      content, foot.length ? h('div', { class: `town-foot ${foot.length > 1 ? 'two' : ''} ${cheer === undefined ? '' : 'with-me'}` }, cheer !== undefined && mascot(cheer), foot) : '');
    sheet.hidden = false;
    uncover();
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
    if (!keep) { hush(); sayLine(content); }
  }
  /** Đưa máy quay tới chỗ còn thấy người chơi phía trên hộp thoại, và vẽ thêm một lát. */
  function uncover() {
    const now = performance.now();
    view.sheet = (sheet.offsetHeight * view.dpr) / view.scale;
    [view.glide, liveUntil] = [now + 700, now + WAVE * 1000 + 300];
    draw(now);
    cancelAnimationFrame(frameId);
    if (!still) frameId = requestAnimationFrame(frame);
  }
  function close() {
    stopListening();
    studying(null);
    sheet.hidden = true;
    sheet.replaceChildren();
    looks.clear();
    view.sheet = 0;
    view.glide = performance.now() + 700;
    touched = performance.now();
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

  /** Lần đầu gặp trong ngày lễ thì chào trước rồi mới vào việc. */
  function greet(who, line) {
    if (!decor || greeted.has(who.id)) return line;
    greeted.add(who.id);
    const { en, vi } = greetingOf(decor, nth(who.id));
    return { en: `${en} ${line.en}`, vi: `${vi} ${line.vi}` };
  }
  /** Từ tiếng Anh của ngày lễ, mỗi người dạy một từ. */
  function festWord(who) {
    if (!decor) return null;
    const [word, ipa, vi] = greetingOf(decor, nth(who.id)).word;
    return h('div', { class: 'town-word' }, h('small', null, `Từ của dịp ${decor.title}`),
      h('p', { class: 'say-line' }, sayButton(word), h('span', null, h('b', { class: 'en', lang: 'en' }, word), h('span', { class: 'ipa' }, ipa), h('small', null, vi))));
  }

  function talk(who) {
    if (who.thing) return findThing(who);
    if (SPOTS.includes(who)) return places.spot(who);
    if (!who.look) return board(who);
    looks.set(who.id, facing(placeOf(who.id), me));
    newVoice();
    if (who.place) return places.meet(who);
    if (who.id === 'guest') return meetGuest(who);
    const { ready } = story();
    if (!storyLater && CHAPTERS[ready]?.who === who.id) return offerChapter(who, ready);
    const lessons = lessonsOfPerson(who);
    const errand = nextErrand(lessons, at());
    if (errand) return offer(who, errand);
    const some = lessons.some((lesson) => nextIn(lesson, at()));
    show({
      who, tag: who.role, body: [h('h2', { class: 'sr-only', tabindex: '-1' }, who.name), spokenLine(greet(who, some ? ALL_DONE : NOTHING)), festWord(who), friendRow(who)],
      foot: [some && button('Ôn lại một bài', () => pickLesson(who), 'primary'), button('Đóng', close)].filter(Boolean),
    });
  }

  function offer(who, errand) {
    const { lesson } = errand;
    const redo = isDone(errand, at());
    show({
      who, tag: who.role, right: progress(lessonsOfPerson(who)),
      body: [
        spokenLine(greet(who, helloOf(who, errand))),
        h('div', { class: 'town-task' },
          h('h2', { tabindex: '-1' }, lesson.title),
          h('p', { class: 'muted small' }, `${lesson.book}. Việc ${errand.number} trong ${errand.total} của bài${redo ? ', đã xong, làm lại để ôn' : ''}.`),
          h('p', null, sizeText(errand)),
          meter(countErrands([lesson], at()).done, countErrands([lesson], at()).total)),
        festWord(who), friendRow(who)],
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
        const gifts = passed && who.look ? await makeFriend(who.id, FRIEND.errand) : null;
        refresh();
        const kind = gifts && giftNews(gifts);
        if (won.length) return { news: [kind, won.map((zone) => h('div', { class: 'won' }, icon('pass'), h('span', null, h('b', null, 'Thẻ mới'), h('small', null, ZONES[zone].pass.title))))], foot: [button('Xem lời nhắn', () => givePasses(won), 'primary')] };
        const more = errand.side ? null : nextErrand([errand.lesson], at()) ?? nextErrand(lessonsOfPerson(who), at());
        return { news: kind, foot: [more && button('Việc tiếp theo', () => offer(who, more), 'primary'), button(more ? 'Đi dạo tiếp' : 'Đóng', close, more ? '' : 'primary')].filter(Boolean) };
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

  /* ---------- Truyện, trò chuyện và chuyện bất ngờ ---------- */

  const castOf = (id) => (id === 'guest' ? event.guest : id === HAROLD.id ? HAROLD : byId.get(id));
  /** Tim của một người, nút trò chuyện mỗi ngày một lần, và nút đưa món đồ đang cầm. */
  function friendRow(who) {
    const { hearts, points, next } = friendOf(store.wallet, who.id);
    const talked = hasChatted(store.wallet, who.id, today);
    return h('div', { class: 'town-friend' },
      h('span', null, heartRow(hearts, FRIEND.hearts.length), h('small', { class: 'muted' }, talked ? 'Hôm nay đã trò chuyện' : next ? `Thêm ${next - points} điểm thân là được quà` : 'Đã là bạn thân')),
      !talked && button('Trò chuyện', () => chat(who), 'compact'),
      holding() && button(`Đưa ${lower(event.name)}`, () => giveBack(who), 'compact marker'));
  }
  const lower = (text) => `${text[0].toLowerCase()}${text.slice(1)}`;
  /** Trang kết quả của một cuộc nói chuyện. `gifts`: xem giftsOf trong js/town-life.js. */
  function talkEnd({ who, tag, title, text, line, start, gifts, foot }) {
    placeEvent();
    refresh();
    play('finish');
    show({
      who, tag,
      body: [h('div', { class: 'town-end' }, h('h2', { tabindex: '-1' }, title), text && h('p', null, text), earnings(earnedSince(start)), giftNews(gifts)), line && spokenLine(line)],
      foot: foot ?? [button('Đi dạo tiếp', close, 'primary')],
    });
  }
  const failed = () => { toast('Chưa lưu được. Hãy thử lại.'); close(); };

  function offerChapter(who, index) {
    const { title } = CHAPTERS[index];
    show({
      who, tag: who.role,
      body: [h('p', { class: 'muted' }, 'Truyện của thị trấn: Lễ hội Bến Cảng'), h('div', { class: 'town-task' }, h('h2', { tabindex: '-1' }, `Chương ${index + 1}. ${title}`),
        h('p', null, `${who.name} có chuyện muốn kể. Chọn câu đáp hợp thì thân nhau hơn, đọc xong thì được rương.`))],
      foot: [button('Đọc truyện', () => readChapter(index), 'primary'), button('Để sau', () => { storyLater = true; refresh(); talk(who); })],
    });
  }
  function readChapter(index) {
    const { title, steps, who } = CHAPTERS[index];
    const start = mark();
    const fresh = story().ready === index;
    runTalk({
      steps, cast: castOf, tag: `Chương ${index + 1}. ${title}`, show, counted: fresh, onclose: leaveStory,
      onend: async (results) => {
        const good = {};
        for (const { who: id, right } of results) if (right) good[id] = (good[id] ?? 0) + 1;
        try {
          const gifts = await finishChapter(index, good);
          talkEnd({
            who: byId.get(who), tag: 'Lễ hội Bến Cảng', title: `Hết chương ${index + 1}`, start, gifts,
            text: `Đáp hợp ${results.filter((r) => r.right).length} trong ${results.length} câu. ${storyText(story())}`,
          });
        } catch { failed(); }
      },
    });
  }
  async function leaveStory(started) {
    if (started && !await ask({ title: 'Dừng đọc?', body: 'Lần sau chương này bắt đầu lại từ đầu.', action: 'Dừng' })) return;
    if (!off.signal.aborted) close();
  }

  function chat(who) {
    const start = mark();
    runTalk({
      steps: chatOf(who.id, today), cast: castOf, tag: 'Trò chuyện', show, onclose: () => close(),
      onend: async ([{ right }]) => {
        try {
          const gifts = await finishChat(who.id, right);
          talkEnd({ who, tag: who.role, title: right ? 'Trò chuyện vui quá' : 'Mai nói chuyện tiếp nhé', start, gifts, foot: [button('Xem việc', () => talk(who), 'primary'), button('Đi dạo tiếp', close)] });
        } catch { failed(); }
      },
    });
  }

  function meetGuest(who) {
    const start = mark();
    runTalk({
      steps: event.steps, cast: castOf, tag: event.news, show, onclose: () => close(),
      onend: async () => {
        try {
          const gifts = await finishEvent();
          talkEnd({ who, tag: who.role, title: `Đã giúp ${who.name}`, line: GUEST_BYE, start, gifts });
        } catch { failed(); }
      },
    });
  }

  function thingNote(foot, title, text) {
    show({ who: { id: 'guest', name: event.name, thing: event.thing }, tag: 'Đồ thất lạc', body: [h('h2', { tabindex: '-1' }, title), h('p', { class: 'muted' }, text), spokenLine(event.note)], foot });
  }
  const findThing = () => thingNote([button('Nhặt lên', async () => {
    try { await takeThing(); } catch { return failed(); }
    placeEvent();
    refresh();
    readThing();
  }, 'primary'), button('Để đó', close)], event.name, 'Có mẩu giấy kèm theo. Đọc xem đây là đồ của ai.');
  const readThing = () => thingNote([button('Đi tìm chủ', close, 'primary')], 'Đây là đồ của ai?', 'Đoán xong thì tới gặp người đó và đưa cho họ.');
  async function giveBack(who) {
    if (who.id !== event.owner) return show({ who, tag: who.role, body: [h('h2', { class: 'sr-only', tabindex: '-1' }, who.name), spokenLine(NOT_MINE)], foot: [button('Đọc lại mẩu giấy', readThing, 'primary'), button('Đóng', close)] });
    const start = mark();
    try {
      const gifts = await finishEvent();
      talkEnd({ who, tag: who.role, title: 'Tìm đúng người rồi', line: event.thanks, start, gifts });
    } catch { failed(); }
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
    outside(() => { if (!walkTo(who.id, then ?? (() => talk(who)))) toast('Chưa có đường tới đó.'); });
  }
  function personRow(person) {
    const lessons = lessonsOfPerson(person);
    if (!lessons.length) return null;
    return h('li', null, h('details', null,
      h('summary', { class: 'action' }, portrait(person), h('span', null, h('b', { class: latin(person.name) }, person.name), h('small', null, `${person.role}, ${progress(lessons)}, ${friendOf(store.wallet, person.id).hearts} tim`)), icon('next')),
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
        storySection(),
        h('ul', { class: 'list' }, h('li', null, h('button', { type: 'button', class: 'action', onclick: () => { close(); walkIn('home'); } }, h('span', { class: 'action-icon' }, icon('home')), h('span', null, h('b', null, 'Phòng của bạn'), h('small', null, 'Bày biện bằng đồ mua và quà được tặng')), icon('next'))),
          h('li', null, h('button', { type: 'button', class: 'action', onclick: () => { close(); walkIn('tower'); } }, h('span', { class: 'action-icon' }, icon('sword')), h('span', null, h('b', null, 'Tháp Ngữ pháp'), h('small', null, 'Mỗi bài ngữ pháp là một tầng có boss canh')), icon('next'))),
          h('li', null, h('button', { type: 'button', class: 'action', onclick: () => { close(); walkIn('cave'); } }, h('span', { class: 'action-icon' }, icon('bug')), h('span', null, h('b', null, 'TOEIC Dungeon'), h('small', null, 'Hang ba tầng, quái hỏi bài bạn đã học')), icon('next')))),
        places.section(),
        h('section', null, h('h3', null, 'Thẻ mở khu'), h('ul', { class: 'list' }, Object.entries(ZONES).filter(([, zone]) => zone.pass).map(([id, { pass }]) => {
          const { done: got, need } = passGoal(plan, id, at());
          return h('li', { class: 'item town-pass' }, h('span', { class: `action-icon ${open(id) ? 'on' : ''}` }, icon(open(id) ? 'pass' : 'lock')),
            h('div', null, h('b', null, pass.title), open(id) ? h('p', { class: 'muted small' }, 'Đã có') : [h('p', { class: 'muted small' }, `Xong ${got}/${need} việc ở ${from(pass)}`), meter(got, need)]));
        }))),
        BOARDS.some((b) => sizeOf(side[b.zone])) && h('section', null, h('h3', null, 'Nhiệm vụ phụ'), h('ul', { class: 'list' }, BOARDS.filter((b) => sizeOf(side[b.zone])).map((b) =>
          h('li', null, h('button', { type: 'button', class: 'action', onclick: () => guide(b) }, portrait(b), h('span', null, h('b', null, b.name), h('small', null, `${sizeOf(side[b.zone])} câu từng sai`)), icon('next')))))),
        Object.entries(ZONES).map(([id, zone]) => lessonsIn(plan, id).length > 0 && h('section', null,
          h('div', { class: 'item-head' }, h('h3', null, zone.name), h('span', { class: 'muted small' }, open(id) ? progress(lessonsIn(plan, id)) : 'Chưa mở')),
          open(id) && h('ul', { class: 'list' }, PEOPLE.filter((p) => p.zone === id).map(personRow)))),
        h('section', null, h('h3', null, 'Trang trí ngày lễ'), festSwitches(dress)),
        h('section', null, h('h3', null, 'Trời trong thị trấn'), h('label', { class: 'switch' }, h('span', null, 'Ngày đêm theo giờ thật'), h('input', { type: 'checkbox', role: 'switch', checked: clockOn(), onchange: (e) => setClockOn(e.target.checked) })))],
      foot: [button('Cách chơi', () => intro()), button('Đóng', close, 'primary')],
    });
  }

  /** Truyện tuần trong túi đồ: tiến độ, và các chương đã mở. */
  function storySection() {
    const now = story();
    return h('section', null, h('div', { class: 'item-head' }, h('h3', null, 'Truyện: Lễ hội Bến Cảng'), h('span', { class: 'muted small' }, `${now.read}/${now.total} chương`)),
      h('div', { class: 'town-task' }, h('p', null, storyText(now)), now.ready >= 0 && now.goal && h('p', { class: 'muted small' }, storyText({ ...now, ready: -1 })), now.goal && meter(now.goal.have, now.goal.need),
        now.late > 0 && now.goal && h('p', { class: 'muted small' }, `Còn chương của tuần trước. Đủ ${STORY.xp * 2} điểm trong một tuần thì mở được hai chương.`)),
      h('details', { class: 'panel' }, h('summary', null, `Các chương đã mở (${now.opened})`), h('ul', { class: 'list' }, CHAPTERS.slice(0, now.opened).map(({ title, who }, i) =>
        h('li', null, h('button', { type: 'button', class: 'action', onclick: () => {
          if (i < now.read) return readChapter(i);
          const teller = byId.get(CHAPTERS[now.ready].who);
          guide(teller, () => { looks.set(teller.id, facing(placeOf(teller.id), me)); offerChapter(teller, now.ready); });
        } }, portrait(byId.get(who)),
          h('span', null, h('b', null, `${i + 1}. ${title}`), h('small', null, i < now.read ? 'Đọc lại' : i === now.ready ? `Gặp ${byId.get(who).name} để đọc` : 'Đọc xong chương trước đã')), icon(i < now.read ? 'check' : 'next')))))));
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
          h('li', null, h('b', null, 'Vào nhà: '), 'văn phòng, nhà hàng, sân bay, ngân hàng và bệnh viện có người hỏi từ vựng và đóng vai. Cửa mở dần theo lộ trình.'),
          h('li', null, h('b', null, 'Công viên: '), 'phía đông thị trấn, có câu hỏi mỗi ngày, hộp thư giftcode và ghế đá để ngồi.'),
          h('li', null, h('b', null, 'Truyện: '), `mỗi tuần đủ ${STORY.xp} điểm kinh nghiệm thì mở thêm một chương.`),
          h('li', null, h('b', null, 'Bạn bè: '), 'trò chuyện mỗi ngày một lần để thân hơn và được quà.'),
          h('li', null, h('b', null, 'Phòng của bạn: '), 'căn nhà mái tím, dùng vàng để mua đồ bày biện.'),
          h('li', null, h('b', null, 'Câu sai: '), `quay lại trên bảng tin sau ${TOWN.sideDays} ngày.`))],
      foot: [button(first ? 'Bắt đầu' : 'Đã hiểu', () => { save(KEY_INTRO, '1'); close(); }, 'primary')],
    });
  }

  const places = placeTalks({
    show, close, leave, pool: () => pool, questions: () => plan.lessons.flatMap((lesson) => lesson.questions), refresh, go: (place) => { close(); walkIn(place.id); },
  });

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
    bubbles = places.bubbles(LOCALS);
    for (const person of PEOPLE) if (open(person.zone) && nextErrand(lessonsOfPerson(person), now)) bubbles.set(person.id, 'work');
    for (const b of BOARDS) if (sizeOf(side[b.zone])) bubbles.set(b.id, 'side');
    if (byId.has('guest')) bubbles.set('guest', 'event');
    const { ready } = story();
    refreshNews();
    const teller = byId.get(CHAPTERS[ready]?.who);
    if (teller) bubbles.set(teller.id, 'story');
    if (teller && !storyLater) {
      goalTo = () => walkTo(teller.id, () => talk(teller));
      goal.replaceChildren(icon('book'), h('span', null, h('b', null, `Gặp ${teller.name} để đọc truyện`), h('small', null, `Chương ${ready + 1}: ${CHAPTERS[ready].title}`)));
      return;
    }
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

  /** Dòng báo giftcode mới, hoặc chuyện bất ngờ của hôm nay, ngay dưới việc đang làm. */
  function refreshNews() {
    if (tried) {
      news.hidden = false;
      newsTo = () => { location.hash = '#/events'; };
      news.replaceChildren(icon('gift'), h('span', null, `Xem thử: ${tried.title}`));
      return;
    }
    const gift = newGift();
    if (gift) {
      news.hidden = false;
      newsTo = () => openGift(gift).then(refresh);
      news.replaceChildren(icon('gift'), h('span', null, `Giftcode mới: ${giftText(gift)}`));
      return;
    }
    const calm = event.kind === 'sale';
    news.hidden = eventDone() && !calm;
    newsTo = calm ? () => walkIn('home') : holding() ? readThing : () => walkTo('guest', () => talk(byId.get('guest')));
    news.replaceChildren(icon(calm ? 'home' : holding() ? 'bag' : 'hint'), h('span', null, holding() ? `Tìm chủ của ${lower(event.name)}` : event.news));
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

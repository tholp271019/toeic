// TOEIC Dungeon: đi trong hang ba tầng nhiều ngả, gặp quái thì đấu ba câu, hạ hết quái chặn đường thì tới rương lớn. Rương phụ nằm ở các ngõ cụt. Luật ở js/dungeon.js, hình ở js/dungeon-draw.js.
import { townLook } from './avatar-draw.js';
import { cutIn, endScene } from './boss-arena.js';
import { calm } from './boss-fx.js';
import { CAVE_FOES, bossArt, bossPicture } from './bosses.js';
import { chestReward, wonChests } from './chest.js';
import { openChests } from './chest-scene.js';
import { studying } from './clock.js';
import { DUNGEON, ULT } from './config.js';
import { camOf, drawCave, paintCave } from './dungeon-draw.js';
import { FLOORS, chooseAsks, dungeonOf, entryOf, makeFloor, pathIn } from './dungeon.js';
import { dayKey } from './game.js';
import { avatarOf } from './gear.js';
import { makeHunt } from './hunt-arena.js';
import { freeListening, listening, stopListening, unlockAudio } from './listening.js';
import { earnings } from './pieces.js';
import { STAND, idlePose, makeTail, matePose, walkPose } from './poses.js';
import { askWord, practiceOrder } from './practice.js';
import { answerQuestion, answerWord, beatFoe, earnedSince, mark, nextFloor, quitCave, startCave, winCaveChest, winSideChest, xpNow } from './progress.js';
import { stageOf } from './road.js';
import { quality, questionsIn, usable, wordsIn } from './scope.js';
import { play } from './sfx.js';
import { canSpeak, newVoice, speak } from './speech.js';
import * as store from './store.js';
import { shuffle, wordKey } from './study.js';
import { TILE } from './town-draw.js';
import { amount, ask, band, button, h, linkButton, page, toast } from './ui.js';
import { bookFace, wordFace, wordNote } from './view-errand.js';
import { answerNote, answerStrip, choiceList, markSound, notice, scriptBox, sessionHead, sourceOf } from './view-session.js';

const EXIT = '#/town';
const PACE = 0.17; // giây cho một ô
const [IDLE, SIGHT, NEAR, ACROSS] = [90, 4, 300, 7.5]; // mili giây giữa hai lần vẽ khi đứng yên; thấy được mấy ô dọc lối đi; số từ lấy làm lựa chọn sai; màn hình rộng mấy ô
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const wayOf = ([dx, dy]) => (dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');

/** Một con quái hỏi mấy câu. */
const asksOf = (foe) => (foe.boss ? DUNGEON.floors.at(-1).boss.ask : DUNGEON.ask);

/** Từ và câu hỏi ra được trên máy này. Từ lặp ở nhiều sách chỉ lấy một lần. */
function loot() {
  const all = questionsIn('*');
  const ready = all.filter(usable);
  // Độ khó: chặng của bài trong lộ trình, cộng thêm số lần đã làm sai.
  const stages = new Map();
  for (const unit of store.units.values()) for (const one of [...unit.vocabulary.map(wordKey), ...unit.questions.map((q) => q.id)]) stages.set(one, stageOf(unit));
  const hard = (id) => { const row = store.answers.get(id); return (stages.get(id) ?? 1) + (row ? Math.min(2, row.attempts - row.correct) : 0); };
  return { hard, words: practiceOrder(wordsIn('*'), store.cards), questions: ready.length ? ready : all.filter((q) => quality(q) > 0), cards: store.cards, answers: store.answers };
}

export function dungeonScreen() {
  const supply = loot();
  if (supply.words.length + supply.questions.length < DUNGEON.floors.at(-1).boss.ask * 2) {
    return [notice('*', 'TOEIC Dungeon', 'Quái trong hang hỏi những bài bạn đã học, mà máy này chưa có đủ từ hay câu hỏi. Hãy nạp bài học trước.',
      h('div', { class: 'stack' }, linkButton('Mở trang Dữ liệu', '#/data', 'marker'), linkButton('Về thị trấn', EXIT)))];
  }
  const root = h('div', { class: 'session dungeon' });
  const start = mark();
  const used = new Set(); // những gì đã hỏi trong chuyến này
  let charge = 0; // số câu đúng liên tiếp đã dồn cho chiêu cuối
  let streak = 0;
  const now = () => dungeonOf(store.wallet);

  /* ---------- Cửa hang ---------- */

  function gate() {
    const { run, wins, slain } = now();
    studying(null);
    const { left, cost, can } = entryOf(store.wallet, dayKey());
    const enter = button(run ? `Đi tiếp, tầng ${run.floor}` : cost ? `Vào hang, tốn ${cost} vé quay` : 'Vào hang', async () => {
      unlockAudio();
      enter.disabled = true;
      try { if (!run) { await startCave(); used.clear(); if (!now().run) return gate(); } explore(); } catch { enter.disabled = false; toast('Chưa vào được hang. Hãy thử lại.'); }
    }, 'primary');
    enter.disabled = !run && !can;
    const quota = run ? 'Chuyến đang đi dở không tính thêm lượt.' : left ? `Hôm nay còn ${left} chuyến miễn phí.`
      : can ? `Hết chuyến miễn phí hôm nay. Bạn đang có ${store.wallet.tickets} vé quay.` : `Hết chuyến miễn phí hôm nay, và cần ${cost} vé quay để đi thêm. Mai lại có ${DUNGEON.free} chuyến mới.`;
    root.className = 'session dungeon';
    root.replaceChildren(
      band('', sessionHead('*', 'TOEIC Dungeon', null, '', EXIT),
        h('div', { class: 'cave-trio' }, ['spider', 'mimic', 'knight'].map((id) => bossPicture(id))),
        h('h2', { class: 'cave-title', lang: 'en' }, 'TOEIC Dungeon'),
        h('p', null, wins || slain ? `Bạn đã đi hết hang ${wins} lần và hạ ${slain} con quái.` : 'Hang ba tầng nhiều ngả rẽ, quái núp trong bóng tối.')),
      page(
        h('div', { class: 'stack' }, enter, h('p', { class: 'muted small cave-quota' }, quota),
          run && button('Bỏ chuyến này', async () => {
            if (!await ask({ title: 'Bỏ chuyến đang đi?', body: 'Vàng và rương đã nhận vẫn còn. Chuyến sau đi lại từ tầng 1 và tính là một lượt mới.', action: 'Bỏ chuyến', danger: true })) return;
            await quitCave().then(gate, () => toast('Chưa lưu được. Hãy thử lại.'));
          })),
        h('section', null, h('h2', null, 'Luật trong hang'), h('ul', { class: 'cave-rules' },
          h('li', null, 'Mỗi con quái hỏi 3 câu. Đúng cả 3 thì hạ được nó và nhặt vàng.'),
          h('li', null, 'Sai một câu thì quái hồi đủ máu và hỏi 3 câu khác. Hạ được nó mới đi tiếp.'),
          h('li', null, 'Mỗi tầng có nhiều lối đi. Quái chặn đường thì lối nào cũng gặp, còn rương phụ trong ngõ cụt thì tùy bạn có ghé hay không.'),
          h('li', null, 'Vài rương phụ có quái đứng canh, và có khi chính cái rương là quái.'),
          h('li', null, `Cuối tầng ${FLOORS} có boss canh rương, hỏi ${DUNGEON.floors.at(-1).boss.ask} câu khó hơn và phải đúng hết.`),
          h('li', null, 'Câu đang sai và từ đến hạn ôn được hỏi trước, rồi tới phần đã học.'))),
        h('section', null, h('h2', null, 'Rương mỗi tầng'), h('ul', { class: 'list' }, DUNGEON.floors.map(({ name, gold, chest, boss, free, held }, i) => h('li', { class: 'item cave-floor' },
          h('b', null, `Tầng ${i + 1}: ${name}`), h('span', { class: 'row' }, amount('gold', gold, '+'), h('span', { class: 'muted small' }, 'mỗi con quái')), boss && h('span', { class: 'row' }, amount('gold', boss.gold, '+'), h('span', { class: 'muted small' }, 'boss')),
          h('span', { class: 'row' }, chestReward(chest), h('span', { class: 'muted small' }, 'rương lớn')),
          h('span', { class: 'row' }, chestReward(free.chest), h('span', { class: 'muted small' }, `${free.count} rương phụ`)),
          h('span', { class: 'row' }, chestReward(held.chest), h('span', { class: 'muted small' }, `${held.count} rương có quái canh`))))))));
    scrollTo(0, 0);
  }

  /* ---------- Đi trong hang ---------- */

  let trip; // tầng đang đi: { key, plan, cave, me, lit }
  function floorNow() {
    const { run } = now();
    const key = `${run.seed}:${run.floor}`;
    if (trip?.key !== key) {
      const plan = makeFloor(run.seed, run.floor);
      // Vào lại giữa chừng thì đứng ở chỗ con quái vừa hạ, đoạn đã đi vẫn sáng.
      const from = run.opened ? plan.path.length - 2 : run.down ? plan.foes[run.down - 1].step : 0;
      trip = { key, plan, cave: paintCave(plan, run.floor), me: { ...plan.path[from], from: null, t: 0, dir: 'down', steps: 0 }, lit: new Map(), tail: makeTail() };
      for (const spot of plan.path.slice(0, from + 1)) shineOn(spot);
      if (run.opened) trip.me.dir = wayOf([plan.chest.x - trip.me.x, plan.chest.y - trip.me.y]);
      const back = plan.path[Math.max(0, from - 1)];
      const [dx, dy] = from ? [back.x - trip.me.x, back.y - trip.me.y] : [0, -0.4];
      trip.tail.reset(trip.me.x, trip.me.y, [dx, dy]);
    }
    return trip;
  }
  /** Đứng ở `spot` thì thấy thẳng theo bốn hướng tới khi gặp tường, và các bức tường sát lối đó. */
  function shineOn({ x, y }) {
    const { plan: { open }, lit } = trip;
    const near = (i, j) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const key = `${i + a},${j + b}`; if (!lit.has(key)) lit.set(key, calm() ? 1 : 0.001); } };
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) for (let n = 0; n < SIGHT && open.has(`${x + dx * n},${y + dy * n}`); n++) near(x + dx * n, y + dy * n);
  }

  function explore() {
    const { plan, cave, me, lit, tail } = floorNow();
    const { floor } = now().run;
    const { name } = DUNGEON.floors[floor - 1];
    const front = plan.path.at(-2); // chỗ đứng trước rương
    const still = calm();
    const look = townLook(store.wallet);
    const canvas = h('canvas', { class: 'cave-view', tabindex: '0', role: 'img' });
    const ctx = canvas.getContext('2d');
    const line = h('p', { class: 'cave-line', role: 'status' });
    const foot = h('div', { class: 'session-foot' });
    let scale = 2;
    let [path, held, target, busy, auto] = [[], null, null, false, '']; // `auto`: đang tự đi tới rương lớn ('big') hay rương phụ ('side')
    let [before, drawnAt] = [performance.now(), 0];
    studying(null);
    stopListening();
    root.className = 'session dungeon exploring';
    root.replaceChildren(
      band('slim', sessionHead('*', `TOEIC Dungeon, tầng ${floor}`, h('b', { class: 'cave-name' }, `Tầng ${floor}: ${name}`), amount('gold', store.wallet.gold), EXIT)),
      h('div', { class: 'wrap fill cave-body' }, h('div', { class: 'cave-box' }, canvas), h('div', { class: 'cave-side' }, line, foot)));

    function tell() {
      const { down, opened, boxes } = now().run;
      const left = plan.foes.length - down;
      const more = plan.sides.length - boxes.length;
      line.textContent = opened ? (floor === FLOORS ? 'Bạn đã lấy rương của tầng cuối.' : `Rương đã mở. Lối xuống tầng ${floor + 1} ở ngay đây.`)
        : left === 1 && plan.foes.at(-1).boss ? 'Chỉ còn boss đang canh rương lớn.' : left ? `${down ? `Đã hạ ${down} con. ` : ''}Còn quái núp đâu đó trước rương lớn.` : 'Hết quái chặn đường, tới mở rương lớn thôi.';
      if (more) line.append(` Còn ${more} rương phụ.`);
      canvas.setAttribute('aria-label', `Hang tầng ${floor}. ${line.textContent} Dùng phím mũi tên hoặc các nút bên dưới.`);
      const walk = (kind, text, main) => button(auto === kind ? 'Dừng lại' : text, () => {
        if (busy) return;
        auto = auto === kind ? '' : kind;
        [held, target] = [null, null];
        path = auto === 'big' ? wayTo(front) : auto ? sideWay() : [];
        tell();
      }, main && auto !== kind ? 'primary' : '');
      foot.replaceChildren(...[more > 0 && walk('side', `Rương phụ (${more})`), opened ? button(floor === FLOORS ? 'Ra khỏi hang' : `Xuống tầng ${floor + 1}`, descend, 'primary') : walk('big', 'Tới rương lớn', true)].filter(Boolean));
      foot.classList.toggle('duo', more > 0);
    }
    const wayTo = (spot) => (pathIn(plan.open, me, spot) ?? []).slice(1);
    /** Đường tới rương phụ gần nhất chưa mở. */
    const sideWay = () => plan.sides.filter((_, i) => !now().run.boxes.includes(i)).map(({ at }) => wayTo(at)).reduce((best, way) => (way.length < best.length ? way : best));
    const isBox = (x, y) => [plan.chest, ...plan.sides].find((box) => box.x === x && box.y === y);

    function fit() {
      if (!canvas.isConnected) return;
      const dpr = Math.min(devicePixelRatio || 1, 3);
      const box = canvas.parentElement.getBoundingClientRect();
      const tile = Math.min(96, Math.max(30, Math.min(box.width, box.height) / ACROSS));
      scale = Math.max(1, Math.round((tile * dpr) / TILE));
      [canvas.width, canvas.height] = [box.width, box.height].map((n) => Math.round(n * dpr));
      paint(performance.now());
    }
    const camNow = () => camOf(spotNow(), canvas.width / scale / TILE, canvas.height / scale / TILE, plan);
    const spotNow = () => (me.from ? { x: me.from.x + (me.x - me.from.x) * me.t, y: me.from.y + (me.y - me.from.y) * me.t } : { x: me.x, y: me.y });
    function paint(at) {
      const passed = Math.min(0.1, (at - drawnAt) / 1000);
      drawnAt = at;
      for (const [key, value] of lit) if (value < 1) lit.set(key, Math.min(1, value + passed * 4));
      const time = at / 1000;
      const spot = spotNow();
      const { down, opened, beaten: free, boxes } = now().run ?? { down: 0, opened: true, beaten: [], boxes: [] };
      const pet = look.mate && tail.move(spot.x, spot.y);
      const pose = me.from ? walkPose(me.steps - 1 + me.t, me.dir) : still ? STAND : idlePose(time, { look: me.dir === 'down' });
      drawCave(ctx, { cave, scale, cam: camNow(), look, time, still, target, opened, beaten: plan.foes.slice(0, down), free, boxes, hero: { ...spot, dir: me.dir, pose }, seen: (x, y) => lit.get(`${x},${y}`) ?? 0,
        mate: pet && { ...pet, ...(still ? {} : matePose(time, pet.far, pet.moving, look.lively)) } });
    }
    function step([dx, dy]) {
      me.dir = wayOf([dx, dy]);
      if (!plan.open.has(`${me.x + dx},${me.y + dy}`) || isBox(me.x + dx, me.y + dy)) return false;
      me.from = { x: me.x, y: me.y };
      [me.x, me.y] = [me.x + dx, me.y + dy];
      me.steps++;
      me.t = Math.max(0, me.t);
      shineOn(me);
      return true;
    }
    function follow() {
      if (held) return step(held);
      const next = path.shift();
      return next ? step([next.x - me.x, next.y - me.y]) : false;
    }
    /** Vừa đặt chân tới một ô. Trả về true khi có chuyện xảy ra. */
    function arrive() {
      if (target && me.x === target.x && me.y === target.y) target = null;
      const { down, opened, beaten, boxes } = now().run;
      const foe = plan.foes[down];
      const nook = plan.sides.findIndex(({ at }, i) => !boxes.includes(i) && at.x === me.x && at.y === me.y);
      if (nook >= 0) {
        const side = plan.sides[nook];
        me.dir = wayOf([side.x - me.x, side.y - me.y]);
        if (side.guard && !beaten.includes(nook)) meet({ kind: side.guard, side: true }, nook);
        else unlock(() => winSideChest(nook));
        return true;
      }
      if (foe && foe.x === me.x && foe.y === me.y) { meet(foe, down); return true; }
      if (!opened && !foe && me.x === front.x && me.y === front.y) { me.dir = wayOf([plan.chest.x - me.x, plan.chest.y - me.y]); unlock(winCaveChest); return true; }
      return false;
    }
    function halt() { [path, held, target, auto, busy] = [[], null, null, '', true]; }
    async function meet(foe, index) {
      halt();
      paint(performance.now());
      await cutIn({ tag: foe.boss ? 'FINAL BOSS' : foe.kind === 'mimic' ? "It's a trap!" : foe.side ? 'A guard blocks the chest!' : 'A monster appears!', title: CAVE_FOES[foe.kind].name, text: `Đúng cả ${asksOf(foe)} câu để hạ nó.`, art: bossArt(foe.kind), tone: foe.boss ? 'rage' : '', ms: foe.boss ? 2400 : 1900 });
      if (canvas.isConnected) duel(foe, index);
    }
    /** Mở rương trước mặt. `win`: ghi rương đó vào ví. */
    async function unlock(win) {
      halt();
      try {
        const had = new Set(store.wallet.chests.map((box) => box.id));
        await win();
        tell();
        paint(performance.now());
        const boxes = store.wallet.chests.filter((box) => !had.has(box.id));
        await openChests(boxes, { ready: true });
        root.querySelector('.session-head > span:last-child')?.replaceChildren(amount('gold', store.wallet.gold));
      } catch { toast('Chưa mở được rương. Hãy bước ra rồi vào lại.'); tell(); }
      busy = false;
    }
    async function descend() {
      if (busy) return;
      busy = true;
      const { run } = now();
      try { await nextFloor(); } catch { busy = false; toast('Chưa lưu được. Hãy thử lại.'); return; }
      if (run.floor === FLOORS) return finish(run);
      play('enter');
      root.classList.add('leaving');
      setTimeout(() => { if (canvas.isConnected) explore(); }, still ? 0 : 320);
    }

    function frame(at) {
      if (!canvas.isConnected) return stop();
      requestAnimationFrame(frame);
      const passed = Math.min(0.05, (at - before) / 1000);
      before = at;
      if (document.hidden) return;
      let moved = Boolean(me.from);
      if (me.from) {
        me.t += passed / PACE;
        if (me.t >= 1) {
          me.t -= 1;
          me.from = null;
          if (busy || arrive() || !follow()) me.t = 0;
        }
      } else if (!busy && (held || path.length)) { me.t = 0; moved = follow(); }
      if (moved || at - drawnAt >= IDLE || [...lit.values()].some((value) => value < 1)) paint(at);
    }
    /** Chạm vào đâu thì đi tới ô sáng gần chỗ đó nhất. */
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (busy) return;
      const view = canvas.getBoundingClientRect();
      const [cam, size] = [camNow(), (scale * TILE * view.width) / canvas.width];
      const [tx, ty] = [cam.x + (e.clientX - view.left) / size - 0.5, cam.y + (e.clientY - view.top) / size - 0.5];
      const spots = [...plan.open].filter((key) => lit.has(key)).map((key) => { const [x, y] = key.split(',').map(Number); return { x, y, far: Math.hypot(x - tx, y - ty) }; });
      const goal = spots.reduce((best, spot) => (spot.far < best.far ? spot : best));
      if (goal.far > 2.5) return;
      const box = isBox(goal.x, goal.y);
      if (box) ({ x: goal.x, y: goal.y } = box.at ?? front);
      held = null;
      if (auto) { auto = ''; tell(); }
      path = wayTo(goal);
      target = path.length ? goal : null;
      if (!path.length && !me.from) arrive(); // đứng sẵn trước rương mà lần trước mở chưa được
    });
    const keydown = (e) => {
      const way = KEYS[e.code];
      if (!way || busy || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (e.repeat) return;
      [path, target, held] = [[], null, way];
      if (auto) { auto = ''; tell(); }
    };
    const keyup = (e) => { if (KEYS[e.code] === held) held = null; };
    const size = new ResizeObserver(fit);
    function stop() { size.disconnect(); removeEventListener('keydown', keydown); removeEventListener('keyup', keyup); }
    addEventListener('keydown', keydown);
    addEventListener('keyup', keyup);
    size.observe(canvas.parentElement);
    tell();
    scrollTo(0, 0);
    requestAnimationFrame((at) => { before = at; fit(); frame(at); if (!me.from) arrive(); });
    canvas.focus({ preventScroll: true });
  }

  /* ---------- Trận đấu ---------- */

  function deal(foe) {
    const near = shuffle(supply.words).slice(0, NEAR);
    const made = new Map();
    const makes = (word) => {
      const heard = canSpeak() ? 'pick' : 'recall';
      for (const kind of foe.boss ? [...shuffle(['cloze', heard]), 'sense'] : shuffle(['sense', 'cloze', heard])) {
        const step = askWord(kind, word, near);
        if (step) { made.set(word, { ...step, kind }); return true; }
      }
      return false;
    };
    const list = chooseAsks({ ...supply, used, makes, hard: foe.boss && supply.hard }, asksOf(foe));
    for (const one of list) used.add(one.id);
    return list.map(({ word, q }) => (q ? { q } : made.get(word)));
  }

  function duel(foe, index) {
    const size = asksOf(foe);
    const { name, strike } = CAVE_FOES[foe.kind];
    const { ult } = avatarOf(store.wallet);
    const { floor } = now().run;
    let asks = deal(foe);
    let results = [];
    let won = null; // số vàng quái bỏ lại
    const hunt = makeHunt((_, at) => sessionHead('*', `${name}, tầng ${floor}`, answerStrip(results, asks.length, at), `${at + 1}/${asks.length}`, EXIT),
      { art: bossArt(foe.kind), name, strike, life: size, boss: foe.boss, charge: () => charge, held: true });
    hunt.power?.set(charge, true);
    const body = h('div', { class: 'fight-body' });
    root.className = 'session fight dungeon';
    root.dataset.floor = floor;
    root.replaceChildren(hunt.el, body);

    const pay = async () => { won ??= await beatFoe(index, foe.side); };
    function show(at, picked) {
      const step = asks[at];
      const { q, word } = step;
      const answered = picked !== undefined;
      const right = results[at];
      const beaten = answered && right && at === asks.length - 1;
      studying(q ? q.type : 'words');
      if (q && answered && listening(q)) freeListening();
      if (!q && !answered) { stopListening(); newVoice(); }
      let busy = false;

      async function pick(i) {
        if (busy) return;
        busy = true;
        const xp = xpNow();
        const ok = i === (q ? q.answer_index : step.answer);
        try {
          await (q ? answerQuestion(q, ok, { listened: Boolean(listening(q)) }) : answerWord(word, ok, { listened: step.kind === 'pick' }));
        } catch {
          toast('Chưa lưu được kết quả. Hãy chọn lại.');
          busy = false;
          return;
        }
        results.push(ok);
        step.gain = xpNow() - xp;
        const last = ok && at === asks.length - 1;
        [streak, charge] = ok ? [streak + 1, Math.min(ULT.every, charge + 1)] : [0, 0];
        step.ult = Boolean(last && ult && charge >= ULT.every); // dồn đủ thì để dành cho đòn kết liễu
        if (step.ult) charge = 0;
        if (last) await pay().catch(() => {}); // chưa lưu được thì nút bên dưới thử lại
        show(at, i);
        markSound(results);
      }

      const hear = q && listening(q);
      const hidden = hear?.prompt && !answered;
      const extra = [step.gain > 0 && h('span', { class: 'gain' }, amount('xp', step.gain, '+')),
        h('p', { class: 'hunt' }, beaten ? (won === null ? `Đã hạ ${name}.` : [`Đã hạ ${name}, nhặt được `, amount('gold', won, '+')]) : right ? `Trúng đòn. Còn ${asks.length - at - 1} câu nữa.` : `${name} hồi đủ máu và có ${size} câu khác cho bạn.`)];
      const more = answered && button(beaten ? 'Đi tiếp' : right ? 'Câu tiếp theo' : `Đấu lại với ${size} câu mới`, async () => {
        if (beaten) {
          more.disabled = true;
          try { await pay(); } catch { more.disabled = false; return toast('Chưa lưu được. Hãy bấm lại.'); }
          stopListening();
          return explore();
        }
        if (right) return show(at + 1);
        [asks, results] = [deal(foe), []];
        return show(0);
      }, 'primary');
      body.replaceChildren(h('div', { class: 'wrap fill quiz' },
        q ? bookFace(q, answered, supply.words) : wordFace(step, answered),
        q ? choiceList(hidden ? q.choices.map(() => '') : q.choices, q.answer_index, picked, pick, 'en', sourceOf(q))
          : choiceList(step.choices, step.answer, picked, pick, step.kind === 'sense' ? 'vi' : 'en'),
        answered && (q ? answerNote(q, right, extra) : wordNote(step, picked, supply.words, extra)),
        answered && hear && scriptBox(q),
        more && h('div', { class: 'session-foot' }, more)));
      const life = size - at;
      hunt.scene({ q: q ?? { id: word.id }, index: at, answered, right, before: life, now: beaten ? 0 : life - 1, run: streak, force: step.ult ? 2 : 1 }, results);
      if (answered) body.querySelector('.note').focus();
      else {
        body.querySelector('.question').focus({ preventScroll: true });
        scrollTo(0, 0);
        if (step.kind === 'pick') speak(word.word);
      }
    }
    show(0);
  }

  /* ---------- Xong chuyến ---------- */

  function finish(run) {
    const { kind } = makeFloor(run.seed, run.floor).foes.at(-1);
    trip = null;
    studying(null);
    const got = earnedSince(start);
    const left = store.wallet.chests.filter((box) => box.id.startsWith(`dungeon:${run.seed}-`)); // rương đã bấm Để sau
    root.className = 'session dungeon';
    root.replaceChildren(endScene({ won: true, art: bossArt(kind), exit: EXIT }, h('p', null, `Bạn đã đi hết ${FLOORS} tầng. Riêng vàng quái bỏ lại là ${run.gold}.`), earnings({ ...got, chests: [] })),
      page(left.length > 0 && wonChests(left), h('div', { class: 'stack' }, button('Đi chuyến mới', () => gate(), 'primary'), linkButton('Về thị trấn', EXIT))));
    scrollTo(0, 0);
  }

  gate();
  return [root];
}

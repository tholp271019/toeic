// Sân đấu boss: boss và nhân vật của người học đứng đối diện, biết cử động, ra đòn, trúng đòn. Có cả màn giới thiệu, màn boss nổi giận, VICTORY và GAME OVER.
// Luật đấu ở js/fight.js, hình boss ở js/bosses.js, hiệu ứng bay trên màn hình ở js/boss-fx.js. Chuyển động nằm trong css/style.css, theo `data-act` và `data-tone`.
import { avatarBody, matePicture } from './avatar-draw.js';
import { calm, clearFx, fx } from './boss-fx.js';
import { ULT } from './config.js';
import { MOODS } from './bosses.js';
import { shine } from './chest-scene.js';
import { GEAR, avatarOf } from './gear.js';
import { pixelated } from './pixels.js';
import { bits } from './scene.js';
import { musicOn, play, setMusic, silence } from './sfx.js';
import * as store from './store.js';
import { isUlt } from './fight.js';
import { finale } from './finale.js';
import { landOf, useSkill } from './skill-fx.js';
import { h, icon } from './ui.js';
import { sessionHead } from './view-session.js';

const [SUN, BLOOD] = [[255, 214, 110], [214, 40, 52]];
const nap = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
/** Tâm của một phần tử trên màn hình. `dx`, `dy`: lệch đi mấy phần bề ngang, bề cao. */
export const middle = (el, dx = 0, dy = 0) => { const box = el.getBoundingClientRect(); return [box.x + box.width * (0.5 + dx), box.y + box.height * (0.5 + dy)]; };

/** Đổi dáng của một nhân vật. `faces`: dáng nào thì mặt nào. Dáng có hạn giờ thì xong lại về dáng nghỉ. */
function mover(el, faces, first) {
  let timer;
  let base = first;
  const set = (name) => { el.dataset.act = name; el.dataset.face = faces[name] ?? faces.idle; };
  set(first);
  return {
    rest(name) { if (base === name) return; base = name; if (!timer) set(name); },
    act(name, ms) {
      clearTimeout(timer);
      el.dataset.act = '';
      void el.offsetWidth; // bắt trình duyệt chạy lại chuyển động
      set(name);
      timer = ms ? setTimeout(() => { timer = undefined; set(base); }, ms) : -1;
    },
  };
}

const BOSS_FACES = { idle: 'calm', enter: 'roar', cast: 'roar', roar: 'roar', gloat: 'roar', hit: 'hurt', fall: 'hurt', beaten: 'hurt', sleep: 'blink' };
/** Boss cử động được: { el, body, act, rest, tone }. `art`: xem bossArt trong js/bosses.js. `tone('rage')`: nổi giận, người đỏ lên và bốc lửa. */
export function fighter(art, { act = 'idle', tone = '' } = {}) {
  const looks = [['plain', false], ['angry', true]];
  const paw = (side) => h('span', { class: `paw ${side}` }, looks.map(([look, rage]) => h('i', { class: look }, pixelated(`${art.key}:hand:${look}`, art.hand(rage), { width: 12 }))));
  const body = h('span', { class: 'torso' }, looks.map(([look, rage]) => h('span', { class: `faces ${look}` }, MOODS.map((mood) => h('i', { class: mood }, pixelated(`${art.key}:${mood}:${look}`, art.face(mood, rage)))))), art.sign && h('b', { class: 'boss-sign', lang: 'en' }, art.sign));
  const el = h('span', { class: 'fighter', 'data-tone': tone, 'aria-hidden': 'true', style: `--glow: ${art.glow}` },
    h('i', { class: 'halo' }), h('i', { class: 'shade' }), h('span', { class: 'flames' }, Array.from({ length: 9 }, (_, i) => h('i', { style: `--i: ${i}` }))),
    h('span', { class: 'rig' }, paw('left'), body, paw('right')), h('b', { class: 'zzz' }, ['Z', 'z', 'z'].map((z) => h('i', null, z))));
  return { el, body, tone: (name) => { el.dataset.tone = name; }, ...mover(el, BOSS_FACES, act) };
}

const HERO_FACES = { idle: 'calm', attack: 'happy', cheer: 'happy', guard: 'calm', hurt: 'worried', lost: 'sleepy' };
/** Nhân vật của người học, kèm bạn đồng hành nếu có. */
export function heroFigure(act = 'idle') {
  const avatar = avatarOf(store.wallet);
  const el = h('span', { class: 'hero', 'aria-hidden': 'true' }, h('i', { class: 'shade' }),
    h('span', { class: 'rig' }, ['calm', 'happy', 'worried', 'sleepy'].map((mood) => h('i', { class: mood }, avatarBody(avatar, mood)))),
    avatar.mate && h('span', { class: 'mate' }, matePicture(avatar.mate)));
  return { el, ...mover(el, HERO_FACES, act) };
}

/** Tên của một món, để hô khi tung chiêu cuối. */
export const nameOf = (id) => GEAR.find((thing) => thing.id === id)?.title;
/** Chữ của chiêu cuối, nằm trên cả lớp hiệu ứng. `kind`: 'name' hoặc 'number', (x, y): chỗ đặt trên màn hình. */
export function overFx(kind, text, [x, y], ms) {
  const word = h('b', { class: `over-fx ${kind}`, 'aria-hidden': 'true', style: `left: ${x}px; top: ${y}px` }, text);
  document.body.append(word);
  setTimeout(() => word.remove(), ms);
}
/** Thanh nạp chiêu cuối: mỗi câu đúng liên tiếp sáng thêm một nấc. Trả về { el, set(run) }. */
export function ultBar() {
  const marks = Array.from({ length: ULT.every }, () => h('i'));
  const text = h('small');
  const el = h('div', { class: 'ult-bar', role: 'img' }, h('span', null, marks), text);
  /** `held`: đủ câu rồi thì giữ lại, chờ đòn kết liễu. */
  const set = (run, held = false) => {
    if (held && run >= ULT.every) {
      for (const mark of marks) mark.classList.add('on');
      el.classList.add('ready');
      text.textContent = 'Đòn kết liễu: chiêu cuối';
      el.setAttribute('aria-label', 'Chiêu cuối đã sẵn sàng, sẽ tung ở đòn kết liễu');
      return;
    }
    const full = run > 0 && isUlt(run); // vừa tung xong
    const have = run % ULT.every;
    marks.forEach((mark, i) => mark.classList.toggle('on', i < have));
    const ready = !held && have === ULT.every - 1;
    el.classList.toggle('ready', ready);
    text.textContent = ready ? 'Câu sau: chiêu cuối' : 'Chiêu cuối';
    el.setAttribute('aria-label', ready ? 'Đúng thêm một câu là tung chiêu cuối' : `Chiêu cuối: ${full ? 0 : have} trên ${ULT.every} câu đúng liên tiếp`);
  };
  set(0);
  return { el, set };
}

/* ---------- Trong trận ---------- */

const TIMES = { hit: 520, cast: 900, fall: 1700, enter: 700 };
const HIT_AT = 150; // nhân vật lao tới, chừng này mili giây sau thì nhát chém chạm boss

/**
 * Đầu trang của trận đấu, giữ nguyên suốt trận để boss cử động liền mạch.
 * `music`: trận này có nhạc nền, nên có nút tắt bật ngay trên sân. `name`, `art`, `strike` (đòn trả khi người học sai), `rules` (xem rulesOf), `status(fight, broke)`: hàng tim, `title`, `exit`: như sessionHead.
 */
export function makeArena({ name, art, strike, rules, status, music, title, exit }) {
  const foe = fighter(art, { act: 'idle' });
  const hero = heroFigure();
  const { skill, ult } = avatarOf(store.wallet);
  const power = ult && ultBar();
  const [lag, bar, count, hearts] = [h('i', { class: 'lag' }), h('i', { class: 'now' }), h('b', { class: 'latin' }), h('span', { class: 'arena-hearts' })];
  const track = h('span', { class: 'foe-bar', role: 'img' }, lag, bar);
  const clock = h('div', { class: 'arena-clock' });
  const note = music && h('button', { type: 'button', class: 'arena-music', 'aria-label': 'Nhạc nền', 'aria-pressed': String(musicOn()), onclick: () => { setMusic(!musicOn()); note.setAttribute('aria-pressed', String(musicOn())); } }, icon('music'));
  const field = h('div', { class: 'arena-field' }, hero.el, foe.el, note, power?.el);
  const el = h('header', { class: 'arena', style: `--glow: ${art.glow}` }, h('div', { class: 'wrap' },
    sessionHead('*', title, h('span', { class: 'foe-line' }, h('span', null, h('b', null, name), count), track), hearts, exit), field, clock));

  function life(fight) {
    const width = `${(fight.life / rules.life) * 100}%`;
    lag.style.width = bar.style.width = width;
    count.textContent = `${fight.life}/${rules.life}`;
    track.setAttribute('aria-label', `${name} còn ${fight.life} máu trên ${rules.life}`);
  }
  const mood = (fight) => foe.tone(fight.rage && fight.life ? 'rage' : '');
  /** Chữ bật lên trên sân: số sát thương, tên chiêu. */
  function shout(kind, text, over, ms) {
    const word = h('b', { class: `shout ${kind}`, 'aria-hidden': 'true' }, text);
    over.append(word);
    setTimeout(() => word.remove(), ms);
  }
  let turn = 0; // đổi mỗi lần sân có tin mới: đòn bay tới muộn thì không ghi đè máu và tim của câu sau
  const later = (ms, run) => setTimeout(() => { if (el.isConnected) run(); }, ms);
  let film = Promise.resolve(); // cảnh quay chiêu cuối đang chạy, xem js/finale.js
  const quake = (hard) => { field.classList.remove('quake', 'hard'); void field.offsetWidth; field.classList.add('quake', ...(hard ? ['hard'] : [])); };

  return {
    el, foe, hero,
    /** Sân thấp lại khi câu có đoạn văn hoặc hình, để nhường chỗ đọc. */
    low(on) { el.classList.toggle('low', Boolean(on)); },
    /** Hiện đúng tình hình hiện tại, không diễn gì. `asleep`: boss đang ngủ vì kẹo. */
    show(fight, asleep = false) { turn++; clearFx(); power?.set(fight.run); life(fight); mood(fight); hearts.replaceChildren(status(fight)); foe.rest(asleep ? 'sleep' : 'idle'); if (fight.hearts === 1) play('heart'); },
    /** Đặt đồng hồ đếm ngược vào sân, hoặc bỏ đi. */
    clock(node) { clock.replaceChildren(...(node ? [node] : [])); },
    /** Boss rơi xuống sân. */
    enter() { foe.act('enter', TIMES.enter); later(calm() ? 0 : 380, () => { fx('dust', { to: middle(foe.el, 0, 0.42) }); play('enter'); quake(true); }); },
    /** Boss niệm chiêu `text` của nó. */
    cast(text) { foe.act('cast', TIMES.cast); shout('call', text, field, 1500); play('spell'); fx('spell', { from: middle(foe.el) }); },
    /** Người học trả lời đúng: tung kỹ năng đang mang, hoặc chém một nhát. Đủ chuỗi thì tung chiêu cuối trong cảnh quay riêng, xem `filmed`. Trả về số mili giây tới lúc xong. */
    hit(fight) {
      const mine = ++turn;
      const move = fight.ult ? ult : skill;
      if (fight.ult && !calm()) {
        const land = () => { power?.set(fight.run); if (mine === turn) { life(fight); hearts.replaceChildren(status(fight)); } };
        film = finale({ arena: el, field, hero: hero.el, foe: foe.el, twins: [heroFigure(), fighter(art, { tone: foe.el.dataset.tone })], move, name: nameOf(move), text: `-${fight.hit}`, power: fight.run, won: fight.won, land })
          .then(() => { if (fight.won) foe.act('fall'); });
        return 0;
      }
      hero.act('attack', 420);
      if (fight.ult) overFx('name', nameOf(ult), middle(field, 0, -0.12), 2000);
      later(calm() ? 0 : HIT_AT, () => {
        const land = useSkill(move, { from: middle(hero.el, 0.3), to: middle(foe.body, 0, 0.05), power: fight.run, bottom: move && el.getBoundingClientRect().bottom });
        later(land, () => {
          foe.act(fight.won ? 'fall' : 'hit', fight.won ? 0 : TIMES.hit);
          power?.set(fight.run);
          if (fight.ult) overFx('number', `-${fight.hit}`, middle(foe.el, 0, -0.2), 1300); else shout(`damage ${fight.run > 3 ? 'big' : ''}`, `-${fight.hit}`, foe.el, 1100);
          if (mine === turn) { life(fight); hearts.replaceChildren(status(fight)); }
          if (fight.run > 3 || fight.won) quake(fight.won || fight.ult);
        });
      });
      return HIT_AT + landOf(move) + TIMES.hit;
    },
    /** Chờ cảnh quay chiêu cuối xong, không có cảnh nào thì xong ngay. */
    filmed: () => film,
    /** Người học trả lời sai: boss đánh trả, khiên có thể đỡ. */
    strike(fight) {
      const mine = ++turn;
      foe.act('cast', TIMES.cast);
      shout('call', strike.title, field, 1300);
      later(calm() ? 0 : 260, () => {
        play(strike.kind);
        const land = fx(strike.kind, { from: middle(foe.body, -0.12, 0.08), to: middle(hero.el, 0, -0.05), colors: [art.glow], text: art.sign, power: fight.rage ? 2 : 1 });
        later(land, () => {
          power?.set(fight.run);
          play(fight.blocked ? 'guard' : 'hurt');
          if (fight.blocked) { fx('guard', { to: middle(hero.el) }); hero.act('guard', 500); } else { hero.act(fight.lost ? 'lost' : 'hurt', fight.lost ? 0 : 700); quake(fight.rage); }
          if (mine === turn) hearts.replaceChildren(status(fight, !fight.blocked));
          if (fight.lost) foe.act('gloat');
        });
      });
      return 1100;
    },
    rage: mood,
    /** Boss gục: nổ liên tiếp rồi ngã, bắt đầu sau `wait` mili giây, lúc đòn cuối vừa trúng. */
    fall(wait = 0) {
      later(wait, () => { hero.rest('cheer'); play('fall'); });
      for (const [ms, dx, dy] of [[260, -0.25, -0.2], [520, 0.25, 0.1], [780, -0.1, 0.2], [1040, 0.1, -0.1]]) later(wait + ms, () => { fx('burst', { to: middle(foe.el, dx, dy), colors: [art.glow], power: ms }); play('burst'); quake(ms > 900); });
    },
  };
}

/* ---------- Dải cắt ngang màn hình ---------- */

/**
 * Dải lớn chạy ngang màn hình: giới thiệu boss, hoặc boss nổi giận. Chạm hoặc bấm phím bất kỳ để bỏ qua, không thì tự đóng sau `ms`.
 * `tag`: dòng tiếng Anh, `title`, `text`: tên và lời.
 */
export function cutIn({ tag, title, text, art, tone = '', ms = 1700 }) {
  const lines = h('span', { class: 'cutin-lines', 'aria-hidden': 'true' }, Array.from({ length: 12 }, (_, i) => h('i', { style: `--i: ${i}; top: ${(i * 37 + 5) % 100}%` })));
  const el = h('div', { class: `cutin ${tone}`, role: 'status' }, h('div', { class: 'cutin-band' }, lines, fighter(art, { act: 'roar', tone }).el,
    h('div', { class: 'cutin-text' }, h('small', { lang: 'en' }, tag), h('b', null, title), text && h('p', null, text))), h('p', { class: 'cutin-skip' }, 'Chạm để bỏ qua'));
  return new Promise((resolve) => {
    const close = () => {
      clearTimeout(timer);
      removeEventListener('hashchange', close);
      document.removeEventListener('keydown', key, true);
      el.remove();
      silence();
      resolve();
    };
    const key = (event) => { event.preventDefault(); event.stopPropagation(); close(); };
    const timer = setTimeout(close, ms);
    addEventListener('hashchange', close);
    document.addEventListener('keydown', key, true);
    el.addEventListener('click', close);
    document.body.append(el);
    play(tone === 'rage' ? 'rage' : 'versus');
  });
}

/* ---------- Hết trận ---------- */

/** Chữ lớn, từng chữ cái bật ra một. */
const banner = (text) => h('p', { class: 'banner', lang: 'en', role: 'img', 'aria-label': text }, text.split(' ').map((word, i, all) => h('span', null, [...word].map((c, j) => h('b', { style: `--i: ${j + (i ? all[0].length : 0)}` }, c)))));

/** Đầu trang kết quả: VICTORY hoặc GAME OVER, và hai bên sau trận. `rest`: phần nằm dưới chữ lớn. */
export function endScene({ won, art, exit }, ...rest) {
  const foe = fighter(art, { act: won ? 'beaten' : 'gloat', tone: won ? '' : 'rage' });
  const hero = heroFigure(won ? 'cheer' : 'lost');
  const glow = h('canvas', { class: 'glow', 'aria-hidden': 'true' });
  shine(glow, !calm())(won ? SUN : BLOOD);
  const el = h('header', { class: `band ending ${won ? 'victory' : 'defeat'}` }, won ? bits() : h('span', { class: 'embers', 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, i) => h('i', { style: `--i: ${i}; left: ${(i * 43 + 5) % 97}%` }))),
    h('div', { class: 'wrap' }, sessionHead('*', won ? 'Kết quả: thắng' : 'Kết quả: thua', null, '', exit), h('div', { class: 'podium' }, glow, foe.el, hero.el), banner(won ? 'VICTORY' : 'GAME OVER'), rest));
  clearFx();
  silence();
  play(won ? 'victory' : 'over');
  if (won) (async () => { // vài chùm pháo hoa ở hai bên chữ
    for (const [dx, dy] of [[-0.32, -0.1], [0.34, -0.25], [-0.05, -0.42], [0.3, 0.1]]) {
      await nap(330);
      if (!el.isConnected || document.querySelector('dialog[open]')) return;
      fx('burst', { to: middle(el.querySelector('.podium'), dx, dy), colors: ['#8fe0f7', '#ff6b7d', '#6fdc8c'], power: 1 + dx });
    }
  })();
  return el;
}

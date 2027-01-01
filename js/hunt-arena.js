// Sân săn quái của sổ lỗi sai: mỗi câu từng làm sai là một con quái có HITS nấc máu. Đúng thì nhân vật chém, sai thì quái đánh trả và hồi đủ máu.
// Nhân vật, quái và hiệu ứng dùng chung với trận boss (js/boss-arena.js, js/boss-fx.js). Ở đây chỉ diễn, không tính điểm và không có thua.
import { fighter, heroFigure, middle, nameOf, overFx, ultBar } from './boss-arena.js';
import { calm, clearFx, fx } from './boss-fx.js';
import { BUG_STRIKES, bugArt } from './bosses.js';
import { HITS, ULT } from './config.js';
import { isUlt } from './fight.js';
import { finale } from './finale.js';
import { avatarOf } from './gear.js';
import { play } from './sfx.js';
import { useSkill } from './skill-fx.js';
import * as store from './store.js';
import { h } from './ui.js';

const HIT_AT = 150; // nhân vật lao tới, chừng này mili giây sau thì nhát chém chạm quái
/** Mỗi câu luôn gặp đúng một con quái, lần sau làm lại vẫn là con đó. */
const kindOf = (id) => [...String(id)].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7) % BUG_STRIKES.length;

/**
 * `head(results, index)`: hàng trên cùng của sân, có nút thoát và số câu.
 * `one`: cả lượt chỉ đấu một con, dùng cho TOEIC Dungeon: { art, name, strike, life }, `life` là số nấc máu, `boss`: còn nửa máu thì nổi giận, `charge()` là số câu đúng đã dồn cho chiêu cuối, `held`: dồn đủ thì chờ tới đòn kết liễu mới tung. Không có thì mỗi câu một con quái của sổ lỗi sai.
 */
export function makeHunt(head, one) {
  const full = one?.life ?? HITS;
  const artOf = () => one?.art ?? bugArt(kind);
  const hero = heroFigure();
  const { skill, ult } = avatarOf(store.wallet); // kỹ năng đang mang, trống thì chém; `ult`: chiêu cuối
  const power = ult && ultBar();
  const bar = h('span', { class: 'bug-bar', role: 'img' }, Array.from({ length: full }, () => h('i')));
  const place = h('div', { class: 'bug-place' });
  const field = h('div', { class: 'arena-field' }, hero.el, place, h('div', { class: 'bug-life' }, h('b', null, one?.name ?? 'Quái lỗi sai'), bar), power?.el);
  const top = h('div');
  const el = h('header', { class: 'arena hunt-arena', 'data-skin': 'game' }, h('div', { class: 'wrap' }, top, field));
  let foe;
  let kind = 0;
  let turn = 0; // đổi mỗi khi sang câu khác, để đòn tới muộn không rơi vào con quái mới
  addEventListener('hashchange', clearFx, { once: true });

  const later = (ms, run) => { const mine = turn; setTimeout(() => { if (mine === turn && el.isConnected) run(); }, ms); };
  function life(left) {
    [...bar.children].forEach((one, i) => one.classList.toggle('on', i < left));
    if (one?.boss) foe?.tone(left && left <= full / 2 ? 'rage' : ''); // boss nổi giận khi còn nửa máu
    bar.setAttribute('aria-label', `Quái còn ${left} trên ${full} máu`);
  }
  function shout(style, text, over, ms) {
    const word = h('b', { class: `shout ${style}`, 'aria-hidden': 'true' }, text);
    over.append(word);
    setTimeout(() => word.remove(), ms);
  }
  const quake = () => { field.classList.remove('quake'); void field.offsetWidth; field.classList.add('quake'); };

  /** Quái của câu `q` nhảy ra, còn `left` máu. */
  function meet(q, left) {
    turn++;
    clearFx();
    el.classList.toggle('low', Boolean(q.image || q.passage));
    if (one?.charge) power?.set(one.charge(), one.held); // bấm nhanh thì nhát chém trước chưa kịp cập nhật thanh này
    if (one && foe && left < full) { // vẫn con quái của câu trước
      hero.rest('idle');
      return life(left);
    }
    kind = kindOf(q.id);
    const art = artOf();
    foe = fighter(art);
    el.style.setProperty('--glow', art.glow);
    place.replaceChildren(foe.el);
    hero.rest('idle');
    life(left);
    foe.act('enter', 700);
    later(calm() ? 0 : 380, () => fx('dust', { to: middle(foe.el, 0, 0.42) }));
  }
  /** Quái vừa bị hạ: ngã, nổ, nhân vật ăn mừng. */
  function fallen() {
    hero.rest('cheer');
    quake();
    play('fall');
    later(320, () => fx('burst', { to: middle(foe.el), colors: [artOf().glow], power: 2 }));
  }
  /** Trả lời đúng. `now` bằng `before` là câu đã dùng gợi ý: quái đỡ được, không mất máu. `force` hơn 1 là tung chiêu cuối. */
  function hit(before, now, run, force) {
    const final = force > 1 && now < before;
    const move = final ? ult : skill;
    const mine = turn;
    if (final && !calm()) {
      const film = finale({ arena: el, field, hero: hero.el, foe: foe.el, twins: [heroFigure(), fighter(artOf())], move, name: nameOf(move), text: now ? `-${before - now}` : 'Diệt!', power: run, won: !now, land: () => { life(now); power?.set(one?.charge?.() ?? run, one?.held); } });
      film.then(() => { if (!now && mine === turn && el.isConnected) { foe.act('fall'); fallen(); } });
      return;
    }
    hero.act('attack', 420);
    if (final) overFx('name', nameOf(ult), middle(field, 0, -0.12), 2000);
    later(calm() ? 0 : HIT_AT, () => {
      if (now === before) {
        play('guard');
        fx('guard', { to: middle(foe.body) });
        return shout('call', 'Đỡ được', field, 1300);
      }
      const land = useSkill(move, { from: middle(hero.el, 0.3), to: middle(foe.body, 0, 0.05), power: run, bottom: move && el.getBoundingClientRect().bottom });
      return later(land, () => {
        life(now);
        power?.set(one?.charge?.() ?? run, one?.held);
        if (final) quake();
        foe.act(now ? 'hit' : 'fall', now ? 520 : 0);
        if (final) overFx('number', now ? `-${before - now}` : 'Diệt!', middle(foe.el, 0, -0.2), 1300);
        if (now) return !final && shout('damage', '-1', foe.el, 1100);
        if (!final) shout('damage big', 'Diệt!', foe.el, 1100);
        return fallen();
      });
    });
  }
  /** Trả lời sai: quái đánh trả rồi hồi đủ máu. */
  function strike(before) {
    const { kind: blow, title } = one?.strike ?? BUG_STRIKES[kind];
    foe.act('cast', 900);
    shout('call', title, field, 1300);
    later(calm() ? 0 : 260, () => {
      play(blow);
      const land = fx(blow, { from: middle(foe.body, -0.12, 0.08), to: middle(hero.el, 0, -0.05), colors: [artOf().glow] });
      later(land, () => {
        play('hurt');
        power?.set(0);
        hero.act('hurt', 700);
        quake();
        life(full);
        if (before < full) shout('damage heal', 'Hồi máu', foe.el, 1100);
      });
    });
  }

  return {
    el,
    /** Thanh chiêu cuối, khi có mang chiêu cuối. `set(run, held)`: xem ultBar. */
    power,
    /** Câu đúng thứ `run` liên tiếp tính bằng mấy lần trúng. */
    strength: (run) => (ult && isUlt(run) ? ULT.force : 1),
    /** Gọi sau mỗi lần vẽ một câu, xem `scene` của askAll. */
    scene({ q, index, answered, right, before, now, run, force }, results) {
      top.replaceChildren(head(results, index));
      if (!answered) return meet(q, before);
      if (right) return hit(before, now, run, force);
      return strike(before);
    },
  };
}

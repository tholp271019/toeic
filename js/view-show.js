// Trang Trưng bày: xem năm bộ huyền thoại, bộ của mốc 990 điểm và hiệu ứng khi đủ bộ, chọn hiệu ứng để dùng, bật tắt từng phần. Hình hiệu ứng ở js/effects.js.
import { avatarCard, townLook } from './avatar-draw.js';
import { chestReward } from './chest.js';
import { LEGEND_CHEST, PEAKS } from './config.js';
import { applyWear } from './decor.js';
import { halo, makeWake } from './effects.js';
import { FX_PARTS, PERFECT_SET, avatarOf, fxOf, fxSets, ownsGear, wearsOf } from './gear.js';
import { animate, isCalm } from './motion.js';
import { setFx, wearPerfect } from './progress.js';
import * as store from './store.js';
import { matePose, walkPose } from './poses.js';
import { TILE, brush, paintMate, paintPlayer } from './town-draw.js';
import { backLink, band, button, h, heading, linkButton, page, toast } from './ui.js';
import { pictureOf, showThing } from './view-thing.js';

/** Hiệu ứng của từng bộ, viết thành lời. */
const ABOUT = {
  dragon: { glow: 'Tiền cổ và ánh vàng', steps: 'Móng rồng vàng', trail: 'Rồng nhỏ bay lượn' },
  phoenix: { glow: 'Tàn lửa và lông vũ', steps: 'Dấu lửa cháy âm ỉ', trail: 'Phượng hoàng con' },
  galaxy: { glow: 'Sao và sao băng', steps: 'Dấu sao sáng', trail: 'Hai ngôi sao chổi' },
  ocean: { glow: 'Bong bóng nước', steps: 'Vòng sóng lan', trail: 'Ba chú cá bơi theo' },
  fairy: { glow: 'Đom đóm và cánh hoa', steps: 'Hoa mọc sau mỗi bước', trail: 'Ba nàng bướm' },
  perfect: { glow: 'Pháo giấy, sao và số 990', steps: 'Mỗi ba bước in ra 990', trail: 'Ba đồng vàng 9, 9, 0' },
};
const SCENES = { dragon: ['#5a1a2a', '#8f2c34', '#c98a2e', '#e0a94a'], phoenix: ['#3b1230', '#8a2f2f', '#6b3a34', '#87493c'], galaxy: ['#161238', '#2f2470', '#3a3080', '#4a3f9a'], ocean: ['#0f4f78', '#2f8fb8', '#d9c48a', '#e8d6a2'], fairy: ['#1f5a4a', '#4f9f74', '#4f9a58', '#66b56e'], perfect: ['#1b2360', '#3a47a8', '#a82436', '#c8404f'] };
const [W, H, GROUND] = [118, 66, 28];
const SPEED = 34; // điểm ảnh mỗi giây khi đi trên sân khấu

/** Sân khấu nhỏ: nhân vật đi qua đi lại, để thấy dấu chân và vệt bay theo sau. `parts`: các phần đang bật, `trying`: các món mặc thử. */
function walkway(set, parts, trying) {
  const scale = 6;
  const el = h('canvas', { class: 'show-walk', role: 'img', 'aria-label': 'Nhân vật đi qua đi lại với hiệu ứng của bộ này', width: W * scale, height: H * scale });
  const ctx = el.getContext('2d');
  const look = townLook(store.wallet, trying);
  const wake = makeWake({ set, ...parts });
  const [sky, low, ground, light] = SCENES[set];
  const R = brush(ctx);
  const [from, to] = [14, W - 30];
  let walked = -1; // số ô đã đi, để biết khi nào có dấu chân mới
  let begin = null;
  return animate(el, (t) => {
    begin ??= t;
    const far = (t - begin) * SPEED + 30;
    const lap = (to - from) * 2;
    const at = far % lap;
    const right = at < lap / 2;
    const [x, y] = [right ? from + at : to - (at - lap / 2), GROUND + 10];
    const dir = right ? 'right' : 'left';
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    R(0, 0, W, GROUND, sky); R(0, GROUND - 9, W, 9, low); R(0, GROUND, W, H - GROUND, ground);
    for (let i = 0; i < 26; i++) R((i * 47) % W, GROUND + 4 + ((i * 29) % (H - GROUND - 6)), 3, 1, light);
    for (let i = 0; i < 16; i++) R((i * 61) % W, 3 + ((i * 23) % (GROUND - 14)), 1, 1, light);
    wake.stand(x, y, t);
    const block = Math.floor(far / TILE);
    if (block !== walked) { walked = block; wake.step(x, y, dir, t); }
    if (parts.glow) halo(R, set, t, Math.round(x) + 7, y + 3);
    wake.under(R, t);
    if (look.mate) paintMate(ctx, look.mate, x + (right ? -13 : 17), y + 5, scale, { ...matePose(t, far / TILE, true), left: !right });
    paintPlayer(ctx, x, y, look, dir, { pose: walkPose(far / TILE, dir), time: t, scale });
    wake.over(R, t);
  }, { always: true, fast: true });
}

export function showScreen(first) {
  const root = h('div');
  const sets = () => fxSets(store.wallet);
  const start = fxOf(store.wallet).set;
  let picked = sets().some((set) => set.id === first) ? first : start ?? [...sets()].sort((a, b) => b.have - a.have)[0].id;
  const save = (change, text) => setFx(change).then(() => { applyWear(); draw(); if (text) toast(text); }, () => toast('Chưa lưu được. Hãy thử lại.'));

  function draw() {
    const { wallet } = store;
    const list = sets();
    const set = list.find((one) => one.id === picked);
    const fx = fxOf(wallet);
    const saved = wallet.fx ?? {};
    const parts = Object.fromEntries(Object.keys(FX_PARTS).map((part) => [part, saved[part] !== false]));
    const wears = wearsOf(set);
    const top = set.id === PERFECT_SET.id;
    const tier = top ? PERFECT_SET.id : 'legend';
    const inUse = fx.set === set.id;
    const { fx: old, ...avatar } = avatarOf(wallet);
    const held = document.activeElement?.closest?.('.show-sets, .switch') && [document.activeElement.closest('.switch') ? '.switch input' : '.show-sets input', document.activeElement];
    const spot = held && [...root.querySelectorAll(held[0])].indexOf(held[1]);
    root.replaceChildren(
      band('', backLink('Sưu tập', '#/me/sets'), heading('Trưng bày'), h('p', null, 'Đủ mọi món của một bộ thì nhân vật có hiệu ứng riêng của bộ đó.')),
      page(
        h('fieldset', { class: 'show-sets' }, h('legend', { class: 'sr-only' }, 'Bộ có hiệu ứng'), list.map((one) => h('label', { 'data-tier': one.id === PERFECT_SET.id ? one.id : 'legend' },
          h('input', { type: 'radio', name: 'show', checked: one.id === picked, 'aria-label': `Bộ ${one.title}, có ${one.have} trên ${one.items.length} món`, onchange: () => { picked = one.id; draw(); } }),
          h('span', null, h('span', { class: 'got-face' }, pictureOf(one.items[0])), h('b', null, one.full ? 'Đủ' : `${one.have}/${one.items.length}`))))),
        h('section', { class: 'panel show-stage', 'data-set': set.id },
          h('div', { class: 'item-head' }, h('h2', null, set.title, h('small', { class: 'latin set-en', lang: 'en' }, set.en)), h('b', { class: 'count' }, set.full ? inUse ? 'Đang dùng' : 'Đã đủ bộ' : 'Xem thử')),
          h('div', { class: 'show-row' }, avatarCard({ ...avatar, ...wears, ...(parts.glow && { fx: set.id }) }, 'happy'),
            h('dl', { class: 'show-about' }, ['glow', 'steps', 'trail'].map((part) => h('div', { class: parts[part] ? '' : 'off' }, h('dt', null, FX_PARTS[part]), h('dd', null, ABOUT[set.id][part]))))),
          walkway(set.id, parts, top ? wears : {}),
          h('ul', { class: `album five ${top ? 'eight' : ''}` }, set.items.map((thing) => { const owned = ownsGear(wallet, thing); return h('li', null, h('button', { type: 'button', 'data-tier': tier, class: owned ? '' : 'waiting', 'aria-label': `${thing.title}, ${owned ? 'đã có' : 'chưa có'}`, onclick: () => showThing(thing, draw) }, h('span', { class: 'got-face' }, pictureOf(thing)))); })),
          set.full ? inUse ? button('Thôi dùng hiệu ứng', () => save({ set: '' }, 'Đã tắt hiệu ứng của bộ.')) : button('Dùng hiệu ứng này', () => save({ set: set.id }, `Đang dùng hiệu ứng ${set.title}.`), 'primary')
            : top ? [h('p', { class: 'set-prize small' }, 'Thi cả đề 120 phút đạt 990 điểm thì được cả bộ, huy hiệu Điểm tuyệt đối và', chestReward({ ...PEAKS.at(-1)[1], set: undefined })), linkButton('Tới trang Thi thử', '#/mocks', 'primary')]
            : h('p', { class: 'set-prize small' }, `Còn thiếu ${set.items.length - set.have} món. Đủ bộ được hiệu ứng này và`, chestReward(LEGEND_CHEST)),
          top && set.full && Object.entries(wears).some(([slot, id]) => avatar[slot] !== id) && button('Mặc cả bộ', () => wearPerfect().then(() => { draw(); toast('Đã mặc cả bộ Đỉnh 990.'); }, () => toast('Chưa lưu được. Hãy thử lại.')))),
        h('section', { class: 'panel' }, h('h2', null, 'Bật tắt hiệu ứng'),
          Object.entries(FX_PARTS).map(([part, label]) => h('label', { class: 'switch' }, h('span', null, label), h('input', { type: 'checkbox', role: 'switch', checked: parts[part], onchange: ({ target }) => save({ [part]: target.checked }) }))),
          h('p', { class: 'muted small' }, isCalm() ? 'Máy của bạn đang bật Giảm chuyển động, nên mọi hình đứng yên. Tắt mục đó trong Cài đặt của máy để xem chuyển động.'
            : 'Hiệu ứng hiện ở hình nhân vật, trong phòng riêng và khi đi lại ở TOEIC Town. Tắt bớt nếu thấy rối mắt hoặc muốn tiết kiệm pin.'))));
    if (held && spot >= 0) root.querySelectorAll(held[0])[spot]?.focus({ preventScroll: true });
  }
  draw();
  return [root];
}

// Nhập giftcode ở trang Thưởng, và mã mới để nhân vật nhắc. Luật nằm trong js/giftcode.js.
import { RAINBOW, openChests, playChests } from './chest-scene.js';
import { markChests } from './chest.js';
import { GIFT_URL } from './config.js';
import { dayKey } from './game.js';
import { dayText, findGift, freshGifts } from './giftcode.js';
import { gearOf } from './gear.js';
import { pixelIcon } from './pixels.js';
import { takeGift } from './progress.js';
import * as store from './store.js';
import { COINS, button, h, icon } from './ui.js';
import { gotCard, pictureOf, tierTag } from './view-thing.js';

const FEW = 2; // nhiều món hơn thì nhường chỗ của rương cho các thẻ

let known = []; // danh sách mã tải lần gần nhất

/** Danh sách mã mới nhất trên mạng. Mất mạng thì sw.js trả bản đã lưu, nếu có. */
async function loadCodes() {
  const res = await fetch(GIFT_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Không tải được danh sách mã (${res.status})`);
  const { codes } = await res.json();
  known = Array.isArray(codes) ? codes : [];
  return codes;
}

/* ---------- Mã mới để nhân vật nhắc ---------- */

const LATER = 'toeic.gift.later'; // { day, codes: [các mã đã bấm "Để sau" hôm nay] }
function laterCodes() {
  try {
    const { day, codes } = JSON.parse(localStorage.getItem(LATER));
    return day === dayKey() && Array.isArray(codes) ? codes : [];
  } catch { return []; }
}
/** Hôm nay thôi nhắc mọi mã đang có, mai nhắc lại. Mã tạo sau lúc này thì vẫn nhắc. */
export const giftLater = () => localStorage.setItem(LATER, JSON.stringify({ day: dayKey(), codes: known.map(({ code }) => code) }));
/** Hỏi danh sách mã mới nhất. Không có mạng thì giữ danh sách đang có. */
export const checkGifts = () => loadCodes().catch((err) => console.warn(err));
/** Mã nên nhắc lúc này, hoặc undefined. */
export const newGift = () => freshGifts(known, store.wallet, dayKey(), laterCodes())[0];

/** Quà gồm những gì, viết thành một dòng. */
export function giftText({ gold, gems, tickets, items = [] }) {
  const things = items.length > 1 ? `${items.length} món đồ` : items.length && gearOf(items[0]).title;
  return [gold && `${gold.toLocaleString('vi-VN')} ${COINS.gold}`, gems && `${gems.toLocaleString('vi-VN')} ${COINS.gem}`, tickets && `${tickets.toLocaleString('vi-VN')} ${COINS.ticket}`, things].filter(Boolean).join(', ');
}
export const giftNote = (gift) => `Mã ${gift.code}${gift.until ? `, dùng đến hết ngày ${dayText(gift.until)}` : ''}`;

/* ---------- Mở quà ---------- */

const spareText = ({ gold, gems }) => (gold ? `${gold} ${COINS.gold}` : `${gems} ${COINS.gem}`);
/** Món của tiệm và của ngày lễ không có bậc. */
const tierOf = ({ tier = 'helper' }) => tier;
const spareCard = ({ item, spare }) => h('div', { class: 'prize got', 'data-tier': tierOf(item) }, h('span', { class: 'got-face' }, pictureOf(item)),
  h('span', null, tierTag(tierOf(item)), h('strong', null, item.title), h('small', null, `Đã có, đổi ${spareText(spare)}`)));

/** Mở quà trong màn mở rương. Quà được lưu ngay khi rương mở. Vừa đủ bộ nào thì mở luôn rương của bộ đó. */
export async function openGift(gift) {
  let made = null;
  await playChests([{
    caption: 'Giftcode', title: gift.title, mixed: true, many: (gift.items ?? []).length > FEW,
    async open() {
      made = await takeGift(gift);
      if (!made) return null;
      const { items, ...counts } = made.got;
      const won = [['gold', counts.gold], ['gem', counts.gems], ['ticket', counts.tickets]].filter(([, n]) => n > 0);
      return {
        cards: [
          ...won.map(([kind, n]) => ({ count: n, el: h('div', { class: 'prize' }, pixelIcon(kind), h('b', { style: `--len: ${String(n).length + 1}` }, `+${n}`), h('small', null, COINS[kind])) })),
          ...items.map((one) => ({ el: one.spare ? spareCard(one) : gotCard({ tier: tierOf(one.item), item: one.item }, false), cheer: one.item.tier === 'legend' })),
        ],
        say: `Bạn được: ${[...won.map(([kind, n]) => `${n} ${COINS[kind]}`), ...items.map(({ item, spare }) => (spare ? `${item.title} đã có nên đổi thành ${spareText(spare)}` : `${item.title}, tiếng Anh là ${item.en}`))].join('; ')}.`,
        ...(items.some(({ item, spare }) => item.tier === 'legend' && !spare) && { light: RAINBOW }),
      };
    },
  }], { ready: true, label: 'Giftcode' });
  if (!made?.full.length) return;
  const prizes = store.wallet.chests.filter((box) => made.full.some((set) => box.id === `set:${set.id}`));
  markChests();
  await openChests(prizes);
  markChests();
}

/** Hộp nhập mã. Trả về quà của mã, hoặc null khi đóng. Mã sai thì giữ nguyên hộp để sửa. */
const askCode = () => new Promise((resolve) => {
  let gift = null;
  let busy = false;
  const why = h('p', { class: 'gift-why', role: 'alert' });
  const input = h('input', { type: 'text', id: 'gift-code', maxlength: 60, placeholder: 'Ví dụ: TOEIC990', lang: 'en', inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', oninput: () => { why.textContent = ''; } });
  const send = h('button', { class: 'btn primary' }, 'Nhận quà');
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!input.value.trim()) { why.textContent = 'Hãy nhập mã.'; return; }
    busy = true;
    send.textContent = 'Đang kiểm tra…';
    const codes = await loadCodes().catch((err) => { console.warn(err); return null; });
    busy = false;
    send.textContent = 'Nhận quà';
    if (!dialog.open) return;
    const found = codes ? findGift(codes, input.value, store.wallet, dayKey()) : { why: 'Chưa tải được danh sách mã. Hãy kiểm tra mạng rồi thử lại.' };
    if (!found.gift) { why.textContent = found.why; input.focus(); return; }
    gift = found.gift;
    dialog.close();
  }
  const dialog = h('dialog', { 'aria-label': 'Nhập giftcode' },
    h('form', { class: 'stack', onsubmit: submit }, h('h2', null, 'Nhập giftcode'),
      h('label', { for: 'gift-code', class: 'small' }, 'Mã quà tặng'), input, why,
      h('p', { class: 'muted small' }, 'Mỗi mã nhận được một lần trên máy này.'),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, 'Đóng'), send)));
  dialog.addEventListener('close', () => { dialog.remove(); resolve(gift); });
  document.body.append(dialog);
  dialog.showModal();
  input.focus();
});

/** Nút ở đầu trang Thưởng. */
export const giftButton = (redraw) => button([icon('gift'), 'Nhập giftcode'], async () => {
  const gift = await askCode();
  if (!gift) return;
  await openGift(gift);
  redraw();
}, 'compact gift-code');

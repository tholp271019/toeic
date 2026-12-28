// Trang tạo giftcode trên máy tính: điền mã, chọn quà, bấm Tạo. Hình và tên món lấy từ chính app.
import { FESTIVALS } from '/js/festivals.js';
import { FESTIVE, GEAR, PLACES, SETS, SLOTS, TIERS, WARDROBE, gearOf } from '/js/gear.js';
import { COUNTS, cleanCode, giftError } from '/js/giftcode.js';
import { ask, h, icon } from '/js/ui.js';
import { pictureOf } from '/js/view-thing.js';

const GROUPS = [
  ...SETS.map(({ id, title, epic, legend }) => [`Bộ ${title}`, GEAR.filter((thing) => thing.set === id), legend ? 'legend' : epic && 'epic']),
  ['Tiệm phụ kiện', WARDROBE],
  ...FESTIVALS.map(({ id, title }) => [`Quà ${title}`, FESTIVE.filter((thing) => thing.fest === id)]),
].filter(([, items]) => items.length);
// Dữ liệu món lấy từ bản đang chạy trên mạng, có thể cũ hơn tệp này, nên không gọi tên mới của js/gear.js.
const placeOf = ({ slot }) => SLOTS[slot] ?? PLACES[slot] ?? { hair: 'Kiểu tóc', tint: 'Màu tóc' }[slot];
const NAMES = { gold: 'Vàng', gems: 'Kim cương', tickets: 'Vé quay' };
const ICONS = { gold: 'gold', gems: 'gem', tickets: 'ticket' };
const WAIT = 5000; // hỏi lại trang đang chạy sau mỗi quãng này, tính bằng mili giây
const GIVE_UP = 10 * 60_000;

const root = document.getElementById('manager');
const chosen = new Set();
let codes = [];
let site = '';
let live = new Set(); // các mã đã có trên trang đang chạy

async function call(path, body) {
  const res = await fetch(`/api/${path}`, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

/* ---------- Các ô nhập ---------- */

const field = (label, input, hint) => h('label', { class: 'field' }, h('span', null, label), input, hint && h('small', { class: 'muted' }, hint));
const code = h('input', { type: 'text', id: 'code', maxlength: 40, placeholder: 'HAPPYNEWYEAR2027', autocomplete: 'off', spellcheck: 'false', oninput: refresh });
const title = h('input', { type: 'text', id: 'title', maxlength: 60, placeholder: 'Quà tặng', autocomplete: 'off', oninput: refresh });
const until = h('input', { type: 'date', id: 'until', oninput: refresh });
const remind = h('input', { type: 'checkbox', id: 'remind', checked: true, onchange: refresh });
const line = h('input', { type: 'text', id: 'line', maxlength: 100, placeholder: 'Bạn có giftcode mới!', autocomplete: 'off', oninput: refresh });
const counts = Object.fromEntries(COUNTS.map((key) => [key, h('input', { type: 'number', id: key, min: 0, step: 1, placeholder: '0', oninput: refresh })]));
const summary = h('div', { class: 'summary' });
const status = h('p', { class: 'status', role: 'status' });
const create = h('button', { class: 'btn primary', id: 'create' }, 'Tạo');
const list = h('div', { class: 'codes' });

/** Mã đang điền, theo đúng dạng của data/giftcodes.json. */
function draft() {
  const amounts = COUNTS.map((key) => [key, counts[key].validity.badInput ? NaN : Number(counts[key].value || 0)]).filter(([, n]) => n !== 0);
  return { code: cleanCode(code.value), title: title.value.trim() || 'Quà tặng', ...Object.fromEntries(amounts), ...(chosen.size && { items: [...chosen] }), ...(until.value && { until: until.value }),
    ...(!remind.checked ? { quiet: true } : line.value.trim() && { say: line.value.trim() }) };
}

const chips = (gift) => [
  ...COUNTS.filter((key) => gift[key]).map((key) => h('span', { class: 'q-chip' }, icon(ICONS[key]), `${gift[key].toLocaleString('vi-VN')} ${NAMES[key].toLowerCase()}`)),
  ...(gift.items ?? []).map((id) => h('span', { class: 'q-chip', 'data-tier': gearOf(id)?.tier }, gearOf(id)?.title ?? id)),
];

function refresh() {
  const gift = draft();
  const rewards = chips(gift);
  line.disabled = !remind.checked;
  summary.replaceChildren(h('b', null, gift.code || 'Chưa có mã'), h('div', { class: 'q-chips' }, rewards.length ? rewards : h('span', { class: 'muted' }, 'Chưa chọn phần thưởng')));
  for (const box of root.querySelectorAll('.q-item input')) box.checked = chosen.has(box.value);
  for (const all of root.querySelectorAll('.whole')) all.textContent = all.items.every(({ id }) => chosen.has(id)) ? 'Bỏ cả nhóm' : 'Chọn cả nhóm';
}

function say(text, kind = '') {
  status.className = `status ${kind}`;
  status.textContent = text;
}

/* ---------- Chọn món ---------- */

const tile = (thing) => h('label', { class: 'q-item', 'data-tier': thing.tier, 'data-find': `${thing.title} ${thing.en}`.toLowerCase() },
  h('input', { type: 'checkbox', value: thing.id, onchange: ({ target }) => { chosen[target.checked ? 'add' : 'delete'](thing.id); refresh(); } }),
  h('span', { class: 'got-face' }, pictureOf(thing)), h('b', null, thing.title), h('small', null, [TIERS[thing.tier], placeOf(thing)].filter(Boolean).join(' · ')));

function group([name, items, tier]) {
  const whole = h('button', { type: 'button', class: 'whole', onclick: () => {
    const all = items.every(({ id }) => chosen.has(id));
    for (const { id } of items) chosen[all ? 'delete' : 'add'](id);
    refresh();
  } });
  whole.items = items;
  return h('section', { class: 'group' }, h('header', null, h('h3', null, name, tier && h('span', { class: 'tier', 'data-tier': tier }, TIERS[tier])), whole), h('div', { class: 'q-grid' }, items.map(tile)));
}

function filter({ target }) {
  const text = target.value.trim().toLowerCase();
  for (const el of root.querySelectorAll('.q-item')) el.hidden = !el.dataset.find.includes(text);
  for (const el of root.querySelectorAll('.group')) el.hidden = !el.querySelector('.q-item:not([hidden])');
}

/* ---------- Danh sách mã đã có ---------- */

const date = (day) => day.split('-').reverse().map(Number).join('/');
function drawList() {
  list.replaceChildren(h('h2', null, `Mã đang có (${codes.length})`), codes.length ? h('ul', null, codes.toReversed().map((gift) => h('li', null,
    h('div', { class: 'code-head' }, h('b', { class: 'code' }, gift.code), h('span', { class: `state ${live.has(gift.code) ? 'on' : ''}` }, live.has(gift.code) ? 'Dùng được' : 'Đang đưa lên app…')),
    h('div', { class: 'muted' }, gift.title, gift.until && `, dùng đến hết ngày ${date(gift.until)}`), h('div', { class: 'q-chips' }, chips(gift)),
    h('div', { class: 'muted' }, gift.quiet ? 'Không nhắc trong app' : gift.say ? `Nhắc trong app: ${gift.say}` : 'Có nhắc trong app'),
    h('div', { class: 'q-tools' },
      h('button', { type: 'button', class: 'link', onclick: () => navigator.clipboard.writeText(gift.code).then(() => say(`Đã chép mã ${gift.code}.`, 'good'), () => say('Không chép được. Hãy bôi đen mã rồi chép.', 'bad')) }, 'Chép mã'),
      h('button', { type: 'button', class: 'link danger', onclick: () => remove(gift) }, 'Xóa'))))) : h('p', { class: 'muted' }, 'Chưa có mã nào.'));
}

let watching = 0;
/** Chờ tới khi trang đang chạy có đúng danh sách mới. */
async function watchLive(done) {
  const turn = ++watching;
  const end = Date.now() + GIVE_UP;
  while (turn === watching && Date.now() < end) {
    const now = await call('live').catch(() => null);
    if (turn !== watching) return;
    if (now) {
      live = new Set(now.codes);
      drawList();
      if (codes.length === live.size && codes.every((gift) => live.has(gift.code))) { if (done) say(done, 'good'); return; }
    }
    await new Promise((resolve) => { setTimeout(resolve, WAIT); });
  }
  if (turn === watching) say('Đã lưu lên GitHub nhưng app chưa có bản mới sau 10 phút. Hãy xem mục Actions của repo trên GitHub.', 'bad');
}

async function remove(gift) {
  const ok = await ask({ title: `Xóa mã ${gift.code}?`, body: 'Từ nay không ai nhập được mã này nữa. Ai đã nhận quà rồi thì vẫn giữ.', action: 'Xóa', danger: true });
  if (!ok) return;
  say(`Đang xóa ${gift.code}…`);
  try {
    ({ codes } = await call('remove', { code: gift.code }));
    drawList();
    say(`Đã xóa ${gift.code}. App cập nhật sau chừng 1 đến 2 phút.`, 'good');
    watchLive();
  } catch (err) { say(`Chưa xóa được. ${err.message}`, 'bad'); }
}

async function submit(e) {
  e.preventDefault();
  const gift = draft();
  const wrong = giftError(gift) ?? (codes.some((one) => one.code === gift.code) ? `Mã ${gift.code} đã có rồi. Hãy đặt mã khác.` : null);
  if (wrong) { say(`${wrong}.`.replace('..', '.'), 'bad'); return; }
  create.disabled = true;
  say(`Đang tạo ${gift.code}…`);
  try {
    ({ codes } = await call('create', { gift }));
    for (const input of [code, title, until, line, ...Object.values(counts)]) input.value = '';
    remind.checked = true;
    chosen.clear();
    refresh();
    drawList();
    say(`Đã tạo ${gift.code}. Đang đưa lên app, chừng 1 đến 2 phút…`);
    watchLive(`${gift.code} dùng được rồi.`);
  } catch (err) { say(`Chưa tạo được. ${err.message}`, 'bad'); }
  create.disabled = false;
}

/* ---------- Mở trang ---------- */

try {
  ({ codes, site } = await call('codes'));
  root.replaceChildren(
    h('header', { class: 'top' }, h('h1', null, 'Tạo giftcode'), site && h('a', { href: site, target: '_blank', rel: 'noreferrer' }, 'Mở app')),
    h('div', { class: 'q-cols' },
      h('form', { onsubmit: submit, novalidate: true },
        h('section', null, h('h2', null, 'Mã'), h('div', { class: 'q-fields two' }, field('Giftcode', code, 'Chữ không dấu, số, gạch ngang'), field('Tên quà', title, 'Hiện lúc mở quà'))),
        h('section', null, h('h2', null, 'Phần thưởng'), h('div', { class: 'q-fields' }, COUNTS.map((key) => field([icon(ICONS[key]), NAMES[key]], counts[key])))),
        h('section', null, h('h2', null, 'Hạn dùng'), h('div', { class: 'q-fields' }, field('Ngày cuối', until, 'Để trống thì không hết hạn'))),
        h('section', null, h('h2', null, 'Nhắc trong app'), h('label', { class: 'q-check' }, remind, 'Nhân vật nhắc những ai chưa nhập mã này'),
          h('div', { class: 'q-fields one' }, field('Câu nhắc', line, 'Để trống thì dùng câu có sẵn'))),
        h('section', null, h('div', { class: 'pick-head' }, h('h2', null, 'Món đồ'), h('input', { type: 'search', placeholder: 'Tìm món', 'aria-label': 'Tìm món', oninput: filter })),
          h('p', { class: 'muted' }, 'Ai đã có món đó thì được đổi thành vàng hoặc kim cương.'), h('div', { class: 'groups' }, GROUPS.map(group))),
        h('footer', null, summary, create, status)),
      h('aside', null, list)));
  refresh();
  drawList();
  watchLive();
} catch (err) {
  root.replaceChildren(h('h1', null, 'Chưa mở được trang tạo giftcode'), h('p', { class: 'status bad' }, err.message), h('button', { class: 'btn', onclick: () => location.reload() }, 'Thử lại'));
}

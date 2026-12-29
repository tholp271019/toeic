// Tải phần nghe của các gói đi kèm app: màn hình chờ trước khi làm bài, và mục Bài học đi kèm ở trang Dữ liệu.
import { bringBack, isHere, isRemoved, lacksMedia, loadMedia, packs, progressOf, syncPacks } from './packs.js';
import * as store from './store.js';
import { actionDetails, band, button, h, heading, linkButton, meter, page, toast } from './ui.js';

const MB = 1e6;
export const sizeText = (list) => `${Math.max(1, Math.round(list.reduce((n, pack) => n + (pack.mediaSize ?? 0), 0) / MB))} MB`;

/** Thanh tiến độ khi tải lần lượt các gói: { el, start }. `start()` trả về true khi tải xong hết. */
function loader(list) {
  const bar = h('div');
  const label = h('p', { class: 'muted small', role: 'status' });
  const total = list.reduce((n, pack) => n + pack.mediaSize, 0);
  let before = 0;
  const draw = (got) => {
    const now = Math.min(before + got, total);
    bar.replaceChildren(meter(now, total));
    label.textContent = now < total ? `Đã tải ${(now / MB).toFixed(1).replace('.', ',')}/${(total / MB).toFixed(1).replace('.', ',')} MB` : 'Đang lưu vào máy…';
  };
  return {
    el: h('div', { class: 'stack' }, bar, label),
    async start() {
      before = 0;
      for (const pack of list) {
        draw(progressOf(pack) ?? 0);
        await loadMedia(pack, draw);
        before += pack.mediaSize;
      }
      draw(0);
    },
  };
}

/**
 * Màn hình tải phần nghe trước khi làm bài. Vào là tải ngay.
 * `next()`: các phần tử của bài, đặt vào khi tải xong. `wait`: xong thì chờ bấm Bắt đầu, dùng cho bài có đồng hồ. `skip`: được làm luôn, máy đọc thay.
 */
export function packGate(list, { title, exit, next, wait = false, skip = false }) {
  const root = h('div');
  const enter = () => { if (root.isConnected) root.replaceChildren(...next()); };
  const text = h('p');
  const { el, start } = loader(list);
  const actions = h('div', { class: 'stack' });
  const old = list.every((pack) => !store.missingMedia(pack.units.flatMap((id) => store.units.get(id)?.questions ?? [])).length); // chỉ là có bản mới hơn
  const away = [skip && button(old ? 'Làm luôn với bản cũ' : 'Làm luôn, máy đọc thay', enter), linkButton('Để sau', exit)];
  const show = (words, ...nodes) => { text.textContent = words; actions.replaceChildren(...nodes.filter(Boolean)); };
  async function run() {
    el.hidden = false;
    show(`App tải phần nghe và hình của ${list.map((pack) => pack.name).join(', ')}, ${sizeText(list)}. Chỉ tải một lần, sau đó làm được cả khi không có mạng.`, ...away);
    try {
      await start();
    } catch {
      el.hidden = true;
      return show('Chưa tải được phần nghe. Kiểm tra mạng rồi thử lại.', button('Thử lại', run, 'primary'), ...away);
    }
    if (!wait) return enter();
    el.hidden = true;
    return show('Đã tải xong phần nghe. Bấm Bắt đầu khi bạn sẵn sàng.', button('Bắt đầu', enter, 'primary'), linkButton('Để sau', exit));
  }
  root.append(band('', heading(title), text), page(el, actions));
  run();
  return [root];
}

/** Mục Bài học đi kèm app ở trang Dữ liệu. `onchange()`: gọi khi có thêm nội dung trên máy. */
export function packSection(onchange) {
  const root = h('section');
  const redraw = () => { if (root.isConnected) { draw(); onchange(); } };

  async function fetchAll(list, box) {
    const { el, start } = loader(list);
    box.replaceChildren(el);
    try {
      await start();
      toast('Đã tải xong phần nghe.');
    } catch {
      toast('Chưa tải được hết phần nghe. Kiểm tra mạng rồi thử lại.');
    }
    redraw();
  }
  function mediaRow(pack) {
    const box = h('div', { class: 'pack-load' }, button(progressOf(pack) === undefined ? 'Tải' : 'Đang tải', () => fetchAll([pack], box), 'compact'));
    return h('li', { class: 'unit-tools' }, h('div', null, h('h3', null, pack.name), h('p', { class: 'muted small' }, `Phần nghe và hình, ${sizeText([pack])}`)), box);
  }
  const goneRow = (pack) => h('li', { class: 'unit-tools' }, h('div', null, h('h3', null, pack.name), h('p', { class: 'muted small' }, 'Bạn đã xóa khỏi máy này')),
    button('Lấy lại', async () => {
      await bringBack(pack).catch(() => toast('Chưa tải được. Kiểm tra mạng rồi thử lại.'));
      redraw();
    }, 'compact'));

  async function check(event) {
    event.target.disabled = true;
    const { added, failed, offline } = await syncPacks();
    toast(offline || failed ? 'Chưa tải được hết. Kiểm tra mạng rồi thử lại.' : added ? `Đã tải ${added} gói mới.` : 'Máy này đã có bản mới nhất.');
    redraw();
  }

  function draw() {
    const all = packs();
    const waiting = all.filter((pack) => isHere(pack) && lacksMedia(pack));
    const gone = all.filter(isRemoved);
    const box = h('div', { class: 'stack' }, waiting.length > 1 && button(`Tải hết phần nghe, ${sizeText(waiting)}`, () => fetchAll(waiting, box)));
    root.replaceChildren(h('h2', null, 'Bài học đi kèm app'),
      h('p', { class: 'muted small' }, all.length ? `Máy này có ${all.filter(isHere).length}/${all.length} gói. App tự tải gói mới khi có mạng.` : 'App tự tải các gói này khi có mạng.',
        waiting.length > 0 && ' Phần nghe của gói nào thì tải khi bạn mở bài nghe của gói đó, hoặc tải trước ở đây.'),
      box,
      waiting.length + gone.length > 0 && h('div', { class: 'list' }, actionDetails('file', 'Chọn từng gói', [waiting.length && `${waiting.length} gói chưa tải phần nghe`, gone.length && `${gone.length} gói đã xóa`].filter(Boolean).join(', '),
        h('ul', { class: 'parts' }, waiting.map(mediaRow), gone.map(goneRow)))),
      button('Xem có gói mới không', check));
  }
  draw();
  return root;
}

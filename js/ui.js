// Công cụ dựng giao diện. Nội dung luôn đi qua textContent nên dữ liệu nạp vào không chèn được HTML.

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9.500 13h5M9.500 17h5"/>',
  book: '<path d="M12 7c-2-2-5-2.500-8-1.500V19c3-1 6-.5 8 1.500M12 7c2-2 5-2.500 8-1.500V19c-3-1-6-.5-8 1.500M12 7v13.500"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  send: '<path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M5 12v8h14v-8"/>',
  save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>',
  practice: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/>',
  listen: '<path d="M4 15v-2a8 8 0 0 1 16 0v2M4 14.500h3.500V20H4zM16.500 14.500H20V20h-3.500z"/>',
  hear: '<path d="M4 10v4M8 6.500v11M12 9v6M16 4.500v15M20 10v4"/>',
  dictate: '<path d="M4 8.500v3M7.500 6v8M11 8.500v3M14 20h6M4 20h6M13 13l6-6 2 2-6 6-2.500.5z"/>',
  cloze: '<path d="M3 7h18M3 12h4M17 12h4M3 17h11M9 9.800h6v4.400H9z"/>',
  match: '<circle cx="6" cy="6.500" r="2.500"/><circle cx="6" cy="17.500" r="2.500"/><circle cx="18" cy="6.500" r="2.500"/><circle cx="18" cy="17.500" r="2.500"/><path d="M8 8l8 8M8 16l8-8"/>',
  spell: '<path d="M3 5.500h8v8H3zM13 10.500h8v8h-8zM5.500 11.500l1.500-4 1.500 4M15.500 13v3.500h3"/>',
  order: '<path d="M3 5h7v5H3zM13 5h8v5h-8zM3 14h10v5H3zM16 14h5v5h-5z"/>',
  speed: '<path d="M5.500 18.500a9 9 0 1 1 13 0M12 13l4-4.500"/><circle cx="12" cy="13" r="1.200"/>',
  look: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M12 8h7M12 12h8.500M12 16h7"/>',
  play: '<path fill="currentColor" d="M8.500 5.500v13l10-6.500z"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  curve: '<path d="M4 4v16h16M7.500 6c1 6.500 4.500 9.500 12 10"/>',
  gift: '<path d="M4 11.500h16V20H4zM3 7.500h18v4H3zM12 7.500V20M12 7.500C9 7.500 7 6.500 7.500 4.800 8 3 11 3.500 12 7.500c1-4 4-4.500 4.500-2.700.5 1.700-1.500 2.700-4.500 2.700"/>',
  keep: '<path d="M12 3.500l7 2.500v5.500c0 4.300-3 7.300-7 9-4-1.700-7-4.700-7-9V6zM9 12l2.200 2.200 4-4.200"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  // Ba hình có màu riêng, giống nhau ở mọi giao diện.
  flame: '<path fill="#ff9142" stroke="#b84a00" stroke-width="1.600" d="M12.200 2.800c.4 3.600 5.600 5.600 5.600 11.200a5.800 5.800 0 0 1-11.600 0c0-2.200 1-3.700 2.100-4.800.2 1.500.9 2.300 1.900 2.600-.2-3.200.2-6.500 2-9z"/>',
  gold: '<circle cx="12" cy="12" r="8.800" fill="#f7c244" stroke="#9a6200" stroke-width="1.600"/><circle cx="12" cy="12" r="4.800" stroke="#9a6200" stroke-width="1.600"/>',
  gem: '<path fill="#6fd0ee" stroke="#125f7d" stroke-width="1.600" d="M7.500 4.500h9L21 10l-9 10.500L3 10z"/><path stroke="#125f7d" stroke-width="1.600" d="M3 10h18M9 10l3 10.500L15 10"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5"/>',
};
export function icon(name) {
  const template = document.createElement('template');
  template.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; // chỉ dùng hằng số ở trên
  return template.content.firstChild;
}

/** Mảng xanh đầu màn hình và phần nội dung bên dưới. */
export const band = (kind, ...children) => h('header', { class: `band ${kind}` }, h('div', { class: 'wrap' }, children));
export const page = (...children) => h('div', { class: 'wrap page' }, children);
export const backLink = (label, href) => h('a', { class: 'band-back', href }, icon('back'), label);

const actionBody = (name, title, detail) => [
  h('span', { class: 'action-icon' }, icon(name)), h('span', null, h('b', null, title), h('small', null, detail)), icon('next')];
/** Một dòng trong danh sách việc làm được: biểu tượng, tên, mô tả. `to` là đường dẫn hoặc hàm. */
export const action = (name, title, detail, to) => (typeof to === 'string'
  ? h('a', { class: 'action', href: to }, actionBody(name, title, detail))
  : h('button', { type: 'button', class: 'action', onclick: to }, actionBody(name, title, detail)));
export const actionDetails = (name, title, detail, ...content) =>
  h('details', null, h('summary', { class: 'action' }, actionBody(name, title, detail)), content);

export const meter = (value, max) => {
  const bar = h('i');
  bar.style.width = `${max ? (value / max) * 100 : 0}%`;
  return h('div', { class: 'meter', 'aria-hidden': 'true' }, bar);
};

/** Từ tiếng Anh cỡ lớn, tự nhỏ lại khi từ dài để không bị ngắt giữa chừng. */
export function bigWord(word, marked = false) {
  const el = h('span', { class: 'word', lang: 'en' }, marked ? h('mark', null, word) : word);
  el.style.setProperty('--len', Math.max(6, ...word.split(/\s+/).map((w) => w.length)) + (marked ? 1 : 0));
  return el;
}

const POS = {
  noun: 'danh từ', verb: 'động từ', adjective: 'tính từ', adverb: 'trạng từ', preposition: 'giới từ',
  conjunction: 'liên từ', pronoun: 'đại từ', phrase: 'cụm từ',
};
/** Tên từ loại bằng tiếng Việt; loại lạ thì giữ nguyên như trong dữ liệu. */
export const posName = (pos) => POS[pos.trim().toLowerCase()] ?? pos;

const COINS = { gold: 'vàng', gem: 'kim cương', flame: 'ngày liên tiếp' };
/** Một con số có hình đồng vàng, kim cương hoặc ngọn lửa đứng trước. */
export const amount = (kind, n, sign = '') => h('span', { class: 'amount' }, icon(kind), h('b', null, `${sign}${n.toLocaleString('vi-VN')}`),
  h('span', { class: 'sr-only' }, ` ${COINS[kind]}`));

export const ipa = (word) => (word.ipa ? h('span', { class: 'ipa' }, word.ipa) : null);

const FOLD_ABOVE = 8;
const unfolded = new Set(); // các danh sách đang mở, để quay lại trang vẫn thấy như cũ
/** Danh sách dài thì gập lại, để không đẩy phần còn lại của trang xuống quá xa. */
export function longList(label, rows) {
  if (rows.length <= FOLD_ABOVE) return h('ul', { class: 'list' }, rows);
  return h('details', {
    class: 'list', open: unfolded.has(label),
    ontoggle: (e) => (e.target.open ? unfolded.add(label) : unfolded.delete(label)),
  }, h('summary', { class: 'action fold' }, h('b', null, label), icon('next')), h('ul', null, rows));
}

/** Đi tới một địa chỉ, kể cả khi đang ở đúng địa chỉ đó (bắt đầu lượt mới). */
export function go(hash) {
  if (location.hash === hash) dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

export const heading = (text) => h('h1', { tabindex: '-1', class: text.length > 36 && 'long' }, text);
export const button = (label, onclick, kind = '') => h('button', { type: 'button', class: `btn ${kind}`, onclick }, label);
export const linkButton = (label, href, kind = '') => h('a', { class: `btn ${kind}`, href }, label);

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.textContent = ''; }, 4000);
}

/** Hỏi một dòng chữ. Trả về chữ đã nhập, hoặc null khi hủy. */
export function askText({ title, label, value = '', options = [], hint, action }) {
  return new Promise((resolve) => {
    const input = h('input', { type: 'text', id: 'ask-text', maxlength: 80, autocomplete: 'off', list: 'ask-options', value });
    let answer = null;
    const dialog = h('dialog', { 'aria-label': title },
      h('form', {
        method: 'dialog', class: 'stack',
        onsubmit: (e) => {
          answer = input.value.trim();
          if (!answer) e.preventDefault();
        },
      },
      h('h2', null, title), h('label', { for: 'ask-text', class: 'small' }, label), input,
      h('datalist', { id: 'ask-options' }, options.map((o) => h('option', { value: o }))),
      hint && h('p', { class: 'muted small' }, hint),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, 'Hủy'),
        h('button', { class: 'btn primary' }, action))));
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(answer);
    });
    document.body.append(dialog);
    dialog.showModal();
    input.select();
  });
}

export function ask({ title, body, action, danger }) {
  return new Promise((resolve) => {
    const dialog = h('dialog', { 'aria-label': title },
      h('form', { method: 'dialog', class: 'stack' },
        h('h2', null, title),
        h('p', null, body),
        h('div', { class: 'row' },
          h('button', { class: 'btn', value: 'no' }, 'Hủy'),
          h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, value: 'yes' }, action))));
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'yes');
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

/**
 * Ô chọn file. `trigger` là chữ trên nút, hoặc hàm nhận `open` và trả về phần tử sẽ mở hộp chọn file.
 * `accept` gồm cả đuôi lẫn MIME vì iOS cần cả hai.
 */
export function filePicker(trigger, { multiple = false, primary = false, accept = '.json,application/json', onfiles }) {
  const input = h('input', {
    type: 'file', accept, multiple, hidden: true,
    onchange: async () => {
      const files = [...input.files];
      input.value = '';
      if (files.length) await onfiles(files);
    },
  });
  const open = () => input.click();
  return [typeof trigger === 'function' ? trigger(open) : button(trigger, open, primary ? 'primary' : ''), input];
}

/** iPhone: mở bảng chia sẻ để lưu vào Tệp. Nơi khác: tải xuống. */
export async function saveFile(name, text) {
  const file = new File([text], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (err) {
      if (err.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = h('a', { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

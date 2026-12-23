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

export const heading = (text) => h('h1', { tabindex: '-1' }, text);
export const button = (label, onclick, kind = '') => h('button', { type: 'button', class: `btn ${kind}`, onclick }, label);
export const linkButton = (label, href, kind = '') => h('a', { class: `btn ${kind}`, href }, label);

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.textContent = ''; }, 4000);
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

/** Nút mở hộp chọn file; `accept` gồm cả đuôi lẫn MIME vì iOS cần cả hai. */
export function filePicker(label, { multiple = false, primary = false, accept = '.json,application/json', onfiles }) {
  const input = h('input', {
    type: 'file', accept, multiple, hidden: true,
    onchange: async () => {
      const files = [...input.files];
      input.value = '';
      if (files.length) await onfiles(files);
    },
  });
  return [h('button', { type: 'button', class: `btn ${primary ? 'primary' : ''}`, onclick: () => input.click() }, label), input];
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

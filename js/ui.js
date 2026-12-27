// Công cụ dựng giao diện. Nội dung luôn đi qua textContent nên dữ liệu nạp vào không chèn được HTML.
import { pixelIcon } from './pixels.js';
import { play } from './sfx.js';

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
  road: '<path d="M6 21V4M6 4.500h12l-3 3.800 3 3.700H6M3.500 21h5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  grammar: '<path d="M3.500 18L8 6h1.500L14 18M5.200 14h7.200M16.500 9h4M16.500 13h4M16.500 17h4"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9.500 13h5M9.500 17h5"/>',
  book: '<path d="M12 7c-2-2-5-2.500-8-1.500V19c3-1 6-.5 8 1.500M12 7c2-2 5-2.500 8-1.500V19c-3-1-6-.5-8 1.500M12 7v13.500"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  send: '<path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M5 12v8h14v-8"/>',
  save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5"/>',
  music: '<path d="M9 18V6l10-2v12M9 9.500l10-2M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>',
  practice: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/>',
  mic: '<path d="M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.5 11.500a6.500 6.500 0 0 0 13 0M12 18v3M8.500 21h7"/>',
  listen: '<path d="M4 15v-2a8 8 0 0 1 16 0v2M4 14.500h3.500V20H4zM16.500 14.500H20V20h-3.500z"/>',
  hear: '<path d="M4 10v4M8 6.500v11M12 9v6M16 4.500v15M20 10v4"/>',
  dictate: '<path d="M4 8.500v3M7.500 6v8M11 8.500v3M14 20h6M4 20h6M13 13l6-6 2 2-6 6-2.500.5z"/>',
  typing: '<path d="M3 6.500h18v11H3zM6.500 10h.01M10 10h.01M13.500 10h.01M17 10h.01M8 14h8"/>',
  judge: '<path d="M3 12.500l3.500 3.500L12 9.500M14.500 9.500l6 6M20.500 9.500l-6 6"/>',
  odd: '<path d="M4 4.500h6v6H4zM14 4.500h6v6h-6zM4 14.500h6v6H4z"/><circle cx="17" cy="17.500" r="3.200" fill="currentColor"/>',
  flip: '<path d="M3.500 5h7.500v14H3.500zM13.500 5H21v14h-7.500zM5.800 12h3M17.200 9.500l1.800 2.500-1.800 2.500-1.800-2.500z"/>',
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
sprout: '<path stroke="#5a7f2a" stroke-width="2.200" d="M12 20.500V11"/><g stroke="#2f7a3f" stroke-width="1.500"><path fill="#8fdc7c" d="M12 12.500C12 7.500 9 4.800 3 4.500c0 5.500 3 8 9 8z"/><path fill="#5cc06c" d="M12 15.500c0-4 2.800-6.500 9-6.500 0 4.800-3.200 6.500-9 6.500z"/></g><path stroke="#a5713f" stroke-width="2.200" d="M7.500 20.800h9"/>',
  gold: '<circle cx="12" cy="12" r="8.800" fill="#f7c244" stroke="#9a6200" stroke-width="1.600"/><circle cx="12" cy="12" r="4.800" stroke="#9a6200" stroke-width="1.600"/>',
  gem: '<path fill="#6fd0ee" stroke="#125f7d" stroke-width="1.600" d="M7.500 4.500h9L21 10l-9 10.500L3 10z"/><path stroke="#125f7d" stroke-width="1.600" d="M3 10h18M9 10l3 10.500L15 10"/>',
  swap: '<path d="M4 8.500h13M13.500 5l3.500 3.500-3.500 3.500M20 15.500H7M10.500 12l-3.500 3.500 3.500 3.500"/>',
  leave: '<path d="M4 8h16v11.500H4zM9 8V4.500h6V8M4 13h6M14 13h6M10 11.500h4v3h-4z"/>',
  double: '<path d="M3.500 9.500l6 8M9.500 9.500l-6 8M13.500 9c.3-3.500 7-3.500 7 .3 0 2.700-7 4.200-7 8.200h7.200"/>',
  sprint: '<circle cx="12" cy="13.500" r="7"/><path d="M12 13.500V9.500M9.500 3h5M12 3v3.500M18 6.500l1.500 1.500"/>',
  cross: '<path d="M9.200 3.500h5.600v17H9.200zM3.500 9.200h17v5.600h-17z"/>',
  hint: '<path d="M9.500 18h5M10.500 21h3M9.300 15.500c0-1.200-.4-2-1.300-2.900a5.600 5.600 0 1 1 8 0c-.9.900-1.300 1.700-1.300 2.900z"/>',
  party: '<path d="M4 20l4-10.500 6.500 6.500zM14 3.500v3M20.500 10h-3M19 4.500l-3.500 3.500M17 14.500l2.500 1M9.500 7l-1-2.500"/>',
  erase: '<path d="M9 5.500h11.500v13H9L3.500 12zM12 9.500l5 5M17 9.500l-5 5"/>',
  ticket: '<path fill="#ff8db4" stroke="#8c2750" stroke-width="1.600" stroke-linejoin="round" d="M3 6.500h18V10a2 2 0 0 0 0 4v3.500H3V14a2 2 0 0 0 0-4z"/><path stroke="#8c2750" stroke-width="1.500" stroke-dasharray="2 2" d="M15.500 7.500v9"/><path fill="#fff" stroke="none" d="M9.300 8.700l1 2.100 2.300.3-1.700 1.600.4 2.300-2-1.100-2 1.100.4-2.300L6 11.100l2.300-.3z"/>',
  xp: '<path fill="#cdb0ff" stroke="#5a35a0" stroke-width="1.600" d="M13.500 2.500L4.800 13.500h5.700L9 21.500l9.700-11.800h-6z"/>',
  heart: '<path fill="#f4647d" stroke="#8c2740" stroke-width="1.600" d="M12 20.200C5.500 15.500 3 12 3 8.700a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.300-2.500 6.800-9 11.500z"/>',
  lost: '<path stroke-width="1.600" stroke-dasharray="2.500 2.800" d="M12 20.200C5.500 15.500 3 12 3 8.700a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.300-2.500 6.800-9 11.500z"/>',
  bug: '<path d="M8 10.500a4 4 0 0 1 8 0v4.500a4 4 0 0 1-8 0zM8.500 5l1.800 2.300M15.500 5l-1.800 2.300M8 11.500H4M20 11.500h-4M8 15l-3.500 2.500M16 15l3.500 2.500M12 7v12"/>',
  sword: '<path d="M19.500 4.500l-9.700 9.700M19.500 4.500h-4.200l-8 8 4.200 4.200 8-8zM5 13l6 6M7.300 16.700L4 20"/>',
  // Vật phẩm và đòn liên tiếp, có màu riêng.
  shield: '<path fill="#7fb2f5" stroke="#234f8f" stroke-width="1.600" stroke-linejoin="round" d="M12 3l7.500 2.700v5.800c0 4.700-3.200 7.800-7.500 9.700-4.300-1.900-7.500-5-7.500-9.700V5.700z"/><path stroke="#234f8f" stroke-width="1.600" d="M12 7v9.500M8 11h8"/>',
  lens: '<path stroke="#8a5a2b" stroke-width="3.200" d="M15 15l5.500 5.500"/><circle cx="10" cy="10" r="6.300" fill="#d8f0ff" stroke="#35506a" stroke-width="1.800"/><path stroke="#fff" stroke-width="1.800" d="M6.800 9.500a3.400 3.400 0 0 1 2.700-2.700"/>',
  candy: '<path fill="#ffb6d0" stroke="#9c3463" stroke-width="1.500" stroke-linejoin="round" d="M7 9L2.500 6.500v11L7 15zM17 9l4.500-2.500v11L17 15z"/><circle cx="12" cy="12" r="5.400" fill="#ff7eac" stroke="#9c3463" stroke-width="1.600"/><path stroke="#fff" stroke-width="1.500" d="M9.500 14.500c0-3 2-4.500 5-5"/>',
  combo: '<path fill="#ff9142" stroke="#8f3d0a" stroke-width="1.600" stroke-linejoin="round" d="M12.500 2.500c.6 3.600 5.700 6 5.700 11.300a6.200 6.200 0 0 1-12.400 0c0-2.600 1.500-4 2.400-5.800.9 1 1.400 1.800 1.600 3 1.700-2.200 2.900-5 2.700-8.500z"/><path fill="#ffd24a" stroke="none" d="M12.200 12.500c.4 1.700 2.300 2.300 2.300 4.300a2.500 2.500 0 0 1-5 0c0-1.800 1.700-2.500 2.700-4.300z"/>',
  home: '<path d="M3.5 11.5L12 4l8.500 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>',
  bag: '<path d="M5 9.500h14V20H5zM9 9.500V7.500a3 3 0 0 1 6 0v2M5 13.500h14M12 12.500v2.500"/>',
  walk: '<circle cx="13" cy="4.500" r="1.800"/><path d="M12.500 9l-1.500 5 3.500 2.500.5 4.500M11 14l-2 3-3 3M12.500 9l-3.500 1.500-1.500 3M12.500 9l2.500 3 3 .5"/>',
  pass: '<path d="M4 7h16v11H4zM8.500 11a1.500 1.500 0 1 0 .1 0M13 11h4M13 14.500h4M10 4h4v3h-4z"/>',
  town: '<path d="M3.500 20.500V10l4.500-3.500L12.500 10v10.500M12.500 7V4H20v16.500M2.500 20.500h19M7 20.500v-4h2.500v4M15.500 8h1.500M15.500 12h1.500M15.500 16h1.500"/>',
  lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2"/>',
  // Sáu huy hiệu.
  star: '<path fill="#ffd24a" stroke="#9a6200" stroke-width="1.600" d="M12 3l2.700 5.700 6.200.8-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.8z"/>',
  clover: '<path stroke="#1f6b3a" stroke-width="1.800" d="M12 12c.2 3.500 1.200 6.300 3.500 8.500"/><g fill="#62c47c" stroke="#1f6b3a" stroke-width="1.500"><circle cx="8.300" cy="8.300" r="3.700"/><circle cx="15.700" cy="8.300" r="3.700"/><circle cx="8.300" cy="14.200" r="3.500"/><circle cx="15.700" cy="14.200" r="3.500"/></g><circle cx="12" cy="11.300" r="1.700" fill="#62c47c" stroke="none"/>',
  owl: '<path fill="#b98ae0" stroke="#5a2f86" stroke-width="1.600" d="M5.200 4l3.600 2.200h6.400L18.800 4v10a6.800 6.800 0 0 1-13.600 0z"/><g fill="#fff" stroke="#5a2f86" stroke-width="1.400"><circle cx="9" cy="11" r="2.700"/><circle cx="15" cy="11" r="2.700"/></g><g fill="#2d1547" stroke="none"><circle cx="9.300" cy="11" r="1.200"/><circle cx="14.700" cy="11" r="1.200"/></g><path fill="#ffb03a" stroke="none" d="M10.900 13.500h2.200L12 15.800z"/>',
  rocket: '<path fill="#ff9142" stroke="none" d="M9.800 16h4.400L12 21.800z"/><path fill="#f06464" stroke="#8c2740" stroke-width="1.500" d="M7.800 10.500L4.500 15v2.500l4-1.500zM16.200 10.500l3.300 4.500v2.500l-4-1.500z"/><path fill="#e9edff" stroke="#3b4a8f" stroke-width="1.600" d="M12 2.500c3.600 2.800 4.600 6.500 4.200 13.500H7.800c-.4-7 .6-10.700 4.200-13.500z"/><circle cx="12" cy="9.300" r="1.900" fill="#5aa9f2" stroke="#3b4a8f" stroke-width="1.400"/>',
  chest: '<path fill="#cd7c3d" stroke="#6e3a14" stroke-width="1.500" d="M3.500 11V8.500C3.500 6 5 4.500 7.500 4.500h9C19 4.500 20.500 6 20.500 8.500V11z"/><path fill="#b86a32" stroke="#6e3a14" stroke-width="1.500" d="M3.500 11h17v8h-17z"/><rect x="9.800" y="9" width="4.400" height="5" rx="1.100" fill="#ffc93c" stroke="#6e3a14" stroke-width="1.200"/>',
  cup: '<path stroke="#9a6200" stroke-width="1.700" d="M7.200 5.500H4c0 3.600 1.300 5.300 3.900 5.600M16.800 5.500H20c0 3.600-1.300 5.300-3.900 5.600M12 14.500V18"/><path fill="#ffd24a" stroke="#9a6200" stroke-width="1.600" d="M7 3.500h10v6a5 5 0 0 1-10 0zM8 18h8v2.800H8z"/>',
  plane: '<path fill="#7fb8f0" stroke="#22457e" stroke-width="1.600" d="M10.300 3.600c.5-1.500 2.900-1.500 3.400 0l.5 5.200 6.800 4.400v2.300l-6.800-1.900-.5 4.200 2 1.700v1.500L12 20l-3.700 1v-1.500l2-1.700-.5-4.200L3 15.500v-2.300l6.800-4.400z"/>',
  mug: '<path stroke="#6b4423" stroke-width="1.800" d="M16.500 10.500h1.700a2.600 2.600 0 0 1 0 5.200h-1.700M8 3.500c-.8 1 .8 1.800 0 3M12 3.500c-.8 1 .8 1.800 0 3"/><path fill="#e9b872" stroke="#6b4423" stroke-width="1.600" d="M4 9h12.500v7.500A3.500 3.500 0 0 1 13 20H7.500A3.500 3.500 0 0 1 4 16.500z"/>',
  bulb: '<path fill="#ffe066" stroke="#8a6500" stroke-width="1.600" d="M12 3a6.300 6.300 0 0 0-3.700 11.400c.6.500.9 1.200.9 2h5.600c0-.8.300-1.500.9-2A6.300 6.300 0 0 0 12 3z"/><path stroke="#5a607a" stroke-width="1.800" d="M9.500 18.600h5M10.500 21h3"/>',
  fire: '<path fill="#ff8a3c" stroke="#a3341a" stroke-width="1.600" d="M12.500 2.800c.6 3.400 5.700 5.600 5.700 11a6.200 6.200 0 0 1-12.400 0c0-2.400 1.200-4 2.500-5.200.2 1.400.8 2.200 1.700 2.600-.3-3.400.7-6.400 2.500-8.400z"/><path fill="#ffd84d" stroke="none" d="M12 12.500c1.600 1.300 2.700 2.400 2.700 4a2.700 2.700 0 0 1-5.400 0c0-1.600 1.100-2.500 2.700-4z"/>',
  crown: '<path fill="#ffc53d" stroke="#8f5600" stroke-width="1.600" d="M4 18.800L3.200 8l4.900 3.900L12 4.800l3.900 7.100L20.800 8 20 18.800z"/><circle cx="12" cy="14.800" r="1.600" fill="#f0567a" stroke="none"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5"/>',
};
/** Trang đang mở có thuộc phần trò chơi không, xem `skin` trong js/app.js. */
export const inGame = () => document.body.dataset.skin === 'game';
/** Biểu tượng. Trong phần trò chơi thì dùng bản điểm ảnh, nếu hình đó có. */
export function icon(name) {
  const pixel = inGame() && pixelIcon(name);
  if (pixel) return pixel;
  const template = document.createElement('template');
  template.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; // chỉ dùng hằng số ở trên
  return template.content.firstChild;
}

/** Phần tử SVG vẽ bằng số liệu. */
export function svg(tag, props, ...children) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(props)) el.setAttribute(key, value);
  el.append(...children.flat(Infinity).filter(Boolean));
  return el;
}

/** Tên không có dấu tiếng Việt thì được dùng phông điểm ảnh trong phần trò chơi. */
export const latin = (text) => (/^[\x20-\x7e]+$/.test(text) ? 'latin' : null);

/** Mảng màu đầu màn hình và phần nội dung bên dưới. */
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

export const COINS = { gold: 'vàng', gem: 'kim cương', sprout: 'ngày liên tiếp', xp: 'điểm kinh nghiệm', ticket: 'vé quay' };
/** Một con số có hình đồng vàng, kim cương, mầm cây hoặc tia chớp (điểm kinh nghiệm) đứng trước. `n` cũng có thể là một khoảng, như "1–10". */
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

/**
 * Thanh đếm ngược: { el, stop }. Hết giờ thì gọi `onend` một lần. Tự dừng khi không còn trên màn hình.
 */
export function fuse(seconds, onend) {
  let beat = seconds;
  const end = Date.now() + seconds * 1000;
  const bar = h('i');
  const text = h('b', null, `${seconds} giây`);
  const el = h('div', { class: 'fuse', role: 'timer' }, h('span', { class: 'fuse-bar', 'aria-hidden': 'true' }, bar), text);
  let shown = false;
  const timer = setInterval(() => {
    if (!el.isConnected) { if (shown) clearInterval(timer); return; }
    shown = true;
    const left = Math.max(0, end - Date.now());
    bar.style.width = `${left / seconds / 10}%`;
    const now = Math.ceil(left / 1000);
    if (now < beat && now <= 5 && now) play('tick', { left: now }); // năm giây cuối thì nghe tích tắc
    beat = now;
    text.textContent = `${now} giây`;
    el.classList.toggle('late', left < Math.min(5000, seconds * 400));
    if (!left) { clearInterval(timer); onend(); }
  }, 100);
  return { el, stop: () => clearInterval(timer) };
}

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

/** Hỏi chọn trong một hoặc vài danh sách. `fields`: [{ name, label, options: [[giá trị, chữ]] }]. Trả về { name: giá trị }, hoặc null khi hủy. */
export function askChoices({ title, body, fields, action }) {
  return new Promise((resolve) => {
    let answer = null;
    const lists = fields.map(({ name, options }) => h('select', { id: `ask-${name}`, name }, options.map(([value, text]) => h('option', { value }, text))));
    const dialog = h('dialog', { 'aria-label': title },
      h('form', { method: 'dialog', class: 'stack', onsubmit: () => { answer = Object.fromEntries(lists.map((el) => [el.name, el.value])); } },
        h('h2', null, title), h('p', null, body),
        fields.map(({ name, label }, i) => h('div', { class: 'field' }, h('label', { for: `ask-${name}`, class: 'small' }, label), lists[i])),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, 'Hủy'), h('button', { class: 'btn primary' }, action))));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(answer); });
    document.body.append(dialog);
    dialog.showModal();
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

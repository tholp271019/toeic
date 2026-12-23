// Trạng thái trong bộ nhớ, luôn ghi xuống IndexedDB trước rồi mới cập nhật.
import * as db from './db.js';
import { validateUnit, validateIndex, validateBackup } from './validate.js';

export const units = new Map();
export const cards = new Map();
export const answers = new Map();

const fill = (map, rows, key) => {
  map.clear();
  for (const row of rows) map.set(row[key], row);
};

export async function loadState() {
  const [u, c, a] = await Promise.all(['units', 'cards', 'answers'].map(db.getAll));
  fill(units, u, 'unit_id');
  fill(cards, c, 'id');
  fill(answers, a, 'id');
}

export const sortedUnits = () =>
  [...units.values()].sort((a, b) => a.unit_id.localeCompare(b.unit_id, 'en', { numeric: true }));

export async function saveCard(card) {
  await db.put('cards', card);
  cards.set(card.id, card);
}

export async function saveAnswer(answer) {
  await db.put('answers', answer);
  answers.set(answer.id, answer);
}

export async function deleteUnit(id) {
  await db.remove('units', id);
  units.delete(id);
}

function parseJson(text) {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (err) {
    throw new Error(`Không phải JSON hợp lệ (${err.message})`);
  }
}

// Kiểm tra rồi mới lưu. Trả về một dòng báo cáo; phần bị lỗi không thay đổi dữ liệu đang có.
export async function addUnit(name, unit, loadedNow = new Set()) {
  const errors = validateUnit(unit, [...units.values()]);
  if (!errors.length && loadedNow.has(unit.unit_id)) {
    errors.push(`unit_id "${unit.unit_id}" trùng với một file khác vừa nạp`);
  }
  if (errors.length) return { name, errors };
  const replaced = units.has(unit.unit_id);
  await db.put('units', unit);
  units.set(unit.unit_id, unit);
  loadedNow.add(unit.unit_id);
  return { name, unit, replaced, errors: [] };
}

async function attempt(name, work) {
  try {
    return await work();
  } catch (err) {
    return { name, errors: [err.message || String(err)] };
  }
}

// File gộp nhiều phần: { "units": [ {...}, {...} ] }. File index thì chứa tên file (chuỗi), không phải đối tượng.
const isBundle = (data) => Array.isArray(data?.units) && !('cards' in data)
  && data.units.some((u) => u !== null && typeof u === 'object');

/** Mọi phần đang có, gộp vào một file để nạp trên máy khác. Không kèm tiến độ. */
export const makeBundle = () => ({ units: sortedUnits() });

export async function importFiles(files) {
  const loadedNow = new Set();
  const report = [];
  for (const file of files) {
    const read = await attempt(file.name, async () => ({ data: parseJson(await file.text()) }));
    if (read.errors) {
      report.push(read);
    } else if (isBundle(read.data)) {
      for (const [i, unit] of read.data.units.entries()) {
        const name = unit?.unit_id || `${file.name}, phần thứ ${i + 1}`;
        report.push(await attempt(name, () => addUnit(name, unit, loadedNow)));
      }
    } else {
      report.push(await attempt(file.name, () => addUnit(file.name, read.data, loadedNow)));
    }
  }
  return report;
}

async function fetchJson(url) {
  let res;
  try {
    res = await fetch(url, { cache: 'no-cache' });
  } catch {
    throw new Error('Không tải được. Kiểm tra mạng, địa chỉ, hoặc máy chủ có cho phép truy cập (CORS) không');
  }
  if (!res.ok) throw new Error(`Máy chủ trả về lỗi ${res.status}`);
  return parseJson(await res.text());
}

const fileName = (url) => decodeURIComponent(new URL(url).pathname.split('/').pop()) || url;

/** `address` trỏ tới file index, hoặc thẳng tới một file phần. */
export async function importFromUrl(address) {
  const loadedNow = new Set();
  const first = await attempt(address, async () => {
    let url;
    try {
      url = new URL(address, document.baseURI).href;
    } catch {
      throw new Error('Địa chỉ không hợp lệ');
    }
    return { url, data: await fetchJson(url) };
  });
  if (first.errors) return [first];

  const { url, data } = first;
  if (data?.unit_id !== undefined) return [await attempt(fileName(url), () => addUnit(fileName(url), data, loadedNow))];

  const errors = validateIndex(data);
  if (errors.length) return [{ name: fileName(url), errors }];

  const report = [];
  for (const entry of data.units) {
    report.push(await attempt(entry, async () => addUnit(entry, await fetchJson(new URL(entry, url).href), loadedNow)));
  }
  return report;
}

export const makeBackup = () => ({
  app: 'toeic-pwa',
  version: 1,
  exported_at: new Date().toISOString(),
  units: sortedUnits(),
  cards: [...cards.values()],
  answers: [...answers.values()],
});

/** Đọc và kiểm tra bản sao lưu, chưa ghi gì. */
export async function readBackup(file) {
  const data = parseJson(await file.text());
  return { data, errors: validateBackup(data) };
}

export async function restoreBackup(data) {
  await db.replaceAll(data);
  await loadState();
}

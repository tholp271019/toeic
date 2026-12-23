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

/** Đưa một từ về trạng thái chưa học. */
export async function removeCard(id) {
  await db.remove('cards', id);
  cards.delete(id);
}

export async function saveAnswer(answer) {
  await db.put('answers', answer);
  answers.set(answer.id, answer);
}

export async function deleteUnits(ids) {
  await db.swapUnits(ids, []);
  for (const id of ids) units.delete(id);
}

/** Đặt tên sách cho nhiều phần. Đặt trùng tên một bộ đang có là gộp vào bộ đó. */
export async function setBook(ids, book) {
  if (!ids.length) return;
  const list = ids.map((id) => ({ ...units.get(id), book }));
  await db.swapUnits([], list);
  for (const unit of list) units.set(unit.unit_id, unit);
}

function parseJson(text) {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (err) {
    throw new Error(`Không phải JSON hợp lệ (${err.message})`);
  }
}

/**
 * Lưu nhiều phần trong một giao dịch: hợp lệ hết thì mới ghi, nên không bao giờ dở dang.
 * Phần nạp lại mà không ghi tên sách thì giữ tên sách đang có.
 * `remove`: các phần được thay thế. Tiến độ gắn với id của từ, nên không mất khi từ chuyển sang phần khác.
 * Trả về báo cáo cho từng phần; có lỗi thì chỉ gồm các phần lỗi.
 */
export async function saveUnits(list, { remove = [], loadedNow = new Set(), names = [] } = {}) {
  const gone = remove.filter((id) => units.has(id));
  const incoming = new Set(list.map((u) => u?.unit_id));
  const kept = [...units.values()].filter((u) => !gone.includes(u.unit_id) && !incoming.has(u.unit_id));
  const good = [];
  const bad = [];
  list.forEach((unit, i) => {
    const errors = validateUnit(unit, [...kept, ...good]);
    if (!errors.length && (loadedNow.has(unit.unit_id) || good.some((g) => g.unit_id === unit.unit_id))) {
      errors.push(`unit_id "${unit.unit_id}" trùng với một phần khác vừa nạp`);
    }
    if (errors.length) bad.push({ name: names[i] ?? unit?.unit_id ?? `phần thứ ${i + 1}`, errors });
    else good.push(!unit.book && units.get(unit.unit_id)?.book ? { ...unit, book: units.get(unit.unit_id).book } : unit);
  });
  if (bad.length) return bad;

  const report = good.map((unit, i) => ({ name: names[i] ?? unit.unit_id, unit, replaced: units.has(unit.unit_id), errors: [] }));
  await db.swapUnits(gone, good);
  for (const id of gone) units.delete(id);
  for (const unit of good) {
    units.set(unit.unit_id, unit);
    loadedNow.add(unit.unit_id);
  }
  if (gone.length && report.length) report[0].removed = gone.length;
  return report;
}

const addUnit = async (name, unit, loadedNow) => (await saveUnits([unit], { loadedNow, names: [name] }))[0];

async function attempt(name, work) {
  try {
    return await work();
  } catch (err) {
    return { name, errors: [err.message || String(err)] };
  }
}

// File gộp nhiều phần: { "units": [ {...}, {...} ] }, có thể kèm "replaces": [các unit_id cũ cần thay].
// File index thì chứa tên file (chuỗi), không phải đối tượng.
const isBundle = (data) => Array.isArray(data?.units) && !('cards' in data)
  && data.units.some((u) => u !== null && typeof u === 'object');

/** Mọi phần đang có, gộp vào một file để nạp trên máy khác. Không kèm tiến độ. */
export const makeBundle = (list = sortedUnits()) => ({ units: list });

export async function importFiles(files) {
  const loadedNow = new Set();
  const report = [];
  for (const file of files) {
    const read = await attempt(file.name, async () => ({ data: parseJson(await file.text()) }));
    if (read.errors) {
      report.push(read);
    } else if (isBundle(read.data)) {
      const remove = Array.isArray(read.data.replaces) ? read.data.replaces : [];
      report.push(...[await attempt(file.name, () => saveUnits(read.data.units, { remove, loadedNow }))].flat());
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

const sameUnit = (a, b) => a.title === b.title && a.vocabulary.length === b.vocabulary?.length
  && a.vocabulary.every((v, i) => v.id === b.vocabulary[i].id && v.word === b.vocabulary[i].word);

/**
 * `address` trỏ tới file index, hoặc thẳng tới một file phần.
 * `updateOnly`: chỉ cập nhật phần đang có và đúng là bản cũ của phần đó, không đụng tới phần khác.
 */
export async function importFromUrl(address, { updateOnly = false } = {}) {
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
    const row = await attempt(entry, async () => {
      const unit = await fetchJson(new URL(entry, url).href);
      const old = units.get(unit?.unit_id);
      if (updateOnly && !(old && sameUnit(old, unit))) return null;
      return addUnit(entry, updateOnly && old.book ? { ...unit, book: old.book } : unit, loadedNow);
    });
    if (row) report.push(row);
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

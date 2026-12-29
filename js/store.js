// Trạng thái trong bộ nhớ, luôn ghi xuống IndexedDB trước rồi mới cập nhật.
import { filesOf } from './books.js';
import * as db from './db.js';
import { newWallet, openWallet } from './game.js';
import { validateUnit, validateIndex, validateBackup } from './validate.js';
import { isZip, listZip } from './zip.js';

export const units = new Map();
export const cards = new Map();
export const answers = new Map();
/** Nhật ký từng ngày học, theo khóa "2026-12-25". */
export const days = new Map();
/** Sổ từ vựng: các từ người học tự lưu, xem js/notes.js. */
export const notes = new Map();
/** Vàng, kim cương, thẻ giữ chuỗi và những thứ đã đổi. */
export let wallet = newWallet();
/** Tên các file nghe và hình đang có. Nội dung chỉ đọc khi cần. */
export const media = new Set();

const fill = (map, rows, key) => {
  map.clear();
  for (const row of rows) map.set(row[key], row);
};

export async function loadState() {
  const [u, c, a, d, [w], n, m] = await Promise.all([...['units', 'cards', 'answers', 'days', 'wallet', 'notes'].map(db.getAll), db.getKeys('media')]);
  fill(units, u, 'unit_id');
  fill(cards, c, 'id');
  fill(answers, a, 'id');
  fill(days, d, 'day');
  fill(notes, n, 'id');
  wallet = openWallet(w);
  media.clear();
  for (const name of m) media.add(name);
}

const MEDIA_TYPES = {
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
};
const mediaType = (name) => MEDIA_TYPES[name.split('.').pop().toLowerCase()];

/** Một file nghe hoặc hình, dạng Blob. */
export async function readMedia(name) {
  const file = await db.get('media', name);
  if (!file) throw new Error(`Không có file ${name}`);
  return new Blob([file.data], { type: mediaType(name) });
}

export const mediaOf = (questions) => [...new Set(questions.flatMap(filesOf))];
export const missingMedia = (questions) => mediaOf(questions).filter((name) => !media.has(name));

/** File nghe và hình không còn câu nào dùng, khi danh sách phần là `list`. */
function unusedMedia(list) {
  const used = new Set(mediaOf(list.flatMap((u) => u.questions)));
  return [...media].filter((name) => !used.has(name));
}

export const sortedUnits = () =>
  [...units.values()].sort((a, b) => a.unit_id.localeCompare(b.unit_id, 'en', { numeric: true }));

/**
 * Lưu tiến độ trong một giao dịch, để thẻ, nhật ký ngày và ví không bao giờ lệch nhau.
 * `forget`: id các từ đưa về trạng thái chưa học.
 */
export async function saveProgress({ cards: newCards = [], answers: newAnswers = [], days: newDays = [], wallet: newPurse, forget = [] }) {
  await db.change({
    put: { cards: newCards, answers: newAnswers, days: newDays, wallet: newPurse ? [newPurse] : [] },
    drop: { cards: forget },
  });
  for (const card of newCards) cards.set(card.id, card);
  for (const id of forget) cards.delete(id);
  for (const answer of newAnswers) answers.set(answer.id, answer);
  for (const day of newDays) days.set(day.day, day);
  if (newPurse) wallet = newPurse;
}

/** Thêm từ vào sổ, hoặc sửa từ đang có trong sổ. */
export async function saveNote(note) {
  await db.change({ put: { notes: [note] } });
  notes.set(note.id, note);
}
/** Xóa từ khỏi sổ. Từ chỉ có trong sổ thì xóa luôn lịch ôn của nó. */
export async function dropNote(id) {
  const lone = ![...units.values()].some((unit) => unit.vocabulary.some((word) => word.id === id));
  await db.change({ drop: { notes: [id], ...(lone && { cards: [id] }) } });
  notes.delete(id);
  if (lone) cards.delete(id);
}

export async function deleteUnits(ids) {
  const drop = unusedMedia([...units.values()].filter((u) => !ids.includes(u.unit_id)));
  await db.swapUnits(ids, [], { drop });
  for (const id of ids) units.delete(id);
  for (const name of drop) media.delete(name);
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
 * `files`: file nghe và hình đi kèm, [{ name, data }]. Chỉ giữ các file có câu hỏi dùng tới.
 * Trả về báo cáo cho từng phần; có lỗi thì chỉ gồm các phần lỗi.
 */
export async function saveUnits(list, { remove = [], loadedNow = new Set(), names = [], files = [] } = {}) {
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
  const wanted = new Set(mediaOf(good.flatMap((u) => u.questions)));
  const fresh = files.filter((file) => wanted.has(file.name));
  const drop = unusedMedia([...kept, ...good]);
  await db.swapUnits(gone, good, { media: fresh, drop });
  for (const name of drop) media.delete(name);
  for (const file of fresh) media.add(file.name);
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

/** File index: chỉ liệt kê tên file, không có nội dung. */
const isIndex = (data) => Array.isArray(data?.units) && data.units.length > 0 && data.units.every((name) => typeof name === 'string');

/** Mọi phần đang có, gộp vào một file để nạp trên máy khác. Không kèm tiến độ. */
export const makeBundle = (list = sortedUnits()) => ({ units: list });

/** Gói ZIP: các file JSON trong gói được gộp làm một lần nạp, kèm file nghe và hình. */
async function readPackage(file) {
  const list = await listZip(file);
  const texts = list.filter((entry) => /\.json$/i.test(entry.name));
  if (!texts.length) throw new Error('Trong file ZIP không có file JSON nào');
  const parts = [];
  for (const entry of texts) {
    const data = parseJson(new TextDecoder().decode(await entry.read()));
    if (!isIndex(data)) parts.push(data); // các phần nằm ngay trong gói nên không cần danh sách tên
  }
  if (!parts.length) throw new Error('File ZIP chỉ có danh sách tên, không có nội dung các phần');
  const files = [];
  for (const entry of list) if (mediaType(entry.name)) files.push({ name: entry.name, data: await entry.read() });
  return {
    units: parts.flatMap((data) => (isBundle(data) ? data.units : [data])),
    replaces: parts.flatMap((data) => (Array.isArray(data?.replaces) ? data.replaces : [])),
    files,
  };
}

/** Lưu file nghe và hình trong một file ZIP. Chỉ nhận file có tên bắt đầu bằng `folder` và có câu hỏi dùng tới. */
export async function addMedia(zip, folder) {
  const wanted = new Set(mediaOf([...units.values()].flatMap((u) => u.questions)));
  const files = [];
  for (const entry of await listZip(zip)) {
    if (entry.name.startsWith(folder) && mediaType(entry.name) && wanted.has(entry.name)) files.push({ name: entry.name, data: await entry.read() });
  }
  await db.change({ put: { media: files } });
  for (const file of files) media.add(file.name);
}

export async function importFiles(files) {
  const loadedNow = new Set();
  const report = [];
  for (const file of files) {
    const read = await attempt(file.name, async () => ({ data: await isZip(file) ? await readPackage(file) : parseJson(await file.text()) }));
    if (read.errors) {
      report.push(read);
    } else if (isBundle(read.data)) {
      const remove = Array.isArray(read.data.replaces) ? read.data.replaces : [];
      report.push(...[await attempt(file.name, () => saveUnits(read.data.units, { remove, loadedNow, files: read.data.files }))].flat());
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
  days: [...days.values()],
  wallet: [wallet],
  notes: [...notes.values()],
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

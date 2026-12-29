// Các gói bài học đi kèm app: app tự tải phần chữ, còn file nghe và hình của gói nào thì tải khi cần tới gói đó.
// goi/index.json liệt kê các gói: { id, name, kind, units, rev, text, size } và, khi gói có phần nghe, { media, mediaRev, mediaSize, folder }.
// `rev`, `mediaRev`: mã của nội dung, đổi thì máy tải lại. `folder`: đầu tên của mọi file nghe và hình trong gói.
import * as store from './store.js';

const INDEX_URL = 'goi/index.json';
const KEY = 'toeic.packs';
const LIGHT = 2.5e6; // byte: phần nghe nhẹ hơn mức này thì tải luôn, để máy mới có hình cho Part 1
const OWN_BOOK = /^TOEIC tự soạn\b/; // tên bộ của các gói từng nạp tay

const empty = () => ({ list: [], rev: {}, media: {} });
/** `list`: danh sách gói lần xem gần nhất, để dùng khi không có mạng. `rev`, `media`: mã nội dung đã tải của từng gói. */
let memo = empty();
try {
  memo = { ...memo, ...JSON.parse(localStorage.getItem(KEY)) };
} catch { /* chưa có gì, hoặc dữ liệu hỏng thì xem lại từ đầu */ }
const remember = () => {
  try { localStorage.setItem(KEY, JSON.stringify(memo)); } catch { /* hết chỗ thì lần sau xem lại */ }
};

const text = (value) => typeof value === 'string' && value.length > 0;
/** Chỉ nhận các dòng đúng dạng và nằm trong thư mục goi/. */
export const readIndex = (data) => (Array.isArray(data?.goi) ? data.goi : []).filter((pack) => text(pack?.id) && text(pack.name) && text(pack.rev)
  && Array.isArray(pack.units) && pack.units.length > 0 && pack.units.every(text)
  && [pack.text, ...(pack.media ? [pack.media] : [])].every((path) => /^goi\/[\w.-]+$/.test(path))
  && (!pack.media || (text(pack.folder) && text(pack.mediaRev))));

/**
 * Việc cần làm với phần chữ của một gói: 'new' là tải cả gói, 'update' là chỉ cập nhật các phần còn giữ, '' là không làm gì.
 * Gói đã tải mà nay không còn phần nào là do người học xóa, nên không tải lại.
 */
export function need(pack, rev, has) {
  if (!rev) return 'new';
  return rev !== pack.rev && pack.units.some(has) ? 'update' : '';
}

export const packs = () => memo.list;
const has = (id) => store.units.has(id);
export const isRemoved = (pack) => Boolean(memo.rev[pack.id]) && !pack.units.some(has);
export const isHere = (pack) => pack.units.some(has);
/** Gói chứa file nghe hoặc hình này. */
export const packOfFile = (name) => memo.list.find((pack) => pack.media && name.startsWith(pack.folder));

/** Gói có phần nghe mà máy chưa có đủ, hoặc có bản mới hơn. */
export function lacksMedia(pack) {
  if (!pack.media) return false;
  if (memo.media[pack.id] && memo.media[pack.id] !== pack.mediaRev) return true;
  return store.missingMedia(pack.units.flatMap((id) => store.units.get(id)?.questions ?? [])).length > 0;
}
/** Các gói phải tải phần nghe thì mới làm được những câu này như trong đề. */
export const packsFor = (questions) => [...new Set(store.mediaOf(questions).map(packOfFile))].filter((pack) => pack && lacksMedia(pack));

/** Tải một file, báo số byte đã nhận. */
async function download(url, onbytes) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Máy chủ trả về lỗi ${res.status}`);
  if (!onbytes || !res.body) return res.blob();
  const reader = res.body.getReader();
  const parts = [];
  for (let got = 0; ;) {
    const { done, value } = await reader.read();
    if (done) return new Blob(parts);
    parts.push(value);
    onbytes(got += value.length);
  }
}

/** Tải và lưu phần chữ của một gói. Tiến độ học gắn với mã của từ và câu nên không mất. */
async function loadText(pack, work) {
  const { units } = JSON.parse(await (await download(pack.text)).text());
  const list = units.filter(({ unit_id: id }) => pack.units.includes(id) && (work === 'new' || has(id))).map((unit) => {
    const book = store.units.get(unit.unit_id)?.book;
    return book && !OWN_BOOK.test(book) ? { ...unit, book } : unit; // người học đã đổi tên bộ thì giữ tên đó
  });
  const report = await store.saveUnits(list);
  const bad = report.find((row) => row.errors.length);
  if (bad) throw new Error(`${pack.name}: ${bad.errors[0]}`);
  memo.rev[pack.id] = pack.rev;
  remember();
}

let syncing = null;
/** Xem có gói mới hay bản mới không rồi tải phần chữ: { added, failed }. Không có mạng thì để lần sau. */
export function syncPacks() {
  syncing ??= (async () => {
    const result = { added: 0, failed: 0 };
    let list;
    try {
      list = readIndex(JSON.parse(await (await download(INDEX_URL)).text()));
    } catch {
      return { ...result, offline: true };
    }
    if (!list.length) return result;
    memo.list = list;
    remember();
    for (const pack of list) {
      const work = need(pack, memo.rev[pack.id], has);
      if (!work) continue;
      try {
        await loadText(pack, work);
        result.added += 1;
      } catch (err) {
        console.warn('Chưa tải được gói', pack.id, err);
        result.failed += 1;
      }
    }
    for (const pack of list) if (pack.mediaSize < LIGHT && isHere(pack) && lacksMedia(pack)) loadMedia(pack).catch(() => {});
    return result;
  })().finally(() => { syncing = null; });
  return syncing;
}

/** Lấy lại một gói mà người học đã xóa. */
export const bringBack = (pack) => loadText(pack, 'new');

const running = new Map(); // mã gói → { job, got, watchers }
/** Số byte phần nghe của gói đã nhận, khi đang tải. */
export const progressOf = (pack) => running.get(pack.id)?.got;
/** Tải phần nghe và hình của một gói. Gọi lại khi đang tải thì theo dõi chung lần tải đó. `onbytes(đã nhận)`. */
export function loadMedia(pack, onbytes = () => {}) {
  const now = running.get(pack.id);
  if (now) {
    now.watchers.add(onbytes);
    return now.job;
  }
  const state = { got: 0, watchers: new Set([onbytes]) };
  state.job = (async () => {
    const file = await download(pack.media, (got) => {
      state.got = got;
      for (const tell of state.watchers) tell(got);
    });
    await store.addMedia(file, pack.folder);
    memo.media[pack.id] = pack.mediaRev;
    remember();
  })().finally(() => running.delete(pack.id));
  running.set(pack.id, state);
  return state.job;
}

/** Sau khi khôi phục bản sao lưu: xem lại mọi gói từ đầu, vì các phần trên máy đã bị thay. */
export function forgetPacks() {
  memo = { ...empty(), list: memo.list };
  remember();
}

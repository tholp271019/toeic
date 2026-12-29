// Lớp mỏng bọc IndexedDB. Các kho: units (nội dung), cards (tiến độ thẻ), answers (kết quả quiz), media (file nghe và hình),
// days (nhật ký từng ngày học), wallet (một dòng: vàng, kim cương và các thứ đã đổi), notes (sổ từ vựng).
const DB_NAME = 'toeic-pwa';
const DB_VERSION = 4; // 2: thêm kho media; 3: thêm days và wallet; 4: thêm notes
const STORES = { units: 'unit_id', cards: 'id', answers: 'id', media: 'name', days: 'day', wallet: 'id', notes: 'id' };
const BACKED_UP = ['units', 'cards', 'answers', 'days', 'wallet', 'notes']; // file nghe và hình quá lớn cho bản sao lưu

let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      // Chỉ thêm kho còn thiếu, không đụng tới dữ liệu đang có.
      for (const [name, keyPath] of Object.entries(STORES)) {
        if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const reset = () => { opening = null; };
      db.onclose = reset;
      db.onversionchange = () => { db.close(); reset(); };
      resolve(db);
    };
    req.onerror = () => { opening = null; reject(req.error); };
  });
  return opening;
}

// iOS có thể ngắt kết nối khi app nằm nền lâu; mở lại một lần rồi mới báo lỗi.
async function begin(names, mode) {
  try {
    return (await open()).transaction(names, mode);
  } catch {
    opening = null;
    return (await open()).transaction(names, mode);
  }
}

// `work` chạy trong một giao dịch: hoặc tất cả được ghi, hoặc không gì thay đổi.
async function write(names, work) {
  const tx = await begin(names, 'readwrite');
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Không ghi được dữ liệu'));
    try {
      work(tx);
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

async function read(name, ask) {
  const tx = await begin([name], 'readonly');
  return new Promise((resolve, reject) => {
    const req = ask(tx.objectStore(name));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const getAll = (name) => read(name, (store) => store.getAll());
export const getKeys = (name) => read(name, (store) => store.getAllKeys());
export const get = (name, key) => read(name, (store) => store.get(key));

/** Ghi và xóa ở nhiều kho trong cùng một giao dịch. `put`: { tên kho: [dòng] }, `drop`: { tên kho: [khóa] }. */
export const change = ({ put = {}, drop = {} }) => write([...new Set([...Object.keys(put), ...Object.keys(drop)])], (tx) => {
  for (const [name, rows] of Object.entries(put)) for (const row of rows) tx.objectStore(name).put(row);
  for (const [name, keys] of Object.entries(drop)) for (const key of keys) tx.objectStore(name).delete(key);
});

/** Gỡ và ghi nhiều phần, kèm file nghe và hình của chúng: `media` để ghi, `drop` là tên các file cần xóa. */
export const swapUnits = (removeIds, list, { media = [], drop = [] } = {}) => write(['units', 'media'], (tx) => {
  const store = tx.objectStore('units');
  for (const id of removeIds) store.delete(id);
  for (const unit of list) store.put(unit);
  const files = tx.objectStore('media');
  for (const name of drop) files.delete(name);
  for (const file of media) files.put(file);
});

export const replaceAll = (data) => write(BACKED_UP, (tx) => {
  for (const name of BACKED_UP) {
    if (!data[name]) continue; // bản sao lưu cũ chưa có nhật ký, ví và sổ từ: giữ những gì đang có
    const store = tx.objectStore(name);
    store.clear();
    for (const row of data[name]) store.put(row);
  }
});

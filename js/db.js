// Lớp mỏng bọc IndexedDB. Ba kho: units (nội dung), cards (tiến độ thẻ), answers (kết quả quiz).
const DB_NAME = 'toeic-pwa';
const STORES = { units: 'unit_id', cards: 'id', answers: 'id' };

let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      for (const [name, keyPath] of Object.entries(STORES)) req.result.createObjectStore(name, { keyPath });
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

export async function getAll(name) {
  const tx = await begin([name], 'readonly');
  return new Promise((resolve, reject) => {
    const req = tx.objectStore(name).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const put = (name, value) => write([name], (tx) => tx.objectStore(name).put(value));
export const remove = (name, key) => write([name], (tx) => tx.objectStore(name).delete(key));

export const swapUnits = (removeIds, list) => write(['units'], (tx) => {
  const store = tx.objectStore('units');
  for (const id of removeIds) store.delete(id);
  for (const unit of list) store.put(unit);
});

export const replaceAll = (data) => write(Object.keys(STORES), (tx) => {
  for (const name of Object.keys(STORES)) {
    const store = tx.objectStore(name);
    store.clear();
    for (const row of data[name]) store.put(row);
  }
});

// Đọc gói ZIP của một bộ sách: data.json, kèm file nghe và hình. Không cần thư viện.
const LIMIT = 300 * 1024 * 1024; // tổng dung lượng sau khi giải nén
const END = 0x06054b50;
const ENTRY = 0x02014b50;
const STORED = 0;
const DEFLATED = 8;

/** Nhận ra gói ZIP theo nội dung, vì tên file có thể đã bị đổi. */
export async function isZip(file) {
  const [a, b] = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return a === 0x50 && b === 0x4b; // "PK"
}

async function unpack(blob, method, size) {
  if (method === STORED) return blob.arrayBuffer();
  if (method !== DEFLATED) throw new Error('File ZIP dùng kiểu nén mà app không đọc được');
  let data;
  try {
    data = await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  } catch {
    throw new Error('Không giải nén được file ZIP. File có thể bị hỏng, hoặc trình duyệt quá cũ');
  }
  if (data.byteLength !== size) throw new Error('File ZIP bị hỏng');
  return data;
}

/** Danh sách file trong gói: [{ name, size, read() → ArrayBuffer }]. Bỏ thư mục và file phụ của macOS. */
export async function listZip(file) {
  // Phần mục lục nằm cuối file, sau nó chỉ có thể còn một ghi chú dài tối đa 65535 byte.
  const tailAt = Math.max(0, file.size - 65535 - 22);
  const tail = new DataView(await file.slice(tailAt).arrayBuffer());
  let at = tail.byteLength - 22;
  while (at >= 0 && tail.getUint32(at, true) !== END) at--;
  if (at < 0) throw new Error('File ZIP bị hỏng hoặc chưa tải xong');

  const count = tail.getUint16(at + 10, true);
  const dirSize = tail.getUint32(at + 12, true);
  const dirAt = tail.getUint32(at + 16, true);
  if (dirAt + dirSize > file.size) throw new Error('File ZIP bị hỏng hoặc chưa tải xong');
  const dir = new DataView(await file.slice(dirAt, dirAt + dirSize).arrayBuffer());

  const list = [];
  let total = 0;
  for (let i = 0, p = 0; i < count; i++) {
    if (p + 46 > dir.byteLength || dir.getUint32(p, true) !== ENTRY) throw new Error('File ZIP bị hỏng');
    const [flags, method] = [dir.getUint16(p + 8, true), dir.getUint16(p + 10, true)];
    const [packed, size] = [dir.getUint32(p + 20, true), dir.getUint32(p + 24, true)];
    const [nameLength, extra, note] = [28, 30, 32].map((offset) => dir.getUint16(p + offset, true));
    const headAt = dir.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, nameLength));
    p += 46 + nameLength + extra + note;
    if (name.endsWith('/') || /(^|\/)(__MACOSX\/|\.)/.test(name)) continue;
    if (flags & 1) throw new Error('File ZIP có đặt mật khẩu');
    total += size;
    if (total > LIMIT) throw new Error('File ZIP quá lớn');
    list.push({
      name, size,
      async read() {
        const head = new DataView(await file.slice(headAt, headAt + 30).arrayBuffer());
        if (head.byteLength < 30) throw new Error('File ZIP bị hỏng');
        const from = headAt + 30 + head.getUint16(26, true) + head.getUint16(28, true);
        return unpack(file.slice(from, from + packed), method, size);
      },
    });
  }
  return list;
}

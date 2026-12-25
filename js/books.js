// Bộ sách: mỗi phần thuộc một cuốn, theo trường `book`. Không đụng tới DOM hay bộ nhớ.

export const LOOSE = 'Chưa xếp bộ';

// Phần do bản cũ của app tạo chưa có `book`, nhưng id bắt đầu bằng tên file PDF: "ten-file-1a2b3-p001-010-s01".
const FROM_FILE = /^(.+)-p\d{3,}-\d{3,}(?:-([a-z]?)\d+)?$/;

function nameFromId(id) {
  const [, file, kind] = FROM_FILE.exec(id) ?? [];
  if (!file) return LOOSE;
  // Phần do app tạo có thêm mã kích thước file ở cuối tên; phần do ChatGPT tạo thì không.
  const slug = kind === '' ? file : file.replace(/-[0-9a-z]+$/, '').replace(/-pdf$/, '');
  const text = (slug || file).replace(/-+/g, ' ');
  return text[0].toUpperCase() + text.slice(1);
}

export const bookOf = (unit) => unit.book?.trim() || nameFromId(unit.unit_id);

/** Gom các phần theo sách: Map tên → các phần. Tên xếp theo ABC, nhóm chưa có tên đứng cuối. */
export function groupBooks(units) {
  const found = new Map();
  for (const unit of units) {
    const name = bookOf(unit);
    if (!found.has(name)) found.set(name, []);
    found.get(name).push(unit);
  }
  return new Map([...found].sort(([a], [b]) => (a === LOOSE) - (b === LOOSE) || a.localeCompare(b, 'vi', { numeric: true })));
}

/** Tên gợi ý từ tên file PDF; trống khi tên file chỉ gồm số, như "1-150.pdf". */
export function bookFromFile(name) {
  const text = name.replace(/\.pdf$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  return /\p{L}{2}/u.test(text) ? text.slice(0, 80) : '';
}

/* ---------- Bài tập theo part của đề TOEIC ---------- */

export const PARTS = {
  part1: 'Part 1: Mô tả hình', part2: 'Part 2: Hỏi và đáp', part3: 'Part 3: Hội thoại', part4: 'Part 4: Bài nói ngắn',
  part5: 'Part 5: Điền câu', part6: 'Part 6: Điền đoạn văn', part7: 'Part 7: Đọc hiểu', other: 'Bài tập khác',
};
/** Tên ngắn của một part, như "Part 5". */
export const shortPart = (part) => PARTS[part].split(':')[0];
/** Part của một bài tập. Bài trộn nhiều part thì là 'other'. */
export function partOf(unit) {
  const types = new Set(unit.questions.map((q) => q.type));
  const [only] = types;
  return types.size === 1 && Object.hasOwn(PARTS, only) ? only : 'other';
}
/** Các part có trong những bài này, theo thứ tự của đề. */
export const partsIn = (units) => {
  const found = new Set(units.filter((u) => u.questions.length).map(partOf));
  return Object.keys(PARTS).filter((part) => found.has(part));
};

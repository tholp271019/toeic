// Xếp các từ thành ô chữ. Không đụng tới DOM hay bộ nhớ.
import { shuffle } from './study.js';

const key = (row, col) => `${row},${col}`;
/** Các ô của một từ, theo thứ tự chữ cái. */
export const cellsOf = ({ text, row, col, down }) => [...text].map((_, i) => (down ? key(row + i, col) : key(row, col + i)));

function bounds(entries) {
  const ends = entries.map((e) => [e.row + (e.down ? e.text.length - 1 : 0), e.col + (e.down ? 0 : e.text.length - 1)]);
  const top = Math.min(...entries.map((e) => e.row));
  const left = Math.min(...entries.map((e) => e.col));
  return { top, left, rows: Math.max(...ends.map(([r]) => r)) - top + 1, cols: Math.max(...ends.map(([, c]) => c)) - left + 1 };
}

// Số chỗ giao nếu đặt được từ này, hoặc 0. `grid`: ô -> { letter, down, across } với hai cờ cho biết hướng đã có từ đi qua.
function crossings(grid, entry) {
  const { text, row, col, down } = entry;
  const at = (i, side) => grid.get(down ? key(row + i, col + side) : key(row + side, col + i));
  if (at(-1, 0) || at(text.length, 0)) return 0;
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    const cell = at(i, 0);
    if (cell) {
      if (cell.letter !== text[i] || cell[down ? 'down' : 'across']) return 0;
      count++;
    } else if (at(i, -1) || at(i, 1)) return 0; // hai từ nằm sát nhau sẽ tạo ra chữ vô nghĩa
  }
  return count;
}

function attempt(list, size, count) {
  const grid = new Map();
  const entries = [];
  const place = (entry) => {
    entries.push(entry);
    cellsOf(entry).forEach((cell, i) => grid.set(cell, { ...grid.get(cell), letter: entry.text[i], [entry.down ? 'down' : 'across']: true }));
  };
  for (const { text, word } of list) {
    if (entries.length === count) break;
    if (!entries.length) { place({ text, word, row: 0, col: 0, down: false }); continue; }
    let best = null;
    for (const [cell, { letter, down: used }] of grid) {
      const [r, c] = cell.split(',').map(Number);
      const down = !used; // ô đang thuộc một từ ngang thì từ mới đi dọc, và ngược lại
      for (let i = text.indexOf(letter); i >= 0; i = text.indexOf(letter, i + 1)) {
        const entry = { text, word, row: down ? r - i : r, col: down ? c : c - i, down };
        const hits = crossings(grid, entry);
        if (!hits) continue;
        const { rows, cols } = bounds([...entries, entry]);
        if (rows > size || cols > size) continue;
        const score = hits * 100 - rows * cols;
        if (!best || score > best.score) best = { entry, score };
      }
    }
    if (best) place(best.entry);
  }
  return entries;
}

const usable = /^[a-z]{3,}$/i;
/** Các từ dùng được trong ô chữ: một từ, chỉ gồm chữ cái, không dài quá lưới. */
export function crosswordWords(words, size) {
  const found = new Map();
  for (const word of words) {
    const text = word.word.trim().toLowerCase();
    if (usable.test(text) && text.length <= size && !found.has(text)) found.set(text, { text, word });
  }
  return [...found.values()];
}

/**
 * Trả về { rows, cols, entries: [{ text, word, row, col, down, number }] }, hoặc null khi không ghép được ít nhất 4 từ.
 * Thử nhiều cách xếp rồi giữ cách có nhiều từ nhất và gọn nhất.
 */
export function buildCrossword(list, { size, count = 8, tries = 40 }) {
  let best = null;
  for (let i = 0; i < tries; i++) {
    const entries = attempt(shuffle(list).slice(0, 3 * count).sort((a, b) => b.text.length - a.text.length), size, count);
    if (!entries.length) return null;
    const box = bounds(entries);
    const score = entries.length * 1000 - box.rows * box.cols;
    if (!best || score > best.score) best = { entries, box, score };
  }
  if (best.entries.length < 4) return null;
  const { top, left, rows, cols } = best.box;
  const moved = best.entries.map((e) => ({ ...e, row: e.row - top, col: e.col - left }))
    .sort((a, b) => a.row - b.row || a.col - b.col || a.down - b.down);
  let number = 0;
  let before = null;
  for (const entry of moved) {
    if (before?.row !== entry.row || before.col !== entry.col) number++;
    entry.number = number;
    before = entry;
  }
  return { rows, cols, entries: moved };
}

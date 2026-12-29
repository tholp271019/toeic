// Sổ từ vựng: các từ người học tự lưu khi tra. Mỗi dòng có dạng như một từ của gói dữ liệu, thêm `seen` (câu nơi gặp từ) và `at` (lúc lưu),
// nên học bằng thẻ và ôn theo lịch được ngay. Từ có trong gói thì giữ nguyên mã của gói, để tiến độ dùng chung.
import { mentions } from './lookup.js';

/** Mã của một nghĩa trong sổ. Từ điển đi kèm và nghĩa tự nhập thì không có mã riêng. */
export const noteId = (entry) => entry.id ?? `note:${entry.word.trim().toLowerCase()}:${entry.pos}`;

/** `seen` thành câu ví dụ trên thẻ khi từ chưa có ví dụ và câu đó thật sự chứa từ. */
export const makeNote = (entry, seen, at = Date.now()) => ({
  id: noteId(entry), word: entry.word, pos: entry.pos, ipa: entry.ipa ?? '', meaning_vi: entry.meaning_vi,
  example_en: entry.example_en || (mentions(seen, entry.word) ? seen : ''), example_vi: entry.example_en ? entry.example_vi ?? '' : '', seen, at,
});

/** Từ trong sổ, từ mới lưu đứng đầu. Từ còn trong gói thì lấy bản của gói. */
export function noteWords(notes, words) {
  const known = new Map(words.map((word) => [word.id, word]));
  return [...notes.values()].sort((a, b) => b.at - a.at).map((note) => known.get(note.id) ?? note);
}

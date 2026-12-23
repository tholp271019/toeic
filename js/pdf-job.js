// Lượt tạo dữ liệu từ PDF. Nằm ngoài màn hình để vẫn chạy khi người dùng chuyển sang tab khác trong app.
// Mỗi nhóm trang xong là lưu ngay, nên dừng giữa chừng không mất phần đã làm.
import { askAboutPages, modelQueue, removeFile, uploadPdf } from './gemini.js';
import { INSTRUCTIONS, SCHEMA, buildUnit, doneRanges, pdfPrefix, pdfUnitId, planGroups, promptFor } from './pdf.js';
import * as store from './store.js';

export const job = {
  running: false,
  rows: [],       // { from, to, state: 'wait' | 'work' | 'done' | 'empty' | 'error', text, unitId }
  note: '',       // đang làm gì
  result: null,   // { ok, text } khi lượt kết thúc
  onchange: null,
};

let control = null;
const changed = () => job.onchange?.();
const note = (text) => { job.note = text; changed(); };

export const groupsLeft = (file, from, to, size) =>
  planGroups(from, to, size, doneRanges(pdfPrefix(file), store.units.keys()));

export function stopJob() {
  control?.abort();
  note('Đang dừng…');
}

// Giữ màn hình sáng: iPhone khóa màn hình thì app bị tạm ngưng.
async function keepAwake() {
  try {
    return await navigator.wakeLock?.request('screen');
  } catch {
    return null;
  }
}

export async function startJob({ file, from, to, size, key }) {
  if (job.running) return;
  const prefix = pdfPrefix(file);
  const rows = groupsLeft(file, from, to, size).map((g) => ({ ...g, state: 'wait', text: '' }));
  Object.assign(job, { running: true, rows, note: '', result: null });
  control = new AbortController();
  const { signal } = control;
  const onwait = (seconds) => {
    const at = new Date(Date.now() + seconds * 1000).toLocaleTimeString('vi-VN');
    note(`Gemini đang quá tải hoặc giới hạn tốc độ. App sẽ tự thử lại lúc ${at}.`);
  };
  const options = { signal, onwait };

  const models = modelQueue();
  let uploaded = null;
  let lock = await keepAwake();
  const relock = async () => { if (!document.hidden && job.running) lock = await keepAwake(); };
  document.addEventListener('visibilitychange', relock);

  try {
    note('Đang tải PDF lên Gemini…');
    uploaded = await uploadPdf(file, key, options);

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      row.state = 'work';
      try {
        const { model, data } = await askAboutPages({
          uploaded, from: row.from, to: row.to, key,
          instructions: INSTRUCTIONS, prompt: promptFor(row.from, row.to), schema: SCHEMA, models,
        }, { ...options, onmodel: (name) => note(`Đang đọc trang ${row.from}-${row.to} bằng ${name}. Có thể mất vài phút…`) });
        const { unit, dropped } = buildUnit(data, { unitId: pdfUnitId(prefix, row.from, row.to), from: row.from, to: row.to });
        if (!unit) {
          Object.assign(row, { state: 'empty', text: 'Không có nội dung phù hợp' });
          continue;
        }
        const saved = await store.addUnit(unit.unit_id, unit);
        if (saved.errors.length) throw Object.assign(new Error(saved.errors[0]), { scope: 'group' });
        const skipped = dropped ? `, bỏ ${dropped} mục sai định dạng` : '';
        Object.assign(row, {
          state: 'done', unitId: unit.unit_id,
          text: `${unit.title} (${unit.vocabulary.length} từ, ${unit.questions.length} câu hỏi${skipped}). Soạn bằng ${model}.`,
        });
      } catch (err) {
        if (err.scope === 'split' && row.to > row.from) {
          const middle = Math.floor((row.from + row.to) / 2);
          rows.splice(i, 1,
            { from: row.from, to: middle, state: 'wait', text: '' },
            { from: middle + 1, to: row.to, state: 'wait', text: '' });
          i--;
          continue;
        }
        if (err.scope !== 'group' && err.scope !== 'split') {
          Object.assign(row, { state: 'wait', text: '' });
          throw err;
        }
        Object.assign(row, { state: 'error', text: err.message });
      }
    }
    const made = rows.filter((r) => r.state === 'done').length;
    const failed = rows.filter((r) => r.state === 'error').length;
    job.result = {
      ok: !failed,
      text: `Đã tạo ${made} phần.${failed ? ` ${failed} nhóm trang bị lỗi, bấm tạo lần nữa để làm lại các nhóm này.` : ''}`,
    };
  } catch (err) {
    const made = rows.filter((r) => r.state === 'done').length;
    const kept = made ? ` ${made} phần đã tạo được giữ lại, bấm tạo lần nữa để làm tiếp.` : '';
    job.result = { ok: false, text: `${err.name === 'AbortError' ? 'Đã dừng.' : err.message}${kept}` };
  } finally {
    document.removeEventListener('visibilitychange', relock);
    lock?.release().catch(() => {});
    if (uploaded) removeFile(uploaded, key).catch(() => {}); // không xóa được thì Google tự xóa sau 48 giờ
    job.running = false;
    note('');
  }
}

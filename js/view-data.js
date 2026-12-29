// Trang Dữ liệu: nạp, xóa, chuyển sang máy khác, sao lưu.
import { gapText } from './books.js';
import { DEFAULT_INDEX_URL, VERSION } from './config.js';
import { gapNote } from './pieces.js';
import { books, mediaByBook } from './scope.js';
import * as store from './store.js';
import { forgetPacks, syncPacks } from './packs.js';
import { removeBook } from './view-book.js';
import { packSection } from './view-pack.js';
import { action, actionDetails, ask, band, button, filePicker, h, heading, icon, page, saveFile, toast } from './ui.js';

const { units } = store;
const KEY_URL = 'toeic.indexUrl';
const MAX_ERRORS = 8;

const MAX_LINES = 5;

function reportView(report) {
  const done = report.filter((r) => !r.errors.length);
  const removed = done.reduce((n, r) => n + (r.removed ?? 0), 0);
  const total = (key) => done.reduce((n, r) => n + r.unit[key].length, 0);
  const summary = done.length > MAX_LINES && h('div', { class: 'note good' }, h('p', null,
    h('b', null, `Đã nạp ${done.length} phần: `), `${total('vocabulary')} từ, ${total('questions')} câu hỏi.`,
    removed > 0 && ` Thay cho ${removed} phần cũ, tiến độ học vẫn giữ nguyên.`));
  const questions = done.flatMap((r) => r.unit.questions);
  const files = store.mediaOf(questions);
  const missing = store.missingMedia(questions).length;
  const mediaNote = files.length > 0 && (missing
    ? h('div', { class: 'note bad' }, h('p', null, h('b', null, `Thiếu ${missing} file nghe hoặc hình. `), 'File JSON chỉ có chữ. Hãy nạp gói ZIP của sách để có đủ.'))
    : h('div', { class: 'note good' }, h('p', null, `Có đủ ${files.filter((f) => /\.(mp3|m4a|aac|wav)$/i.test(f)).length} file nghe và ${files.filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).length} hình.`)));
  return [summary, mediaNote, ...report.filter((r) => !summary || r.errors.length).map((r) => {
    if (!r.errors.length) {
      return h('div', { class: 'note good' }, h('p', null, h('b', null, `${r.replaced ? 'Đã cập nhật' : 'Đã nạp'}: `),
        `${r.unit.title} (${r.unit.vocabulary.length} từ, ${r.unit.questions.length} câu hỏi)`));
    }
    const rest = r.errors.length - MAX_ERRORS;
    return h('div', { class: 'note bad' },
      h('p', null, h('b', null, `Không nạp ${r.name}. `), 'Dữ liệu đang có không thay đổi.'),
      h('ul', null, r.errors.slice(0, MAX_ERRORS).map((e) => h('li', null, e)), rest > 0 && h('li', null, `và ${rest} lỗi khác`)));
  })].filter(Boolean);
}

const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};
const save = (name, data) => saveFile(`${name}-${today()}.json`, JSON.stringify(data)).catch(() => toast('Không lưu được file. Hãy thử lại.'));

export function dataScreen() {
  const report = h('div', { class: 'stack', role: 'status' });
  const count = h('p');
  const gaps = h('div', { class: 'stack' });
  const unitList = h('section');
  const url = h('input', {
    type: 'text', id: 'index-url', inputmode: 'url', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
    value: localStorage.getItem(KEY_URL) ?? DEFAULT_INDEX_URL,
  });

  const ZIPS = { multiple: true, accept: '.zip,application/zip', onfiles: (files) => run(() => store.importFiles(files)) };
  /** Bộ sách này có mấy phần, và đủ file nghe chưa. */
  const partsText = (parts, media) => [`${parts.length} phần`, media.lacks ? `thiếu ${gapText(media)}`
    : media.files > 0 && (store.missingMedia(parts.flatMap((u) => u.questions)).length ? 'chưa tải hết phần nghe' : 'đủ file nghe và hình')].filter(Boolean).join(', ');

  function drawUnits() {
    const all = [...units.values()];
    const have = books();
    const media = new Map(mediaByBook().map((row) => [row.name, row]));
    const note = gapNote(h('div', null, filePicker('Chọn gói ZIP', { ...ZIPS, primary: true })));
    gaps.replaceChildren(...(note ? [note] : []));
    count.textContent = `${have.size} bộ sách, ${all.reduce((n, u) => n + u.vocabulary.length, 0)} từ, ${all.reduce((n, u) => n + u.questions.length, 0)} câu hỏi`;
    unitList.hidden = !units.size;
    unitList.replaceChildren(h('h2', null, 'Đang có trên máy này'),
      h('ul', { class: 'list' }, [...have].map(([name, parts]) => h('li', null, actionDetails('book', name, partsText(parts, media.get(name)),
        media.get(name).spoken > 0 && h('p', { class: 'muted small spoken' }, `${media.get(name).spoken} câu nghe không có file trong sách, luôn do máy đọc.`),
        h('ul', { class: 'parts' }, parts.map((u) => h('li', { class: 'unit-tools' },
        h('div', null, h('h3', { class: 'clamp' }, u.title),
          h('p', { class: 'muted small' }, u.source_pages && `Trang ${u.source_pages}, `, [u.vocabulary.length && `${u.vocabulary.length} từ`, u.questions.length && `${u.questions.length} câu hỏi`].filter(Boolean).join(', '))),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Xóa ${u.title}`, onclick: () => removeUnit(u) }, icon('trash'))))),
        h('div', { class: 'parts-foot' }, button('Xóa cả bộ này', async () => { if (await removeBook(name)) drawUnits(); }, 'danger compact')))))));
  }

  async function removeUnit(u) {
    const ok = await ask({
      title: 'Xóa phần này?', body: `"${u.title}" sẽ bị gỡ khỏi máy. Tiến độ học được giữ lại, nạp lại phần này là học tiếp được.`,
      action: 'Xóa', danger: true,
    });
    if (!ok) return;
    try {
      await store.deleteUnits([u.unit_id]);
      drawUnits();
    } catch {
      toast('Không xóa được. Hãy thử lại.');
    }
  }

  function showReport(nodes) {
    report.replaceChildren(...nodes);
    scrollTo({ top: 0 });
  }

  async function run(work) {
    showReport([h('p', { class: 'muted' }, 'Đang nạp…')]);
    const result = await work();
    showReport(reportView(result));
    drawUnits();
    return result;
  }

  async function loadUrl(event) {
    event.preventDefault();
    const address = url.value.trim();
    if (!address) return toast('Hãy nhập địa chỉ file.');
    const submit = event.submitter;
    if (submit) submit.disabled = true;
    const result = await run(() => store.importFromUrl(address));
    if (result.some((r) => !r.errors.length)) localStorage.setItem(KEY_URL, address);
    if (submit) submit.disabled = false;
  }

  async function importBackup([file]) {
    let backup;
    try {
      backup = await store.readBackup(file);
    } catch (err) {
      backup = { errors: [err.message] };
    }
    if (backup.errors.length) return showReport(reportView([{ name: file.name, errors: backup.errors }]));

    const { data } = backup;
    const ok = await ask({
      title: 'Thay bằng bản sao lưu?',
      body: `Bản sao lưu có ${data.units.length} phần, tiến độ của ${data.cards.length} thẻ và ${data.answers.length} câu quiz. Toàn bộ dữ liệu và tiến độ trên máy này sẽ bị thay thế.`,
      action: 'Thay thế', danger: true,
    });
    if (!ok) return;
    try {
      await store.restoreBackup(data);
      forgetPacks();
      syncPacks().then(({ added }) => { if (added && count.isConnected) drawUnits(); });
      showReport([h('div', { class: 'note good' }, h('p', null, 'Đã khôi phục bản sao lưu.'))]);
      drawUnits();
    } catch {
      showReport([h('div', { class: 'note bad' }, h('p', null, 'Không khôi phục được. Dữ liệu đang có không thay đổi.'))]);
    }
  }

  const rows = (...items) => h('ul', { class: 'list' }, items.map((item) => h('li', null, item)));

  drawUnits();
  return [
    band('', heading('Dữ liệu'), count),
    page(
      report,
      gaps,
      packSection(drawUnits),
      h('section', null, h('h2', null, 'Nạp thêm'),
        rows(
          filePicker((open) => action('file', 'Chọn file JSON hoặc ZIP', 'Nạp một hoặc nhiều phần, giữ nguyên tiến độ', open),
            { multiple: true, accept: '.json,application/json,.zip,application/zip', onfiles: (files) => run(() => store.importFiles(files)) }),
          action('book', 'Tạo từ PDF', 'Gemini soạn từ vựng và câu hỏi từ sách', '#/pdf'),
          actionDetails('link', 'Tải từ địa chỉ', 'Bộ mẫu đi kèm app, hoặc địa chỉ của bạn',
            h('form', { class: 'stack', onsubmit: loadUrl },
              h('label', { for: 'index-url', class: 'small' }, 'Địa chỉ file index hoặc file phần'), url,
              h('button', { class: 'btn primary' }, 'Tải'))))),
      h('section', null, h('h2', null, 'Chuyển máy và sao lưu'),
        h('p', { class: 'muted small' }, 'Dữ liệu chỉ nằm trong trình duyệt đang mở. Máy khác, trình duyệt khác hay địa chỉ khác không thấy được, nên cần chuyển bằng file.'),
        rows(
          units.size > 0 && action('send', 'Lưu tất cả phần ra file', 'Chỉ phần chữ, không kèm file nghe và hình', () => save('toeic-du-lieu', store.makeBundle())),
          action('save', 'Xuất bản sao lưu', 'Gồm cả tiến độ học, không kèm file nghe và hình', () => save('toeic-sao-luu', store.makeBackup())),
          filePicker((open) => action('restore', 'Nhập bản sao lưu', 'Thay toàn bộ dữ liệu trên máy này', open), { onfiles: importBackup }))),
      unitList,
      h('p', { class: 'muted small app-version' }, `Ôn thi TOEIC, phiên bản ${VERSION}`)),
  ];
}

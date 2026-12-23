import { GEMINI_MODELS, PAGES_PER_UNIT, PDF_MAX_MB } from './config.js';
import { countPages } from './pdf.js';
import { bookFromFile } from './books.js';
import { bookOfFile, groupsLeft, job, startJob, stopJob } from './pdf-job.js';
import { books } from './scope.js';
import { backLink, band, button, filePicker, h, heading, linkButton, page, toast } from './ui.js';

const KEY_API = 'toeic.geminiKey'; // chỉ nằm trong localStorage, không có trong bản sao lưu
const form = { file: null, pages: null, book: '', from: '1', to: '', size: String(PAGES_PER_UNIT) };

const STATES = { wait: 'Chờ', work: 'Đang làm', done: 'Xong', empty: 'Bỏ qua', error: 'Lỗi' };

function readForm() {
  const book = form.book.trim();
  if (!book) return { problem: 'Nhập tên sách, để các phần tạo ra nằm chung một bộ.' };
  const [from, to, size] = [form.from, form.to, form.size].map((v) => (/^\d+$/.test(v.trim()) ? Number(v) : NaN));
  if (!(from >= 1)) return { problem: 'Trang bắt đầu phải là số từ 1 trở lên.' };
  if (!(to >= from)) return { problem: 'Nhập trang kết thúc, không nhỏ hơn trang bắt đầu.' };
  if (form.pages && to > form.pages) return { problem: `File này chỉ có ${form.pages} trang.` };
  if (!(size >= 1 && size <= 50)) return { problem: 'Số trang mỗi lần gửi phải từ 1 đến 50.' };
  return { book, from, to, size };
}

export function pdfScreen() {
  const keyBox = h('section');
  const fileBox = h('section');
  const plan = h('p', { class: 'muted small', role: 'status' });
  const startButton = button('Tạo dữ liệu', start, 'primary');
  const progress = h('section', { 'aria-label': 'Tiến trình' });

  function drawKey() {
    const saved = localStorage.getItem(KEY_API);
    const input = h('input', { type: 'password', id: 'gemini-key', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    keyBox.replaceChildren(h('h2', null, 'Khóa API Gemini'), ...(saved
      ? [h('p', null, `Đã lưu khóa kết thúc bằng "${saved.slice(-4)}" trên máy này.`),
        button('Xóa khóa', () => { localStorage.removeItem(KEY_API); drawKey(); drawPlan(); }, 'danger')]
      : [h('p', { class: 'muted small' }, 'Tạo khóa miễn phí tại ',
        h('a', { class: 'link', href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener noreferrer' }, 'Google AI Studio'),
        '. Khóa chỉ lưu trên máy này và chỉ gửi tới Google.'),
      h('form', {
        class: 'stack',
        onsubmit: (event) => {
          event.preventDefault();
          const key = input.value.trim();
          if (!/^[\x21-\x7e]+$/.test(key)) return toast('Khóa trống hoặc có ký tự lạ. Hãy dán lại.');
          localStorage.setItem(KEY_API, key);
          drawKey();
          drawPlan();
        },
      }, h('label', { for: 'gemini-key' }, 'Dán khóa vào đây'), input, h('button', { class: 'btn' }, 'Lưu khóa'))]));
  }

  function field(id, label) {
    return h('div', { class: 'stack' }, h('label', { for: id, class: 'small' }, label),
      h('input', {
        type: 'text', id, inputmode: 'numeric', autocomplete: 'off', value: form[id],
        oninput: (event) => { form[id] = event.target.value; drawPlan(); },
      }));
  }

  function drawFile() {
    fileBox.replaceChildren(h('h2', null, 'File PDF'),
      ...filePicker(form.file ? 'Chọn file khác' : 'Chọn file PDF', { accept: '.pdf,application/pdf', onfiles: choose }),
      ...(form.file ? [
        h('p', null, h('b', null, form.file.name), form.pages ? `, ${form.pages} trang` : ''),
        !form.pages && h('p', { class: 'muted small' }, 'Không đếm được số trang của file này. Hãy tự nhập trang kết thúc.'),
        h('div', { class: 'stack' }, h('label', { for: 'book' }, 'Tên sách'),
          h('input', {
            type: 'text', id: 'book', maxlength: 80, autocomplete: 'off', placeholder: 'Ví dụ: BIG STEP TOEIC 1', list: 'books', value: form.book,
            oninput: (event) => { form.book = event.target.value; drawPlan(); },
          }),
          h('datalist', { id: 'books' }, [...books().keys()].map((name) => h('option', { value: name }))),
          h('p', { class: 'muted small' }, 'Sách chia thành nhiều file PDF thì đặt cùng một tên, app gộp vào một bộ.')),
        h('div', { class: 'fields' }, field('from', 'Từ trang'), field('to', 'Đến trang'), field('size', 'Trang mỗi lần')),
        h('p', { class: 'muted small' }, 'Tính theo thứ tự trang trong file PDF, có thể lệch với số in trên sách.'),
      ].filter(Boolean) : []));
  }

  async function choose([file]) {
    if (file.size > PDF_MAX_MB * 1024 * 1024) return toast(`Gemini chỉ nhận PDF tối đa ${PDF_MAX_MB} MB. Hãy tách nhỏ file này.`);
    let pages;
    try {
      pages = await countPages(file);
    } catch (err) {
      return toast(`${err.message}.`);
    }
    Object.assign(form, { file, pages, book: bookOfFile(file) ?? bookFromFile(file.name), from: '1', to: pages ? String(pages) : '' });
    drawFile();
    drawPlan();
  }

  function drawPlan() {
    const ready = form.file && !job.running && localStorage.getItem(KEY_API);
    const input = form.file ? readForm() : {};
    const groups = form.file && !input.problem ? groupsLeft(form.file, input.from, input.to, input.size) : [];
    startButton.disabled = !ready || !groups.length;
    startButton.hidden = job.running;
    if (job.running) plan.textContent = '';
    else if (!localStorage.getItem(KEY_API)) plan.textContent = 'Lưu khóa API để bắt đầu.';
    else if (!form.file) plan.textContent = 'Chọn file PDF để bắt đầu.';
    else if (input.problem) plan.textContent = input.problem;
    else if (!groups.length) plan.textContent = 'Các trang này đã được tạo. Muốn tạo lại, hãy xóa các phần lấy từ những trang đó trong trang Dữ liệu.';
    else plan.textContent = `Cần gọi Gemini ${groups.length} lần. Từ vựng chia theo topic, bài tập để riêng. Các trang đã làm được bỏ qua.`;
  }

  function start() {
    const { problem, book, from, to, size } = readForm();
    if (problem) return drawPlan();
    startJob({ file: form.file, book, from, to, size, key: localStorage.getItem(KEY_API) });
  }

  function drawProgress() {
    progress.hidden = !job.running && !job.result;
    progress.replaceChildren(...[
      h('h2', null, 'Tiến trình'),
      h('div', { role: 'status' },
        job.running && h('p', null, job.note),
        job.result && h('div', { class: `note ${job.result.ok ? 'good' : 'bad'}` }, h('p', null, job.result.text))),
      job.running && h('p', { class: 'muted small' }, 'Giữ app mở và màn hình sáng cho đến khi xong. Nhóm trang nào xong được lưu ngay.'),
      job.running && button('Dừng', stopJob, 'danger'),
      job.rows.length > 0 && h('ul', { class: 'list' }, job.rows.map((r) => h('li', { class: 'item' },
        h('div', { class: 'item-head' },
          h('h3', null, r.from === r.to ? `Trang ${r.from}` : `Trang ${r.from}-${r.to}`),
          h('span', { class: `small state-${r.state}` }, STATES[r.state])),
        r.text && h('p', { class: 'muted small' }, r.text)))),
      job.result && job.rows.some((r) => r.state === 'done') && linkButton('Về trang Học', '#/'),
    ].filter(Boolean));
  }

  let wasRunning = job.running;
  job.onchange = () => {
    drawProgress();
    if (wasRunning !== job.running) drawPlan();
    wasRunning = job.running;
  };

  drawKey();
  drawFile();
  drawPlan();
  drawProgress();
  return [
    band('', backLink('Dữ liệu', '#/data'), heading('Tạo từ PDF'),
      h('p', null, 'Gemini đọc sách, chia từ vựng theo topic và để riêng phần bài tập. Bạn không cần lọc trước.')),
    page(
      h('div', { class: 'note small' },
        h('p', null, 'File PDF được gửi tới Google. Ở gói miễn phí, Google có thể dùng nội dung này để cải thiện sản phẩm của họ.'),
        h('p', null, 'Đáp án và giải thích do AI soạn nên có thể sai. Hãy đối chiếu với sách khi thấy nghi ngờ.')),
      keyBox, fileBox,
      h('div', { class: 'stack' }, plan, startButton),
      progress,
      h('p', { class: 'muted small' }, `Model: ${GEMINI_MODELS[0]}. Dự phòng khi quá tải: ${GEMINI_MODELS.slice(1).join(', ') || 'không có'}.`)),
  ];
}

// Khởi động và điều hướng. Mỗi màn hình là một hàm trả về các phần tử để đặt vào #screen.
import { DEFAULT_INDEX_URL } from './config.js';
import * as store from './store.js';
import { band, h, heading } from './ui.js';
import { pdfScreen } from './pdf-screen.js';
import { dataScreen } from './view-data.js';
import { hush, unlockOnTap } from './speech.js';
import { homeScreen, statsScreen, unitScreen } from './view-home.js';
import { lookScreen, paintBar } from './view-look.js';
import { drillScreen, practiceScreen } from './view-practice.js';
import { cardsScreen, quizScreen } from './view-session.js';

const FLAG_SEEDED = 'toeic.seeded';
const SEED_VERSION = '2'; // tăng khi sửa nội dung trong data/, để máy đã cài nhận bản mới
const screen = document.getElementById('screen');

const ROUTES = {
  home: { view: homeScreen, tab: '#/' },
  unit: { view: unitScreen, tab: '#/' },
  practice: { view: practiceScreen, tab: '#/practice' },
  look: { view: lookScreen, tab: '#/' },
  stats: { view: statsScreen, tab: '#/stats' },
  data: { view: dataScreen, tab: '#/data' },
  pdf: { view: pdfScreen, tab: '#/data' },
  cards: { view: cardsScreen },
  quiz: { view: quizScreen },
  drill: { view: drillScreen },
};

function parseRoute() {
  try {
    const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    if (Object.hasOwn(ROUTES, name)) return { name, args };
  } catch { /* địa chỉ hỏng thì về trang Học */ }
  return { name: 'home', args: [] };
}

let homeScroll = 0; // vị trí danh sách phần, để quay lại đúng chỗ sau khi xem một phần

function render() {
  const from = document.body.dataset.screen;
  if (from === 'home') homeScroll = scrollY;
  const { name, args } = parseRoute();
  const { view, tab } = ROUTES[name];
  document.body.dataset.screen = name;
  document.body.classList.toggle('in-session', !tab);
  for (const a of document.querySelectorAll('#tabs a')) {
    if (a.getAttribute('href') === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  screen.replaceChildren(...view(...args));
  paintBar();
  scrollTo(0, name === 'home' && from === 'unit' ? homeScroll : 0);
}

addEventListener('hashchange', () => {
  hush();
  render();
  // Lượt học tự đặt con trỏ vào thẻ hoặc câu hỏi; các trang khác thì đặt vào tiêu đề.
  if (ROUTES[parseRoute().name].tab) screen.querySelector('h1')?.focus({ preventScroll: true });
});
// Mở lại app sau một thời gian: cập nhật số thẻ đến hạn.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hush();
  else if (document.body.dataset.screen === 'home') render();
});

// Bộ mẫu đi kèm có bản mới: cập nhật ngầm phần còn giữ. Không có mạng thì để lần mở sau.
async function updateSeed() {
  const report = await store.importFromUrl(DEFAULT_INDEX_URL, { updateOnly: true });
  if (report.some((r) => r.errors.length)) return;
  localStorage.setItem(FLAG_SEEDED, SEED_VERSION);
  if (report.length && document.body.dataset.screen === 'home') render();
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintBar);

async function start() {
  unlockOnTap();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Không bật được chế độ offline:', err));
  }
  try {
    await store.loadState();
  } catch (err) {
    console.error(err);
    screen.replaceChildren(band('', heading('Không mở được bộ nhớ'),
      h('p', null, 'App cần lưu dữ liệu trên máy. Hãy tắt chế độ duyệt web riêng tư, rồi mở lại app.')));
    return;
  }
  navigator.storage?.persist?.().catch(() => {});

  // Lần mở đầu tiên: nạp sẵn bộ dữ liệu đi kèm.
  const seeded = localStorage.getItem(FLAG_SEEDED);
  if (!store.units.size && !seeded) {
    const report = await store.importFromUrl(DEFAULT_INDEX_URL);
    for (const r of report) if (r.errors.length) console.warn(r.name, r.errors);
  }
  if (store.units.size && !seeded) localStorage.setItem(FLAG_SEEDED, SEED_VERSION);
  render();
  if (seeded && seeded !== SEED_VERSION) updateSeed();
}

start();

// Khởi động và điều hướng. Mỗi màn hình là một hàm trả về các phần tử để đặt vào #screen.
import { DEFAULT_INDEX_URL } from './config.js';
import * as store from './store.js';
import { band, h, heading } from './ui.js';
import { pdfScreen } from './pdf-screen.js';
import { dataScreen } from './view-data.js';
import { hush, unlockOnTap } from './speech.js';
import { homeScreen, statsScreen, unitScreen } from './view-home.js';
import { drillScreen, practiceScreen } from './view-practice.js';
import { cardsScreen, quizScreen } from './view-session.js';

const FLAG_SEEDED = 'toeic.seeded';
const screen = document.getElementById('screen');

const ROUTES = {
  home: { view: homeScreen, tab: '#/' },
  unit: { view: unitScreen, tab: '#/' },
  practice: { view: practiceScreen, tab: '#/practice' },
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

function render() {
  const { name, args } = parseRoute();
  const { view, tab } = ROUTES[name];
  document.body.dataset.screen = name;
  document.body.classList.toggle('in-session', !tab);
  for (const a of document.querySelectorAll('#tabs a')) {
    if (a.getAttribute('href') === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  screen.replaceChildren(...view(...args));
  scrollTo(0, 0);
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
  if (!store.units.size && !localStorage.getItem(FLAG_SEEDED)) {
    const report = await store.importFromUrl(DEFAULT_INDEX_URL);
    for (const r of report) if (r.errors.length) console.warn(r.name, r.errors);
  }
  if (store.units.size) localStorage.setItem(FLAG_SEEDED, '1');
  render();
}

start();

// Khởi động và điều hướng. Mỗi màn hình là một hàm trả về các phần tử để đặt vào #screen.
import { startClock, studying } from './clock.js';
import { DEFAULT_INDEX_URL } from './config.js';
import { applyWear } from './decor.js';
import { catchUpAwards, keepOldParts, keepStreak } from './progress.js';
import * as store from './store.js';
import { band, h, heading, toast } from './ui.js';
import { pdfScreen } from './pdf-screen.js';
import { dataScreen } from './view-data.js';
import { stopListening, unlockAudio } from './listening.js';
import { startSounds } from './sfx.js';
import { hush, unlockOnTap } from './speech.js';
import { syncPacks } from './packs.js';
import { bookScreen, unitScreen } from './view-book.js';
import { errorsScreen } from './view-errors.js';
import { notesScreen } from './view-notes.js';
import { grammarScreen, lessonScreen } from './view-grammar.js';
import { phonicsScreen, soundScreen } from './view-phonics.js';
import { towerScreen } from './view-tower.js';
import { dungeonScreen } from './view-dungeon.js';
import { bossScreen, bossesScreen } from './view-boss.js';
import { blitzScreen, crossScreen, sprintScreen } from './view-games.js';
import { refreshCoach } from './view-coach.js';
import { checkGifts } from './view-gift.js';
import { homeScreen, statsScreen } from './view-home.js';
import { lookScreen, paintBar } from './view-look.js';
import { mockScreen, mocksScreen } from './view-mock.js';
import { drillScreen, practiceScreen } from './view-practice.js';
import { reviewScreen } from './view-review.js';
import { townScreen } from './view-town.js';
import { roomScreen } from './view-room.js';
import { meScreen } from './view-me.js';
import { showScreen } from './view-show.js';
import { eventsScreen } from './view-festival.js';
import { roadScreen } from './view-road.js';
import { rewardsScreen } from './view-rewards.js';
import { markChests } from './chest.js';
import { cross } from './scene.js';
import { examScreen } from './view-exam.js';
import { books } from './scope.js';
import { cardsScreen, quizScreen } from './view-session.js';

const FLAG_SEEDED = 'toeic.seeded';
const SEED_VERSION = '3'; // tăng khi sửa nội dung trong data/, để máy đã cài nhận bản mới
const screen = document.getElementById('screen');

function bookOrLessons(name, side) {
  const all = (key) => books().get(name)?.every((unit) => unit[key]);
  return all('grammar') ? grammarScreen(name) : all('phonics') ? phonicsScreen(name) : bookScreen(name, side);
}

/**
 * `tab`: mục sáng ở thanh cuối màn hình, không có thì là một lượt học chiếm cả màn hình.
 * `skin: 'game'`: trang thuộc phần trò chơi, có hình khối và màu pixel. `title`: tên hiện trong màn chuyển cảnh, là tiếng Anh vì phông điểm ảnh không có dấu.
 */
const ROUTES = {
  home: { view: homeScreen, tab: '#/' },
  // Sách chỉ gồm bài ngữ pháp hoặc bài phát âm thì có trang riêng, vì mỗi bài có phần lý thuyết.
  book: { view: bookOrLessons, tab: '#/' },
  unit: { view: (id, side) => soundScreen(id) ?? lessonScreen(id) ?? unitScreen(id, side), tab: '#/' },
  grammar: { view: () => grammarScreen(), tab: '#/' },
  phonics: { view: () => phonicsScreen(), tab: '#/' },
  road: { view: roadScreen, tab: '#/' },
  practice: { view: practiceScreen, tab: '#/practice' },
  look: { view: lookScreen, tab: '#/' },
  review: { view: reviewScreen, tab: '#/practice' },
  errors: { view: errorsScreen, tab: '#/practice' },
  notes: { view: notesScreen, tab: '#/practice' },
  mocks: { view: mocksScreen, tab: '#/practice' },
  bosses: { view: bossesScreen, tab: '#/practice', skin: 'game', title: 'Boss Fight' },
  tower: { view: towerScreen, tab: '#/practice', skin: 'game', title: 'Grammar Tower' },
  dungeon: { view: dungeonScreen, skin: 'game', title: 'TOEIC Dungeon' },
  room: { view: roomScreen, tab: '#/practice', skin: 'game', title: 'My Room' },
  me: { view: meScreen, tab: '#/rewards', skin: 'game', title: 'My Avatar' },
  show: { view: showScreen, tab: '#/rewards', skin: 'game', title: 'Showcase' },
  events: { view: eventsScreen, tab: '#/rewards', skin: 'game', title: 'Festivals' },
  rewards: { view: rewardsScreen, tab: '#/rewards', skin: 'game' },
  stats: { view: statsScreen, tab: '#/stats' },
  data: { view: dataScreen, tab: '#/data' },
  pdf: { view: pdfScreen, tab: '#/data' },
  cards: { view: cardsScreen },
  quiz: { view: quizScreen },
  drill: { view: drillScreen },
  exam: { view: examScreen },
  mock: { view: mockScreen },
  boss: { view: bossScreen, skin: 'game', title: 'Boss Fight' },
  blitz: { view: blitzScreen, skin: 'game', title: 'Part 5 Rush' },
  sprint: { view: sprintScreen, skin: 'game', title: '60 Seconds' },
  cross: { view: crossScreen, skin: 'game', title: 'Crossword' },
  town: { view: townScreen, skin: 'game', title: 'TOEIC Town' },
};

function parseRoute() {
  try {
    const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    if (Object.hasOwn(ROUTES, name)) return { name, args };
  } catch { /* địa chỉ hỏng thì về trang Học */ }
  return { name: 'home', args: [] };
}

// Vị trí cuộn của các trang có danh sách dài, để quay lại đúng chỗ sau khi xem một phần.
const LISTS = ['home', 'book', 'errors', 'notes', 'grammar', 'tower'];
const DAILY = ['home', 'road', 'review', 'rewards', 'events']; // các trang có số liệu của hôm nay
const scrolled = new Map();
let shown = '';

function render() {
  const from = document.body.dataset.screen;
  if (LISTS.includes(from)) scrolled.set(shown, scrollY);
  const { name, args } = parseRoute();
  const { view, tab, skin = 'app' } = ROUTES[name];
  document.body.dataset.screen = name;
  document.body.dataset.skin = skin;
  document.body.classList.toggle('in-session', !tab);
  applyWear();
  studying(null); // lượt học nào cần đếm giờ thì tự bật lại
  for (const a of document.querySelectorAll('#tabs a')) {
    if (a.getAttribute('href') === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  screen.replaceChildren(...view(...args));
  markChests();
  paintBar();
  shown = location.hash;
  const back = { home: ['book', 'grammar'], book: ['unit'], grammar: ['unit'], errors: ['quiz'], tower: ['boss'] }[name]?.includes(from);
  scrollTo(0, back ? scrolled.get(shown) ?? 0 : 0);
  const here = screen.querySelector('[data-here]'); // trang Lộ trình mở ngay tại màn đang học
  here?.scrollIntoView({ block: here.dataset.here });
}

function open() {
  render();
  // Lượt học tự đặt con trỏ vào thẻ hoặc câu hỏi; các trang khác thì đặt vào tiêu đề.
  if (ROUTES[parseRoute().name].tab) screen.querySelector('h1')?.focus({ preventScroll: true });
}
addEventListener('hashchange', () => {
  stopListening();
  const { skin = 'app', title } = ROUTES[parseRoute().name];
  if (skin === document.body.dataset.skin) return open();
  // Qua lại giữa phần học và phần trò chơi thì có màn chuyển cảnh.
  const into = skin === 'game';
  cross({ into, title: into ? title : ROUTES[document.body.dataset.screen]?.title, swap: open });
});
// Safari trên iPhone có thể bỏ qua cài đặt trong index.html, nên chặn thêm thao tác chụm hai ngón để phóng to.
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
// Mở lại app sau một thời gian: cập nhật số thẻ đến hạn.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return hush(); // file nghe của sách vẫn phát tiếp khi khóa màn hình
  checkGifts().then(refreshCoach);
  fetchPacks();
  if (DAILY.includes(document.body.dataset.screen)) {
    rescueStreak().then(() => {
      const y = scrollY;
      render();
      if (screen.querySelector('[data-here]')) scrollTo(0, y); // đang xem dở chỗ khác thì đứng yên
    });
  }
});

// Lỡ ngày nào mà có thẻ giữ chuỗi thì dùng ngay khi mở app, để số hiện ra luôn đúng.
async function rescueStreak() {
  const used = await keepStreak().catch(() => 0);
  if (used) toast(`Đã dùng ${used} thẻ giữ chuỗi cho những ngày bạn nghỉ.`);
}

// Bộ mẫu đi kèm có bản mới: cập nhật ngầm phần còn giữ. Không có mạng thì để lần mở sau.
async function updateSeed() {
  const report = await store.importFromUrl(DEFAULT_INDEX_URL, { updateOnly: true });
  if (report.some((r) => r.errors.length)) return;
  localStorage.setItem(FLAG_SEEDED, SEED_VERSION);
  if (report.length && document.body.dataset.screen === 'home') render();
}

const SYNC_AFTER = 60 * 60 * 1000; // mở lại app thì mỗi giờ mới xem gói mới một lần
let syncedAt = 0;
/** Tải phần chữ của các gói bài học mới. Có thêm bài thì vẽ lại các trang có danh sách bài, giữ chỗ đang xem. */
async function fetchPacks() {
  if (Date.now() - syncedAt < SYNC_AFTER) return;
  syncedAt = Date.now();
  const { added, failed, offline } = await syncPacks();
  if (offline || failed) syncedAt = 0; // còn thiếu gói thì lần quay lại app sau tải nốt, không chờ đủ một giờ
  if (!added) return;
  toast(`Đã tải ${added} gói bài học mới.`);
  if (['home', 'road', 'practice', 'mocks', 'data'].includes(document.body.dataset.screen)) {
    const y = scrollY;
    render();
    scrollTo(0, y);
  }
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintBar);

/** Lần đầu mở bản có giao diện mới: báo một câu, vì màu cũ vừa được thay. Cờ do index.html đặt. */
function tellNewLook() {
  if (!document.documentElement.dataset.fresh) return;
  delete document.documentElement.dataset.fresh;
  toast('App có giao diện mới. Muốn về màu cũ thì bấm Giao diện ở trang Học.');
}

async function start() {
  document.fonts?.load('18px "Toeic Pixel"').catch(() => {}); // nạp sẵn, để vào trò chơi là có chữ ngay
  tellNewLook();
  startSounds();
  unlockOnTap();
  startClock();
  addEventListener('click', (event) => { if (event.target.closest?.('a[href^="#/quiz"], a[href^="#/mock/"], a[href^="#/town"]')) unlockAudio(); }, true);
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
  await rescueStreak();
  await keepOldParts().catch(() => {}); // chưa ghi được thì lần mở sau ghi lại
  const won = await catchUpAwards().catch(() => 0);
  render();
  checkGifts().then(refreshCoach); // không chờ mạng rồi mới hiện trang
  if (won) toast(`Bạn có ${won} huy hiệu mới, xem ở trang Thưởng, mục Thành tích.`);
  if (seeded && seeded !== SEED_VERSION) updateSeed();
  fetchPacks();
}

start();

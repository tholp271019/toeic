// Giao diện: trả bản đã lưu ngay, đồng thời tải bản mới cho lần mở sau.
// Dữ liệu trong data/: ưu tiên bản mới trên mạng, mất mạng thì dùng bản đã lưu.
// Thêm file mới vào giao diện thì thêm vào SHELL và tăng số phiên bản.
const PREFIX = 'toeic-pwa-';
const CACHE = `${PREFIX}v62`;

const SHELL = [
  'index.html', 'manifest.webmanifest', 'css/style.css', 'fonts/toeic-pixel.ttf',
  'js/app.js', 'js/avatar-draw.js', 'js/awake.js', 'js/books.js', 'js/bosses.js', 'js/hunt-arena.js', 'js/boss-arena.js', 'js/boss-fx.js', 'js/chest.js', 'js/chest-scene.js', 'js/clock.js', 'js/coach.js', 'js/common-words.js', 'js/config.js', 'js/crossword.js', 'js/db.js', 'js/deals.js', 'js/decor.js', 'js/dungeon.js', 'js/dungeon-draw.js', 'js/effects.js', 'js/exam.js', 'js/feats.js', 'js/finale.js', 'js/festivals.js', 'js/epic-draw.js', 'js/style-draw.js', 'js/everyday-draw.js', 'js/festive-draw.js', 'js/fight.js', 'js/forest.js', 'js/forms.js', 'js/gacha.js', 'js/game.js', 'js/gear.js', 'js/gemini.js', 'js/giftcode.js', 'js/grammar.js', 'js/listening.js', 'js/lookup.js', 'js/memory.js', 'js/notebook.js', 'js/notes.js', 'js/phonics.js', 'js/say-check.js', 'js/sound-parts.js', 'js/voice-in.js', 'js/pdf.js', 'js/pdf-job.js', 'js/pdf-screen.js',
  'js/packs.js', 'js/peaks.js', 'js/pieces.js', 'js/poses.js', 'js/pixels.js', 'js/plan.js', 'js/practice.js', 'js/progress.js', 'js/quests.js', 'js/road.js', 'js/road-path.js', 'js/roadmap.js', 'js/scene.js', 'js/scope.js', 'js/score.js', 'js/learned.js', 'js/lunar.js', 'js/motion.js', 'js/music.js', 'js/sfx.js', 'js/skill-fx.js', 'js/skill-legend.js', 'js/skill-bone.js', 'js/skill-pen.js', 'js/skill-grove.js', 'js/skill-soft.js', 'js/skill-sword.js', 'js/speech.js', 'js/store.js', 'js/study.js', 'js/swipe.js', 'js/tape.js', 'js/tips.js', 'js/tower.js', 'js/town.js', 'js/town-cast.js', 'js/town-draw.js', 'js/town-fest.js', 'js/town-fest-draw.js', 'js/town-map.js', 'js/town-paint.js', 'js/town-people.js', 'js/town-places.js', 'js/town-place-draw.js', 'js/view-place.js', 'js/town-life.js', 'js/town-story.js', 'js/town-room.js', 'js/town-room-draw.js', 'js/town-room-turn.js', 'js/outdoors.js', 'js/view-talk.js', 'js/view-room.js', 'js/trees.js', 'js/ui.js', 'js/validate.js',
  'js/view-book.js', 'js/view-calendar.js', 'js/view-coach.js', 'js/view-grammar.js', 'js/view-phonics.js', 'js/view-say.js', 'js/view-home.js', 'js/view-me.js', 'js/view-session.js', 'js/view-data.js', 'js/view-practice.js', 'js/view-look.js', 'js/view-lookup.js', 'js/view-notes.js',
  'js/view-boss.js', 'js/view-dungeon.js', 'js/view-errand.js', 'js/view-errors.js', 'js/view-exam.js', 'js/view-festival.js', 'js/view-forest.js', 'js/view-games.js', 'js/view-gift.js', 'js/view-goal.js', 'js/view-medals.js', 'js/view-mock.js', 'js/view-pack.js', 'js/view-paper.js', 'js/view-review.js', 'js/view-rewards.js', 'js/view-road.js', 'js/view-shop.js', 'js/view-show.js', 'js/view-skill.js', 'js/view-thing.js', 'js/view-tower.js', 'js/view-town.js', 'js/view-wardrobe.js', 'js/wares.js', 'js/zip.js',
  'icons/books-180.png', 'icons/books-192.png', 'icons/books-512.png', 'icons/books-maskable-512.png',
];
const PACKS_URL = new URL('goi/', self.registration.scope).href; // gói bài học: js/packs.js tải rồi lưu vào IndexedDB, nên không giữ thêm bản ở đây
const DATA_URL = new URL('data/', self.registration.scope).href;
const INDEX_URL = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Chỉ xóa cache của app này: các trang GitHub Pages khác của bạn dùng chung tên miền.
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function fetchAndStore(request, key = request) {
  const cache = await caches.open(CACHE);
  const response = await fetch(request);
  if (response.ok) await cache.put(key, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    return await fetchAndStore(request);
  } catch (err) {
    const saved = await (await caches.open(CACHE)).match(request);
    if (saved) return saved;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope) || request.url.startsWith(PACKS_URL)) return;

  if (request.url.startsWith(DATA_URL)) {
    event.respondWith(networkFirst(request));
    return;
  }

  const path = new URL(request.url);
  const isPage = request.mode === 'navigate' && (path.href.split(/[?#]/)[0] === self.registration.scope || path.pathname.endsWith('/index.html'));
  if (request.mode === 'navigate' && !isPage) return; // trang khác, ví dụ mở thẳng README
  const key = isPage ? INDEX_URL : request.url;
  const fresh = fetchAndStore(isPage ? new Request(INDEX_URL, { cache: 'no-cache' }) : new Request(request, { cache: 'no-cache' }), key);
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(key)).then((saved) => saved ?? fresh));
});

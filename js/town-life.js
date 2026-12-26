// Đời sống ở TOEIC Town: truyện theo tuần, tình bạn, trò chuyện mỗi ngày và chuyện bất ngờ. Lời thoại ở js/town-story.js. Không đụng tới DOM hay bộ nhớ.
import { CHAPTER_CHEST, EVENT_CHEST, FRIEND, STORY } from './config.js';
import { chest, daysTo, weekOf } from './game.js';
import { PEOPLE } from './town-cast.js';
import { giveDecor } from './town-room.js';
import { CHAPTERS, CHATS, EVENTS } from './town-story.js';

const EPOCH = '2026-01-05';
const mod = (n, size) => ((n % size) + size) % size;
const dayNumber = (day) => daysTo(EPOCH, day);
const withTown = (wallet, change) => ({ ...wallet, town: { ...wallet.town, ...change } });

/* ---------- Truyện theo tuần ---------- */

/** `opened`: số chương đã mở, `count`: số chương mở trong tuần `week`, `read`: số chương đã đọc. Chương 1 mở sẵn. */
const storyIn = (wallet, week) => {
  const story = wallet.town.story ?? { start: week, opened: 1, week, count: 0, read: 0 };
  return story.week === week ? story : { ...story, week, count: 0 };
};
/** Số chương đã tới lịch: tuần đầu có hai chương, mỗi tuần sau thêm một. Tuần nào chưa mở kịp thì chương đó chờ sang tuần sau. */
const dueBy = (story, week) => Math.min(CHAPTERS.length, 2 + Math.floor(daysTo(story.start, week) / 7));
const mayOpen = (story, week) => story.opened < dueBy(story, week) && story.count < STORY.perWeek;

/** Ví sau khi mở các chương vừa đủ điểm. `xp`: điểm kinh nghiệm trong tuần. Không có gì đổi thì trả về đúng ví cũ. */
export function openChapters(wallet, today, xp) {
  const [week] = weekOf(today);
  let story = storyIn(wallet, week);
  while (mayOpen(story, week) && xp >= STORY.xp * (story.count + 1)) story = { ...story, opened: story.opened + 1, count: story.count + 1 };
  return story.opened === wallet.town.story?.opened ? wallet : withTown(wallet, { story });
}

/**
 * Truyện đang ở đâu: { read, opened, total, ready, goal, late }. `ready`: thứ tự chương đang chờ đọc, hoặc -1.
 * `goal`: { have, need } điểm trong tuần để mở chương kế tiếp, null khi phải chờ tuần sau hoặc đã mở hết. `late`: số chương còn nợ từ các tuần trước.
 */
export function storyOf(wallet, today, xp) {
  const [week] = weekOf(today);
  const story = storyIn(wallet, week);
  const need = STORY.xp * (story.count + 1);
  return {
    read: story.read, opened: story.opened, total: CHAPTERS.length, ready: story.read < story.opened ? story.read : -1,
    goal: mayOpen(story, week) ? { have: Math.min(xp, need), need } : null, late: Math.max(0, dueBy(story, week) - story.opened - 1),
  };
}
/** Xong chương thứ `index`. `good`: số câu đáp đúng theo từng người { linda: 2 }. Đọc lại thì không được thưởng nữa. */
export function endChapter(wallet, today, index, good) {
  const story = storyIn(wallet, weekOf(today)[0]);
  if (index !== story.read || index >= story.opened) return wallet;
  const { title, gift } = CHAPTERS[index];
  let next = withTown(wallet, { story: { ...story, read: index + 1 } });
  next = { ...next, chests: [...next.chests, chest('story', index + 1, `Chương ${index + 1}: ${title}`, CHAPTER_CHEST)] };
  for (const [id, n] of Object.entries(good)) next = befriend(next, id, n * FRIEND.reply);
  return gift ? giveDecor(next, gift) : next;
}

/* ---------- Tình bạn ---------- */

/** Mức thân của một người: 0 tới 5 tim. */
export const heartsOf = (points = 0) => FRIEND.hearts.filter((n) => points >= n).length;
export const friendOf = (wallet, id) => {
  const points = wallet.town.friends?.[id] ?? 0;
  const hearts = heartsOf(points);
  return { points, hearts, next: FRIEND.hearts[hearts] };
};
/** Thân thêm với một người. Mỗi mức tim mới có quà một lần: vàng, và ở mức FRIEND.photo thì thêm ảnh của người đó để treo trong phòng. */
export function befriend(wallet, id, points) {
  if (!points || !PEOPLE.some((person) => person.id === id)) return wallet;
  const before = friendOf(wallet, id);
  let next = withTown(wallet, { friends: { ...wallet.town.friends, [id]: before.points + points } });
  for (let level = before.hearts + 1; level <= friendOf(next, id).hearts; level++) {
    next = { ...next, gold: next.gold + FRIEND.gifts[level - 1] };
    if (level === FRIEND.photo) next = giveDecor(next, `photo-${id}`);
  }
  return next;
}

/** Câu chuyện hôm nay của một người. Mỗi ngày một câu, lần lượt rồi quay vòng. */
export function chatOf(id, today) {
  const list = CHATS[id];
  const [en, vi, ...replies] = list[mod(dayNumber(today) + PEOPLE.findIndex((person) => person.id === id), list.length)];
  return [[id, en, vi, ...replies]];
}
export const hasChatted = (wallet, id, today) => wallet.town.talked?.day === today && wallet.town.talked.ids.includes(id);
export function endChat(wallet, id, today, good) {
  if (hasChatted(wallet, id, today)) return wallet;
  const ids = wallet.town.talked?.day === today ? wallet.town.talked.ids : [];
  return befriend(withTown(wallet, { talked: { day: today, ids: [...ids, id] } }), id, good ? FRIEND.chatRight : FRIEND.chat);
}

/** Những gì vừa được, so hai ví: { friends: [{ id, points, hearts }], gold, decor, chests }. `hearts`: mức tim mới, hoặc 0. */
export function giftsOf(before, after) {
  const friends = PEOPLE.map(({ id }) => {
    const [a, b] = [friendOf(before, id), friendOf(after, id)];
    return { id, points: b.points - a.points, hearts: b.hearts > a.hearts ? b.hearts : 0 };
  }).filter((friend) => friend.points > 0);
  return {
    friends, gold: Math.max(0, after.gold - before.gold), decor: (after.room.own ?? []).filter((id) => !before.room.own?.includes(id)),
    chests: after.chests.filter((box) => !before.chests.some((old) => old.id === box.id)),
  };
}

/* ---------- Chuyện bất ngờ ---------- */

// Chỗ khách đứng hoặc đồ rơi, đều ở khu mở sẵn, không chắn lối đi và không che tên ai.
export const SPOTS = [[7, 9], [18, 9], [6, 8], [21, 6], [13, 7], [3, 8], [20, 10], [6, 10], [14, 9], [9, 10]];
/** Chuyện của một ngày, kèm `spot`: { x, y } với những chuyện có người hoặc đồ vật trên bản đồ. */
export function eventOf(today) {
  const n = dayNumber(today);
  const event = EVENTS[mod(n, EVENTS.length)];
  const [x, y] = SPOTS[mod(n * 3, SPOTS.length)];
  return event.kind === 'sale' ? event : { ...event, spot: { x, y } };
}
export const isSale = (today) => eventOf(today).kind === 'sale';
export const isEventDone = (wallet, today) => wallet.town.event === today;
/** Đang cầm món đồ nhặt được hôm nay, chưa trả. */
export const isHolding = (wallet, today) => wallet.town.held === today && !isEventDone(wallet, today);
export const pickUp = (wallet, today) => withTown(wallet, { held: today });
/** Xong chuyện hôm nay: một rương nhỏ, và trả đồ thì thân thêm với chủ của nó. */
export function endEvent(wallet, today) {
  const event = eventOf(today);
  if (event.kind === 'sale' || isEventDone(wallet, today)) return wallet;
  const next = withTown(wallet, { event: today });
  const title = event.kind === 'lost' ? `Trả lại ${event.name[0].toLowerCase()}${event.name.slice(1)}` : `Giúp ${event.guest.name}`;
  return befriend({ ...next, chests: [...next.chests, chest('event', today, title, EVENT_CHEST)] }, event.owner, FRIEND.found);
}

/* ---------- Cắt cảnh ---------- */

/**
 * Chia các bước của một cuộc nói chuyện thành từng cảnh, mỗi cảnh một màn hình: { who, lines, ask }.
 * `lines`: [{ en, vi }], lời kể thì không có `en`. `ask`: { choices: [{ en, vi, why }], answer: 0 } cho câu nói cuối của cảnh.
 */
export function scenesOf(steps) {
  const scenes = [];
  let open = null;
  for (const [who, ...rest] of steps) {
    if (!open || (who && open.who && open.who !== who)) { open = { who: '', lines: [] }; scenes.push(open); }
    if (!who) { open.lines.push({ vi: rest[0] }); continue; }
    const [en, vi, ...replies] = rest;
    open.who = who;
    open.lines.push({ en, vi });
    if (!replies.length) continue;
    open.ask = { choices: replies.map(([text, meaning, why]) => ({ en: text, vi: meaning, why })), answer: 0 };
    open = null;
  }
  return scenes;
}

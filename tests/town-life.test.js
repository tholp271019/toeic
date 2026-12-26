// Đời sống ở TOEIC Town: truyện tuần, tình bạn, trò chuyện, chuyện bất ngờ và phòng riêng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRIEND, STORY } from '../js/config.js';
import { addDays, buy, newWallet, openWallet } from '../js/game.js';
import { BOARDS, PEOPLE, ZONES } from '../js/town-cast.js';
import { SPOTS, befriend, chatOf, endChapter, endChat, endEvent, eventOf, friendOf, giftsOf, hasChatted, heartsOf, isEventDone, isHolding, isSale, openChapters, pickUp, scenesOf, storyOf } from '../js/town-life.js';
import { HOME, START, around, findPath, isFree, visit, whoAt, zoneAt } from '../js/town-map.js';
import { DECOR, PAINTS, ROOM, decorOf, firstSpot, fits, giveDecor, ownsDecor, priceOf, putAway, putDecor, roomOf, spotAt, thingAt, usePaint } from '../js/town-room.js';
import { CHAPTERS, CHATS, EVENTS, HAROLD } from '../js/town-story.js';
import { validateBackup } from '../js/validate.js';

const MONDAY = '2026-12-21';
const week = (n) => addDays(MONDAY, 7 * n);
const closed = (zone) => !ZONES[zone].pass;
const backup = (wallet) => validateBackup({ app: 'toeic-pwa', version: 1, units: [], cards: [], answers: [], wallet: [wallet] });

test('chương 1 mở sẵn, mỗi tuần đủ điểm thì mở thêm một chương', () => {
  const first = openChapters(newWallet(), MONDAY, 0);
  assert.deepEqual([storyOf(first, MONDAY, 0).ready, storyOf(first, MONDAY, 0).opened], [0, 1]);
  assert.deepEqual(storyOf(newWallet(), MONDAY, 0), storyOf(first, MONDAY, 0), 'chưa ghi gì thì cũng thấy như vậy');
  assert.equal(openChapters(first, MONDAY, STORY.xp - 1), first, 'chưa đủ điểm thì ví không đổi');
  const second = openChapters(first, addDays(MONDAY, 3), STORY.xp);
  assert.equal(second.town.story.opened, 2);
  assert.equal(openChapters(second, addDays(MONDAY, 5), STORY.xp * 9), second, 'mỗi tuần một chương mới, học nhiều hơn cũng không mở trước lịch');
  assert.equal(storyOf(second, addDays(MONDAY, 5), STORY.xp * 9).goal, null);
  assert.equal(openChapters(second, week(1), STORY.xp).town.story.opened, 3);
});

test('tuần nào lỡ thì chương vẫn còn, tuần sau học gấp đôi là đuổi kịp', () => {
  const first = openChapters(newWallet(), MONDAY, 0);
  assert.equal(storyOf(first, week(1), 0).late, 1);
  assert.equal(openChapters(first, week(1), STORY.xp).town.story.opened, 2);
  assert.equal(openChapters(first, week(1), STORY.xp * 2).town.story.opened, 3);
  assert.equal(openChapters(first, week(6), STORY.xp * 9).town.story.opened, 1 + STORY.perWeek, 'một tuần không mở quá mức');
  let wallet = first;
  for (let n = 0; n < 20; n++) wallet = openChapters(wallet, week(n), STORY.xp);
  assert.equal(wallet.town.story.opened, CHAPTERS.length);
  assert.deepEqual([storyOf(wallet, week(20), 0).goal, storyOf(wallet, week(20), 0).late], [null, 0]);
});

test('đọc xong chương thì có rương, thân thêm và quà, đọc lại thì không', () => {
  let wallet = newWallet();
  for (let n = 0; n < 4; n++) wallet = openChapters(wallet, week(n), STORY.xp);
  assert.equal(endChapter(wallet, week(3), 2, {}), wallet, 'chưa tới lượt chương 3');
  for (let i = 0; i < 4; i++) {
    const next = endChapter(wallet, week(3), i, { [CHAPTERS[i].who]: 3, harold: 1 });
    const got = giftsOf(wallet, next);
    assert.equal(got.chests.length, 1);
    assert.deepEqual(got.friends.map((f) => [f.id, f.points]), [[CHAPTERS[i].who, 3 * FRIEND.reply]]);
    assert.deepEqual(got.decor, CHAPTERS[i].gift ? [CHAPTERS[i].gift] : []);
    assert.equal(endChapter(next, week(3), i, { linda: 3 }), next, 'đọc lại');
    wallet = next;
  }
  assert.equal(storyOf(wallet, week(3), 0).ready, 4);
  assert.deepEqual(backup(wallet), []);
});

test('mức tim: vàng một lần, và ảnh để treo trong phòng', () => {
  assert.deepEqual([0, 3, 4, 10, 20, 34, 50, 999].map(heartsOf), [0, 0, 1, 2, 3, 4, 5, 5]);
  let wallet = newWallet();
  for (let i = 0; i < 60; i++) wallet = befriend(wallet, 'linda', 1);
  assert.equal(wallet.gold, FRIEND.gifts.reduce((a, b) => a + b));
  assert.equal(befriend(newWallet(), 'linda', 60).gold, wallet.gold, 'cộng một lần hay nhiều lần đều như nhau');
  assert.ok(ownsDecor(wallet, 'photo-linda') && roomOf(wallet).put.some((p) => p.id === 'photo-linda'));
  assert.equal(friendOf(wallet, 'linda').next, undefined);
  assert.equal(befriend(wallet, HAROLD.id, 3), wallet, 'người chỉ có trong truyện thì không kết bạn');
});

test('mỗi người trò chuyện được một lần một ngày', () => {
  const once = endChat(newWallet(), 'ken', MONDAY, true);
  assert.equal(friendOf(once, 'ken').points, FRIEND.chatRight);
  assert.equal(endChat(once, 'ken', MONDAY, true), once);
  const two = endChat(once, 'rosa', MONDAY, false);
  assert.equal(friendOf(two, 'rosa').points, FRIEND.chat);
  assert.ok(hasChatted(two, 'ken', MONDAY) && hasChatted(two, 'rosa', MONDAY) && !hasChatted(two, 'ken', addDays(MONDAY, 1)));
  assert.equal(friendOf(endChat(two, 'ken', addDays(MONDAY, 1), true), 'ken').points, 2 * FRIEND.chatRight);
  for (const { id } of PEOPLE) assert.notDeepEqual(chatOf(id, MONDAY), chatOf(id, addDays(MONDAY, 1)), id);
});

test('chuyện bất ngờ: mỗi ngày một chuyện, thưởng một lần', () => {
  const list = Array.from({ length: EVENTS.length }, (_, i) => eventOf(addDays(MONDAY, i)));
  assert.equal(new Set(list.map((e) => e.id)).size, EVENTS.length, 'đi hết một vòng mới lặp lại');
  for (let i = 0; i < EVENTS.length; i++) {
    const day = addDays(MONDAY, i);
    const event = list[i];
    const next = endEvent(newWallet(), day);
    if (event.kind === 'sale') { assert.ok(isSale(day)); assert.deepEqual(next, newWallet()); continue; }
    assert.ok(isEventDone(next, day) && !isEventDone(next, addDays(day, 1)));
    assert.equal(next.chests.length, 1);
    assert.equal(endEvent(next, day), next);
    assert.equal(friendOf(next, event.owner).points, event.kind === 'lost' ? FRIEND.found : 0);
  }
  const held = pickUp(newWallet(), MONDAY);
  assert.ok(isHolding(held, MONDAY) && !isHolding(held, addDays(MONDAY, 1)));
});

test('khách và đồ rơi luôn ở chỗ đi tới được, và không chặn đường của ai', () => {
  const ids = [...PEOPLE, ...BOARDS].filter((x) => closed(x.zone)).map((x) => x.id);
  for (const [x, y] of SPOTS) {
    assert.ok(isFree(x, y, closed), `(${x}, ${y}) đang trống`);
    assert.notEqual([x, y].join(), [START.x, START.y].join());
    visit({ x, y });
    assert.equal(whoAt(x, y), 'guest');
    assert.ok(findPath(START, around({ x, y }, closed), closed), `tới được (${x}, ${y})`);
    for (const id of ids) assert.ok(findPath(START, around(placeAt(id), closed), closed), `${id} khi có khách ở (${x}, ${y})`);
    assert.ok(findPath(START, around(HOME, closed), closed), 'tới được cửa nhà');
  }
  visit(null);
  assert.equal(whoAt(...SPOTS.at(-1)), undefined);
  const places = [...PEOPLE, ...BOARDS].map((who) => placeAt(who.id));
  for (const [x, y] of SPOTS) assert.ok(!places.some((p) => p.x === x && y > p.y && y - p.y <= 2), `(${x}, ${y}) không che tên người đứng ngay trên`);
  for (const e of EVENTS) assert.ok(e.news.length <= 32, `${e.id}: dòng báo vừa màn hình nhỏ`);
  for (const e of EVENTS) if (e.kind === 'lost') assert.ok(closed(PEOPLE.find((p) => p.id === e.owner).zone), `${e.id}: chủ ở khu mở sẵn`);
});
const placeAt = (id) => { for (let y = 0; y < 22; y++) for (let x = 0; x < 28; x++) if (whoAt(x, y) === id) return { x, y }; throw new Error(id); };

test('lời thoại: đủ người, mỗi câu hỏi có một câu đáp đúng và hai câu sai có lời giải', () => {
  const talks = [
    ...CHAPTERS.map((c) => [c.title, c.steps, 3]), ...EVENTS.filter((e) => e.steps).map((e) => [e.id, e.steps, 2]),
    ...PEOPLE.flatMap(({ id }) => CHATS[id].map((chat, i) => [`${id} ${i}`, [[id, ...chat]], 1]))];
  const names = [...PEOPLE.map((p) => p.id), 'guest', HAROLD.id, ''];
  for (const [name, steps, least] of talks) {
    assert.ok(steps.filter((s) => s.length > 3).length >= least, `${name}: đủ câu hỏi`);
    for (const [who, en, vi, ...replies] of steps) {
      assert.ok(names.includes(who), `${name}: ${who}`);
      if (!who) { assert.ok(en && vi === undefined); continue; }
      assert.ok(en && vi, `${name}: có bản dịch`);
      assert.ok(!/[àáạảãâăđêôơưỳýỵỷỹ]/i.test(en), `${name}: câu tiếng Anh ${en}`);
      if (!replies.length) continue;
      assert.deepEqual(replies.map((r) => r.length), [2, 3, 3], `${name}: ${en}`);
      assert.equal(new Set(replies.map((r) => r[0])).size, 3);
    }
  }
  for (const { who, gift } of CHAPTERS) { assert.ok(closed(PEOPLE.find((p) => p.id === who).zone)); assert.ok(!gift || decorOf(gift).from); }
});

test('cắt cảnh: đổi người nói hoặc hỏi xong thì sang cảnh mới, lời kể đi cùng câu sau nó', () => {
  const ask = ['linda', 'Hi?', 'Chào?', ['Yes', 'Vâng'], ['No', 'Không', 'vì'], ['So', 'Nên', 'vì']];
  const scenes = scenesOf([['', 'kể'], ['linda', 'One.', 'Một.'], ask, ['', 'kể tiếp'], ['ken', 'Two.', 'Hai.'], ['linda', 'Three.', 'Ba.'], ['', 'hết']]);
  assert.deepEqual(scenes.map((s) => [s.who, s.lines.length, Boolean(s.ask)]), [['linda', 3, true], ['ken', 2, false], ['linda', 2, false]]);
  for (const { steps } of CHAPTERS) assert.equal(scenesOf(steps).flatMap((s) => s.lines).length, steps.length);
});

test('phòng: đồ không chồng nhau, thảm nằm dưới đồ khác, đồ treo chỉ ở trên tường', () => {
  const start = newWallet();
  assert.deepEqual(roomOf(start).put.map((p) => p.id), ['bed', 'desk']);
  for (const p of roomOf(start).put) assert.ok(fits(roomOf(start).put, p.id, p.x, p.y));
  assert.ok(!fits(roomOf(start).put, 'chair', 0, 4) && !fits([], 'chair', 0, 1) && !fits([], 'clock', 0, 5) && !fits([], 'bed', 9, 5));
  assert.ok(fits(roomOf(start).put, 'rug-round', 0, 4));
  // Mọi món đều đặt được vào phòng trống, và cho hết vào thì món nào hết chỗ sẽ nằm trong kho.
  let wallet = start;
  for (const thing of DECOR) { assert.ok(firstSpot([], thing.id), thing.id); wallet = giveDecor(wallet, thing.id); }
  const { put, own } = roomOf(wallet);
  assert.equal(new Set(own).size, own.length);
  for (const p of put) assert.ok(fits(put, p.id, p.x, p.y), p.id);
  assert.deepEqual(backup(wallet), []);
  assert.equal(putDecor(start, 'piano', 3, 5), start, 'chưa có thì không đặt được');
  assert.equal(roomOf(putAway(wallet, 'bed')).put.some((p) => p.id === 'bed'), false);
});

test('phòng: chạm vào ô nào thì đặt quanh ô đó, chọn được cả phần cao của món đồ', () => {
  const put = [{ id: 'shelf', x: 6, y: 3 }, { id: 'rug-round', x: 5, y: 5 }, { id: 'table', x: 5, y: 5 }];
  assert.equal(thingAt(put, 6, 2).id, 'shelf');
  assert.equal(thingAt(put, 5, 5).id, 'table');
  assert.equal(thingAt(put, 7, 6).id, 'rug-round');
  assert.equal(thingAt(put, 0, 8), null);
  assert.deepEqual(spotAt([], 'sofa', 9, 4), { x: 7, y: 4 }, 'sát tường thì lùi vào');
  assert.equal(spotAt([], 'sofa', 4, 1), null);
  assert.deepEqual(spotAt(put, 'shelf', 1, 8), { x: 0, y: 8 });
});

test('mua đồ: trừ tiền, chỉ mua một lần, ngày giảm giá rẻ hơn', () => {
  const rich = { ...newWallet(), gold: 1000, gems: 50 };
  const sofa = decorOf('sofa');
  const bought = giveDecor(buy(rich, sofa), 'sofa');
  assert.equal(bought.gold, 1000 - sofa.price);
  assert.ok(ownsDecor(bought, 'sofa'));
  assert.equal(giveDecor(bought, 'sofa'), bought);
  assert.equal(priceOf(sofa, true), Math.round(sofa.price * 0.7));
  const night = giveDecor(rich, 'paper-night');
  assert.equal(roomOf(night).paper, 'paper-night');
  assert.equal(roomOf(usePaint(night, 'paper-cream')).paper, 'paper-cream');
  assert.equal(usePaint(rich, 'paper-mint'), rich);
  assert.equal(new Set([...DECOR, ...PAINTS].map((x) => x.id)).size, DECOR.length + PAINTS.length);
  assert.ok(ROOM.wall < ROOM.h && zoneAt(HOME.x, HOME.y) === 'office');
});

test('ví cũ chưa có truyện và phòng vẫn mở được, bản sao lưu hỏng thì báo', () => {
  const { town, room, ...old } = newWallet();
  assert.deepEqual([openWallet(old).town, openWallet(old).room], [town, room]);
  assert.deepEqual(backup(old), []);
  assert.deepEqual(backup({ ...old, town: { story: { start: 'x' } } }), ['Ví thưởng không hợp lệ']);
  assert.deepEqual(backup({ ...old, room: { put: [{ id: 'lạ', x: 0, y: 0 }] } }), ['Ví thưởng không hợp lệ']);
  assert.deepEqual(backup({ ...old, room: { paper: 'lạ' } }), ['Ví thưởng không hợp lệ']);
});

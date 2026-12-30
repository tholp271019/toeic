// Trang trí ngày lễ ở TOEIC Town: ngày treo và gỡ, chỗ bày không chắn lối, mỗi dịp đủ hình, lời chào, từ và nhạc.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FESTIVALS, festsOn } from '../js/festivals.js';
import { addDays } from '../js/game.js';
import { TUNES } from '../js/music.js';
import { BOARDS, PEOPLE } from '../js/town-cast.js';
import { TOWN_FESTS, decorFor, decorOn, decorSpan, festOn, greetingOf, setFestOn, townFest } from '../js/town-fest.js';
import { ART, HATS, bulbsOf, drawBulbs, drawFest, dressGround, dressTown, hasSnow, treeOf, withHat } from '../js/town-fest-draw.js';
import { SPOTS } from '../js/town-life.js';
import { BUILDINGS, DOORS, FEST_SPOTS, GATES, PROPS, SIZE, START, around, decorate, findPath, isFree, placeOf, trees } from '../js/town-map.js';
import { PAINT_PROP, eaveOf, hasBoard, paintBoard, paintFences, paintGround, paintHouse, paintRoads, paintShades, paintTree } from '../js/town-paint.js';

const saved = new Map();
globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
const open = () => true;

test('trang trí treo trước sự kiện ba ngày, Tết thì dài hơn, hết dịp thì gỡ', () => {
  const ids = (...days) => days.map((day) => decorOn(day)?.id);
  assert.deepEqual(ids('2026-12-16', '2026-12-17', '2026-12-26', '2026-12-27', '2027-01-03', '2027-01-04'), [undefined, 'noel', 'noel', 'newyear', 'newyear', undefined]);
  assert.deepEqual(ids('2027-01-22', '2027-01-23', '2027-02-06', '2027-02-12'), [undefined, 'tet', 'tet', 'tet']);
  assert.deepEqual(ids('2027-09-08', '2027-09-09', '2027-09-15'), [undefined, 'moon', 'moon']);
});

test('ngày nào có sự kiện thì thị trấn trang trí đúng một sự kiện đang mở', () => {
  for (let day = '2026-12-01'; day < '2031-01-01'; day = addDays(day, 1)) {
    const running = festsOn(day).map((fest) => fest.id);
    const decor = decorOn(day);
    if (running.length) assert.ok(running.includes(decor?.id), `${day}: ${running} nhưng treo ${decor?.id}`);
    if (decor) { const [from, to] = decorSpan(decor); assert.ok(from <= day && day <= to, day); }
  }
});

test('mỗi ngày lễ có đủ băng rôn, lời chào, từ kèm phiên âm, nhạc và bộ hình', () => {
  assert.deepEqual(Object.keys(TOWN_FESTS).sort(), FESTIVALS.map((fest) => fest.id).sort());
  assert.deepEqual(Object.keys(ART).sort(), Object.keys(TOWN_FESTS).sort());
  for (const [id, { sign, hello, words, tune }] of Object.entries(TOWN_FESTS)) {
    assert.match(sign, /^[A-Z' -]{5,24}$/, id);
    assert.ok(TUNES[tune]?.soft, `${id}: thiếu nhạc`);
    assert.ok(hello.length >= 2 && hello.every(([en, vi]) => /[.!?]$/.test(en) && /[.!?]$/.test(vi)), id);
    assert.ok(words.length >= 5 && words.every((word) => word.length === 3 && /^\/[^/]+\/$/.test(word[1]) && word[2]), id);
    assert.equal(new Set(words.map(([en]) => en)).size, words.length, id);
    const { en, vi, word } = greetingOf({ id }, PEOPLE.length);
    assert.ok(en && vi && word.length === 3);
    assert.ok(HATS[ART[id].hat], `${id}: thiếu mũ`);
    assert.equal(decorFor(id, '2026-12-27').id, id);
  }
  assert.equal(decorFor('khong-co', '2026-12-27'), undefined);
});

const R = (x, y, w, h, c) => { assert.ok([x, y, w, h].every(Number.isFinite) && w >= 0 && h >= 0 && /^(#[0-9a-f]{6}([0-9a-f]{2})?|rgba\([\d., ]+\))$/.test(c), `${x} ${y} ${w} ${h} ${c}`); };
test('hình của bộ nào cũng vẽ được, mọi ô tô đều có số và màu hợp lệ', () => {
  for (const id of Object.keys(ART)) {
    dressGround(R, id);
    const [bulbs, bulb] = bulbsOf();
    dressTown(R, id, '2027', bulb);
    trees.forEach(([x, y], n) => { const spec = treeOf(id, x, y, n); if (spec) paintTree(R, x * 32 + 16, y * 32 + 31, spec, bulb); });
    assert.ok(bulbs.every((one) => Number.isInteger(one.x) && Number.isInteger(one.y)), id);
    assert.ok((ART[id].bright ?? []).every((name) => ART[id][name]), id);
    for (const t of [0, 0.7, 3.3, 9.1]) { drawFest(R, id, t, () => true); drawBulbs(R, bulbs, t, true, () => true); }
    for (let n = 0; n < 6; n++) HATS[ART[id].hat](R, 0, 0, n);
    for (const name of ['west', 'north', 'stage', 'side', 'pot']) assert.ok(ART[id][name] || ART[id].live?.[name], `${id}: chỗ ${name} còn trống`);
  }
  const look = { shirt: '#ffffff' };
  assert.equal(withHat(look, undefined, 1), look);
  assert.equal(withHat(look, 'noel', 1).fest, 'santa');
});

test('cảnh thị trấn vẽ được cả khi có tuyết, nhà nào cũng có biển tên, cửa sổ sáng đèn và mép mái nằm trên tường', () => {
  for (const snow of [false, true]) {
    const into = { panes: [], signs: [], snow };
    paintGround(R, { snow }); paintRoads(R); paintFences(R, snow);
    paintShades(R, { buildings: BUILDINGS, props: PROPS, trees, spots: [{ x: 1, y: 1 }] });
    for (const b of BUILDINGS) {
      const before = into.panes.length;
      paintHouse(R, b, into);
      assert.ok(into.panes.length > before, `${b.id}: không có cửa sổ`);
      assert.ok(into.panes.slice(before).every(([x, , w]) => x >= b.x * 32 && x + w <= (b.x + b.w) * 32), `${b.id}: cửa sổ lọt ra ngoài tường`);
      assert.ok(eaveOf(b) > b.y * 16 && eaveOf(b) < (b.y + b.h) * 16 - 16, b.id);
    }
    assert.deepEqual(into.signs.map((one) => one.text), BUILDINGS.map((b) => b.label));
  }
  for (const { kind, x, y } of PROPS) PAINT_PROP[kind](R, x * 32, y * 32);
  for (const id of ['bulletin', 'menu', 'flights', 'notice', 'daily', 'mail']) { assert.ok(hasBoard(id), id); paintBoard(R, id, 0, 0); }
  for (const round of [false, true]) paintTree(R, SIZE.w, SIZE.h, { round });
});

test('bày đồ rồi vẫn tới được mọi người, mọi cửa và mọi chỗ có chuyện bất ngờ', () => {
  decorate(true);
  try {
    assert.ok(isFree(START.x, START.y, open));
    for (const { id } of [...PEOPLE, ...BOARDS]) { const spot = placeOf(id); assert.ok(findPath(START, around(spot, open), open), `không tới được ${id}`); }
    for (const spot of [...DOORS, ...GATES]) assert.ok(findPath(START, around(spot, open), open), `không tới được cửa ${spot.x}, ${spot.y}`);
    for (const [x, y] of SPOTS) assert.ok(isFree(x, y, open) && findPath(START, around({ x, y }, open), open), `chỗ ${x}, ${y} bị chắn`);
    assert.ok(!isFree(...FEST_SPOTS.pots[0], open));
  } finally { decorate(false); }
  assert.ok(isFree(...FEST_SPOTS.pots[0], open), 'dọn đồ thì đi lại được như cũ');
});

test('công tắc mặc định bật, tắt đồ trang trí thì thị trấn về như thường', () => {
  assert.ok(festOn('decor') && festOn('air') && festOn('music'));
  assert.equal(townFest('2026-12-24').id, 'noel');
  setFestOn('decor', false);
  assert.equal(townFest('2026-12-24'), undefined);
  assert.ok(festOn('air'));
  setFestOn('decor', true);
});

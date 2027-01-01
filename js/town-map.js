// Bản đồ TOEIC Town: ô đất, vật cản, chỗ đứng của nhân vật, và cách tìm đường. Không đụng tới DOM.
export const SIZE = { w: 42, h: 22 };
export const START = { x: 7, y: 8, dir: 'down' };
export const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// [loại đất, x, y, rộng, cao], ô sau đè lên ô trước. Chỗ không ghi là cỏ.
const GROUNDS = [
  ['tarmac', 1, 13, 11, 8], ['garden', 16, 13, 10, 8], ['road', 13, 1, 2, 20], ['road', 1, 10, 40, 2],
  ['plaza', 2, 6, 10, 3], ['plaza', 16, 6, 10, 3], ['plaza', 16, 16, 10, 2],
  ['plaza', 28, 6, 13, 3], ['garden', 28, 13, 13, 8], ['plaza', 32, 12, 4, 7], ['plaza', 28, 16, 13, 2],
];
const FENCES = [[1, 12, 12, 1], [12, 12, 1, 9], [15, 12, 12, 1], [15, 12, 1, 9]];
const WATER = [[22, 18, 4, 2]];
const TREES = [[1, 4], [1, 9], [15, 3], [26, 3], [26, 6], [16, 9], [16, 20], [20, 20], [25, 13], [16, 13],
  // Hàng cây ngăn khu trung tâm với phần cũ, chừa lối cho con đường, và cây trong công viên.
  ...Array.from({ length: 20 }, (_, i) => [27, i + 1]).filter(([, y]) => y !== 10 && y !== 11), [29, 13], [39, 13], [28, 20], [40, 20], [31, 20], [37, 20], [35, 3]];

export const BUILDINGS = [
  { id: 'office', x: 2, y: 2, w: 7, h: 4, label: 'OFFICE', wall: '#efe4cc', roof: '#3f6f91', door: '#5b3a1e' },
  { id: 'home', x: 10, y: 3, w: 3, h: 3, label: 'HOME', wall: '#f7ead6', roof: '#7a5aa8', door: '#8a4b2a' },
  { id: 'tower', x: 13, y: 1, w: 2, h: 4, label: 'GRAMMAR', wall: '#e9e2f2', roof: '#8d4fa3', door: '#5a3270' },
  { id: 'bistro', x: 17, y: 2, w: 8, h: 4, label: 'BISTRO', wall: '#f6d7b0', roof: '#b5432f', door: '#6b3b20' },
  { id: 'terminal', x: 2, y: 13, w: 9, h: 3, label: 'AIRPORT', wall: '#dfe8ee', roof: '#5b7d99', door: '#9fd3ef' },
  { id: 'hotel', x: 17, y: 13, w: 8, h: 3, label: 'HARBOR HOTEL', wall: '#f1ead8', roof: '#2f7f73', door: '#7a4a24' },
  { id: 'bank', x: 28, y: 2, w: 6, h: 4, label: 'BANK', wall: '#e9e1cc', roof: '#4a5a78', door: '#7a5a1e' },
  { id: 'hospital', x: 36, y: 2, w: 5, h: 4, label: 'HOSPITAL', wall: '#f4f8f8', roof: '#2f9d8f', door: '#9fd3ef' },
  { id: 'cave', x: 38, y: 16, w: 3, h: 3, label: 'DUNGEON', wall: '#7d7a92', roof: '#6a6680', door: '#1a1430' },
];
/** Đồ trang trí, chiếm chỗ như vật cản. */
export const PROPS = [
  { kind: 'plane', x: 3, y: 19, w: 5, h: 2 }, { kind: 'table', x: 19, y: 9, w: 1, h: 1 }, { kind: 'table', x: 22, y: 9, w: 1, h: 1 },
  { kind: 'bench', x: 3, y: 9, w: 2, h: 1 }, { kind: 'lamp', x: 12, y: 9, w: 1, h: 1 }, { kind: 'lamp', x: 15, y: 9, w: 1, h: 1 }, { kind: 'lamp', x: 21, y: 19, w: 1, h: 1 },
  { kind: 'fountain', x: 33, y: 14, w: 2, h: 2 }, { kind: 'bench', x: 30, y: 15, w: 2, h: 1 }, { kind: 'bench', x: 36, y: 15, w: 2, h: 1 }, { kind: 'bench', x: 33, y: 19, w: 2, h: 1 },
  { kind: 'lamp', x: 31, y: 12, w: 1, h: 1 }, { kind: 'lamp', x: 36, y: 12, w: 1, h: 1 }, { kind: 'lamp', x: 35, y: 9, w: 1, h: 1 },
];
/** Ghế đá để ngồi nghỉ. */
export const BENCHES = PROPS.filter((prop) => prop.kind === 'bench');
export const benchAt = (x, y) => (room ? undefined : BENCHES.find((b) => x >= b.x && x < b.x + b.w && y === b.y));
/** Các nhà vào được. Cửa nằm trên tường nhà nên đứng ở ô phía dưới để mở. */
export const HOME = { x: 11, y: 5 };
export const DOORS = [{ id: 'home', ...HOME }, { id: 'tower', x: 13, y: 4 }, { id: 'tower', x: 14, y: 4 }, { id: 'office', x: 5, y: 5 }, { id: 'bistro', x: 20, y: 5 }, { id: 'bistro', x: 21, y: 5 }, { id: 'terminal', x: 6, y: 15 },
  { id: 'bank', x: 30, y: 5 }, { id: 'bank', x: 31, y: 5 }, { id: 'hospital', x: 38, y: 5 }, { id: 'cave', x: 39, y: 18 }];

let room = null;
/** Vào một phòng (xem roomOf trong js/town-places.js), hoặc null là ra phố. Mọi hàm dưới đây khi đó tính theo phòng ấy. */
export const enterRoom = (next) => { room = next ?? null; };
export const sizeNow = () => room ?? SIZE;
export const doorAt = (x, y) => (room ? (x === room.exit.x && y === room.exit.y + 1 ? 'out' : undefined) : DOORS.find((door) => door.x === x && door.y === y)?.id);
/** Nhà vào được mà ô này là một phần của nó, để chạm vào đâu trên nhà cũng được. */
export const houseAt = (x, y) => (room ? undefined : BUILDINGS.find((b) => DOORS.some(({ id }) => id === b.id) && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)?.id);
export const GATES = [{ zone: 'airport', x: 12, y: 17 }, { zone: 'hotel', x: 15, y: 17 }];

const PLACES = {
  linda: [5, 7], daniel: [8, 7], priya: [2, 7], omar: [11, 7], rosa: [17, 7], ken: [23, 7], hana: [25, 9],
  marco: [5, 17], nina: [2, 17], tom: [10, 19], grace: [21, 17], victor: [24, 17], mei: [18, 19],
  bulletin: [10, 9], menu: [20, 7], flights: [8, 17], notice: [18, 16], daily: [30, 9], mail: [29, 7], wish: [34, 14],
};
export const placeOf = (id) => { const [x, y] = room?.spots[id] ?? PLACES[id]; return { x, y }; };
const taken = new Map(Object.entries(PLACES).map(([id, [x, y]]) => [y * SIZE.w + x, id]));
// Đài phun nước rộng 2 × 2 ô, đứng phía nào cũng dùng được.
for (const { kind, x, y } of PROPS) if (kind === 'fountain') for (const i of [0, 1]) for (const j of [0, 1]) taken.set((y + j) * SIZE.w + x + i, 'wish');
/** Đặt khách hoặc món đồ rơi của hôm nay lên bản đồ với id 'guest'. Không có `spot` thì dọn đi. */
export function visit(spot) {
  if (PLACES.guest) taken.delete(PLACES.guest[1] * SIZE.w + PLACES.guest[0]);
  delete PLACES.guest;
  if (!spot) return;
  PLACES.guest = [spot.x, spot.y];
  taken.set(spot.y * SIZE.w + spot.x, 'guest');
}
/** Nhân vật hoặc bảng tin đứng ở ô này. */
export const whoAt = (x, y) => (room ? Object.keys(room.spots).find((id) => room.spots[id][0] === x && room.spots[id][1] === y) : taken.get(y * SIZE.w + x));
export const gateAt = (x, y) => (room ? undefined : GATES.find((gate) => gate.x === x && gate.y === y));

const ZONE_BOXES = [['office', 1, 1, 12, 9], ['food', 15, 1, 12, 9], ['airport', 1, 12, 12, 9], ['hotel', 15, 12, 12, 9], ['city', 28, 1, 13, 20]];
/** Khu của một ô, hoặc undefined khi đang ở ngoài đường. */
export const zoneAt = (x, y) => (room ? undefined : ZONE_BOXES.find(([, left, top, w, h]) => x >= left && x < left + w && y >= top && y < top + h)?.[0]);

/** ground[y][x] là loại đất, walls[y][x] là ô không đi vào được. */
export const ground = Array.from({ length: SIZE.h }, () => Array(SIZE.w).fill('grass'));
const walls = ground.map((row) => row.map(() => false));
const each = ([x, y, w, h], run) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) run(i, j); };
for (const [kind, ...box] of GROUNDS) each(box, (x, y) => { ground[y][x] = kind; });
for (const box of FENCES) each(box, (x, y) => { ground[y][x] = 'fence'; walls[y][x] = true; });
for (const box of WATER) each(box, (x, y) => { ground[y][x] = 'water'; walls[y][x] = true; });
for (const { x, y, w, h } of [...BUILDINGS, ...PROPS]) each([x, y, w, h], (i, j) => { walls[j][i] = true; });
for (const { x, y } of GATES) { ground[y][x] = 'gate'; walls[y][x] = false; }
/** Các ô có cây: hàng cây quanh thị trấn và cây lẻ. */
export const trees = [...TREES];
each([0, 0, SIZE.w, SIZE.h], (x, y) => { if (!x || !y || x === SIZE.w - 1 || y === SIZE.h - 1) trees.push([x, y]); });
for (const [x, y] of trees) walls[y][x] = true;

/**
 * Chỗ bày đồ ngày lễ, theo ô: `west` và `north` là hai chỗ cao, `stage` là sân nhỏ trước văn phòng, `side` ở khu nhà hàng, `pots` là các chậu trước cửa nhà.
 * Đều nằm ngoài lối đi chính, chỗ đứng của mọi người và chỗ khách hay đồ rơi, xem SPOTS trong js/town-life.js.
 */
export const FEST_SPOTS = { west: [9, 2, 1, 4], north: [15, 2, 2, 4], stage: [5, 9, 2, 1], side: [23, 9, 1, 1], pots: [[3, 6], [7, 6], [19, 6], [24, 6], [3, 16], [9, 16], [19, 16], [24, 16], [29, 6], [33, 6], [37, 6], [39, 6]] };
const festive = new Set();
/** Bày hoặc dọn đồ ngày lễ: các ô có đồ thì không đi vào được. */
export function decorate(on) {
  festive.clear();
  if (!on) return;
  const { pots, ...rest } = FEST_SPOTS;
  for (const box of [...Object.values(rest), ...pots.map(([x, y]) => [x, y, 1, 1])]) each(box, (x, y) => festive.add(y * SIZE.w + x));
}

/** Đi vào ô này được không. `open(zone)`: khu đã mở chưa. */
export function isFree(x, y, open) {
  if (room) return x >= 0 && y >= 0 && x < room.w && y < room.h && !room.blocked.has(`${x},${y}`) && !whoAt(x, y);
  if (x < 0 || y < 0 || x >= SIZE.w || y >= SIZE.h || walls[y][x] || festive.has(y * SIZE.w + x) || whoAt(x, y)) return false;
  const gate = gateAt(x, y);
  return !gate || open(gate.zone);
}
/** Các ô đứng được sát một ô. */
export const around = ({ x, y }, open) => Object.values(STEP).map(([dx, dy]) => [x + dx, y + dy]).filter(([i, j]) => isFree(i, j, open));

/** Đường ngắn nhất từ `from` tới một trong các ô `goals`: danh sách ô, không gồm ô đang đứng. Không tới được thì trả về null. */
export function findPath(from, goals, open) {
  const key = (x, y) => y * SIZE.w + x;
  const wanted = new Set(goals.map(([x, y]) => key(x, y)));
  const came = new Map([[key(from.x, from.y), null]]);
  const queue = [[from.x, from.y]];
  for (const [x, y] of queue) {
    if (wanted.has(key(x, y))) {
      const path = [];
      for (let at = key(x, y); came.get(at) !== null; at = came.get(at)) path.unshift([at % SIZE.w, Math.floor(at / SIZE.w)]);
      return path;
    }
    for (const [dx, dy] of Object.values(STEP)) {
      const [i, j] = [x + dx, y + dy];
      if (came.has(key(i, j)) || !isFree(i, j, open)) continue;
      came.set(key(i, j), key(x, y));
      queue.push([i, j]);
    }
  }
  return null;
}
/** Hướng nhìn từ một ô tới ô khác. */
export const facing = (from, to) => (to.x > from.x ? 'right' : to.x < from.x ? 'left' : to.y > from.y ? 'down' : 'up');

// Phòng riêng ở TOEIC Town: các món đồ, giá, và luật đặt đồ. Hình vẽ ở js/town-room-draw.js. Không đụng tới DOM hay bộ nhớ.
import { PEOPLE } from './town-cast.js';

/** Phòng rộng ROOM.w × ROOM.h ô, `wall` hàng trên cùng là tường. */
export const ROOM = { w: 10, h: 9, wall: 3 };
export const SALE = 0.7; // ngày giảm giá trả chừng này phần

/**
 * `on`: 'floor' đồ đặt trên sàn, 'rug' thảm nằm dưới đồ khác, 'wall' đồ treo tường. `w`, `h`: số ô chiếm chỗ.
 * `up`: hình cao thêm bao nhiêu điểm ảnh phía trên chỗ đứng. Không có `price` thì là quà: `from` nói cách nhận.
 */
const item = (on, id, title, w, h, price, coin = 'gold', up = 0) => ({ kind: 'decor', on, id, title, w, h, price, coin, up });
const gift = (on, id, title, w, h, from, up = 0) => ({ kind: 'decor', on, id, title, w, h, from, up });
const drawn = (id, title, w, up) => gift('floor', id, title, w, 1, 'Quay được ở trang Nhân vật', up);
export const DECOR = [
  item('floor', 'bed', 'Giường gỗ', 2, 3, 0), item('floor', 'desk', 'Bàn học', 2, 1, 0, 'gold', 10),
  item('floor', 'chair', 'Ghế', 1, 1, 60, 'gold', 6), item('floor', 'plant', 'Chậu cây nhỏ', 1, 1, 60, 'gold', 4), item('floor', 'table', 'Bàn trà', 2, 1, 90),
  item('floor', 'lamp', 'Đèn đứng', 1, 1, 100, 'gold', 16), item('floor', 'palm', 'Cây cau cảnh', 1, 1, 120, 'gold', 16), item('floor', 'globe', 'Quả địa cầu', 1, 1, 130, 'gold', 6),
  item('floor', 'coffee', 'Góc cà phê', 1, 1, 150, 'gold', 12), item('floor', 'fridge', 'Tủ lạnh', 1, 1, 180, 'gold', 16), item('floor', 'shelf', 'Kệ sách', 2, 1, 200, 'gold', 20),
  item('floor', 'sofa', 'Ghế sofa', 3, 1, 220, 'gold', 8), item('floor', 'fish', 'Bể cá', 2, 1, 260, 'gold', 10), item('floor', 'tv', 'Tivi', 2, 1, 300, 'gold', 14),
  item('floor', 'piano', 'Đàn piano', 3, 1, 450, 'gold', 12), item('floor', 'cup', 'Tủ cúp', 1, 1, 20, 'gem', 16), item('floor', 'cat', 'Mèo cam', 1, 1, 25, 'gem', 2), item('floor', 'dog', 'Chó trắng', 1, 1, 25, 'gem', 2),
  item('floor', 'cooler', 'Cây nước', 1, 1, 130, 'gold', 14), item('floor', 'cabinet', 'Tủ hồ sơ', 1, 1, 140, 'gold', 12), item('floor', 'whiteboard', 'Bảng trắng', 2, 1, 160, 'gold', 18),
  item('floor', 'easel', 'Giá vẽ', 1, 1, 180, 'gold', 12), item('floor', 'bench', 'Ghế chờ sân bay', 3, 1, 200, 'gold', 6), item('floor', 'treadmill', 'Máy chạy bộ', 2, 1, 240, 'gold', 12),
  item('floor', 'peach', 'Cây đào ngày Tết', 1, 1, 250, 'gold', 20), item('floor', 'checkin', 'Quầy làm thủ tục', 2, 1, 260, 'gold', 11), item('floor', 'vending', 'Máy bán nước', 1, 1, 280, 'gold', 16),
  item('floor', 'telescope', 'Kính thiên văn', 1, 1, 300, 'gold', 8), item('floor', 'reception', 'Quầy lễ tân', 3, 1, 320, 'gold', 9), item('floor', 'fireplace', 'Lò sưởi', 2, 1, 380, 'gold', 18), item('floor', 'arcade', 'Máy chơi game', 1, 1, 25, 'gem', 14),
  item('rug', 'rug-round', 'Thảm tròn', 3, 2, 120), item('rug', 'rug-line', 'Thảm sọc', 3, 2, 160), item('rug', 'rug-lawn', 'Thảm cỏ', 3, 2, 180), item('rug', 'rug-runway', 'Thảm đường băng', 3, 2, 200), gift('rug', 'rug-star', 'Thảm của bà Hana', 3, 2, 'Quà của chương 6'),
  item('wall', 'clock', 'Đồng hồ', 1, 1, 70), item('wall', 'rack', 'Kệ treo', 2, 1, 90), item('wall', 'cork', 'Bảng ghim', 2, 1, 110), item('wall', 'lights', 'Dây đèn', 3, 1, 140),
  item('wall', 'window', 'Cửa sổ', 2, 2, 150), item('wall', 'map', 'Bản đồ thế giới', 3, 2, 220),
  item('wall', 'calendar', 'Lịch treo tường', 1, 1, 80), item('wall', 'lantern', 'Đèn lồng đỏ', 1, 2, 90), item('wall', 'skyline', 'Tranh thành phố', 2, 2, 180), item('wall', 'departures', 'Bảng giờ bay', 3, 1, 240), item('wall', 'chandelier', 'Đèn chùm', 2, 2, 20, 'gem'),
  gift('wall', 'poster-lighthouse', 'Tranh ngọn hải đăng', 2, 2, 'Quà của chương 4'), gift('wall', 'poster-festival', 'Áp phích lễ hội', 2, 2, 'Quà của chương 8'),
  drawn('office-copier', 'Máy photocopy', 1, 6), drawn('airport-suitcase', 'Vali du lịch', 1, 4), drawn('food-oven', 'Lò nướng', 1, 6), drawn('hotel-cart', 'Xe đẩy hành lý', 2, 14), drawn('site-toolbox', 'Hộp dụng cụ', 1, 0), drawn('clinic-cabinet', 'Tủ thuốc', 1, 14), drawn('tet-kumquat', 'Chậu quất', 1, 14),
  drawn('dragon-statue', 'Tượng rồng vàng', 1, 15), drawn('phoenix-torch', 'Lư lửa phượng hoàng', 1, 16), drawn('galaxy-orrery', 'Mô hình hệ Mặt Trời', 2, 15), drawn('ocean-pearl', 'Trai ngọc khổng lồ', 2, 9), drawn('fairy-fountain', 'Đài phun nước tiên', 2, 15),
  gift('floor', 'perfect-podium', 'Bục vinh quang', 2, 1, 'Thi cả đề đạt 990 điểm', 20),
  ...PEOPLE.map((person) => gift('wall', `photo-${person.id}`, `Ảnh của ${person.name}`, 1, 1, `Quà khi thân với ${person.name} tới 3 tim`)),
];
const paint = (on, id, title, price, coin = 'gold') => ({ kind: 'decor', on, id, title, price, coin });
const rolled = (on, id, title) => ({ kind: 'decor', on, id, title, from: 'Quay được ở trang Nhân vật' });
export const PAINTS = [
  paint('paper', 'paper-cream', 'Tường kem', 0), paint('paper', 'paper-mint', 'Tường bạc hà', 100), paint('paper', 'paper-sky', 'Tường xanh trời', 100),
  paint('paper', 'paper-line', 'Giấy dán sọc', 200), paint('paper', 'paper-brick', 'Tường gạch', 250), paint('paper', 'paper-wood', 'Vách ốp gỗ', 250), paint('paper', 'paper-night', 'Trời sao', 15, 'gem'), paint('paper', 'paper-city', 'Cửa kính nhìn ra phố', 20, 'gem'),
  paint('ground', 'ground-wood', 'Sàn gỗ sáng', 0), paint('ground', 'ground-dark', 'Sàn gỗ tối', 120), paint('ground', 'ground-tile', 'Gạch ca rô', 120),
  paint('ground', 'ground-mat', 'Chiếu tatami', 200), paint('ground', 'ground-soft', 'Thảm trải sàn', 200), paint('ground', 'ground-grass', 'Bãi cỏ', 200), paint('ground', 'ground-marble', 'Đá cẩm thạch', 300),
  rolled('paper', 'room-plaid', 'Tường ca rô'), rolled('paper', 'room-leaf', 'Tường lá xanh'), rolled('paper', 'room-sea', 'Cửa kính nhìn ra biển'), rolled('paper', 'room-ship', 'Khoang tàu vũ trụ'),
  rolled('ground', 'room-hex', 'Gạch lục giác'), rolled('ground', 'room-sand', 'Sàn cát'), rolled('ground', 'room-snow', 'Sàn tuyết'), rolled('ground', 'room-cloud', 'Sàn mây'),
  { kind: 'decor', on: 'paper', id: 'paper-garden', title: 'Khung cảnh ngoài vườn', from: 'Có khi mở Sân vườn' },
];
const byId = new Map([...DECOR, ...PAINTS].map((x) => [x.id, x]));
export const decorOf = (id) => byId.get(id);

/** Mỗi món là một từ tiếng Anh: [từ, phiên âm]. Ảnh bạn bè dùng chung một từ. */
const WORDS = {
  bed: ['bed', '/bed/'], desk: ['desk', '/desk/'], chair: ['chair', '/tʃer/'], plant: ['houseplant', '/ˈhaʊsplænt/'], table: ['coffee table', '/ˈkɔːfi teɪbl/'], lamp: ['floor lamp', '/ˈflɔːr læmp/'], palm: ['palm tree', '/ˈpɑːm triː/'],
  globe: ['globe', '/ɡloʊb/'], coffee: ['coffee maker', '/ˈkɔːfi meɪkər/'], fridge: ['refrigerator', '/rɪˈfrɪdʒəreɪtər/'], shelf: ['bookshelf', '/ˈbʊkʃelf/'], sofa: ['couch', '/kaʊtʃ/'], fish: ['aquarium', '/əˈkweriəm/'],
  tv: ['television', '/ˈtelɪvɪʒn/'], piano: ['piano', '/piˈænoʊ/'], cup: ['display case', '/dɪˈspleɪ keɪs/'], cat: ['cat', '/kæt/'], dog: ['dog', '/dɔːɡ/'],
  cooler: ['water cooler', '/ˈwɔːtər kuːlər/'], cabinet: ['filing cabinet', '/ˈfaɪlɪŋ kæbɪnət/'], whiteboard: ['whiteboard', '/ˈwaɪtbɔːrd/'], easel: ['easel', '/ˈiːzl/'], bench: ['bench', '/bentʃ/'], treadmill: ['treadmill', '/ˈtredmɪl/'],
  peach: ['peach tree', '/ˈpiːtʃ triː/'], checkin: ['check-in counter', '/ˈtʃek ɪn kaʊntər/'], vending: ['vending machine', '/ˈvendɪŋ məʃiːn/'], telescope: ['telescope', '/ˈtelɪskoʊp/'], reception: ['front desk', '/ˌfrʌnt ˈdesk/'],
  fireplace: ['fireplace', '/ˈfaɪərpleɪs/'], arcade: ['arcade game', '/ɑːrˈkeɪd ɡeɪm/'],
  'rug-round': ['rug', '/rʌɡ/'], 'rug-line': ['carpet', '/ˈkɑːrpɪt/'], 'rug-star': ['souvenir', '/ˌsuːvəˈnɪr/'], 'rug-lawn': ['lawn', '/lɔːn/'], 'rug-runway': ['runway', '/ˈrʌnweɪ/'],
  clock: ['wall clock', '/ˈwɔːl klɑːk/'], rack: ['shelf', '/ʃelf/'], cork: ['corkboard', '/ˈkɔːrkbɔːrd/'], lights: ['string lights', '/ˈstrɪŋ laɪts/'], window: ['window', '/ˈwɪndoʊ/'], map: ['world map', '/ˌwɜːrld ˈmæp/'],
  calendar: ['calendar', '/ˈkælɪndər/'], lantern: ['lantern', '/ˈlæntərn/'], skyline: ['skyline', '/ˈskaɪlaɪn/'], departures: ['departure board', '/dɪˈpɑːrtʃər bɔːrd/'], chandelier: ['chandelier', '/ˌʃændəˈlɪr/'],
  'poster-lighthouse': ['lighthouse', '/ˈlaɪthaʊs/'], 'poster-festival': ['festival', '/ˈfestɪvl/'], photo: ['portrait', '/ˈpɔːrtrət/'],
  'office-copier': ['photocopier', '/ˈfoʊtoʊkɑːpiər/'], 'airport-suitcase': ['suitcase', '/ˈsuːtkeɪs/'], 'food-oven': ['oven', '/ˈʌvən/'], 'hotel-cart': ['luggage cart', '/ˈlʌɡɪdʒ kɑːrt/'], 'site-toolbox': ['toolbox', '/ˈtuːlbɑːks/'],
  'clinic-cabinet': ['medicine cabinet', '/ˈmedɪsn kæbɪnət/'], 'tet-kumquat': ['potted plant', '/ˌpɑːtɪd ˈplænt/'],
  'dragon-statue': ['statue', '/ˈstætʃuː/'], 'phoenix-torch': ['torch', '/tɔːrtʃ/'], 'galaxy-orrery': ['solar system', '/ˈsoʊlər sɪstəm/'], 'ocean-pearl': ['pearl', '/pɜːrl/'], 'fairy-fountain': ['fountain', '/ˈfaʊntn/'], 'perfect-podium': ['podium', '/ˈpoʊdiəm/'],
  'paper-cream': ['wallpaper', '/ˈwɔːlpeɪpər/'], 'paper-mint': ['mint', '/mɪnt/'], 'paper-sky': ['sky', '/skaɪ/'], 'paper-line': ['stripe', '/straɪp/'], 'paper-brick': ['brick', '/brɪk/'], 'paper-wood': ['wood panel', '/ˈwʊd pænl/'],
  'paper-night': ['night sky', '/ˌnaɪt ˈskaɪ/'], 'paper-city': ['city view', '/ˌsɪti ˈvjuː/'],
  'ground-wood': ['wooden floor', '/ˌwʊdn ˈflɔːr/'], 'ground-dark': ['hardwood', '/ˈhɑːrdwʊd/'], 'ground-tile': ['tile', '/taɪl/'], 'ground-mat': ['straw mat', '/ˌstrɔː ˈmæt/'], 'ground-soft': ['carpeting', '/ˈkɑːrpɪtɪŋ/'],
  'ground-grass': ['grass', '/ɡræs/'], 'ground-marble': ['marble', '/ˈmɑːrbl/'],
  'paper-garden': ['fence', '/fens/'],
  'room-plaid': ['plaid', '/plæd/'], 'room-leaf': ['greenery', '/ˈɡriːnəri/'], 'room-sea': ['ocean view', '/ˈoʊʃn vjuː/'], 'room-ship': ['spacecraft', '/ˈspeɪskræft/'], 'room-hex': ['mosaic', '/moʊˈzeɪɪk/'], 'room-sand': ['sand', '/sænd/'], 'room-snow': ['snowfall', '/ˈsnoʊfɔːl/'], 'room-cloud': ['cloud', '/klaʊd/'],
};
/** Từ tiếng Anh của một món: { en, ipa }. */
export function wordOf(id) {
  const [en, ipa] = WORDS[id.startsWith('photo-') ? 'photo' : id];
  return { en, ipa };
}

const FREE = [...byId.values()].filter((x) => x.price === 0).map((x) => x.id);
const FIRST = [{ id: 'bed', x: 0, y: 3 }, { id: 'desk', x: 4, y: 3 }];
/**
 * Các phòng trong nhà. Phòng đầu có sẵn, phòng khác mở bằng vàng và tặng luôn tường và sàn của nó.
 * Phòng đầu nằm thẳng trong `wallet.room` như trước khi có nhiều phòng; phòng khác nằm trong `wallet.room.more[id]`.
 */
export const ROOMS = [
  { id: 'bedroom', title: 'Phòng ngủ', short: 'Ngủ', en: 'bedroom', ipa: '/ˈbedruːm/', paper: 'paper-cream', ground: 'ground-wood' },
  { id: 'living', title: 'Phòng khách', short: 'Khách', en: 'living room', ipa: '/ˈlɪvɪŋ ruːm/', price: 300, coin: 'gold', paper: 'paper-line', ground: 'ground-dark' },
  { id: 'kitchen', title: 'Bếp', short: 'Bếp', en: 'kitchen', ipa: '/ˈkɪtʃɪn/', price: 400, coin: 'gold', paper: 'paper-mint', ground: 'ground-tile' },
  { id: 'study', title: 'Phòng làm việc', short: 'Làm việc', en: 'home office', ipa: '/ˌhoʊm ˈɔːfɪs/', price: 500, coin: 'gold', paper: 'paper-wood', ground: 'ground-soft' },
  { id: 'garden', title: 'Sân vườn', short: 'Vườn', en: 'backyard', ipa: '/ˌbækˈjɑːrd/', price: 600, coin: 'gold', paper: 'paper-garden', ground: 'ground-grass' },
];
const HOME = ROOMS[0].id;
export const roomNamed = (id) => ROOMS.find((r) => r.id === id);
export const isRoomOpen = (wallet, id) => id === HOME || Boolean(wallet.room.more?.[id]);
/** Phòng đang đứng, tức là phòng xem lần cuối. Quà và đồ mới mua được bày ở đây. */
export const roomNow = (wallet) => (wallet.room.at && isRoomOpen(wallet, wallet.room.at) ? wallet.room.at : HOME);
/** Một phòng trong ví, thêm đồ có sẵn: { own, put, paper, ground }. `put`: [{ id, x, y, r }], `r` là số lần xoay một phần tư vòng, không có là 0. */
export function roomOf(wallet, id = roomNow(wallet)) {
  const { own = [], more = {} } = wallet.room;
  const { paper, ground } = roomNamed(id);
  const { put = [], ...paints } = id === HOME ? { put: FIRST, ...wallet.room } : more[id] ?? {};
  return { own: [...FREE, ...own], put, paper: paints.paper ?? paper, ground: paints.ground ?? ground };
}
/** Món `id` đang bày ở phòng nào, hoặc undefined khi đang cất. */
export const roomWith = (wallet, id) => ROOMS.find((r) => isRoomOpen(wallet, r.id) && roomOf(wallet, r.id).put.some((p) => p.id === id))?.id;
export const ownsDecor = (wallet, id) => roomOf(wallet).own.includes(id);
export const priceOf = (thing, sale) => (sale ? Math.round(thing.price * SALE) : thing.price);

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// Món nhìn từ phía nào cũng như nhau, hoặc có chữ không lật được: không cần xoay. Thảm thì xoay ngang hoặc dọc. Món chỉ có hai hướng thì lật trái phải.
const ROUND = new Set(['chandelier', 'lamp', 'palm', 'plant', 'tet-kumquat', 'phoenix-torch', 'galaxy-orrery', 'fairy-fountain', 'perfect-podium']);
const FLIPS = new Set(['peach', 'globe', 'telescope', 'dragon-statue', 'ocean-pearl']);
/** Các hướng của một món: 0 quay ra trước, 1 sang trái, 2 vào trong, 3 sang phải. Đồ treo tường thì lật trái phải. */
export function turnsOf(id) {
  const { on } = decorOf(id);
  if (on === 'rug') return [0, 1];
  if (ROUND.has(id) || id.startsWith('photo-')) return [0];
  return on === 'wall' || FLIPS.has(id) ? [0, 2] : [0, 1, 2, 3];
}
/** Số ô một món chiếm khi đã xoay `r` lần. */
export function sizeOf(id, r = 0) {
  const { w, h } = decorOf(id);
  return r % 2 ? { w: h, h: w } : { w, h };
}
const boxOf = ({ id, x, y, r }) => ({ ...decorOf(id), ...sizeOf(id, r), x, y });
/** Đặt món `id` đã xoay `r` với góc trên bên trái ở ô (x, y) được không. Đồ cùng loại không chồng lên nhau, riêng thảm thì đồ khác đè lên được. */
export function fits(put, id, x, y, r = 0) {
  const box = boxOf({ id, x, y, r });
  const [top, bottom] = box.on === 'wall' ? [0, ROOM.wall] : [ROOM.wall, ROOM.h];
  if (x < 0 || y < top || x + box.w > ROOM.w || y + box.h > bottom) return false;
  return put.every((other) => other.id === id || decorOf(other.id).on !== box.on || !overlaps(box, boxOf(other)));
}
/** Chỗ đặt được mà có chứa ô (x, y), gần giữa món đồ nhất, hoặc null. */
export function spotAt(put, id, x, y, r = 0) {
  const { w, h } = sizeOf(id, r);
  const spots = [];
  for (let i = x - w + 1; i <= x; i++) for (let j = y - h + 1; j <= y; j++) if (fits(put, id, i, j, r)) spots.push({ x: i, y: j });
  const far = (spot) => Math.hypot(spot.x + (w - 1) / 2 - x, spot.y + (h - 1) / 2 - y);
  return spots.sort((a, b) => far(a) - far(b))[0] ?? null;
}
/** Chỗ trống đầu tiên cho một món, hoặc null khi phòng đã chật. Thảm thì tìm từ giữa phòng, để không bị đồ khác che. */
export function firstSpot(put, id) {
  const spots = [];
  for (let y = 0; y < ROOM.h; y++) for (let x = 0; x < ROOM.w; x++) if (fits(put, id, x, y)) spots.push({ x, y });
  const far = ({ x, y }) => (decorOf(id).on === 'rug' ? Math.hypot(x - 3.5, y - 5.4) : 0);
  return spots.sort((a, b) => far(a) - far(b))[0] ?? null;
}
const NEAR = 2.3; // xoay mà vướng thì nhích đi nhiều nhất chừng này ô
/** Chỗ và hướng kế tiếp của món đang bày `p`: { x, y, r }, xoay quanh giữa món. Vướng cả các hướng thì null. */
export function turned(put, p) {
  const turns = turnsOf(p.id);
  const [now, old] = [Math.max(0, turns.indexOf(p.r ?? 0)), boxOf(p)];
  for (let i = 1; i < turns.length; i++) {
    const r = turns[(now + i) % turns.length];
    const { w, h } = sizeOf(p.id, r);
    const far = (x, y) => Math.hypot(x + w / 2 - old.x - old.w / 2, y + h / 2 - old.y - old.h / 2);
    const spots = [];
    for (let y = 0; y < ROOM.h; y++) for (let x = 0; x < ROOM.w; x++) if (far(x, y) <= NEAR && fits(put, p.id, x, y, r)) spots.push({ x, y, r });
    if (spots.length) return spots.sort((a, b) => far(a.x, a.y) - far(b.x, b.y))[0];
  }
  return null;
}
/** Món nằm ở ô (x, y): đồ trên sàn đứng trước thảm. */
export function thingAt(put, x, y) {
  const order = ['wall', 'floor', 'rug'];
  const hit = put.filter((p) => overlaps(boxOf(p), { x, y, w: 1, h: 1 })).sort((a, b) => order.indexOf(decorOf(a.id).on) - order.indexOf(decorOf(b.id).on))[0];
  // Chạm vào phần cao của một món, như ngọn cây hay nóc tủ.
  return hit ?? put.find((p) => { const { up = 0 } = decorOf(p.id); return up > 4 && x >= p.x && x < p.x + sizeOf(p.id, p.r).w && y === p.y - 1; }) ?? null;
}

const withHouse = (wallet, change) => ({ ...wallet, room: { ...wallet.room, ...change } });
const withRoom = (wallet, change, id = roomNow(wallet)) => withHouse(wallet, id === HOME ? change : { more: { ...wallet.room.more, [id]: { ...wallet.room.more[id], ...change } } });
/** Đặt hoặc dời một món trong phòng đang đứng; đang bày ở phòng khác thì chuyển sang. Không đặt được thì trả về đúng ví cũ. */
export function putDecor(wallet, id, x, y, r = 0) {
  const { put } = roomOf(wallet);
  if (!ownsDecor(wallet, id) || !turnsOf(id).includes(r) || !fits(put, id, x, y, r)) return wallet;
  const free = roomWith(wallet, id) ? putAway(wallet, id) : wallet;
  return withRoom(free, { put: [...put.filter((p) => p.id !== id), r ? { id, x, y, r } : { id, x, y }] });
}
/** Xoay một món đang bày sang hướng kế tiếp. Không đủ chỗ thì trả về đúng ví cũ. */
export function turnDecor(wallet, id) {
  const { put } = roomOf(wallet);
  const mark = put.find((p) => p.id === id);
  const next = mark && turned(put, mark);
  return next ? putDecor(wallet, id, next.x, next.y, next.r) : wallet;
}
/** Cất một món, dù nó đang ở phòng nào. */
export function putAway(wallet, id) {
  const at = roomWith(wallet, id) ?? roomNow(wallet);
  return withRoom(wallet, { put: roomOf(wallet, at).put.filter((p) => p.id !== id) }, at);
}
/** Đổi giấy dán tường hoặc sàn của phòng đang đứng. */
export const usePaint = (wallet, id) => (ownsDecor(wallet, id) ? withRoom(wallet, { [decorOf(id).on]: id }) : wallet);
/** Sang một phòng đã mở. */
export const goRoom = (wallet, id) => (isRoomOpen(wallet, id) ? withHouse(wallet, { at: id }) : wallet);
/** Mở một phòng, nhận luôn tường và sàn của nó, rồi sang phòng đó. Tiền trừ ở js/progress.js. */
export function openRoom(wallet, id) {
  if (isRoomOpen(wallet, id)) return wallet;
  const { paper, ground } = roomNamed(id);
  const own = wallet.room.own ?? [];
  return withHouse(wallet, { own: [...own, ...[paper, ground].filter((x) => !ownsDecor(wallet, x))], more: { ...wallet.room.more, [id]: { put: [], paper, ground } }, at: id });
}
/** Thêm một món vào phòng: quà, hoặc vừa mua. Còn chỗ thì đặt luôn. `repaint` là false thì tường và sàn đang dùng giữ nguyên. */
export function giveDecor(wallet, id, repaint = true) {
  if (ownsDecor(wallet, id)) return wallet;
  const next = withHouse(wallet, { own: [...(wallet.room.own ?? []), id] });
  if (!decorOf(id).w) return repaint ? usePaint(next, id) : next;
  const spot = firstSpot(roomOf(next).put, id);
  return spot ? putDecor(next, id, spot.x, spot.y) : next;
}

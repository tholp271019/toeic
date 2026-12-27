// Nhân vật của người học: các lựa chọn có sẵn, món quay được, món bán ở tiệm phụ kiện và món tặng kèm huy hiệu. Hình vẽ ở js/avatar-draw.js, luật quay ở js/gacha.js. Không đụng tới DOM hay bộ nhớ.
import { giveDecor, ownsDecor } from './town-room.js';

/* ---------- Có sẵn, đổi lúc nào cũng được ---------- */

export const SKINS = ['#ffe0c7', '#f1c6a0', '#dba67c', '#b57b50', '#7d4f32'];
export const TINTS = ['#2b2b2b', '#5a3a22', '#a5642d', '#e0b04c', '#b8433a', '#8d93a6', '#6b5bc9'];
export const SHIRTS = ['#f2b632', '#3f8fd6', '#d9574a', '#3f9f6b', '#8a63c9', '#e8ebf2'];
export const HAIRS = { short: 'Ngắn', bob: 'Ngang vai', long: 'Dài', bun: 'Búi', curly: 'Xoăn', spiky: 'Dựng' };
const FIRST = { skin: 1, hair: 'short', tint: 0, shirt: 0 };

/* ---------- Quay được ---------- */

export const TIERS = { common: 'Thường', rare: 'Hiếm', epic: 'Sử thi', legend: 'Huyền thoại' };
/** Chỗ mặc trên nhân vật. */
export const SLOTS = { outfit: 'Trang phục', hat: 'Mũ', acc: 'Phụ kiện', hand: 'Cầm tay', back: 'Sau lưng', aura: 'Hào quang', frame: 'Khung', mate: 'Bạn đồng hành' };
/** Món không mặc lên người: 'decor' vào phòng riêng ở TOEIC Town, ba loại kia có cùng `id` trong js/wares.js và nằm trong `items` của ví. */
export const PLACES = { decor: 'Đồ trang trí phòng', card: 'Khung thẻ từ', paper: 'Nền thẻ từ', seed: 'Giống cây' };
const inWares = ({ slot }) => Object.hasOwn(PLACES, slot) && slot !== 'decor';
export const SETS = [
  { id: 'office', title: 'Văn phòng', en: 'Office' }, { id: 'airport', title: 'Sân bay', en: 'Airport' }, { id: 'food', title: 'Nhà hàng', en: 'Restaurant' },
  { id: 'hotel', title: 'Khách sạn', en: 'Hotel' }, { id: 'site', title: 'Công trường', en: 'Construction site' }, { id: 'clinic', title: 'Phòng khám', en: 'Clinic' }, { id: 'tet', title: 'Tết', en: 'Lunar New Year' },
  { id: 'dragon', title: 'Rồng vàng', en: 'Golden Dragon', legend: true }, { id: 'phoenix', title: 'Phượng hoàng', en: 'Phoenix', legend: true }, { id: 'galaxy', title: 'Dải ngân hà', en: 'Galaxy', legend: true },
  { id: 'ocean', title: 'Đáy đại dương', en: 'Deep Ocean', legend: true }, { id: 'fairy', title: 'Rừng thần tiên', en: 'Enchanted Forest', legend: true },
];
const [C, R, E, L] = ['common', 'rare', 'epic', 'legend'];
const item = (id, slot, tier, title, en, ipa) => ({ id, set: id.split('-')[0], slot, tier, title, en, ipa });
/** Mỗi món là một từ tiếng Anh: `en` và `ipa`. Món 'decor' có cùng `id` trong js/town-room.js. */
export const GEAR = [
  item('office-shirt', 'outfit', C, 'Sơ mi thắt cà vạt', 'dress shirt', '/ˈdres ʃɜːrt/'), item('office-glasses', 'acc', C, 'Kính gọng đen', 'glasses', '/ˈɡlæsɪz/'),
  item('office-board', 'frame', C, 'Khung bảng thông báo', 'bulletin board', '/ˈbʊlətɪn bɔːrd/'), item('office-headset', 'acc', R, 'Tai nghe tổng đài', 'headset', '/ˈhedset/'),
  item('office-copier', 'decor', R, 'Máy photocopy', 'photocopier', '/ˈfoʊtoʊkɑːpiər/'), item('office-cat', 'mate', E, 'Mèo đồng nghiệp', 'colleague', '/ˈkɑːliːɡ/'),

  item('airport-uniform', 'outfit', C, 'Đồng phục tiếp viên', 'uniform', '/ˈjuːnɪfɔːrm/'), item('airport-pillow', 'acc', C, 'Gối cổ', 'neck pillow', '/ˈnek pɪloʊ/'),
  item('airport-pass', 'frame', C, 'Khung thẻ lên máy bay', 'boarding pass', '/ˈbɔːrdɪŋ pæs/'), item('airport-cap', 'hat', R, 'Mũ phi công', 'pilot’s cap', '/ˈpaɪləts kæp/'),
  item('airport-suitcase', 'decor', R, 'Vali du lịch', 'suitcase', '/ˈsuːtkeɪs/'), item('airport-bird', 'mate', E, 'Chim cơ phó', 'co-pilot', '/ˈkoʊpaɪlət/'),

  item('food-apron', 'outfit', C, 'Tạp dề', 'apron', '/ˈeɪprən/'), item('food-bow', 'acc', C, 'Nơ cổ', 'bow tie', '/ˌboʊ ˈtaɪ/'),
  item('food-menu', 'frame', C, 'Khung bảng thực đơn', 'menu', '/ˈmenjuː/'), item('food-hat', 'hat', R, 'Mũ đầu bếp', 'chef’s hat', '/ˈʃefs hæt/'),
  item('food-oven', 'decor', R, 'Lò nướng', 'oven', '/ˈʌvən/'), item('food-bear', 'mate', E, 'Gấu bếp trưởng', 'head chef', '/ˌhed ˈʃef/'),

  item('hotel-robe', 'outfit', C, 'Áo choàng tắm', 'bathrobe', '/ˈbæθroʊb/'), item('hotel-mask', 'acc', C, 'Bịt mắt ngủ', 'sleep mask', '/ˈsliːp mæsk/'),
  item('hotel-key', 'frame', C, 'Khung thẻ phòng', 'key card', '/ˈkiː kɑːrd/'), item('hotel-cap', 'hat', R, 'Mũ nhân viên hành lý', 'bellhop’s cap', '/ˈbelhɑːps kæp/'),
  item('hotel-cart', 'decor', R, 'Xe đẩy hành lý', 'luggage cart', '/ˈlʌɡɪdʒ kɑːrt/'), item('hotel-owl', 'mate', E, 'Cú lễ tân', 'receptionist', '/rɪˈsepʃənɪst/'),

  item('site-vest', 'outfit', C, 'Áo phản quang', 'safety vest', '/ˈseɪfti vest/'), item('site-goggles', 'acc', C, 'Kính bảo hộ', 'goggles', '/ˈɡɑːɡəlz/'),
  item('site-plan', 'frame', C, 'Khung bản vẽ', 'blueprint', '/ˈbluːprɪnt/'), item('site-helmet', 'hat', R, 'Mũ bảo hộ', 'hard hat', '/ˈhɑːrd hæt/'),
  item('site-toolbox', 'decor', R, 'Hộp dụng cụ', 'toolbox', '/ˈtuːlbɑːks/'), item('site-beaver', 'mate', E, 'Hải ly giám sát', 'supervisor', '/ˈsuːpərvaɪzər/'),

  item('clinic-coat', 'outfit', C, 'Áo blouse trắng', 'lab coat', '/ˈlæb koʊt/'), item('clinic-scope', 'acc', C, 'Ống nghe', 'stethoscope', '/ˈsteθəskoʊp/'),
  item('clinic-note', 'hand', C, 'Đơn thuốc', 'prescription', '/prɪˈskrɪpʃn/'), item('clinic-cap', 'hat', R, 'Mũ phẫu thuật', 'surgical cap', '/ˈsɜːrdʒɪkl kæp/'),
  item('clinic-cabinet', 'decor', R, 'Tủ thuốc', 'medicine cabinet', '/ˈmedɪsn kæbɪnət/'), item('clinic-rabbit', 'mate', E, 'Thỏ bác sĩ', 'physician', '/fɪˈzɪʃn/'),

  item('tet-dress', 'outfit', C, 'Áo dài đỏ', 'traditional costume', '/trəˈdɪʃənl ˈkɑːstuːm/'), item('tet-envelope', 'hand', C, 'Bao lì xì', 'envelope', '/ˈenvəloʊp/'),
  item('tet-blossom', 'frame', C, 'Khung hoa đào', 'blossom', '/ˈblɑːsəm/'), item('tet-hat', 'hat', R, 'Nón lá', 'conical hat', '/ˈkɑːnɪkl hæt/'),
  item('tet-kumquat', 'decor', R, 'Chậu quất', 'potted plant', '/ˌpɑːtɪd ˈplænt/'), item('tet-goat', 'mate', E, 'Dê xông đất', 'guest of honor', '/ˌɡest əv ˈɑːnər/'),

  // Năm bộ huyền thoại: một phụ kiện, một món cho phòng riêng, khung thẻ, nền thẻ và một giống cây.
  item('dragon-mate', 'mate', L, 'Rồng con', 'dragon', '/ˈdræɡən/'), item('dragon-statue', 'decor', L, 'Tượng rồng vàng', 'statue', '/ˈstætʃuː/'), item('dragon-card', 'card', L, 'Khung vảy rồng', 'scale', '/skeɪl/'),
  item('dragon-paper', 'paper', L, 'Nền đồng tiền cổ', 'currency', '/ˈkɜːrənsi/'), item('dragon-tree', 'seed', L, 'Cây kim tiền', 'wealth', '/welθ/'),

  item('phoenix-wings', 'back', L, 'Cánh phượng hoàng', 'feather', '/ˈfeðər/'), item('phoenix-torch', 'decor', L, 'Lư lửa phượng hoàng', 'torch', '/tɔːrtʃ/'), item('phoenix-card', 'card', L, 'Khung than hồng', 'ember', '/ˈembər/'),
  item('phoenix-paper', 'paper', L, 'Nền tia lửa', 'spark', '/spɑːrk/'), item('phoenix-tree', 'seed', L, 'Cây tái sinh', 'renewal', '/rɪˈnuːəl/'),

  item('galaxy-orbit', 'aura', L, 'Vành đai hành tinh', 'orbit', '/ˈɔːrbɪt/'), item('galaxy-orrery', 'decor', L, 'Mô hình hệ Mặt Trời', 'solar system', '/ˈsoʊlər sɪstəm/'), item('galaxy-card', 'card', L, 'Khung chòm sao', 'constellation', '/ˌkɑːnstəˈleɪʃn/'),
  item('galaxy-paper', 'paper', L, 'Nền ngân hà', 'galaxy', '/ˈɡæləksi/'), item('galaxy-tree', 'seed', L, 'Cây sao băng', 'meteor', '/ˈmiːtiər/'),

  item('ocean-trident', 'hand', L, 'Đinh ba biển cả', 'trident', '/ˈtraɪdnt/'), item('ocean-pearl', 'decor', L, 'Trai ngọc khổng lồ', 'pearl', '/pɜːrl/'), item('ocean-card', 'card', L, 'Khung san hô', 'coral', '/ˈkɔːrəl/'),
  item('ocean-paper', 'paper', L, 'Nền bong bóng', 'bubble', '/ˈbʌbl/'), item('ocean-tree', 'seed', L, 'Cây rong biển', 'seaweed', '/ˈsiːwiːd/'),

  item('fairy-wreath', 'hat', L, 'Vòng hoa tiên', 'wreath', '/riːθ/'), item('fairy-fountain', 'decor', L, 'Đài phun nước tiên', 'fountain', '/ˈfaʊntn/'), item('fairy-card', 'card', L, 'Khung đom đóm', 'firefly', '/ˈfaɪərflaɪ/'),
  item('fairy-paper', 'paper', L, 'Nền tán lá', 'foliage', '/ˈfoʊliɪdʒ/'), item('fairy-tree', 'seed', L, 'Cây thần tiên', 'miracle', '/ˈmɪrəkl/'),
];

/* ---------- Bán ở tiệm phụ kiện, không nằm trong lượt quay ---------- */

const sold = (id, slot, title, en, ipa, price, coin = 'gold') => ({ kind: 'gear', id, slot, title, en, ipa, price, coin });
export const WARDROBE = [
  sold('wear-pen', 'hand', 'Bút máy', 'fountain pen', '/ˈfaʊntn pen/', 120), sold('wear-drink', 'hand', 'Ly cà phê', 'beverage', '/ˈbevərɪdʒ/', 120),
  sold('wear-case', 'hand', 'Cặp tài liệu', 'briefcase', '/ˈbriːfkeɪs/', 200), sold('wear-umbrella', 'hand', 'Ô', 'umbrella', '/ʌmˈbrelə/', 220),
  sold('wear-mic', 'hand', 'Micro', 'microphone', '/ˈmaɪkrəfoʊn/', 250), sold('wear-flowers', 'hand', 'Bó hoa', 'bouquet', '/buˈkeɪ/', 250),
  sold('wear-backpack', 'back', 'Ba lô', 'backpack', '/ˈbækpæk/', 250), sold('wear-guitar', 'back', 'Đàn ghi ta', 'guitar', '/ɡɪˈtɑːr/', 350),
  sold('wear-cape', 'back', 'Áo choàng siêu nhân', 'cape', '/keɪp/', 400), sold('wear-wings', 'back', 'Đôi cánh trắng', 'wing', '/wɪŋ/', 25, 'gem'),
  sold('wear-beanie', 'hat', 'Mũ len', 'beanie', '/ˈbiːni/', 150), sold('wear-beret', 'hat', 'Mũ nồi', 'beret', '/bəˈreɪ/', 180),
  sold('wear-straw', 'hat', 'Mũ rơm', 'straw hat', '/ˌstrɔː ˈhæt/', 200), sold('wear-tophat', 'hat', 'Mũ ảo thuật gia', 'top hat', '/ˌtɑːp ˈhæt/', 300),
  sold('wear-badge', 'acc', 'Thẻ nhân viên', 'ID badge', '/ˌaɪ ˈdiː bædʒ/', 100), sold('wear-scarf', 'acc', 'Khăn quàng', 'scarf', '/skɑːrf/', 150),
  sold('wear-shades', 'acc', 'Kính râm', 'sunglasses', '/ˈsʌnɡlæsɪz/', 200),
  sold('wear-sweater', 'outfit', 'Áo len', 'sweater', '/ˈswetər/', 200), sold('wear-raincoat', 'outfit', 'Áo mưa', 'raincoat', '/ˈreɪnkoʊt/', 250), sold('wear-suit', 'outfit', 'Bộ vest', 'suit', '/suːt/', 350),
  sold('wear-sparkle', 'aura', 'Lấp lánh', 'sparkle', '/ˈspɑːrkl/', 15, 'gem'), sold('wear-petals', 'aura', 'Cánh hoa rơi', 'petal', '/ˈpetl/', 15, 'gem'),
  sold('wear-snow', 'aura', 'Tuyết rơi', 'snowflake', '/ˈsnoʊfleɪk/', 15, 'gem'), sold('wear-melody', 'aura', 'Nốt nhạc', 'melody', '/ˈmelədi/', 20, 'gem'),
  sold('wear-turtle', 'mate', 'Rùa con', 'turtle', '/ˈtɜːrtl/', 500), sold('wear-puppy', 'mate', 'Cún con', 'puppy', '/ˈpʌpi/', 30, 'gem'),
];

/* ---------- Tặng kèm huy hiệu ---------- */

/** `medal`: id của huy hiệu trong js/feats.js. Có huy hiệu là có món, nên huy hiệu đạt từ trước cũng được nhận. */
const prize = (id, slot, title, en, ipa, medal) => ({ id, slot, title, en, ipa, medal });
export const HONORS = [
  prize('medal-sword', 'hand', 'Kiếm gỗ', 'sword', '/sɔːrd/', 'boss-1'), prize('medal-crown', 'hat', 'Vương miện', 'crown', '/kraʊn/', 'boss-7'),
  prize('medal-flame', 'aura', 'Hào quang lửa', 'flame', '/fleɪm/', 'hard-1'), prize('medal-shield', 'back', 'Khiên sau lưng', 'shield', '/ʃiːld/', 'weekly-4'),
  prize('medal-rainbow', 'aura', 'Cầu vồng', 'rainbow', '/ˈreɪnboʊ/', 'streak-30'), prize('medal-cap', 'hat', 'Mũ cử nhân', 'graduation cap', '/ˌɡrædʒuˈeɪʃn kæp/', 'words-500'),
  prize('medal-ladybug', 'mate', 'Bọ rùa diệt lỗi', 'ladybug', '/ˈleɪdibʌɡ/', 'hunt-100'), prize('medal-trophy', 'hand', 'Cúp vàng', 'trophy', '/ˈtroʊfi/', 'mock'),
];
/** Món tặng kèm một huy hiệu, hoặc undefined. */
export const honorOf = (medal) => HONORS.find((thing) => thing.medal === medal);

export const ALL_GEAR = [...GEAR, ...WARDROBE, ...HONORS];
const byId = new Map(ALL_GEAR.map((thing) => [thing.id, thing]));
export const gearOf = (id) => byId.get(id);

export const ownsGear = (wallet, { id, slot, medal }) => (medal ? Boolean(wallet.medals?.[medal]) : slot === 'decor' ? ownsDecor(wallet, id) : (inWares({ slot }) ? wallet.items : wallet.gear).includes(id));
/** Nhân vật trong ví: { skin, hair, tint, shirt } và mỗi chỗ mặc một id, trống thì không có. Giá trị lạ thì về mặc định. */
export function avatarOf(wallet) {
  const { skin, hair, tint, shirt, ...worn } = { ...FIRST, ...wallet.avatar };
  const wears = Object.keys(SLOTS).filter((slot) => byId.get(worn[slot])?.slot === slot && ownsGear(wallet, byId.get(worn[slot])));
  return {
    skin: SKINS[skin] ? skin : FIRST.skin, tint: TINTS[tint] ? tint : FIRST.tint, shirt: SHIRTS[shirt] ? shirt : FIRST.shirt, hair: Object.hasOwn(HAIRS, hair) ? hair : FIRST.hair,
    ...Object.fromEntries(wears.map((slot) => [slot, worn[slot]])),
  };
}
/** Đổi một mục của nhân vật. `value` là null thì bỏ món ở chỗ đó ra. */
export const dress = (wallet, key, value) => ({ ...wallet, avatar: { ...wallet.avatar, [key]: value ?? undefined } });
/** Thêm một món vừa quay được hoặc vừa mua. Chỗ mặc còn trống thì mặc luôn, để thấy ngay. */
export function giveGear(wallet, { id, slot }) {
  if (slot === 'decor') return giveDecor(wallet, id);
  if (inWares({ slot })) return { ...wallet, items: [...wallet.items, id] };
  const next = { ...wallet, gear: [...wallet.gear, id] };
  return avatarOf(wallet)[slot] ? next : dress(next, slot, id);
}

/** Các bộ sưu tập: [{ id, title, en, legend, items, have, full }]. */
export const setsOf = (wallet) => SETS.map((set) => {
  const items = GEAR.filter((thing) => thing.set === set.id);
  const have = items.filter((thing) => ownsGear(wallet, thing)).length;
  return { ...set, items, have, full: have === items.length };
});

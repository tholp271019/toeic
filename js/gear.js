// Nhân vật của người học: các lựa chọn có sẵn, và những món nhận được khi quay thưởng. Hình vẽ ở js/avatar-draw.js, luật quay ở js/gacha.js. Không đụng tới DOM hay bộ nhớ.
import { giveDecor, ownsDecor } from './town-room.js';

/* ---------- Có sẵn, đổi lúc nào cũng được ---------- */

export const SKINS = ['#ffe0c7', '#f1c6a0', '#dba67c', '#b57b50', '#7d4f32'];
export const TINTS = ['#2b2b2b', '#5a3a22', '#a5642d', '#e0b04c', '#b8433a', '#8d93a6', '#6b5bc9'];
export const SHIRTS = ['#f2b632', '#3f8fd6', '#d9574a', '#3f9f6b', '#8a63c9', '#e8ebf2'];
export const HAIRS = { short: 'Ngắn', bob: 'Ngang vai', long: 'Dài', bun: 'Búi', curly: 'Xoăn', spiky: 'Dựng' };
const FIRST = { skin: 1, hair: 'short', tint: 0, shirt: 0 };

/* ---------- Quay được ---------- */

export const TIERS = { common: 'Thường', rare: 'Hiếm', epic: 'Sử thi' };
/** Chỗ mặc trên nhân vật. Món loại 'decor' thì vào phòng riêng ở TOEIC Town. */
export const SLOTS = { outfit: 'Trang phục', hat: 'Mũ', acc: 'Phụ kiện', frame: 'Khung', mate: 'Bạn đồng hành' };
export const SETS = [
  { id: 'office', title: 'Văn phòng', en: 'Office' }, { id: 'airport', title: 'Sân bay', en: 'Airport' }, { id: 'food', title: 'Nhà hàng', en: 'Restaurant' },
  { id: 'hotel', title: 'Khách sạn', en: 'Hotel' }, { id: 'site', title: 'Công trường', en: 'Construction site' },
];
const [C, R, E] = ['common', 'rare', 'epic'];
const item = (id, slot, tier, title, en, ipa) => ({ id, set: id.split('-')[0], slot, tier, title, en, ipa });
/** Mỗi món là một từ hay gặp trong đề TOEIC: `en` và `ipa`. Món 'decor' có cùng `id` trong js/town-room.js. */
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
];
const byId = new Map(GEAR.map((thing) => [thing.id, thing]));
export const gearOf = (id) => byId.get(id);

export const ownsGear = (wallet, { id, slot }) => (slot === 'decor' ? ownsDecor(wallet, id) : wallet.gear.includes(id));
/** Nhân vật trong ví: { skin, hair, tint, shirt } và mỗi chỗ mặc một id, trống thì không có. Giá trị lạ thì về mặc định. */
export function avatarOf(wallet) {
  const { skin, hair, tint, shirt, ...worn } = { ...FIRST, ...wallet.avatar };
  const wears = Object.keys(SLOTS).filter((slot) => byId.get(worn[slot])?.slot === slot && wallet.gear.includes(worn[slot]));
  return {
    skin: SKINS[skin] ? skin : FIRST.skin, tint: TINTS[tint] ? tint : FIRST.tint, shirt: SHIRTS[shirt] ? shirt : FIRST.shirt, hair: Object.hasOwn(HAIRS, hair) ? hair : FIRST.hair,
    ...Object.fromEntries(wears.map((slot) => [slot, worn[slot]])),
  };
}
/** Đổi một mục của nhân vật. `value` là null thì bỏ món ở chỗ đó ra. */
export const dress = (wallet, key, value) => ({ ...wallet, avatar: { ...wallet.avatar, [key]: value ?? undefined } });
/** Thêm một món vừa quay được. Chỗ mặc còn trống thì mặc luôn, để thấy ngay. */
export function giveGear(wallet, { id, slot }) {
  if (slot === 'decor') return giveDecor(wallet, id);
  const next = { ...wallet, gear: [...wallet.gear, id] };
  return avatarOf(wallet)[slot] ? next : dress(next, slot, id);
}

/** Các bộ sưu tập: [{ id, title, en, items, have, full }]. */
export const setsOf = (wallet) => SETS.map((set) => {
  const items = GEAR.filter((thing) => thing.set === set.id);
  const have = items.filter((thing) => ownsGear(wallet, thing)).length;
  return { ...set, items, have, full: have === items.length };
});

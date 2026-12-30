// Nhân vật của người học: các lựa chọn có sẵn, món quay được, món bán ở tiệm phụ kiện, món tặng kèm huy hiệu và món của các ngày lễ. Hình vẽ ở js/avatar-draw.js, luật quay ở js/gacha.js. Không đụng tới DOM hay bộ nhớ.
import { SKILL_PRICES, ULT } from './config.js';
import { giveDecor, ownsDecor } from './town-room.js';

/* ---------- Có sẵn, đổi lúc nào cũng được ---------- */

export const SKINS = ['#ffe0c7', '#f1c6a0', '#dba67c', '#b57b50', '#7d4f32'];
export const TINTS = ['#2b2b2b', '#5a3a22', '#a5642d', '#e0b04c', '#b8433a', '#8d93a6', '#6b5bc9'];
export const SHIRTS = ['#f2b632', '#3f8fd6', '#d9574a', '#3f9f6b', '#8a63c9', '#e8ebf2'];
export const HAIRS = { short: 'Ngắn', bob: 'Ngang vai', long: 'Dài', bun: 'Búi', curly: 'Xoăn', spiky: 'Dựng' };
const FIRST = { skin: 1, hair: 'short', tint: 0, shirt: 0 };

/* ---------- Quay được ---------- */

export const TIERS = { common: 'Thường', rare: 'Hiếm', epic: 'Sử thi', legend: 'Huyền thoại', perfect: 'Điểm tuyệt đối' };
/** Chỗ mặc trên nhân vật. */
export const SLOTS = { outfit: 'Trang phục', hat: 'Mũ', acc: 'Phụ kiện', hand: 'Cầm tay', back: 'Sau lưng', aura: 'Hào quang', frame: 'Khung', mate: 'Bạn đồng hành', face: 'Nét mặt', say: 'Bong bóng lời thoại', skill: 'Kỹ năng', ult: 'Chiêu cuối' };
/** Đòn đánh quái, không phải đồ mặc: kỹ năng, và chiêu cuối. */
export const isMove = ({ slot }) => slot === 'skill' || slot === 'ult';
/** Đổi hẳn dáng vẻ, nên lúc nào cũng có một: quay được thì thêm lựa chọn, không tự đổi. Cùng tên với mục trong `avatar` của ví. */
export const LOOKS = { hair: 'Kiểu tóc', tint: 'Màu tóc' };
/** Tên chỗ dùng của một món. */
export const slotName = ({ kind, slot }) => (kind === 'decor' ? PLACES.decor : SLOTS[slot] ?? LOOKS[slot] ?? PLACES[slot]);
/** Món không mặc lên người: 'decor' vào phòng riêng ở TOEIC Town, ba loại kia có cùng `id` trong js/wares.js và nằm trong `items` của ví. */
export const PLACES = { decor: 'Đồ trang trí phòng', card: 'Khung thẻ từ', paper: 'Nền thẻ từ', seed: 'Giống cây' };
const inWares = ({ slot }) => Object.hasOwn(PLACES, slot) && slot !== 'decor';
export const SETS = [
  { id: 'office', title: 'Văn phòng', en: 'Office' }, { id: 'airport', title: 'Sân bay', en: 'Airport' }, { id: 'food', title: 'Nhà hàng', en: 'Restaurant' },
  { id: 'hotel', title: 'Khách sạn', en: 'Hotel' }, { id: 'site', title: 'Công trường', en: 'Construction site' }, { id: 'clinic', title: 'Phòng khám', en: 'Clinic' }, { id: 'tet', title: 'Tết', en: 'Lunar New Year' },
  { id: 'bank', title: 'Ngân hàng', en: 'Bank' }, { id: 'post', title: 'Bưu điện', en: 'Post Office' }, { id: 'library', title: 'Thư viện', en: 'Library' }, { id: 'gym', title: 'Phòng tập', en: 'Fitness Center' }, { id: 'bakery', title: 'Tiệm bánh', en: 'Bakery' },
  { id: 'farm', title: 'Nông trại', en: 'Farm' }, { id: 'beach', title: 'Bãi biển', en: 'Beach' }, { id: 'camp', title: 'Cắm trại', en: 'Camping' }, { id: 'mart', title: 'Siêu thị', en: 'Supermarket' }, { id: 'press', title: 'Tòa soạn', en: 'Newsroom' },
  { id: 'knight', title: 'Hiệp sĩ', en: 'Knight', epic: true }, { id: 'ninja', title: 'Ninja', en: 'Ninja', epic: true }, { id: 'pirate', title: 'Cướp biển', en: 'Pirate', epic: true }, { id: 'wizard', title: 'Phù thủy', en: 'Wizard', epic: true }, { id: 'space', title: 'Phi hành gia', en: 'Astronaut', epic: true },
  { id: 'pharaoh', title: 'Pharaoh', en: 'Ancient Egypt', epic: true }, { id: 'viking', title: 'Viking', en: 'Viking', epic: true }, { id: 'robot', title: 'Người máy', en: 'Robot', epic: true }, { id: 'idol', title: 'Ngôi sao ca nhạc', en: 'Pop Star', epic: true }, { id: 'frost', title: 'Vương quốc băng', en: 'Ice Kingdom', epic: true },
  { id: 'hair', title: 'Kiểu tóc', en: 'Hairstyles', style: true }, { id: 'dye', title: 'Màu nhuộm', en: 'Hair Colors', style: true }, { id: 'face', title: 'Nét mặt', en: 'Face Details', style: true }, { id: 'pet', title: 'Thú cưng', en: 'Pets', style: true },
  { id: 'say', title: 'Bong bóng lời thoại', en: 'Speech Bubbles', style: true }, { id: 'room', title: 'Tường và sàn', en: 'Walls and Floors', style: true }, { id: 'edge', title: 'Khung ảnh', en: 'Picture Frames', style: true },
  { id: 'blaze', title: 'Kỹ năng Lửa', en: 'Fire Skills', skill: true }, { id: 'tide', title: 'Kỹ năng Nước và băng', en: 'Water and Ice Skills', skill: true }, { id: 'storm', title: 'Kỹ năng Sấm và gió', en: 'Storm Skills', skill: true },
  { id: 'grove', title: 'Kỹ năng Đất và cây', en: 'Earth Skills', skill: true }, { id: 'cosmos', title: 'Kỹ năng Ánh sáng', en: 'Light Skills', skill: true },
  { id: 'dragon', title: 'Rồng vàng', en: 'Golden Dragon', legend: true }, { id: 'phoenix', title: 'Phượng hoàng', en: 'Phoenix', legend: true }, { id: 'galaxy', title: 'Dải ngân hà', en: 'Galaxy', legend: true },
  { id: 'ocean', title: 'Đáy đại dương', en: 'Deep Ocean', legend: true }, { id: 'fairy', title: 'Rừng thần tiên', en: 'Enchanted Forest', legend: true },
];
const [C, R, E, L] = ['common', 'rare', 'epic', 'legend'];
const item = (id, slot, tier, title, en, ipa) => ({ id, set: id.split('-')[0], slot, tier, title, en, ipa });
/** Kỹ năng đánh quái: vừa quay được, vừa bán. Sát thương như nhau, chỉ khác hiệu ứng, vẽ ở js/skill-fx.js. */
const skill = (id, tier, title, en, ipa) => ({ ...item(id, 'skill', tier, title, en, ipa), price: SKILL_PRICES[tier][0], coin: SKILL_PRICES[tier][1] });
/** Chiêu cuối: tung khi đủ chuỗi câu đúng, sát thương gấp đôi, xem ULT trong js/config.js. */
const ultimate = (id, title, en, ipa) => ({ ...item(id, 'ult', L, title, en, ipa), price: ULT.price[0], coin: ULT.price[1] });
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

  // Mười bộ thường thêm ở v41, cùng cách chia bậc như bảy bộ đầu. Hình ở js/everyday-draw.js.
  item('bank-vest', 'outfit', C, 'Áo gi-lê giao dịch viên', 'teller', '/ˈtelər/'), item('bank-coins', 'hand', C, 'Túi tiền gửi', 'deposit', '/dɪˈpɑːzɪt/'),
  item('bank-vault', 'frame', C, 'Khung cửa két', 'vault', '/vɔːlt/'), item('bank-visor', 'hat', R, 'Mũ che nắng kế toán', 'accountant', '/əˈkaʊntənt/'),
  item('bank-card', 'back', R, 'Thẻ tín dụng khổng lồ', 'credit card', '/ˈkredɪt kɑːrd/'), item('bank-pig', 'mate', E, 'Heo đất', 'savings', '/ˈseɪvɪŋz/'),

  item('post-jacket', 'outfit', C, 'Áo bưu tá', 'mail carrier', '/ˈmeɪl kæriər/'), item('post-letter', 'hand', C, 'Phong thư dán tem', 'postage', '/ˈpoʊstɪdʒ/'),
  item('post-stamp', 'frame', C, 'Khung con tem', 'stamp', '/stæmp/'), item('post-cap', 'hat', R, 'Mũ bưu tá', 'courier', '/ˈkʊriər/'),
  item('post-parcel', 'back', R, 'Bưu kiện sau lưng', 'parcel', '/ˈpɑːrsl/'), item('post-pigeon', 'mate', E, 'Bồ câu đưa thư', 'delivery', '/dɪˈlɪvəri/'),

  item('library-vest', 'outfit', C, 'Áo len thủ thư', 'librarian', '/laɪˈbreriən/'), item('library-chain', 'acc', C, 'Kính đọc sách', 'reading glasses', '/ˈriːdɪŋ ɡlæsɪz/'),
  item('library-shelf', 'frame', C, 'Khung kệ sách', 'bookshelf', '/ˈbʊkʃelf/'), item('library-stack', 'hand', R, 'Chồng sách', 'publication', '/ˌpʌblɪˈkeɪʃn/'),
  item('library-book', 'hat', R, 'Sách úp trên đầu', 'chapter', '/ˈtʃæptər/'), item('library-mouse', 'mate', E, 'Chuột mọt sách', 'bookworm', '/ˈbʊkwɜːrm/'),

  item('gym-tank', 'outfit', C, 'Áo ba lỗ', 'tank top', '/ˈtæŋk tɑːp/'), item('gym-towel', 'acc', C, 'Khăn tập', 'towel', '/ˈtaʊəl/'),
  item('gym-mat', 'frame', C, 'Khung phòng tập', 'gymnasium', '/dʒɪmˈneɪziəm/'), item('gym-dumbbell', 'hand', R, 'Tạ tay', 'dumbbell', '/ˈdʌmbel/'),
  item('gym-band', 'hat', R, 'Băng trán thể thao', 'endurance', '/ɪnˈdʊrəns/'), item('gym-monkey', 'mate', E, 'Khỉ huấn luyện viên', 'trainer', '/ˈtreɪnər/'),

  item('bakery-coat', 'outfit', C, 'Áo thợ làm bánh', 'baker', '/ˈbeɪkər/'), item('bakery-bread', 'hand', C, 'Ổ bánh mì', 'loaf', '/loʊf/'),
  item('bakery-case', 'frame', C, 'Khung tủ bánh', 'pastry', '/ˈpeɪstri/'), item('bakery-cake', 'hat', R, 'Mũ bánh kem', 'dessert', '/dɪˈzɜːrt/'),
  item('bakery-donut', 'back', R, 'Bánh vòng khổng lồ', 'doughnut', '/ˈdoʊnʌt/'), item('bakery-hamster', 'mate', E, 'Chuột nếm bánh', 'sample', '/ˈsæmpl/'),

  item('farm-shirt', 'outfit', C, 'Áo ca-rô nông dân', 'farmer', '/ˈfɑːrmər/'), item('farm-carrot', 'hand', C, 'Củ cà rốt', 'vegetable', '/ˈvedʒtəbl/'),
  item('farm-barn', 'frame', C, 'Khung nhà kho', 'barn', '/bɑːrn/'), item('farm-hat', 'hat', R, 'Mũ chủ trại', 'rancher', '/ˈræntʃər/'),
  item('farm-basket', 'back', R, 'Gùi rau củ', 'harvest', '/ˈhɑːrvɪst/'), item('farm-chick', 'mate', E, 'Gà con', 'poultry', '/ˈpoʊltri/'),

  item('beach-shirt', 'outfit', C, 'Áo hoa đi biển', 'resort', '/rɪˈzɔːrt/'), item('beach-lei', 'acc', C, 'Vòng hoa đeo cổ', 'garland', '/ˈɡɑːrlənd/'),
  item('beach-sunset', 'frame', C, 'Khung hoàng hôn', 'sunset', '/ˈsʌnset/'), item('beach-snorkel', 'hat', R, 'Kính lặn', 'snorkel', '/ˈsnɔːrkl/'),
  item('beach-board', 'back', R, 'Ván lướt sóng', 'surfboard', '/ˈsɜːrfbɔːrd/'), item('beach-crab', 'mate', E, 'Cua cứu hộ', 'lifeguard', '/ˈlaɪfɡɑːrd/'),

  item('camp-jacket', 'outfit', C, 'Áo khoác gió', 'windbreaker', '/ˈwɪndbreɪkər/'), item('camp-flash', 'hand', C, 'Đèn pin', 'flashlight', '/ˈflæʃlaɪt/'),
  item('camp-tent', 'frame', C, 'Khung khu cắm trại', 'campsite', '/ˈkæmpsaɪt/'), item('camp-hat', 'hat', R, 'Mũ tai bèo', 'expedition', '/ˌekspəˈdɪʃn/'),
  item('camp-roll', 'back', R, 'Túi ngủ cuộn', 'sleeping bag', '/ˈsliːpɪŋ bæɡ/'), item('camp-fox', 'mate', E, 'Cáo dẫn đường', 'guide', '/ɡaɪd/'),

  item('mart-vest', 'outfit', C, 'Áo thu ngân', 'cashier', '/kæˈʃɪr/'), item('mart-bag', 'hand', C, 'Túi hàng tạp hóa', 'groceries', '/ˈɡroʊsəriz/'),
  item('mart-code', 'frame', C, 'Khung mã vạch', 'barcode', '/ˈbɑːrkoʊd/'), item('mart-tag', 'acc', R, 'Thẻ giảm giá', 'discount', '/ˈdɪskaʊnt/'),
  item('mart-basket', 'hat', R, 'Giỏ hàng đội đầu', 'shopping basket', '/ˈʃɑːpɪŋ bæskɪt/'), item('mart-squirrel', 'mate', E, 'Sóc săn khuyến mãi', 'bargain', '/ˈbɑːrɡən/'),

  item('press-vest', 'outfit', C, 'Áo phóng viên', 'journalist', '/ˈdʒɜːrnəlɪst/'), item('press-camera', 'acc', C, 'Máy ảnh đeo cổ', 'camera', '/ˈkæmərə/'),
  item('press-paper', 'frame', C, 'Khung trang báo', 'headline', '/ˈhedlaɪn/'), item('press-hat', 'hat', R, 'Mũ phớt săn tin', 'reporter', '/rɪˈpɔːrtər/'),
  item('press-horn', 'hand', R, 'Loa cầm tay', 'megaphone', '/ˈmeɡəfoʊn/'), item('press-parrot', 'mate', E, 'Vẹt phát thanh viên', 'broadcaster', '/ˈbrɔːdkæstər/'),

  // Mười bộ Sử thi: cả năm món đều mặc hoặc mang theo được, đủ bộ là hóa trang trọn vẹn. Hình ở js/epic-draw.js.
  item('knight-armor', 'outfit', E, 'Áo giáp hiệp sĩ', 'armor', '/ˈɑːrmər/'), item('knight-helm', 'hat', E, 'Mũ giáp lông đỏ', 'helmet', '/ˈhelmɪt/'),
  item('knight-lance', 'hand', E, 'Thương hiệp sĩ', 'lance', '/læns/'), item('knight-cape', 'back', E, 'Áo choàng hoàng gia', 'royal', '/ˈrɔɪəl/'),
  item('knight-horse', 'mate', E, 'Ngựa chiến', 'courage', '/ˈkɜːrɪdʒ/'),

  item('ninja-suit', 'outfit', E, 'Áo ninja', 'stealth', '/stelθ/'), item('ninja-mask', 'acc', E, 'Khăn che mặt', 'disguise', '/dɪsˈɡaɪz/'),
  item('ninja-star', 'hand', E, 'Phi tiêu', 'precision', '/prɪˈsɪʒn/'), item('ninja-swords', 'back', E, 'Song kiếm', 'blade', '/bleɪd/'),
  item('ninja-leaves', 'aura', E, 'Lốc lá phong', 'whirlwind', '/ˈwɜːrlwɪnd/'),

  item('pirate-coat', 'outfit', E, 'Áo thuyền trưởng', 'captain', '/ˈkæptɪn/'), item('pirate-patch', 'acc', E, 'Bịt mắt', 'eye patch', '/ˈaɪ pætʃ/'),
  item('pirate-hat', 'hat', E, 'Mũ cướp biển', 'pirate', '/ˈpaɪrət/'), item('pirate-map', 'hand', E, 'Bản đồ kho báu', 'treasure', '/ˈtreʒər/'),
  item('pirate-octopus', 'mate', E, 'Bạch tuộc thủy thủ', 'voyage', '/ˈvɔɪɪdʒ/'),

  item('wizard-robe', 'outfit', E, 'Áo phù thủy', 'wizard', '/ˈwɪzərd/'), item('wizard-hat', 'hat', E, 'Mũ phù thủy', 'magic', '/ˈmædʒɪk/'),
  item('wizard-staff', 'hand', E, 'Gậy phép', 'spell', '/spel/'), item('wizard-runes', 'aura', E, 'Vòng phép cổ', 'mystery', '/ˈmɪstəri/'),
  item('wizard-cat', 'mate', E, 'Mèo phép', 'charm', '/tʃɑːrm/'),

  item('space-suit', 'outfit', E, 'Bộ đồ phi hành gia', 'astronaut', '/ˈæstrənɔːt/'), item('space-helmet', 'hat', E, 'Mũ phi hành gia', 'oxygen', '/ˈɑːksɪdʒən/'),
  item('space-rock', 'hand', E, 'Đá Mặt Trăng', 'discovery', '/dɪˈskʌvəri/'), item('space-pack', 'back', E, 'Ba lô phản lực', 'launch', '/lɔːntʃ/'),
  item('space-alien', 'mate', E, 'Bạn ngoài hành tinh', 'alien', '/ˈeɪliən/'),

  item('pharaoh-robe', 'outfit', E, 'Áo Pharaoh', 'dynasty', '/ˈdaɪnəsti/'), item('pharaoh-crown', 'hat', E, 'Khăn Pharaoh', 'ruler', '/ˈruːlər/'),
  item('pharaoh-crook', 'hand', E, 'Quyền trượng mặt trời', 'authority', '/əˈθɔːrəti/'), item('pharaoh-sun', 'aura', E, 'Mặt trời sa mạc', 'desert', '/ˈdezərt/'),
  item('pharaoh-mummy', 'mate', E, 'Xác ướp nhí', 'mummy', '/ˈmʌmi/'),

  item('viking-fur', 'outfit', E, 'Áo lông thú', 'fur', '/fɜːr/'), item('viking-helm', 'hat', E, 'Mũ sừng', 'horn', '/hɔːrn/'),
  item('viking-axe', 'hand', E, 'Rìu chiến', 'axe', '/æks/'), item('viking-shield', 'back', E, 'Khiên gỗ tròn', 'protection', '/prəˈtekʃn/'),
  item('viking-wolf', 'mate', E, 'Sói tuyết', 'wolf', '/wʊlf/'),

  item('robot-body', 'outfit', E, 'Thân máy', 'robot', '/ˈroʊbɑːt/'), item('robot-visor', 'acc', E, 'Kính hiển thị', 'display', '/dɪˈspleɪ/'),
  item('robot-antenna', 'hat', E, 'Mũ ăng-ten', 'antenna', '/ænˈtenə/'), item('robot-arms', 'back', E, 'Tay máy', 'machinery', '/məˈʃiːnəri/'),
  item('robot-drone', 'mate', E, 'Máy bay không người lái', 'drone', '/droʊn/'),

  item('idol-outfit', 'outfit', E, 'Áo biểu diễn', 'performance', '/pərˈfɔːrməns/'), item('idol-shades', 'acc', E, 'Kính ngôi sao', 'celebrity', '/səˈlebrəti/'),
  item('idol-stick', 'hand', E, 'Gậy phát sáng', 'audience', '/ˈɔːdiəns/'), item('idol-speakers', 'back', E, 'Dàn loa', 'concert', '/ˈkɑːnsərt/'),
  item('idol-lights', 'aura', E, 'Đèn sân khấu', 'spotlight', '/ˈspɑːtlaɪt/'),

  item('frost-gown', 'outfit', E, 'Áo băng giá', 'frost', '/frɔːst/'), item('frost-crown', 'hat', E, 'Vương miện băng', 'icicle', '/ˈaɪsɪkl/'),
  item('frost-scepter', 'hand', E, 'Quyền trượng tuyết', 'blizzard', '/ˈblɪzərd/'), item('frost-wings', 'back', E, 'Cánh băng', 'glacier', '/ˈɡleɪʃər/'),
  item('frost-penguin', 'mate', E, 'Chim cánh cụt', 'penguin', '/ˈpeŋɡwɪn/'),

  // Bảy bộ phong cách: mỗi bộ một loại, đủ bậc. Hình ở js/style-draw.js, tường và sàn ở js/town-room-draw.js, bong bóng ở css/style.css.
  item('hair-ponytail', 'hair', C, 'Đuôi ngựa', 'ponytail', '/ˈpoʊniteɪl/'), item('hair-pigtails', 'hair', C, 'Hai chùm', 'pigtails', '/ˈpɪɡteɪlz/'), item('hair-crew', 'hair', C, 'Đầu đinh', 'crew cut', '/ˈkruː kʌt/'),
  item('hair-part', 'hair', C, 'Rẽ ngôi lệch', 'side part', '/ˈsaɪd pɑːrt/'), item('hair-bangs', 'hair', C, 'Mái bằng', 'bangs', '/bæŋz/'), item('hair-wavy', 'hair', C, 'Gợn sóng', 'wavy', '/ˈweɪvi/'),
  item('hair-braid', 'hair', R, 'Tết đuôi sam', 'braid', '/breɪd/'), item('hair-afro', 'hair', R, 'Xù bông', 'volume', '/ˈvɑːljuːm/'), item('hair-mohawk', 'hair', R, 'Mào gà', 'mohawk', '/ˈmoʊhɔːk/'),
  item('hair-buns', 'hair', R, 'Hai búi', 'updo', '/ˈʌpduː/'), item('hair-pompadour', 'hair', R, 'Vuốt phồng', 'hair gel', '/ˈher dʒel/'),
  item('hair-ringlets', 'hair', E, 'Lọn xoắn tiểu thư', 'ringlets', '/ˈrɪŋləts/'), item('hair-hero', 'hair', E, 'Siêu anh hùng', 'gravity', '/ˈɡrævəti/'), item('hair-flow', 'hair', E, 'Suối tóc cài hoa', 'waterfall', '/ˈwɔːtərfɔːl/'),

  item('dye-rose', 'tint', C, 'Hồng phấn', 'rose pink', '/ˌroʊz ˈpɪŋk/'), item('dye-teal', 'tint', C, 'Xanh ngọc', 'teal', '/tiːl/'), item('dye-navy', 'tint', C, 'Xanh nước biển', 'navy blue', '/ˌneɪvi ˈbluː/'),
  item('dye-silver', 'tint', C, 'Bạch kim', 'silver', '/ˈsɪlvər/'), item('dye-burgundy', 'tint', C, 'Đỏ rượu', 'burgundy', '/ˈbɜːrɡəndi/'),
  item('dye-highlights', 'tint', R, 'Gảy vàng', 'highlights', '/ˈhaɪlaɪts/'), item('dye-sunset', 'tint', R, 'Hoàng hôn', 'twilight', '/ˈtwaɪlaɪt/'), item('dye-split', 'tint', R, 'Nửa đen nửa trắng', 'contrast', '/ˈkɑːntræst/'),
  item('dye-rainbow', 'tint', E, 'Bảy sắc', 'spectrum', '/ˈspektrəm/'), item('dye-aurora', 'tint', E, 'Cực quang', 'aurora', '/əˈrɔːrə/'),

  item('face-freckles', 'face', C, 'Tàn nhang', 'freckles', '/ˈfreklz/'), item('face-blush', 'face', C, 'Má hồng', 'blush', '/blʌʃ/'), item('face-bandage', 'face', C, 'Miếng dán', 'bandage', '/ˈbændɪdʒ/'), item('face-mustache', 'face', C, 'Ria mép', 'mustache', '/ˈmʌstæʃ/'),
  item('face-beard', 'face', R, 'Râu quai nón', 'beard', '/bɪrd/'), item('face-whiskers', 'face', R, 'Ria mèo', 'whiskers', '/ˈwɪskərz/'), item('face-dazzle', 'face', R, 'Mắt long lanh', 'dazzling', '/ˈdæzlɪŋ/'), item('face-tiger', 'face', E, 'Mặt hổ', 'face paint', '/ˈfeɪs peɪnt/'),

  item('pet-hamster', 'mate', C, 'Chuột hamster', 'hamster', '/ˈhæmstər/'), item('pet-duckling', 'mate', C, 'Vịt con', 'duckling', '/ˈdʌklɪŋ/'), item('pet-frog', 'mate', C, 'Ếch xanh', 'frog', '/frɔːɡ/'), item('pet-piglet', 'mate', C, 'Heo con', 'piglet', '/ˈpɪɡlət/'),
  item('pet-panda', 'mate', R, 'Gấu trúc', 'panda', '/ˈpændə/'), item('pet-fox', 'mate', R, 'Cáo cam', 'fox', '/fɑːks/'), item('pet-koala', 'mate', R, 'Gấu túi', 'koala', '/koʊˈɑːlə/'), item('pet-hedgehog', 'mate', R, 'Nhím', 'hedgehog', '/ˈhedʒhɔːɡ/'), item('pet-raccoon', 'mate', R, 'Gấu mèo', 'raccoon', '/ræˈkuːn/'),
  item('pet-unicorn', 'mate', E, 'Kỳ lân', 'unicorn', '/ˈjuːnɪkɔːrn/'), item('pet-axolotl', 'mate', E, 'Kỳ giông hồng', 'salamander', '/ˈsæləmændər/'), item('pet-dino', 'mate', E, 'Khủng long con', 'dinosaur', '/ˈdaɪnəsɔːr/'),

  item('say-candy', 'say', C, 'Kẹo ngọt', 'candy', '/ˈkændi/'), item('say-mint', 'say', C, 'Sọc bạc hà', 'peppermint', '/ˈpepərmɪnt/'), item('say-note', 'say', C, 'Giấy vở', 'notebook', '/ˈnoʊtbʊk/'), item('say-sky', 'say', C, 'Trời xanh', 'forecast', '/ˈfɔːrkæst/'),
  item('say-chalk', 'say', R, 'Bảng phấn', 'chalkboard', '/ˈtʃɔːkbɔːrd/'), item('say-comic', 'say', R, 'Truyện tranh', 'comic book', '/ˈkɑːmɪk bʊk/'), item('say-ticket', 'say', R, 'Vé xem phim', 'admission', '/ədˈmɪʃn/'), item('say-night', 'say', E, 'Đêm đầy sao', 'starlight', '/ˈstɑːrlaɪt/'),

  item('room-plaid', 'decor', C, 'Tường ca rô', 'plaid', '/plæd/'), item('room-leaf', 'decor', C, 'Tường lá xanh', 'greenery', '/ˈɡriːnəri/'), item('room-hex', 'decor', C, 'Gạch lục giác', 'mosaic', '/moʊˈzeɪɪk/'), item('room-sand', 'decor', C, 'Sàn cát', 'sand', '/sænd/'),
  item('room-sea', 'decor', R, 'Cửa kính nhìn ra biển', 'ocean view', '/ˈoʊʃn vjuː/'), item('room-snow', 'decor', R, 'Sàn tuyết', 'snowfall', '/ˈsnoʊfɔːl/'), item('room-cloud', 'decor', R, 'Sàn mây', 'cloud', '/klaʊd/'), item('room-ship', 'decor', E, 'Khoang tàu vũ trụ', 'spacecraft', '/ˈspeɪskræft/'),

  item('edge-checkered', 'frame', C, 'Khung ca rô hồng', 'checkered', '/ˈtʃekərd/'), item('edge-hills', 'frame', C, 'Khung đồi chiều', 'landscape', '/ˈlændskeɪp/'),
  item('edge-neon', 'frame', R, 'Khung đèn neon', 'neon sign', '/ˌniːɑːn ˈsaɪn/'), item('edge-film', 'frame', R, 'Khung cuộn phim', 'film', '/fɪlm/'),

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

  // Năm bộ kỹ năng: mỗi bộ hai món thường, hai món hiếm, một sử thi, một huyền thoại. Bộ Ánh sáng có thêm chiêu cuối.
  skill('blaze-ball', C, 'Cầu lửa', 'fireball', '/ˈfaɪərbɔːl/'), skill('blaze-ring', C, 'Vòng lửa', 'ignite', '/ɪɡˈnaɪt/'), skill('blaze-pillar', R, 'Cột lửa', 'pillar', '/ˈpɪlər/'),
  skill('blaze-lava', R, 'Dung nham', 'lava', '/ˈlɑːvə/'), skill('blaze-rocks', E, 'Mưa thiên thạch', 'asteroid', '/ˈæstərɔɪd/'), skill('blaze-dragon', L, 'Hỏa long', 'inferno', '/ɪnˈfɜːrnoʊ/'),

  skill('tide-drops', C, 'Đạn nước', 'splash', '/splæʃ/'), skill('tide-snowball', C, 'Cầu tuyết', 'snowball', '/ˈsnoʊbɔːl/'), skill('tide-spikes', R, 'Gai băng', 'spike', '/spaɪk/'),
  skill('tide-pool', R, 'Xoáy nước', 'whirlpool', '/ˈwɜːrlpuːl/'), skill('tide-wave', E, 'Sóng thần', 'tidal wave', '/ˈtaɪdl weɪv/'), skill('tide-whale', L, 'Cá voi giáng thế', 'whale', '/weɪl/'),

  skill('storm-bolt', C, 'Tia sét', 'lightning', '/ˈlaɪtnɪŋ/'), skill('storm-blade', C, 'Lưỡi gió', 'breeze', '/briːz/'), skill('storm-twister', R, 'Lốc xoáy', 'tornado', '/tɔːrˈneɪdoʊ/'),
  skill('storm-orb', R, 'Cầu điện', 'voltage', '/ˈvoʊltɪdʒ/'), skill('storm-cloud', E, 'Bão sấm', 'thunderstorm', '/ˈθʌndərstɔːrm/'), skill('storm-eagle', L, 'Đại bàng sấm', 'eagle', '/ˈiːɡl/'),

  skill('grove-leaves', C, 'Phi đao lá', 'leaf', '/liːf/'), skill('grove-stones', C, 'Ném sỏi', 'pebble', '/ˈpebl/'), skill('grove-vines', R, 'Dây leo trói', 'vine', '/vaɪn/'),
  skill('grove-mushroom', R, 'Nấm nổ', 'mushroom', '/ˈmʌʃruːm/'), skill('grove-quake', E, 'Động đất', 'earthquake', '/ˈɜːrθkweɪk/'), skill('grove-fist', L, 'Nắm đấm thần rừng', 'guardian', '/ˈɡɑːrdiən/'),

  skill('cosmos-stars', C, 'Phi tinh', 'stardust', '/ˈstɑːrdʌst/'), skill('cosmos-laser', C, 'Tia sáng', 'laser', '/ˈleɪzər/'), skill('cosmos-swords', R, 'Mưa kiếm sáng', 'radiance', '/ˈreɪdiəns/'),
  skill('cosmos-portal', R, 'Vòng ma pháp', 'portal', '/ˈpɔːrtl/'), skill('cosmos-hole', E, 'Hố đen', 'black hole', '/ˌblæk ˈhoʊl/'), skill('cosmos-nova', L, 'Siêu tân tinh', 'supernova', '/ˌsuːpərˈnoʊvə/'),
  ultimate('cosmos-myriad', 'Vạn Kiếm Quy Tông', 'ultimate', '/ˈʌltɪmət/'),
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

/* ---------- Quà của các ngày lễ ---------- */

/** `fest`: id của sự kiện trong js/festivals.js. Chỉ nhận được trong sự kiện, năm nào cũng có lại. Thứ tự trong mỗi sự kiện là thứ tự các mốc. */
const gift = (fest, id, slot, title, en, ipa) => ({ id: `fest-${id}`, fest, slot, title, en, ipa });
export const FESTIVE = [
  gift('newyear', 'party-hat', 'hat', 'Mũ tiệc', 'celebration', '/ˌselɪˈbreɪʃn/'), gift('newyear', 'sparkler', 'hand', 'Pháo bông que', 'sparkler', '/ˈspɑːrklər/'),
  gift('newyear', 'sequin', 'outfit', 'Áo kim sa', 'formal attire', '/ˌfɔːrml əˈtaɪər/'), gift('newyear', 'firework', 'aura', 'Pháo hoa', 'fireworks', '/ˈfaɪərwɜːrks/'),

  gift('tet', 'turban', 'hat', 'Khăn đóng', 'headdress', '/ˈheddres/'), gift('tet', 'peach', 'hand', 'Cành đào', 'branch', '/bræntʃ/'),
  gift('tet', 'brocade', 'outfit', 'Áo dài gấm', 'brocade', '/broʊˈkeɪd/'), gift('tet', 'lion', 'mate', 'Lân con', 'lion dance', '/ˈlaɪən dæns/'),

  gift('lantern', 'beads', 'acc', 'Chuỗi hạt', 'beads', '/biːdz/'), gift('lantern', 'lotus', 'hand', 'Đóa sen', 'lotus', '/ˈloʊtəs/'), gift('lantern', 'robe', 'outfit', 'Áo lam lễ chùa', 'robe', '/roʊb/'),

  gift('valentine', 'chocolate', 'hand', 'Hộp sô-cô-la', 'chocolate', '/ˈtʃɑːklət/'), gift('valentine', 'heart-shirt', 'outfit', 'Áo trái tim', 'sweetheart', '/ˈswiːthɑːrt/'), gift('valentine', 'hearts', 'aura', 'Trái tim bay', 'affection', '/əˈfekʃn/'),

  gift('women', 'ribbon', 'hat', 'Nơ lụa', 'ribbon', '/ˈrɪbən/'), gift('women', 'tulip', 'hand', 'Hoa tulip', 'tulip', '/ˈtuːlɪp/'), gift('women', 'floral', 'outfit', 'Áo hoa nhí', 'floral pattern', '/ˈflɔːrəl ˈpætərn/'),

  gift('kings', 'plume', 'hat', 'Mũ lông chim Lạc', 'plume', '/pluːm/'), gift('kings', 'drum', 'hand', 'Trống đồng', 'bronze drum', '/ˌbrɑːnz ˈdrʌm/'), gift('kings', 'ancient', 'outfit', 'Áo Lạc Việt', 'ancestor', '/ˈænsestər/'),

  gift('reunion', 'flag', 'hand', 'Cờ đỏ sao vàng', 'flag', '/flæɡ/'), gift('reunion', 'overalls', 'outfit', 'Áo yếm thợ', 'overalls', '/ˈoʊvərɔːlz/'), gift('reunion', 'dove', 'mate', 'Bồ câu hòa bình', 'peace', '/piːs/'),

  gift('children', 'propeller', 'hat', 'Mũ chong chóng', 'propeller', '/prəˈpelər/'), gift('children', 'lollipop', 'hand', 'Kẹo mút', 'lollipop', '/ˈlɑːlipɑːp/'),
  gift('children', 'stripes', 'outfit', 'Áo sọc cầu vồng', 'stripe', '/straɪp/'), gift('children', 'teddy', 'mate', 'Gấu bông', 'teddy bear', '/ˈtedi ber/'),

  gift('national', 'headband', 'hat', 'Băng đô sao vàng', 'headband', '/ˈhedbænd/'), gift('national', 'balloon', 'hand', 'Bóng bay đỏ', 'balloon', '/bəˈluːn/'), gift('national', 'star-shirt', 'outfit', 'Áo cờ đỏ sao vàng', 'patriotic', '/ˌpeɪtriˈɑːtɪk/'),

  gift('moon', 'star-lantern', 'hand', 'Đèn ông sao', 'lantern', '/ˈlæntərn/'), gift('moon', 'folklore', 'outfit', 'Áo chú Cuội', 'folklore', '/ˈfoʊklɔːr/'),
  gift('moon', 'full-moon', 'aura', 'Trăng rằm', 'full moon', '/ˌfʊl ˈmuːn/'), gift('moon', 'jade-rabbit', 'mate', 'Thỏ ngọc', 'legend', '/ˈledʒənd/'),

  gift('vnwomen', 'earrings', 'acc', 'Khuyên ngọc', 'earrings', '/ˈɪrɪŋz/'), gift('vnwomen', 'palm-hat', 'hat', 'Nón quai thao', 'heritage', '/ˈherɪtɪdʒ/'), gift('vnwomen', 'lotus-dress', 'outfit', 'Áo dài hoa sen', 'elegance', '/ˈelɪɡəns/'),

  gift('teachers', 'round-glasses', 'acc', 'Kính tròn', 'scholar', '/ˈskɑːlər/'), gift('teachers', 'textbook', 'hand', 'Quyển sách', 'textbook', '/ˈtekstbʊk/'), gift('teachers', 'cardigan', 'outfit', 'Áo len thầy cô', 'cardigan', '/ˈkɑːrdɪɡən/'),

  gift('noel', 'santa-hat', 'hat', 'Mũ Noel', 'Santa hat', '/ˈsæntə hæt/'), gift('noel', 'sack', 'back', 'Bao quà', 'sack', '/sæk/'),
  gift('noel', 'santa-suit', 'outfit', 'Áo ông già Noel', 'costume', '/ˈkɑːstuːm/'), gift('noel', 'reindeer', 'mate', 'Tuần lộc', 'reindeer', '/ˈreɪndɪr/'),
];

/* ---------- Bộ của mốc 990 điểm ---------- */

/** Không quay được, không bán: nhận cả bộ khi thi cả đề đạt 990 điểm. */
const P = 'perfect';
export const PERFECT_SET = { id: P, title: 'Đỉnh 990', en: 'Perfect Score' };
export const PERFECT = [
  item('perfect-crown', 'hat', P, 'Vương miện 990', 'perfect score', '/ˌpɜːrfɪkt ˈskɔːr/'), item('perfect-gown', 'outfit', P, 'Lễ phục vinh danh', 'achievement', '/əˈtʃiːvmənt/'),
  item('perfect-diploma', 'hand', P, 'Giấy chứng nhận 990', 'certificate', '/sərˈtɪfɪkət/'), item('perfect-laurel', 'aura', P, 'Vòng nguyệt quế', 'excellence', '/ˈeksələns/'),
  item('perfect-podium', 'decor', P, 'Bục vinh quang', 'podium', '/ˈpoʊdiəm/'), item('perfect-card', 'card', P, 'Khung nguyệt quế', 'laurel', '/ˈlɔːrəl/'),
  item('perfect-paper', 'paper', P, 'Nền pháo giấy', 'confetti', '/kənˈfeti/'), item('perfect-tree', 'seed', P, 'Cây vinh danh', 'recognition', '/ˌrekəɡˈnɪʃn/'),
];

export const ALL_GEAR = [...GEAR, ...WARDROBE, ...HONORS, ...FESTIVE, ...PERFECT];
const byId = new Map(ALL_GEAR.map((thing) => [thing.id, thing]));
export const gearOf = (id) => byId.get(id);

export const ownsGear = (wallet, { id, slot, medal }) => (medal ? Boolean(wallet.medals?.[medal]) : slot === 'decor' ? ownsDecor(wallet, id) : (inWares({ slot }) ? wallet.items : wallet.gear).includes(id));
/** Nhân vật trong ví: { skin, hair, tint, shirt }, trong đó tóc và màu tóc có thể là id của món quay được, và mỗi chỗ mặc một id, trống thì không có. `fx`: bộ huyền thoại đang tỏa sáng quanh người. Giá trị lạ thì về mặc định. */
export function avatarOf(wallet) {
  const { glow, set } = fxOf(wallet);
  const { skin, hair, tint, shirt, ...worn } = { ...FIRST, ...wallet.avatar };
  const won = (slot, id) => byId.get(id)?.slot === slot && ownsGear(wallet, byId.get(id));
  const wears = Object.keys(SLOTS).filter((slot) => won(slot, worn[slot]));
  return {
    skin: SKINS[skin] ? skin : FIRST.skin, tint: TINTS[tint] || won('tint', tint) ? tint : FIRST.tint, shirt: SHIRTS[shirt] ? shirt : FIRST.shirt, hair: Object.hasOwn(HAIRS, hair) || won('hair', hair) ? hair : FIRST.hair,
    ...Object.fromEntries(wears.map((slot) => [slot, worn[slot]])), ...(glow && { fx: set }),
  };
}
/** Đổi một mục của nhân vật. `value` là null thì bỏ món ở chỗ đó ra. */
export const dress = (wallet, key, value) => ({ ...wallet, avatar: { ...wallet.avatar, [key]: value ?? undefined } });
/** Thêm một món vừa quay được hoặc vừa mua. Chỗ mặc còn trống thì mặc luôn, để thấy ngay. */
export function giveGear(wallet, { id, slot }) {
  if (slot === 'decor') return giveDecor(wallet, id, false);
  if (inWares({ slot })) return { ...wallet, items: [...wallet.items, id] };
  const next = { ...wallet, gear: [...wallet.gear, id] };
  return LOOKS[slot] || avatarOf(wallet)[slot] ? next : dress(next, slot, id);
}

/** Các bộ sưu tập: [{ id, title, en, epic, style, legend, items, have, full }]. */
export const countSet = (wallet, set, items) => {
  const have = items.filter((thing) => ownsGear(wallet, thing)).length;
  return { ...set, items, have, full: have === items.length };
};
const inSet = new Map(SETS.map(({ id }) => [id, GEAR.filter((thing) => thing.set === id)]));
export const setsOf = (wallet) => SETS.map((set) => countSet(wallet, set, inSet.get(set.id)));
/** Bộ của mốc 990 điểm, cùng dạng với một bộ trong setsOf. */
export const perfectOf = (wallet) => countSet(wallet, PERFECT_SET, PERFECT);
/** Các bộ có hiệu ứng riêng khi đủ: năm bộ huyền thoại và bộ của mốc 990. */
export const fxSets = (wallet) => [...setsOf(wallet).filter((set) => set.legend), perfectOf(wallet)];
/** Các món của một bộ mặc được lên người: { chỗ mặc: id }. */
export const wearsOf = ({ items }) => Object.fromEntries(items.filter(({ slot }) => SLOTS[slot]).map(({ slot, id }) => [slot, id]));
/** Trao cả bộ của mốc 990 và dùng luôn hiệu ứng. Món đang mặc giữ nguyên, chỗ còn trống thì mặc món mới. */
export function givePerfect(wallet) {
  const next = PERFECT.filter((thing) => !ownsGear(wallet, thing)).reduce(giveGear, wallet);
  return { ...next, sets: [...new Set([...next.sets, P])], fx: { ...next.fx, set: P } };
}

/* ---------- Hiệu ứng khi đủ bộ ---------- */

/** Các phần bật tắt riêng được: ánh sáng quanh người, dấu chân, vệt bay theo sau, và chuyển động của từng món. */
export const FX_PARTS = { glow: 'Lấp lánh quanh người', steps: 'Dấu chân khi đi', trail: 'Vệt sáng theo sau', move: 'Đồ Huyền thoại chuyển động' };
/** Bộ đang dùng hiệu ứng, chỉ chọn được bộ đã đủ. Chưa chọn lần nào thì là bộ đủ gần nhất, chọn '' là không dùng. `glow`, `steps`, `trail` chỉ có khi có bộ. */
export function fxOf(wallet) {
  const full = fxSets(wallet).filter((set) => set.full).map((set) => set.id);
  const { set: chosen = wallet.sets?.findLast((id) => full.includes(id)) ?? full[0], ...off } = wallet.fx ?? {};
  const set = full.includes(chosen) ? chosen : null;
  return { set, full, ...Object.fromEntries(Object.keys(FX_PARTS).map((part) => [part, off[part] !== false && (part === 'move' || Boolean(set))])) };
}

// Bảy boss của bảy part, các boss tuần, boss của các bài ngữ pháp, và con quái của sổ lỗi sai: tên, chiêu và hình vẽ. Luật đấu nằm trong js/fight.js.
import { pixelated } from './pixels.js';
import { h, inGame, svg } from './ui.js';

/**
 * `habit`: lời giới thiệu, gợi luôn cái bẫy hay gặp của part đó.
 * `trick`: chiêu boss dùng khi nổi giận, chạy trong js/view-boss.js. `kind` là cách chạy, `seconds` là số giây của chiêu tính giờ.
 * `strike`: đòn boss đánh trả khi người học trả lời sai. `kind` là hiệu ứng trong js/boss-fx.js.
 */
export const BOSSES = {
  part1: { name: 'Mắt To', habit: 'Nhìn hình rất kỹ, rồi tả thêm những thứ không có trong hình.', trick: { kind: 'blink', seconds: 8, title: 'Nhắm mắt', detail: 'Hình chỉ hiện 8 giây rồi mờ đi. Nhìn thật nhanh trước khi nghe.' }, strike: { kind: 'beam', title: 'Tia mắt' } },
  part2: { name: 'Vẹt Nhại', habit: 'Hay lặp lại một từ của câu hỏi để dụ bạn chọn nhầm.', trick: { kind: 'once', title: 'Nói một lần', detail: 'Mỗi câu chỉ phát một lần, như trong phòng thi.' }, strike: { kind: 'feathers', title: 'Mưa lông vũ' } },
  part3: { name: 'Hai Đầu', habit: 'Đầu này nói, đầu kia đáp. Nghe sót một bên là mất dấu.', trick: { kind: 'after', seconds: 15, title: 'Giục trả lời', detail: 'Nghe xong chỉ còn 15 giây cho mỗi câu.' }, strike: { kind: 'fire', title: 'Lửa hai đầu' } },
  part4: { name: 'Mồm Loa', habit: 'Nói một mạch không nghỉ. Đọc trước câu hỏi mới theo kịp.', trick: { kind: 'fast', rate: 1.25, title: 'Nói liến thoắng', detail: 'Bài nói chạy nhanh 1,25 lần.' }, strike: { kind: 'rings', title: 'Sóng âm' } },
  part5: { name: 'Nuốt Từ', habit: 'Nuốt mất một từ trong câu, rồi bắt bạn đoán từ đó.', trick: { kind: 'clock', seconds: 20, title: 'Nuốt giờ', detail: 'Mỗi câu chỉ còn 20 giây, đúng nhịp của đề thật.' }, strike: { kind: 'bite', title: 'Cú đớp' } },
  part6: { name: 'Gặm Giấy', habit: 'Gặm thủng đoạn văn. Phải đọc cả câu trước và câu sau.', trick: { kind: 'bite', title: 'Gặm chữ', detail: 'Vài từ trong đoạn văn bị gặm mất. Đoán theo mạch câu.' }, strike: { kind: 'paper', title: 'Bão giấy vụn' } },
  part7: { name: 'Mọt Sách', habit: 'Ăn hết trang này sang trang khác, bắt bạn đọc thật nhiều.', trick: { kind: 'clock', seconds: 75, title: 'Lật trang', detail: 'Mỗi câu chỉ có 75 giây. Đọc câu hỏi trước, rồi mới tìm trong bài.' }, strike: { kind: 'books', title: 'Ném sách' } },
};
/** Boss tuần, mỗi tuần một con. Đề là những câu bạn từng làm sai. */
export const WEEK_BOSSES = [
  { id: 'week0', name: 'Rối Bời', habit: 'Sinh ra từ những câu bạn từng đọc vội.', strike: { kind: 'claws', title: 'Cào rối tung' } },
  { id: 'week1', name: 'Quên Béng', habit: 'Đợi bạn quên lời giải rồi mới quay lại hỏi.', strike: { kind: 'rings', title: 'Sóng xóa nhớ' } },
  { id: 'week2', name: 'Lú Lẫn', habit: 'Đưa hai đáp án giống nhau để bạn phân vân.', strike: { kind: 'fire', title: 'Lửa hai ngả' } },
  { id: 'week3', name: 'Vội Vàng', habit: 'Giục bạn bấm trước khi đọc hết câu.', strike: { kind: 'claws', title: 'Vuốt chớp nhoáng' } },
  { id: 'week4', name: 'Đoán Mò', habit: 'Thích những câu bạn từng chọn đại.', strike: { kind: 'beam', title: 'Tia bắn đại' } },
  { id: 'week5', name: 'Nhầm Nhọt', habit: 'Gom mọi lỗi cũ của bạn về một chỗ.', strike: { kind: 'paper', title: 'Bão lỗi cũ' } },
];
/** Đòn của các boss ngữ pháp, thay phiên theo số bài. 'words' là ném chữ trên tấm biển của chính nó. */
export const LESSON_STRIKES = [{ kind: 'words', title: 'Ném chữ' }, { kind: 'claws', title: 'Vuốt sắc' }, { kind: 'fire', title: 'Cầu lửa' }, { kind: 'bite', title: 'Cú đớp' }, { kind: 'rings', title: 'Sóng rung' }];
export const lessonStrike = (number) => LESSON_STRIKES[(number - 1) % LESSON_STRIKES.length];

const path = (d, fill, stroke, width = 2.6) => svg('path', { d, fill, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(stroke && { stroke, 'stroke-width': width }) });
const line = (d, stroke, width = 2.6) => path(d, 'none', stroke, width);
const ball = (cx, cy, r, fill, stroke, width = 2.6) => svg('circle', { cx, cy, r, fill, ...(stroke && { stroke, 'stroke-width': width }) });
const egg = (cx, cy, rx, ry, fill, stroke) => svg('ellipse', { cx, cy, rx, ry, fill, ...(stroke && { stroke, 'stroke-width': 2.6 }) });
const INK = '#2a1b3d';
const RED = '#d1142c';
const MAW = '#4a1530';
/** Nét mặt đang vẽ: '' là bình thường, 'blink' nhắm mắt, 'roar' gầm lên, 'hurt' trúng đòn. `angry`: đang nổi giận, da đỏ rực, mắt đỏ. Chỉ withMood đổi hai biến này. */
let mood = '';
let angry = false;
const coat = (skin) => (angry ? ['#f0432f', '#570b14', '#ffb07c'] : skin);
const shutEye = (x, y, r, edge) => (mood === 'blink' ? line(`M${x - r} ${y}Q${x} ${y + r * 0.7} ${x + r} ${y}`, edge, 3.6)
  : line(`M${x - r * 0.7} ${y - r * 0.7}L${x + r * 0.7} ${y + r * 0.7}M${x + r * 0.7} ${y - r * 0.7}L${x - r * 0.7} ${y + r * 0.7}`, edge, 4));
const eye = (x, y, r, edge, [dx, dy] = [0, 0]) => (mood === 'blink' || mood === 'hurt' ? shutEye(x, y, r, edge)
  : mood === 'roar' || angry ? [ball(x, y, r * 1.12, '#fff3a8', edge, 2.2), ball(x + dx, y + dy, r * 0.46, RED)]
    : [ball(x, y, r, '#fff', edge, 2.2), ball(x + dx, y + dy, r * 0.5, INK), ball(x + dx + r * 0.16, y + dy - r * 0.2, r * 0.16, '#fff')]);
const brow = (x, y, side, edge) => line(`M${x - 7} ${y - side * 3.5}L${x + 7} ${y + side * 3.5}`, edge, 4);
const feet = (fill, edge, wide = 17) => [-1, 1].map((side) => egg(60 + side * wide, 107, 11, 6.5, fill, edge));
/** Hàng răng nhọn: `n` răng từ `x` sang phải, mỗi răng rộng `w`, dài `tall` (số âm là răng mọc lên). */
const teeth = (x, y, n, w, tall) => path(`M${x} ${y}${Array.from({ length: n }, () => `l${w / 2} ${tall}l${w / 2} ${-tall}`).join('')}z`, '#fff', INK, 1.4);

const DRAW = {
  part1: ([skin, edge, light]) => [
    feet(skin, edge), line('M42 30Q34 20 30 9M78 30Q86 20 90 9', edge, 4), ball(30, 9, 5, '#ffd24a', edge), ball(90, 9, 5, '#ffd24a', edge),
    ball(60, 64, 42, skin, edge), egg(60, 88, 24, 12, light),
    mood === 'blink' || mood === 'hurt' ? [ball(60, 55, 25, light, edge), shutEye(60, 55, 17, edge)]
      : [ball(60, 55, 25, '#fff', edge), ball(62, 57, 14, mood || angry ? '#ffcf3c' : '#f59a3c', '#8a4a10', 2), ball(62, 57, mood || angry ? 5 : 7, mood || angry ? RED : INK), ball(66, 52, 3.4, '#fff')],
    mood === 'roar' ? [egg(60, 93, 19, 9, MAW, edge), teeth(45, 87, 4, 7.5, 6)] : [path('M45 90Q60 101 75 90', 'none', edge), teeth(52, 93.5, 2, 8, 6)]],
  part2: ([skin, edge, light]) => [
    [48, 60, 72].map((x, i) => path(`M60 28Q${x - 6} ${16 - i % 2 * 6} ${x + (x - 60) * 0.6} ${8 - (i % 2) * 5}Q${x + 7} ${16} 62 30z`, ['#ffd24a', '#5cc06c', '#5aa9f2'][i], edge, 2)),
    path('M42 104l-4 7M50 105v7M70 105v7M78 104l4 7', 'none', '#c77a10', 4),
    path('M60 22C88 22 98 50 96 72C94 95 80 107 60 107S26 95 24 72C22 50 32 22 60 22z', skin, edge), egg(60, 86, 22, 17, light),
    path('M25 62Q8 74 13 96Q28 94 35 80z', '#5cc06c', edge), path('M95 62Q112 74 107 96Q92 94 85 80z', '#5cc06c', edge),
    eye(43, 48, 11, edge, [2, 2]), eye(77, 48, 11, edge, [-2, 2]), brow(42, 34, 1, edge), brow(78, 34, -1, edge),
    mood === 'roar' ? [egg(60, 70, 13, 14, MAW, '#8f5600'), egg(60, 76, 7, 5, '#f4647d'), path('M45 62Q60 40 75 62Q66 60 60 68Q54 60 45 62z', '#ffc53d', '#8f5600'), path('M49 80Q60 96 71 80Q60 87 49 80z', '#ffc53d', '#8f5600')]
      : [path('M47 62Q60 50 73 62Q72 76 60 84Q48 76 47 62z', '#ffc53d', '#8f5600'), line('M48.500 65Q60 72 71.500 65', '#8f5600', 2.2)]],
  part3: ([skin, edge, light]) => [
    feet(skin, edge), path('M28 104Q22 74 44 66H76Q98 74 92 104Q60 112 28 104z', skin, edge), egg(60, 92, 20, 11, light),
    path('M38 72Q30 60 32 50H50Q54 62 56 72zM82 72Q90 60 88 50H70Q66 62 64 72z', skin, edge),
    ball(34, 36, 24, skin, edge), ball(86, 36, 24, skin, edge), path('M24 16L18 3L34 12zM96 16L102 3L86 12z', '#ffd24a', edge, 2.2),
    eye(27, 32, 7, edge, [2, 0]), eye(43, 32, 7, edge, [2, 0]), eye(77, 32, 7, edge, [-2, 0]), eye(93, 32, 7, edge, [-2, 0]),
    mood === 'roar' ? [egg(35, 49, 13, 10, MAW, edge), teeth(25, 43, 3, 6.6, 5), egg(85, 49, 13, 10, MAW, edge), teeth(75, 43, 3, 6.6, 5)]
      : [egg(37, 48, 8, 6, INK), teeth(31, 44, 2, 6, 4), path('M76 47Q86 54 96 46', 'none', edge)]],
  part4: ([skin, edge, light]) => [
    feet(skin, edge), path('M60 20C86 20 98 42 98 66S84 107 60 107S22 90 22 66S34 20 60 20z', skin, edge), egg(60, 94, 24, 9, light),
    eye(43, 40, 10, edge, [1, 3]), eye(77, 40, 10, edge, [-1, 3]), brow(42, 26, 1, edge), brow(78, 26, -1, edge),
    path('M50 60L28 52V92L50 84zM70 60L92 52V92L70 84z', '#e9edff', edge), mood === 'roar' ? [egg(60, 73, 34, 28, '#f7f8ff', edge), egg(60, 73, 27, 21, MAW, edge), egg(60, 85, 15, 7, '#f4647d')]
      : [egg(60, 72, 29, 22, '#f7f8ff', edge), egg(60, 72, 20, 14, '#8c2740', edge), egg(60, 79, 11, 5.500, '#f4647d')],
    line(mood === 'roar' ? 'M8 54Q0 72 8 90M112 54Q120 72 112 90' : 'M6 62Q2 72 6 82M114 62Q118 72 114 82', '#ffd24a', 4)],
  part5: ([skin, edge, light]) => [
    feet(skin, edge), path('M34 26L26 8L46 19zM86 26L94 8L74 19z', light, edge, 2.2),
    path('M60 16C90 16 104 40 104 66S88 107 60 107S16 92 16 66S30 16 60 16z', skin, edge),
    eye(44, 35, 9, edge, [1, 2]), eye(76, 35, 9, edge, [-1, 2]),
    mood === 'roar' ? [path('M22 50Q60 38 98 50Q103 105 60 105Q17 105 22 50z', MAW, edge), path('M34 90Q60 76 86 90Q80 104 60 104Q40 104 34 90z', '#f4647d'), teeth(28, 48, 6, 10.7, 14), teeth(36, 101, 4, 12, -11)] : [
    path('M26 56Q60 46 94 56Q97 98 60 98Q23 98 26 56z', '#4a1530', edge), path('M36 84Q60 72 84 84Q78 97 60 97.500Q42 97 36 84z', '#f4647d'),
    teeth(31, 55, 6, 9.7, 10), svg('rect', { x: 40, y: 76, width: 40, height: 14, rx: 3, fill: '#fffaf0', stroke: INK, 'stroke-width': 1.600, transform: 'rotate(-6 60 83)' }), line('M46 87.500L74 84.500', INK, 2.2)]],
  part6: ([skin, edge, light]) => [
    feet(skin, edge),
    path('M60 18L70 24L82 20L86 32L98 36L96 49L105 59L97 69L101 82L89 88L85 100L72 99L60 107L48 99L35 100L31 88L19 82L23 69L15 59L24 49L22 36L34 32L38 20L50 24z', skin, edge),
    eye(45, 46, 10, edge, [2, 1]), eye(75, 46, 10, edge, [-2, 1]), brow(44, 32, 1, edge), brow(76, 32, -1, edge),
    mood === 'roar' ? [path('M30 60H90Q94 101 60 101T30 60z', MAW, edge), egg(60, 92, 14, 6, '#f4647d'), teeth(33, 60, 6, 9, 11), teeth(42, 97, 4, 9, -9)] : [
    path('M34 63H86Q88 90 60 90T34 63z', '#4a1530', edge), path('M38 70L50 67L57 71L70 66L83 70L80 98L68 95L56 100L41 96z', '#fffaf0', INK, 1.800),
    line('M46 78H74M47 84H64M69 84H74M48 90H70', '#8d93b5', 2), teeth(38, 62.500, 5, 8.800, 8)], egg(60, 26, 0, 0, light)],
  part7: ([skin, edge, light]) => [
    path('M8 82L60 92L112 82V104L60 114L8 104z', '#a5622d', '#5e3312'), path('M12 78L60 88V108L12 98zM108 78L60 88V108L108 98z', '#fffaf0', '#5e3312', 2),
    line('M20 87L52 94M20 93L44 98M100 87L68 94M100 93L76 98', '#b9aecb', 2),
    path('M44 86Q38 66 52 60Q66 54 60 44L86 40Q92 66 76 72Q68 76 74 85Q60 92 44 86z', skin, edge), line('M48 72Q58 76 66 74M56 62Q68 66 80 60', edge, 2),
    ball(66, 32, 25, skin, edge), egg(66, 46, 13, 7, light), line('M54 10Q50 3 43 3M78 10Q82 3 89 3', edge, 3), ball(42, 3, 3, '#ffd24a', edge, 1.800), ball(90, 3, 3, '#ffd24a', edge, 1.800),
    ball(55, 30, 10.500, '#e4f3ff', INK, 2.4), ball(78, 30, 10.500, '#e4f3ff', INK, 2.4), line('M65.500 29H67.500', INK, 2.4), mood === 'blink' || mood === 'hurt' ? [shutEye(55, 30, 6, INK), shutEye(78, 30, 6, INK)] : [57, 76].map((x) => ball(x, 32, 4, mood || angry ? RED : INK)),
    mood === 'roar' ? [egg(66, 49, 12, 8, MAW, edge), teeth(57, 44, 3, 6, 5)] : [path('M57 46Q66 52 75 46', 'none', edge), teeth(62, 48, 1, 7, 5)]],
  bug: ([skin, edge, light]) => [
    [0, 45, 90, 135, 180, 225, 270, 315].map((turn) => svg('g', { transform: `rotate(${turn} 60 62)` }, line('M60 30V16', edge, 5), ball(60, 14, 5.500, light, edge))),
    ball(60, 62, 33, skin, edge), eye(48, 57, 9, edge, [1, 1]), eye(72, 57, 9, edge, [-1, 1]), brow(47, 44, 1, edge), brow(73, 44, -1, edge), mood === 'roar' ? [path('M41 71Q60 65 79 71Q78 92 60 92T41 71z', MAW, edge, 2.2), teeth(45, 71, 4, 7.500, 7)] : [path('M46 75Q60 70 74 75Q72 87 60 87T46 75z', '#4a1530', edge, 2.2), teeth(49, 74, 3, 7.400, 6)]],
};
/* Boss của bài ngữ pháp: ghép từ vài kiểu thân, sừng, mắt và miệng, mỗi bài một màu. */
const BODY = [
  (skin, edge) => ball(60, 64, 42, skin, edge),
  (skin, edge) => path('M60 20C84 20 96 42 96 70V106L84 97L72 106L60 97L48 106L36 97L24 106V70C24 42 36 20 60 20z', skin, edge),
  (skin, edge) => path('M34 24H86Q100 24 100 38V92Q100 106 86 106H34Q20 106 20 92V38Q20 24 34 24z', skin, edge),
  (skin, edge) => path('M60 14C64 32 100 42 100 74C100 96 82 107 60 107S20 96 20 74C20 42 56 32 60 14z', skin, edge),
];
const HORNS = [
  (edge, light) => path('M36 48L20 14L54 34zM84 48L100 14L66 34z', light, edge),
  (edge, light) => [line('M44 40Q36 24 28 12M76 40Q84 24 92 12', edge, 4), ball(28, 11, 5.500, light, edge), ball(92, 11, 5.500, light, edge)],
  (edge, light) => path('M42 46Q12 34 18 8Q44 12 54 36zM78 46Q108 34 102 8Q76 12 66 36z', light, edge),
  (edge, light) => path('M34 44L36 14L48 26L60 6L72 26L84 14L86 44z', light, edge),
];
const EYES = [
  (edge) => [eye(44, 54, 10, edge, [2, 1]), eye(76, 54, 10, edge, [-2, 1]), brow(43, 40, 1, edge), brow(77, 40, -1, edge)],
  (edge) => [eye(60, 52, 16, edge, [0, 2]), line('M42 36Q60 28 78 36', edge, 4)],
  (edge) => [eye(38, 56, 8, edge, [1, 1]), eye(60, 46, 9, edge, [0, 2]), eye(82, 56, 8, edge, [-1, 1])],
  (edge, skin) => [eye(44, 54, 10, edge, [1, 3]), eye(76, 54, 10, edge, [-1, 3]), !mood && !angry && path('M33 53A11 11 0 0 1 55 53zM65 53A11 11 0 0 1 87 53z', skin, edge, 2.2)],
];
const MOUTHS = [
  (edge) => [path('M38 74H82Q82 96 60 96T38 74z', '#4a1530', edge), teeth(42, 74, 4, 9, 7)],
  (edge) => [path('M42 78Q60 92 78 78', 'none', edge, 3.4), teeth(48, 82, 1, 7, 8), teeth(65, 82, 1, 7, 8)],
  (edge) => [egg(60, 82, 12, 11, '#4a1530', edge), egg(60, 88, 7, 4, '#f4647d')],
];
const roarMouth = (edge) => [path('M33 72H87Q90 104 60 104T33 72z', MAW, edge), egg(60, 96, 14, 6, '#f4647d'), teeth(37, 72, 5, 9.2, 9), teeth(46, 101, 3, 9.2, -7)];
function lessonSkin(number) {
  const hue = Math.round(((number - 1) * 137.500 + 200) % 360);
  return [`hsl(${hue}, 68%, 66%)`, `hsl(${hue}, 58%, 26%)`, `hsl(${(hue + 40) % 360}, 85%, 80%)`];
}
/** Hình boss của bài số `number`. Hai bài liền nhau khác cả thân, sừng lẫn màu. */
function drawLessonBoss(number) {
  const n = number - 1;
  const row = Math.floor(n / 4);
  const [skin, edge, light] = coat(lessonSkin(number));
  return svg('svg', { viewBox: '0 0 120 116', 'aria-hidden': 'true' }, svg('g', {},
    [HORNS[(n + row) % 4](edge, light), feet(skin, edge), BODY[n % 4](skin, edge), EYES[(n + 2 * row) % 4](edge, skin), mood === 'roar' ? roarMouth(edge) : MOUTHS[(n + row) % 3](edge)]));
}

const SKIN = {
  part1: ['#5fcdb9', '#1d655a', '#b7efe2'], part2: ['#f2745c', '#8a2a1b', '#ffd0c0'], part3: ['#ab8fe6', '#4b2f8a', '#ded0ff'], part4: ['#f6a748', '#8a4c04', '#ffdca6'],
  part5: ['#66a5f5', '#1d4a8c', '#c3deff'], part6: ['#f088b6', '#8a2c5e', '#ffd3e5'], part7: ['#96cc55', '#42691b', '#d9f0b4'], bug: ['#f2707f', '#84203a', '#ffc2c8'],
  week0: ['#7d86d8', '#2f3680', '#cdd2ff'], week1: ['#8fb7c4', '#2f5967', '#d8eef5'], week2: ['#c78be0', '#5e2a7a', '#ecd2ff'],
  week3: ['#ff9a5c', '#8f3d0a', '#ffd6b8'], week4: ['#7cc6a0', '#1f6243', '#cdf1de'], week5: ['#e0a93f', '#7a4e04', '#ffe6ac'],
};
const drawBoss = (id, state) => svg('svg', { class: `boss ${state}`, viewBox: '0 0 120 116', 'aria-hidden': 'true' }, svg('g', {}, (DRAW[id] ?? DRAW.bug)(coat(SKIN[id]))));
/**
 * Hình một boss, boss tuần, hoặc quái 'bug' của sổ lỗi sai. `state`: 'down' là đã bị hạ, 'locked' là chưa mở.
 * `pixel`: vẽ bằng điểm ảnh, như trong phần trò chơi.
 */
export const bossPicture = (id, state = '', pixel = inGame()) => (pixel ? h('span', { class: `boss ${state}`, 'aria-hidden': 'true' }, pixelated(`boss-${id}`, drawBoss(id, ''))) : drawBoss(id, state));
/** Hình boss của bài ngữ pháp số `number`, kèm tấm biển ghi `sign` nếu có. `state`, `pixel`: như ở bossPicture. */
export const lessonBoss = (number, state = '', sign = '', pixel = inGame()) => h('span', { class: `boss ${state}`, 'aria-hidden': 'true' },
  pixel ? pixelated(`lesson-${number}`, drawLessonBoss(number)) : drawLessonBoss(number), sign && h('b', { class: 'boss-sign', lang: 'en' }, sign));

/* ---------- Boss trong trận: nhiều nét mặt, tay rời thân, xem js/boss-arena.js ---------- */

export const MOODS = ['calm', 'blink', 'roar', 'hurt'];
function withMood(now, rage, draw) {
  [mood, angry] = [now === 'calm' ? '' : now, rage];
  try { return draw(); } finally { [mood, angry] = ['', false]; }
}
const wing = () => svg('svg', { viewBox: '0 0 30 30' }, path('M27 3Q6 5 3 27Q9 26 11 23Q14 27 18 22Q24 22 27 14z', '#5cc06c', '#8a2a1b', 2.4));
const paw = (own, rage) => withMood('', rage, () => pawOf(coat(own)));
const pawOf = ([skin, edge, light]) => svg('svg', { viewBox: '0 0 30 30' }, path('M5 17L4 29L12 22zM11 20L15 30L19 20zM25 17L26 29L18 22z', light, edge, 2), ball(15, 12.500, 10.500, skin, edge));
/**
 * Những gì sân đấu cần để dựng một boss: { key, sign, glow, face(mood, rage), hand(rage) }. `face`, `hand` trả về hình SVG, `rage`: đang nổi giận, `glow`: màu của nó.
 * `key`: tên để giữ lại bản điểm ảnh. Boss của part và boss tuần: `id`. Boss ngữ pháp: số bài và chữ trên tấm biển.
 */
export const bossArt = (id) => ({ key: `boss-${id}`, glow: SKIN[id][0], face: (now, rage = false) => withMood(now, rage, () => drawBoss(id, '')), hand: (rage = false) => (id === 'part2' ? wing() : paw(SKIN[id], rage)) });
/** Quái của sổ lỗi sai, mỗi loại một màu và một đòn đánh trả (`kind`: hiệu ứng trong js/boss-fx.js). */
export const BUG_STRIKES = [{ kind: 'claws', title: 'Cào' }, { kind: 'fire', title: 'Khạc lửa' }, { kind: 'rings', title: 'Sóng rối' }, { kind: 'beam', title: 'Tia lú' }, { kind: 'paper', title: 'Mưa giấy' }];
const BUG_SKINS = ['bug', 'week3', 'week2', 'week4', 'week0'];
export const bugArt = (n) => {
  const skin = SKIN[BUG_SKINS[n]];
  const draw = () => svg('svg', { class: 'boss', viewBox: '0 0 120 116', 'aria-hidden': 'true' }, svg('g', {}, DRAW.bug(coat(skin))));
  return { key: `bug-${n}`, glow: skin[0], face: (now, rage = false) => withMood(now, rage, draw), hand: (rage = false) => paw(skin, rage) };
};
export const lessonArt = (number, sign) => ({ key: `lesson-${number}`, sign, glow: lessonSkin(number)[0], face: (now, rage = false) => withMood(now, rage, () => drawLessonBoss(number)), hand: (rage = false) => paw(lessonSkin(number), rage) });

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
/* Quái trong TOEIC Dungeon. */
const grin = (y, edge, w = 22) => (mood === 'roar' ? [egg(60, y + 3, w * 0.8, 12, MAW, edge), teeth(60 - w * 0.55, y - 4, 3, w * 0.37, 7)] : [path(`M${60 - w} ${y - 3}Q60 ${y + 14} ${60 + w} ${y - 3}`, MAW, edge), teeth(60 - w * 0.6, y, 3, w * 0.4, 6)]);
Object.assign(DRAW, {
  slime: ([skin, edge, light]) => [
    path('M60 18C66 30 80 32 92 48C106 66 112 84 108 98Q104 109 90 106Q82 103 74 107Q60 112 48 107Q40 103 30 106Q14 109 11 97C8 82 16 62 30 46C42 32 54 30 60 18z', skin, edge),
    path('M34 56Q40 42 52 38', 'none', light, 6), ball(30, 70, 4, light), ball(92, 78, 5, light), ball(84, 92, 3, light),
    eye(45, 64, 11, edge, [2, 2]), eye(77, 64, 11, edge, [-2, 2]), grin(86, edge, 17)],
  shroom: ([skin, edge, light]) => [
    path('M40 60H80Q84 84 90 100Q76 110 60 110T30 100Q36 84 40 60z', '#fff3dc', edge),
    path('M8 62C6 30 32 10 60 10S114 30 112 62Q112 72 98 71Q60 62 22 71Q8 72 8 62z', skin, edge),
    egg(34, 40, 10, 8, light), egg(64, 26, 11, 8, light), egg(92, 46, 9, 8, light), egg(58, 54, 7, 5, light),
    eye(48, 80, 7, edge, [1, 1]), eye(72, 80, 7, edge, [-1, 1]), brow(47, 71, 1, edge), brow(73, 71, -1, edge), grin(96, edge, 11)],
  bat: ([skin, edge, light]) => [
    path('M40 56Q24 30 4 30Q8 44 2 56Q12 56 14 68Q22 62 28 74Q34 68 42 78zM80 56Q96 30 116 30Q112 44 118 56Q108 56 106 68Q98 62 92 74Q86 68 78 78z', edge, edge),
    path('M40 58Q26 40 12 37Q14 48 10 54Q18 56 19 62Q26 58 31 68L42 72zM80 58Q94 40 108 37Q106 48 110 54Q102 56 101 62Q94 58 89 68L78 72z', light),
    path('M38 38L30 8L54 26zM82 38L90 8L66 26z', skin, edge), ball(60, 60, 33, skin, edge), egg(60, 80, 17, 10, light),
    eye(47, 52, 10, edge, [2, 1]), eye(73, 52, 10, edge, [-2, 1]), brow(46, 39, 1, edge), brow(74, 39, -1, edge), grin(72, edge, 13)],
  ghost: ([skin, edge, light]) => [
    path('M60 10C88 10 100 32 100 58V104Q92 112 85 102Q79 94 72 103Q66 112 60 103Q54 94 47 103Q40 112 34 102Q27 94 20 104V58C20 32 32 10 60 10z', skin, edge),
    path('M34 44Q36 28 50 22', 'none', light, 6), path('M60 20L70 34L60 48L50 34z', light, edge, 2.2), line('M60 20V48M50 34H70', edge, 1.6),
    eye(43, 62, 10, edge, [1, 3]), eye(77, 62, 10, edge, [-1, 3]), mood === 'roar' ? grin(84, edge, 18) : egg(60, 84, 8, 10, MAW, edge)],
  bones: ([skin, edge, light]) => [
    path('M36 84H84V104Q84 110 76 110H44Q36 110 36 104z', light, edge), line('M44 90H76M44 98H76M60 84V110', edge, 3),
    path('M60 10C92 10 108 30 106 54C105 68 96 72 94 78V86Q94 92 86 92H34Q26 92 26 86V78C24 72 15 68 14 54C12 30 28 10 60 10z', skin, edge),
    path('M30 30Q40 18 54 18', 'none', '#ffffff', 5), line('M82 14L76 26L84 32', edge, 2.4),
    [-1, 1].map((side) => [ball(60 + side * 22, 52, 14, INK), mood === 'blink' || mood === 'hurt' ? shutEye(60 + side * 22, 52, 9, '#ffd24a') : ball(60 + side * 20, 54, mood === 'roar' || angry ? 7 : 5, mood === 'roar' || angry ? RED : '#ffd24a')]),
    path('M60 60L54 72H66z', INK), mood === 'roar' ? [path('M36 78H84V98H36z', MAW, edge), teeth(38, 78, 5, 8.8, 8), teeth(38, 98, 5, 8.8, -8)] : [line('M36 82H84', edge, 2.4), line('M44 76V88M52 76V88M60 76V88M68 76V88M76 76V88', edge, 2.4)]],
  imp: ([skin, edge, light]) => [
    feet(skin, edge), path('M92 92Q112 92 110 72L116 76L112 60L100 70L106 72Q106 84 90 84z', skin, edge),
    path('M34 40Q14 30 20 4Q32 20 52 26zM86 40Q106 30 100 4Q88 20 68 26z', '#ffe08a', edge), path('M26 62L6 50L24 82zM94 62L114 50L96 82z', skin, edge),
    path('M60 22C86 22 98 42 98 66S84 107 60 107S22 90 22 66S34 22 60 22z', skin, edge), egg(60, 93, 21, 11, light), path('M60 24Q50 34 56 42Q62 34 66 42Q70 32 60 24z', '#ffb02e', edge, 2),
    eye(44, 56, 10, edge, [2, 2]), eye(76, 56, 10, edge, [-2, 2]), brow(43, 43, 1, edge), brow(77, 43, -1, edge), grin(76, edge, 19)],
  drake: ([skin, edge, light]) => [
    path('M40 60Q26 22 2 20Q12 34 4 48Q14 46 14 60Q24 56 26 70zM80 60Q94 22 118 20Q108 34 116 48Q106 46 106 60Q96 56 94 70z', light, edge), line('M40 60Q24 40 6 24M36 64Q24 54 8 47M80 60Q96 40 114 24M84 64Q96 54 112 47', edge, 2),
    feet(skin, edge, 20), path('M60 46C84 46 96 66 94 86S80 108 60 108S28 106 26 86S36 46 60 46z', skin, edge), path('M44 82Q60 74 76 82Q78 104 60 106Q42 104 44 82z', '#ffd98a', edge, 2), line('M45 89H75M46 96H74', '#c9822c', 2),
    path('M42 30Q28 22 26 2Q38 14 52 18zM78 30Q92 22 94 2Q82 14 68 18z', '#ffe08a', edge), path('M36 42L20 40L34 56zM84 42L100 40L86 56z', light, edge),
    path('M60 12C80 12 90 26 88 44C87 54 82 58 80 64Q72 76 60 76T40 64C38 58 33 54 32 44C30 26 40 12 60 12z', skin, edge), path('M60 12L66 26L60 34L54 26z', light, edge, 2),
    eye(46, 42, 9, edge, [2, 2]), eye(74, 42, 9, edge, [-2, 2]), brow(45, 30, 1, edge), brow(75, 30, -1, edge), ball(54, 56, 2.4, edge), ball(66, 56, 2.4, edge), grin(64, edge, 15)],
  golem: ([skin, edge, light]) => [
    path('M26 96H52V110H22zM68 96H94L98 110H68z', skin, edge),
    path('M30 24L56 12L90 20L108 44L104 84L88 102H32L14 82L12 46z', skin, edge), path('M30 24L56 12L90 20L72 34L36 36z', light), path('M14 82L32 102H88L104 84L80 92H38z', edge),
    line('M36 36L28 58L40 68M72 34L84 46M86 74L96 66M52 92L58 82', edge, 2.6), path('M40 78l8 -6l6 6zM90 34l8 6l-6 4z', '#ff8a3c'),
    path('M30 50H90V64H30z', INK), mood === 'blink' || mood === 'hurt' ? [shutEye(44, 57, 6, '#ffb02e'), shutEye(76, 57, 6, '#ffb02e')] : [[44, 76].map((x) => ball(x, 57, mood === 'roar' || angry ? 7 : 5.5, mood === 'roar' || angry ? RED : '#ffb02e'))],
    mood === 'roar' ? [path('M38 72H82V92H38z', MAW, edge), teeth(40, 72, 4, 10, 8), teeth(40, 92, 4, 10, -7)] : [path('M42 76H78V86H42z', INK), teeth(44, 76, 4, 8, 6)]],
});
Object.assign(DRAW, {
  spider: ([skin, edge, light]) => [
    [-1, 1].map((side) => [[44, 14, 22], [56, 4, 46], [70, 4, 84], [82, 16, 106]].map(([y, x, end]) => path(`M${60 + side * 22} ${y}L${60 + side * (56 - x / 4)} ${y - 18}L${60 + side * (58 - x / 6)} ${end + 4}`, 'none', edge, 5.500))),
    ball(60, 44, 27, skin, edge), egg(60, 32, 12, 6, light), path('M50 22L60 32L70 22L66 14H54z', light, edge, 2), egg(60, 80, 30, 24, skin, edge),
    eye(48, 74, 10, edge, [1, 2]), eye(72, 74, 10, edge, [-1, 2]), ball(38, 62, 4, RED, edge, 2), ball(82, 62, 4, RED, edge, 2), ball(53, 58, 3.500, RED, edge, 2), ball(67, 58, 3.500, RED, edge, 2), grin(92, edge, 12)],
  snail: ([skin, edge, light]) => [
    path('M8 108Q8 92 24 88H84Q92 88 92 70Q92 56 102 54Q114 56 114 74Q114 108 88 108z', skin, edge), line('M96 56L90 34M108 56L112 34', edge, 4.500), ball(90, 32, 7, '#fff', edge), ball(112, 32, 7, '#fff', edge), ball(91, 33, 3, mood === 'roar' || angry ? RED : INK), ball(111, 33, 3, mood === 'roar' || angry ? RED : INK),
    ball(48, 56, 38, '#b8723c', edge), path('M48 56m-26 0a26 26 0 1 1 26 26', 'none', light, 7), path('M48 56m-12 0a12 12 0 1 1 12 12', 'none', light, 6), path('M20 30L14 14L32 20zM76 30L84 16L66 20z', light, edge, 2.200),
    mood === 'roar' ? [egg(103, 82, 8, 9, MAW, edge)] : path('M94 80Q103 90 111 79', 'none', edge, 3)],
  crab: ([skin, edge, light]) => [
    line('M28 84L10 104M36 92L24 112M92 84L110 104M84 92L96 112', edge, 6), path('M30 66L14 52M90 66L106 52', 'none', edge, 8),
    path('M16 56Q-4 40 8 18L16 32L24 14Q38 34 26 52zM104 56Q124 40 112 18L104 32L96 14Q82 34 94 52z', skin, edge), path('M60 44C92 44 104 62 100 80S80 104 60 104S24 98 20 80S28 44 60 44z', skin, edge),
    path('M44 48L50 26L58 46zM62 46L72 20L78 48z', light, edge, 2.200), egg(60, 94, 24, 7, light), eye(44, 68, 9, edge, [2, 1]), eye(76, 68, 9, edge, [-2, 1]), brow(43, 56, 1, edge), brow(77, 56, -1, edge), grin(84, edge, 14)],
  watcher: ([skin, edge, light]) => [
    path('M34 78Q20 92 28 112M48 86Q42 102 50 114M72 86Q78 102 70 114M86 78Q100 92 92 112', 'none', edge, 6), [[22, 22], [46, 8], [74, 8], [98, 22]].map(([x, y]) => [line(`M${x} ${y}L${60 + (x - 60) * 0.6} 40`, edge, 5), ball(x, y, 7, '#fff', edge, 2.400), ball(x, y + 1, 3, INK)]),
    ball(60, 58, 38, skin, edge), path('M30 44Q40 24 58 22', 'none', light, 6), eye(60, 50, 19, edge, [0, 2]), grin(78, edge, 18)],
  worm: ([skin, edge, light]) => [
    egg(60, 106, 46, 8, '#3a1420', edge), path('M30 106Q24 78 34 62Q30 20 60 14Q92 20 88 62Q98 80 90 106z', skin, edge), path('M32 90Q60 102 90 90M30 76Q60 88 92 76', 'none', edge, 3), path('M60 16L50 2L70 2zM36 32L18 24L32 46zM84 32L102 24L88 46z', light, edge, 2.400),
    eye(46, 40, 8, edge, [1, 1]), eye(74, 40, 8, edge, [-1, 1]), brow(45, 29, 1, edge), brow(75, 29, -1, edge), ball(60, 62, mood === 'roar' ? 17 : 13, MAW, edge), teeth(50, 52, 3, 6.800, 7), teeth(50, 73, 3, 6.800, -7)],
  knight: ([skin, edge, light]) => [
    line('M100 20V96', edge, 9), line('M100 22V74', '#d8dfee', 4), path('M88 76H112V83H88z', '#ffd23f', edge, 2), path('M28 74H86L94 108H20z', skin, edge), path('M46 74H70V108H46z', light, edge, 2.200),
    path('M57 20Q52 2 22 6Q34 12 32 24z', '#e8432c', edge), path('M58 14C82 14 92 30 92 50V76Q76 88 58 88T24 76V50C24 30 34 14 58 14z', skin, edge), path('M30 44H86V62H30z', INK), line('M58 18V44M44 70V82M58 70V84M72 70V82', edge, 3),
    mood === 'blink' || mood === 'hurt' ? [shutEye(44, 53, 6, '#ffb02e'), shutEye(72, 53, 6, '#ffb02e')] : [44, 72].map((x) => ball(x, 53, mood === 'roar' || angry ? 7 : 5.500, mood === 'roar' || angry ? RED : '#ffb02e'))],
  mimic: ([skin, edge, light]) => [
    path('M12 62H108V108H12z', skin, edge), path('M12 46Q12 12 34 12H86Q108 12 108 46L104 54H16z', skin, edge), path('M12 76H108V84H12z', edge), [22, 90].map((x) => [path(`M${x} 62H${x + 9}V108H${x}z`, light, edge, 2), path(`M${x} 14H${x + 9}V50H${x}z`, light, edge, 2)]),
    path('M14 50H106V70H14z', MAW, edge), teeth(20, 50, 7, 11, 9), teeth(25, 70, 6, 11, -8), path('M52 64Q60 58 70 64L74 96Q64 106 54 96z', '#f4647d', edge, 2.400), line('M63 68V92', '#b8324f', 2.400),
    eye(46, 32, 10, edge, [2, 2]), eye(76, 32, 10, edge, [-2, 2]), brow(45, 20, 1, edge), brow(77, 20, -1, edge)],
});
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
  slime: ['#6fd06a', '#1f6a34', '#c8f5b4'], shroom: ['#e8604f', '#6b1f2a', '#fff0d8'], bat: ['#9a7be0', '#3a2470', '#d8c4ff'], ghost: ['#a9e6f7', '#2b6f93', '#f2fdff'],
  bones: ['#f3ead6', '#5d4c3a', '#d8c8a8'], imp: ['#f0583c', '#7a1a14', '#ffc08a'], drake: ['#c43a5e', '#4a0f2a', '#ff9a6b'], golem: ['#8d8a9c', '#3b374e', '#bdbaca'],
  spider: ['#8a78b8', '#46347a', '#e8604f'], snail: ['#a9d67a', '#3c5a24', '#ffe0a0'], crab: ['#5cc4e0', '#1c4f78', '#d9a8ff'], watcher: ['#b98be8', '#43246e', '#e8d0ff'],
  worm: ['#e8743c', '#6a1c14', '#ffd27a'], knight: ['#6c7390', '#232840', '#a8b2d0'], mimic: ['#b8692e', '#3f1d10', '#ffd23f'],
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

/** Hình nhỏ của một con quái, để đặt vào hang của TOEIC Dungeon. Là một canvas, lần đầu cần vài mili giây mới có hình. */
export const bossSprite = (id) => pixelated(`small-${id}`, drawBoss(id, ''), { width: 32 });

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
/** Quái trong TOEIC Dungeon: tên và đòn đánh trả. Loài nào ở tầng nào thì xem DUNGEON trong js/config.js. */
export const CAVE_FOES = {
  slime: { name: 'Nhớt Xanh', strike: { kind: 'rings', title: 'Phun nhớt' } }, shroom: { name: 'Nấm Độc', strike: { kind: 'rings', title: 'Bào tử mê' } }, bat: { name: 'Dơi Hang', strike: { kind: 'claws', title: 'Vuốt dơi' } },
  ghost: { name: 'Ma Pha Lê', strike: { kind: 'beam', title: 'Tia lạnh' } }, bones: { name: 'Xương Khô', strike: { kind: 'bite', title: 'Cú đớp' } },
  imp: { name: 'Quỷ Lửa', strike: { kind: 'fire', title: 'Cầu lửa' } }, drake: { name: 'Rồng Canh Rương', strike: { kind: 'fire', title: 'Hơi thở rồng' } }, golem: { name: 'Đá Tảng', strike: { kind: 'rings', title: 'Dậm đất' } },
  spider: { name: 'Nhện Bóng Tối', strike: { kind: 'claws', title: 'Tơ độc' } }, snail: { name: 'Ốc Gai', strike: { kind: 'rings', title: 'Lăn vỏ' } }, crab: { name: 'Cua Pha Lê', strike: { kind: 'claws', title: 'Càng kẹp' } }, watcher: { name: 'Mắt Lơ Lửng', strike: { kind: 'beam', title: 'Tia nhìn' } },
  worm: { name: 'Sâu Lửa', strike: { kind: 'fire', title: 'Phun nham thạch' } }, knight: { name: 'Giáp Rỗng', strike: { kind: 'claws', title: 'Nhát chém' } }, mimic: { name: 'Rương Giả', strike: { kind: 'bite', title: 'Cú đớp' } },
};

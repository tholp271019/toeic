// Hình của bảy bộ phong cách: kiểu tóc, màu nhuộm, nét mặt, thú cưng và khung ảnh. js/avatar-draw.js ghép vào các bảng của nó. Tường và sàn ở js/town-room-draw.js, bong bóng lời thoại ở css/style.css.

/** `cap`, `sides`: mái ngắn và hai lọn bên má, xem js/avatar-draw.js. Tóc: `back` vẽ trước thân, `front` sau mặt, `top` bỏ đi khi đội mũ, `nape` chỉ vẽ khi nhìn từ sau lưng. */
export function styleArt({ box, disc, rim, cap, sides, INK, GOLD, WHITE }) {
  const shine = 'rgba(255,255,255,.25)';
  const dim = 'rgba(0,0,0,.18)';
  const both = (R, x, y, w, h, c) => { box(R, x, y, w, h, c); box(R, 32 - x - w, y, w, h, c); };
  const twin = (R, x, y, w, h, c) => { R(x, y, w, h, c); R(32 - x - w, y, w, h, c); };
  /** Mái không che trán: chân tóc cao, thêm tóc mai. */
  const brow = (R, c, low = 0) => { box(R, 6, 6, 20, 6 + low, c); R(6, 10, 1, 6, INK); R(25, 10, 1, 6, INK); twin(R, 7, 11, 1, 4, c); R(9, 8, 6, 1, shine); };
  /** Màu theo hàng: `stops` là [[từ y, màu], ...], từ trên xuống. */
  const rows = (stops) => (x, y) => stops.findLast(([from]) => y >= from)?.[1] ?? stops[0][1];

  return {
    hairs: {
      'hair-ponytail': { back: (R, c) => { box(R, 22, 5, 8, 7, c); box(R, 24, 9, 7, 18, c); R(25, 11, 2, 12, shine); R(26, 26, 3, 2, c); box(R, 22, 8, 5, 5, '#d1453b'); }, front: cap,
        nape: (R, c) => { box(R, 12, 11, 8, 20, c); R(14, 14, 2, 13, shine); box(R, 12, 10, 8, 4, '#d1453b'); } },
      'hair-pigtails': { back: (R, c) => { both(R, -1, 10, 8, 16, c); twin(R, 1, 25, 4, 2, c); twin(R, 1, 13, 1, 9, shine); }, front: (R, c) => { cap(R, c); both(R, 3, 10, 4, 5, '#4aa8ea'); },
        nape: (R) => R(16, 8, 1, 12, dim) },
      'hair-crew': { front: (R, c) => { brow(R, c); R(8, 11, 16, 1, dim); twin(R, 7, 12, 1, 4, dim); for (let x = 8; x < 24; x += 3) R(x, 7, 1, 2, dim); } },
      'hair-part': { front: (R, c) => { box(R, 6, 5, 20, 7, c); for (let i = 0; i < 8; i++) { R(24 - i * 2, 11, 1 + i * 2, 1, c); } for (const [x, y, w] of [[7, 12, 11], [7, 13, 8], [7, 14, 5], [7, 15, 3]]) R(x, y, w, 1, c); R(18, 12, 6, 1, INK); R(6, 11, 1, 6, INK); R(25, 11, 1, 5, INK); R(24, 12, 1, 3, c); R(19, 5, 1, 6, dim); R(9, 7, 7, 1, shine); } },
      'hair-bangs': { back: (R, c) => box(R, 4, 11, 24, 13, c), front: (R, c) => { box(R, 5, 5, 22, 10, c); R(8, 14, 16, 1, c); for (const x of [10, 14, 18, 22]) R(x, 11, 1, 4, dim); R(8, 7, 9, 1, shine); sides(R, c, 13); } },
      'hair-wavy': { back: (R, c) => { for (const [x, y, w] of [[3, 11, 26], [1, 16, 30], [3, 21, 26], [1, 25, 30]]) box(R, x, y, w, 7, c); R(5, 12, 22, 18, c); twin(R, 3, 18, 1, 3, shine); twin(R, 3, 27, 1, 3, shine); }, front: (R, c) => { cap(R, c); sides(R, c, 9); },
        nape: (R) => { for (const y of [22, 26]) for (let x = 5; x < 27; x += 6) R(x, y, 3, 1, dim); } },

      'hair-braid': { front: (R, c) => { cap(R, c); sides(R, c, 8); for (const [x, y] of [[3, 17], [2, 21], [3, 25]]) { box(R, x, y, 7, 5, c); R(x + 2, y + 1, 1, 2, shine); R(x + 4, y + 2, 1, 2, dim); } box(R, 4, 29, 5, 3, '#ff9fc0'); R(5, 32, 3, 3, INK); R(5, 31, 3, 3, c); } },
      'hair-afro': { back: (R, c) => { disc(R, 16, 9, 15, INK); disc(R, 16, 9, 14, c); }, front: (R, c) => { cap(R, c); R(8, 6, 16, 2, c); both(R, 3, 9, 5, 9, c); }, top: (R, c) => { disc(R, 16, 2, 9, c); R(6, 5, 20, 6, c); for (const [x, y] of [[8, -2], [13, -4], [19, -2], [5, 4], [11, 3], [16, 1], [22, 4], [9, 8], [18, 7]]) { R(x, y, 2, 1, shine); R(x + 1, y + 2, 2, 1, dim); } },
        nape: (R, c) => { disc(R, 16, 8, 14, INK); disc(R, 16, 8, 13, c); for (const [x, y] of [[8, 0], [14, -3], [20, 0], [6, 8], [12, 6], [18, 8], [23, 6], [10, 14], [17, 15]]) { R(x, y, 2, 1, shine); R(x + 1, y + 2, 2, 1, dim); } } },
      'hair-mohawk': { front: (R, c) => { R(8, 9, 16, 2, dim); twin(R, 8, 11, 1, 3, dim); box(R, 12, 6, 8, 7, c); }, top: (R, c) => { for (const [x, y] of [[11, -3], [14, -7], [17, -3]]) box(R, x, y, 5, 10, c); box(R, 12, -1, 8, 12, c); R(13, -2, 6, 5, c); R(14, 1, 1, 8, shine); R(17, 2, 1, 7, dim); }, shaved: true,
        nape: (R, c) => { box(R, 12, 3, 8, 18, c); R(14, 5, 1, 13, shine); } },
      'hair-buns': { top: (R, c) => { both(R, 2, 0, 10, 9, c); twin(R, 4, 2, 3, 1, shine); twin(R, 9, 6, 3, 2, '#ffc93c'); }, front: (R, c) => { cap(R, c); both(R, 5, 13, 3, 8, c); } },
      'hair-pompadour': { front: (R, c) => brow(R, c), top: (R, c) => { box(R, 5, 0, 23, 10, c); box(R, 9, -4, 19, 9, c); R(10, 1, 16, 5, c); R(11, -2, 11, 1, shine); R(7, 3, 9, 1, shine); for (const y of [1, 5]) R(14, y, 12, 1, dim); } },

      'hair-ringlets': { back: (R, c) => { box(R, 4, 9, 24, 14, c); for (const [x, y, w] of [[-3, 12, 10], [-3, 16, 10], [-2, 20, 9], [-1, 24, 7], [0, 28, 5]]) { both(R, x, y, w, 5, c); twin(R, x + 2, y + 1, 3, 1, shine); twin(R, x + 2, y + 3, w - 4, 1, dim); } }, front: (R, c) => { cap(R, c); sides(R, c, 7); both(R, 2, 8, 7, 5, '#ff7fae'); twin(R, 5, 10, 1, 1, WHITE); },
        top: (R, c) => { box(R, 8, 3, 16, 6, c); R(9, 6, 14, 3, c); R(11, 5, 5, 1, shine); }, nape: (R) => { box(R, 9, 9, 7, 6, '#ff7fae'); box(R, 16, 9, 7, 6, '#ff7fae'); box(R, 14, 10, 4, 4, '#ffd0e0'); } },
      'hair-hero': { back: (R, c) => { for (const [x, y, w, h] of [[-1, 10, 9, 5], [0, 14, 8, 5]]) both(R, x, y, w, h, c); }, front: (R, c) => { cap(R, c); for (const [x, h] of [[8, 4], [14, 6], [21, 4]]) { R(x, 12, 4, h, INK); R(x + 1, 12, 2, h - 1, c); } R(7, 11, 18, 2, c); },
        top: (R, c) => {
          // Năm chỏm nhọn, giữa cao nhất: vẽ hết viền rồi mới tô.
          const tips = [[1, 0], [31, 0], [8, -6], [24, -6], [16, -10]];
          const spike = ([x, top], more, color) => { for (let y = top; y < 9; y++) { const half = 1 + Math.floor((y - top) / 3) + more; R(x - half, y + (more ? 0 : 2), half * 2, 1, color); } };
          for (const tip of tips) spike(tip, 1, INK);
          for (const tip of tips) spike(tip, 0, c);
          R(6, 7, 20, 5, c); for (const [x, y] of [[8, -1], [15, -4], [24, -1]]) R(x, y, 1, 6, shine);
        },
        nape: (R) => { for (const x of [10, 15, 20]) R(x, 9, 1, 8, dim); } },
      'hair-flow': { back: (R, c) => { box(R, 3, 10, 26, 22, c); both(R, -1, 26, 11, 11, c); R(4, 24, 24, 9, c); for (const [x, y, h] of [[4, 16, 14], [1, 29, 6]]) twin(R, x, y, 1, h, shine); }, front: (R, c) => { cap(R, c); sides(R, c, 14); for (const [x, y, p] of [[4, 8, '#ff9fc0'], [8, 5, WHITE], [21, 5, WHITE], [25, 8, '#ff9fc0']]) { R(x, y + 1, 4, 2, p); R(x + 1, y, 2, 4, p); R(x + 1, y + 1, 2, 2, GOLD); } },
        nape: (R) => { for (const x of [8, 13, 18, 23]) R(x, 22, 1, 11, dim); for (const [x, y] of [[9, 12], [14, 14], [19, 12]]) { R(x, y + 1, 4, 2, '#ff9fc0'); R(x + 1, y, 2, 4, '#ff9fc0'); R(x + 1, y + 1, 2, 2, GOLD); } } },
    },
    // Một màu là một chuỗi, nhiều màu là hàm (x, y) trả về màu của điểm đó.
    dyes: {
      'dye-rose': '#f191b8', 'dye-teal': '#2fa8a0', 'dye-navy': '#3563c4', 'dye-silver': '#dde3ee', 'dye-burgundy': '#8f2340',
      'dye-highlights': (x, y) => ((x * 5 + (y >> 3)) % 7 < 2 ? '#f0c069' : '#7a4a2a'),
      'dye-sunset': rows([[-20, '#e8508c'], [8, '#f2708a'], [12, '#fa9468'], [17, '#ffb950'], [23, '#ffd977']]),
      'dye-split': (x) => (x < 16 ? '#2f3040' : '#f2efe8'),
      'dye-rainbow': (x) => ['#ec5564', '#ff9a3c', '#ffd84d', '#5cc97a', '#4aa8ea', '#8f6be0'][Math.max(0, Math.min(5, Math.floor((x + 1) / 5.7)))],
      'dye-aurora': (x, y) => ((x * 7 + y * 11) % 41 === 0 ? '#ffffff' : ['#2a2466', '#4a35a0', '#3f7fd0', '#3fc4b4', '#8ff0b4'][Math.max(0, Math.min(4, Math.floor((y + Math.round(Math.sin(x / 3) * 2) - 3) / 5)))]),
    },
    // Vẽ ngay sau mắt và miệng, trước tóc và kính. `skin`: màu da, để xóa nét cũ.
    faces: {
      'face-freckles': (R) => { for (const [x, y] of [[9, 18], [11, 19], [10, 20], [21, 18], [22, 20], [20, 19], [15, 18]]) R(x, y, 1, 1, '#a85f3a'); },
      'face-blush': (R) => { for (const x of [8, 20]) { R(x, 18, 4, 3, '#ff8f9c'); R(x + 1, 18, 1, 1, WHITE); } },
      'face-bandage': (R) => { R(18, 19, 6, 3, '#b98a52'); R(18, 19, 6, 2, '#ffe9c2'); R(20, 19, 2, 2, '#e8bd80'); },
      'face-mustache': (R) => { R(11, 19, 10, 1, '#4a2f22'); R(10, 18, 2, 1, '#4a2f22'); R(20, 18, 2, 1, '#4a2f22'); R(12, 20, 3, 1, '#4a2f22'); R(17, 20, 3, 1, '#4a2f22'); },
      'face-beard': (R) => { R(8, 19, 3, 3, '#5a3a22'); R(21, 19, 3, 3, '#5a3a22'); R(9, 21, 14, 3, '#5a3a22'); R(11, 24, 10, 2, '#5a3a22'); R(12, 18, 8, 1, '#5a3a22'); R(11, 19, 2, 2, '#5a3a22'); R(19, 19, 2, 2, '#5a3a22'); R(14, 23, 1, 2, '#7a5434'); R(18, 22, 1, 2, '#7a5434'); },
      'face-whiskers': (R) => { for (const y of [18, 20]) { R(7, y, 4, 1, INK); R(21, y, 4, 1, INK); } R(15, 18, 2, 1, '#e8506a'); R(14, 20, 1, 1, INK); R(17, 20, 1, 1, INK); },
      'face-dazzle': (R, skin) => { R(11, 14, 4, 5, skin); R(17, 14, 4, 5, skin); for (const x of [11, 17]) { R(x, 15, 4, 4, INK); R(x + 1, 14, 2, 1, INK); R(x + 1, 15, 2, 3, '#5a4fd0'); R(x + 1, 15, 1, 1, WHITE); R(x + 2, 17, 1, 1, '#9fe8ff'); R(x + 3, 15, 1, 1, GOLD); } },
      'face-tiger': (R) => { R(8, 18, 4, 4, '#ff9a3c'); R(20, 18, 4, 4, '#ff9a3c'); R(13, 19, 6, 3, WHITE); R(15, 18, 2, 1, '#e8506a'); R(15, 20, 2, 1, INK); for (const [x, w] of [[7, 3], [22, 3]]) { R(x, 18, w, 1, INK); R(x, 20, w, 1, INK); } R(15, 14, 2, 2, INK); R(13, 13, 1, 2, INK); R(18, 13, 1, 2, INK); },
    },
    frames: {
      'edge-checkered': (R, w, h) => { for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) R(x, y, 6, 6, (x + y) / 6 % 2 ? '#ffe3ea' : '#f6a9bd'); rim(R, w, h, '#c4527a', '#ffc4d6'); },
      'edge-hills': (R, w, h) => { R(0, 0, w, h, '#ffd9a0'); disc(R, w - 12, 12, 6, '#ff9a5c'); for (let x = 0; x < w; x++) { const a = Math.round(h - 15 + Math.sin(x / 6) * 3); R(x, a, 1, h - a, '#8fb7a0'); const b = Math.round(h - 9 + Math.sin(x / 5 + 2) * 2); R(x, b, 1, h - b, '#4f8f74'); } rim(R, w, h, '#a8643a', '#e8a86a'); },
      'edge-neon': (R, w, h) => { R(0, 0, w, h, '#1b1838'); for (let y = 6; y < h; y += 6) R(0, y, w, 1, '#262250'); rim(R, w, h, '#120f28', '#2b2658'); for (const [i, c] of [[3, '#ff5fa2'], [5, '#27d3e8']]) { R(i, i, w - i * 2, 1, c); R(i, h - i - 1, w - i * 2, 1, c); R(i, i, 1, h - i * 2, c); R(w - i - 1, i, 1, h - i * 2, c); } },
      'edge-film': (R, w, h) => { R(0, 0, w, h, '#e9e2cf'); for (let i = 0; i < 24; i++) R((i * 31) % w, (i * 17) % h, 1, 1, '#cfc5a8'); for (const x of [0, w - 7]) { R(x, 0, 7, h, '#23263a'); for (let y = 2; y < h; y += 6) R(x + 2, y, 3, 3, WHITE); } R(0, 0, w, 2, '#23263a'); R(0, h - 2, w, 2, '#23263a'); },
    },
    mates: {
      'pet-hamster': { half: '......../......../..kk..../.kfik.../.kfikkkk/..kfoooo/.kfffoow/.kffkffw/.kffkffw/.kfiwwwi/.kfwwwwk/..kfwwww/..kffwww/.kffiwww/.kkfwwww/..kkkkkk' },
      'pet-duckling': { half: '.....kkk/....kyyy/...kyyyy/..kyyyyy/..kyykyy/..kyykyy/..kyivvv/..kyyvvv/...kyyvv/..kkyyyy/.kykyyyy/kyykyyll/kyykylll/.kkkylll/...kkyyy/...kvvkk' },
      'pet-frog': { half: '......../..kkk.../.keeek../.kwwekkk/.kwkeeee/.kkeeeee/.keeeeee/keieeeee/keekeeee/.keekkkk/..keeeee/..kellll/.kkellll/kEekllll/kEEkelll/kkkkkkkk' },
      'pet-piglet': { half: '......../.kk...../.kIkkkkk/.kIiiiii/..kiiiii/.kiiiiii/.kikwiii/.kikkiii/.kiiiIII/.kriiIkI/.kiiiIII/..kiiiii/..kkkkkk/.kikiiii/.kkkiiii/...kkkkk' },
      'pet-panda': { half: '......../.kkk..../.kkkkkkk/.kkwwwww/..kwwwww/.kwwwwww/.kwkkkww/.kwkwkww/.kwkkkwk/.kwwwwwk/..kwwwww/..kkkkkk/.kkkkwww/.kkkwwww/.kkkwwww/..kkkkkk' },
      'pet-fox': { half: '.k....../kvk...../kvvk..../kvwvkkkk/kvwvvvvv/kvvvvvvv/kvvvvvvv/kvvkwvvv/kwvkkvvv/.kwwwvvv/.kwwwwwk/..kwwwww/...kkkkk/..kvkvww/..kvkvww/..kkkkkk', over: (R) => { R(13, 11, 3, 3, INK); R(13, 11, 2, 2, '#ff7a1f'); R(14, 10, 2, 2, WHITE); } },
      'pet-koala': { half: '......../.kkk..../kssskkkk/ksiissss/ksiissss/ksssssss/.kssssss/..ksksdd/..ksksdd/..kissdd/..ksssss/...kkkkk/..kssggg/.kskgggg/.kskgggg/..kkkkkk', over: (R) => { R(11, 12, 3, 1, '#3f9150'); R(12, 11, 1, 3, '#7ccb6b'); } },
      'pet-hedgehog': { half: '......../...k..k./..kNkkNk/.kNNNNNN/kNNnNNnN/.kNNNNNN/kNNfffNN/kNffffff/.kfkwfff/kNfkkfff/kNfifffk/.kNfffff/kNNkwwww/.kNkwwww/..kkwwww/...kkkkk', over: (R) => { R(9, 1, 3, 3, '#d1453b'); R(10, 0, 1, 1, '#3f9150'); } },
      'pet-raccoon': { half: '......../.kk...../.kSk..../.kgSkkkk/.kSsssss/.ksssssS/.kwwwwsS/.kddddws/.kdwkdws/.kkdddww/..kwwwwk/...kwwww/..kkkkkk/.ksksggg/.ksksggg/..kkkkkk', over: (R) => { R(13, 9, 3, 6, INK); R(13, 10, 2, 1, '#aeb9cc'); R(13, 12, 2, 1, '#aeb9cc'); } },
      'pet-unicorn': { half: '.......y/.......y/..k...ky/.kwkkkpp/.kwikppp/..kwwppb/..kwwwpb/.kwwwwwp/.kwwkwww/.kwwkkww/.kiwwwww/..kwiiii/..kwiiki/...kkkkk/..kwkwww/..kkkkkk', over: (R) => { R(8, 0, 1, 3, '#d9951c'); for (const [y, c] of [[4, '#ff9fc0'], [6, '#c7adf5'], [8, '#8fe0f7'], [10, '#fff07a']]) { R(13, y, 3, 2, INK); R(13, y, 2, 2, c); } R(11, 4, 2, 2, '#ff9fc0'); } },
      'pet-axolotl': { half: '......../......../m..kkkkk/.mkiiiii/m.kiiiii/.mkiiiii/mmkikwii/..kikkii/..kIiiii/..kiiikk/...kiiii/...kkkkk/..kikiii/..kikiww/...kkiww/....kkkk', over: (R) => { for (const y of [2, 4]) { R(0, y, 1, 1, '#ff5f7e'); R(15, y, 1, 1, '#ff5f7e'); } R(5, 3, 2, 1, '#ffe0e8'); R(4, 0, 2, 1, '#8fe0f7'); R(12, 0, 1, 1, '#8fe0f7'); } },
      'pet-dino': { half: '.......k/......kv/...kkkkv/..keeeee/.keeeeee/.keeeeee/.keekwee/.keekkee/.keieeee/.keeeEee/..keewkk/...kkkkk/..kekell/.keekell/.kkekell/..kkkkkk', over: (R) => { R(13, 12, 3, 3, INK); R(13, 13, 2, 1, '#7ccb6b'); } },
    },
  };
}

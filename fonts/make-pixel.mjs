// Vẽ phông chữ điểm ảnh "Toeic Pixel" cho phần trò chơi, rồi ghi ra toeic-pixel.ttf. Chạy: node fonts/make-pixel.mjs
// Phông chỉ có chữ tiếng Anh, số và dấu câu. Chữ tiếng Việt trong trò chơi dùng phông của máy.
// Mỗi chữ là các hàng nối bằng dấu /. Hàng thứ 7 nằm trên dòng kẻ, hai hàng sau đó là phần thòng xuống.
import { writeFileSync } from 'node:fs';

const G = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#', B: '####./#...#/#...#/####./#...#/#...#/####.', C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.', E: '#####/#..../#..../####./#..../#..../#####', F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.', H: '#...#/#...#/#...#/#####/#...#/#...#/#...#', I: '###/.#./.#./.#./.#./.#./###',
  J: '..###/...#./...#./...#./...#./#..#./.##..', K: '#...#/#..#./#.#../##.../#.#../#..#./#...#', L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#...#/##..#/##..#/#.#.#/#..##/#..##/#...#', O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....', Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.', T: '#####/..#../..#../..#../..#../..#../..#..', U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..', W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '#####/....#/...#./..#../.#.../#..../#####',
  a: '//.###./....#/.####/#...#/.####', b: '#..../#..../####./#...#/#...#/#...#/####.', c: '//.###/#.../#.../#.../.###', d: '....#/....#/.####/#...#/#...#/#...#/.####',
  e: '//.###./#...#/#####/#..../.###.', f: '..##/.#../####/.#../.#../.#../.#..', g: '//.####/#...#/#...#/#...#/.####/....#/.###.', h: '#..../#..../####./#...#/#...#/#...#/#...#',
  i: '#//#/#/#/#/#', j: '..#//..#/..#/..#/..#/..#/..#/##.', k: '#.../#.../#..#/#.#./##../#.#./#..#', l: '#./#./#./#./#./#./.#', m: '//####./#.#.#/#.#.#/#.#.#/#.#.#',
  n: '//####./#...#/#...#/#...#/#...#', o: '//.###./#...#/#...#/#...#/.###.', p: '//####./#...#/#...#/#...#/####./#..../#....', q: '//.####/#...#/#...#/#...#/.####/....#/....#',
  r: '//#.##/##../#.../#.../#...', s: '//.####/#..../.###./....#/####.', t: '.#../.#../####/.#../.#../.#../..##', u: '//#...#/#...#/#...#/#...#/.####',
  v: '//#...#/#...#/#...#/.#.#./..#..', w: '//#...#/#.#.#/#.#.#/#.#.#/.#.#.', x: '//#...#/.#.#./..#../.#.#./#...#', y: '//#...#/#...#/#...#/#...#/.####/....#/.###.', z: '//#####/...#./..#../.#.../#####',
  0: '.###./#...#/#...#/#...#/#...#/#...#/.###.', 1: '..#../.##../..#../..#../..#../..#../.###.', 2: '.###./#...#/....#/...#./..#../.#.../#####', 3: '.###./#...#/....#/..##./....#/#...#/.###.',
  4: '...#./..##./.#.#./#..#./#####/...#./...#.', 5: '#####/#..../####./....#/....#/#...#/.###.', 6: '.###./#..../#..../####./#...#/#...#/.###.', 7: '#####/....#/...#./..#../..#../..#../..#..',
  8: '.###./#...#/#...#/.###./#...#/#...#/.###.', 9: '.###./#...#/#...#/.####/....#/....#/.###.',
  ' ': '...', '!': '#/#/#/#/#//#', '"': '#.#/#.#/#.#', '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.', $: '..#../.####/#.#../.###./..#.#/####./..#..', '%': '##..#/##.#./...#./..#../.#.../.#.##/#..##',
  '&': '.##../#..#./#.#../.#.../#.#.#/#..#./.##.#', "'": '#/#/#', '(': '.#/#./#./#./#./#./.#', ')': '#./.#/.#/.#/.#/.#/#.', '*': '/#.#/.#./#.#', '+': '//..#../..#../#####/..#../..#..',
  ',': '/////.#/.#/#.', '-': '////###', '.': '//////#', '/': '....#/....#/...#./..#../.#.../#..../#....', ':': '//#////#', ';': '//.#///.#/.#/#.', '<': '...#/..#./.#../#.../.#../..#./...#',
  '=': '///####//####', '>': '#.../.#../..#./...#/..#./.#../#...', '?': '.###./#...#/....#/...#./..#..//..#..', '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.', '[': '##/#./#./#./#./#./##',
  '\\': '#..../#..../.#.../..#../...#./....#/....#', ']': '##/.#/.#/.#/.#/.#/##', '^': '..#../.#.#./#...#', _: '///////#####', '`': '#./.#', '{': '..#/.#./.#./#../.#./.#./..#', '|': '#/#/#/#/#/#/#/#',
  '}': '#../.#./.#./..#/.#./.#./#..', '~': '///.#..#/#.##.', '×': '//#...#/.#.#./..#../.#.#./#...#', '–': '////####', '—': '////######', '·': '///#', '…': '//////#.#.#', '‘': '#/#/#', '’': '#/#/#', '“': '#.#/#.#/#.#', '”': '#.#/#.#/#.#', '−': '////#####',
};

const PX = 100; // một điểm ảnh
const EM = 900; // chín điểm ảnh, nên chữ hoa cao gần bằng phông thường
const [UP, DOWN, SIDE] = [800, 200, 50];

/** Các đường bao quanh những ô được tô: cạnh chung của hai ô kề nhau thì bỏ. */
function outline(rows) {
  const on = (x, y) => rows[y]?.[x] === '#';
  const from = new Map();
  const edge = (a, b) => { const key = a.join(); from.set(key, [...(from.get(key) ?? []), b]); };
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    if (!on(x, y - 1)) edge([x, y], [x + 1, y]);
    if (!on(x + 1, y)) edge([x + 1, y], [x + 1, y + 1]);
    if (!on(x, y + 1)) edge([x + 1, y + 1], [x, y + 1]);
    if (!on(x - 1, y)) edge([x, y + 1], [x, y]);
  }));
  const loops = [];
  while (from.size) {
    const start = from.keys().next().value.split(',').map(Number);
    const points = [];
    let [at, turn] = [start, [1, 0]];
    do {
      const key = at.join();
      const ways = from.get(key);
      // Hai ô chỉ chạm nhau ở góc: rẽ phải để mỗi ô giữ đường bao riêng.
      const best = ways.findIndex(([x, y]) => x - at[0] === -turn[1] && y - at[1] === turn[0]);
      const [next] = ways.splice(Math.max(0, best), 1);
      if (!ways.length) from.delete(key);
      const step = [next[0] - at[0], next[1] - at[1]];
      if (!points.length || step[0] !== turn[0] || step[1] !== turn[1]) points.push(at);
      [at, turn] = [next, step];
    } while (at.join() !== start.join());
    loops.push(points.map(([x, y]) => [SIDE + x * PX, (7 - y) * PX]));
  }
  return loops;
}

const u16 = (...list) => { const b = Buffer.alloc(list.length * 2); list.forEach((n, i) => b.writeUInt16BE(n & 0xffff, i * 2)); return b; };
const u32 = (...list) => { const b = Buffer.alloc(list.length * 4); list.forEach((n, i) => b.writeUInt32BE(n >>> 0, i * 4)); return b; };
const join = (...parts) => Buffer.concat(parts);
const pad = (b) => join(b, Buffer.alloc((4 - (b.length % 4)) % 4));

const BOX = '#####/#...#/#...#/#...#/#...#/#...#/#####';
const chars = Object.keys(G).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
const glyphs = [BOX, ...chars.map((c) => G[c])].map((text) => {
  const rows = text.split('/');
  const wide = Math.max(...rows.map((row) => row.length));
  const loops = outline(rows);
  const points = loops.flat();
  const advance = wide * PX + SIDE * 2;
  if (!points.length) return { data: Buffer.alloc(0), advance, left: 0, points: 0, loops: 0, box: [0, 0, 0, 0] };
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let end = -1;
  const ends = loops.map((loop) => (end += loop.length));
  const deltas = (list) => u16(...list.map((n, i) => n - (i ? list[i - 1] : 0)));
  const data = pad(join(u16(loops.length, ...box), u16(...ends), u16(0), Buffer.alloc(points.length, 1), deltas(xs), deltas(ys)));
  return { data, advance, left: box[0], points: points.length, loops: loops.length, box };
});

// Bảng tra: mỗi chữ một đoạn, vì phông rất nhỏ.
const codes = chars.map((c) => c.codePointAt(0));
const count = codes.length + 1;
const power = 2 ** Math.floor(Math.log2(count));
const cmapBody = join(u16(count * 2, power * 2, Math.log2(power), (count - power) * 2), u16(...codes, 0xffff), u16(0), u16(...codes, 0xffff),
  u16(...codes.map((code, i) => i + 1 - code), 1), u16(...Array(count).fill(0)));
const cmap = join(u16(0, 1, 3, 1), u32(12), u16(4, cmapBody.length + 6, 0), cmapBody);

const text = (s) => Buffer.from(s, 'utf16le').swap16();
const names = [[1, 'Toeic Pixel'], [2, 'Regular'], [3, 'Toeic Pixel 1.0'], [4, 'Toeic Pixel'], [5, 'Version 1.0'], [6, 'ToeicPixel']].map(([id, s]) => [id, text(s)]);
let at = 0;
const name = join(u16(0, names.length, 6 + names.length * 12), ...names.map(([id, s]) => { const row = u16(3, 1, 0x409, id, s.length, at); at += s.length; return row; }), ...names.map(([, s]) => s));

let offset = 0;
const loca = u32(...glyphs.map((g) => { const start = offset; offset += g.data.length; return start; }), offset);
const all = (i, pick) => pick(...glyphs.filter((g) => g.points).map((g) => g.box[i]));
const box = [all(0, Math.min), all(1, Math.min), all(2, Math.max), all(3, Math.max)];
const widest = Math.max(...glyphs.map((g) => g.advance));
const head = join(u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(3, EM), u32(0, 0, 0, 0), u16(...box, 0, 8, 2, 1, 0));
const tables = {
  'OS/2': join(u16(4, 500, 700, 5, 0, 600, 600, 0, 100, 600, 600, 0, 300, 50, 300, 0), Buffer.alloc(10), u32(1, 0, 0, 0), Buffer.from('NONE'),
    u16(0x40, codes[0], codes.at(-1), UP, -DOWN, 0, UP, DOWN), u32(1, 0), u16(500, 700, 0, 32, 1)),
  cmap,
  glyf: join(...glyphs.map((g) => g.data)),
  head,
  hhea: join(u32(0x10000), u16(UP, -DOWN, 0, widest, 0, 0, widest, 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length)),
  hmtx: u16(...glyphs.flatMap((g) => [g.advance, g.left])),
  loca,
  maxp: join(u32(0x10000), u16(glyphs.length, Math.max(...glyphs.map((g) => g.points)), Math.max(...glyphs.map((g) => g.loops)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)),
  name,
  post: join(u32(0x30000, 0), u16(-100, 100), u32(0, 0, 0, 0, 0)),
};

const sum = (b) => { let total = 0; const full = pad(b); for (let i = 0; i < full.length; i += 4) total = (total + full.readUInt32BE(i)) >>> 0; return total; };
const tags = Object.keys(tables).sort();
const top = 2 ** Math.floor(Math.log2(tags.length));
let place = 12 + tags.length * 16;
const rows = tags.map((tag) => { const b = tables[tag]; const row = join(Buffer.from(tag.padEnd(4)), u32(sum(b), place, b.length)); place += pad(b).length; return row; });
const file = join(u32(0x10000), u16(tags.length, top * 16, Math.log2(top), (tags.length - top) * 16), ...rows, ...tags.map((tag) => pad(tables[tag])));
const headAt = tags.slice(0, tags.indexOf('head')).reduce((n, tag) => n + pad(tables[tag]).length, 12 + tags.length * 16);
file.writeUInt32BE((0xb1b0afba - sum(file)) >>> 0, headAt + 8);
writeFileSync(new URL('toeic-pixel.ttf', import.meta.url), file);
console.log(`${glyphs.length} chữ, ${file.length} byte`);

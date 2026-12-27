// Hình dáng đường đi của lộ trình: chỗ đặt từng ô tròn và các chấm nối giữa hai ô. Chỉ tính số, không đụng tới DOM.
// Ngang tính bằng phần trăm bề rộng, dọc tính bằng px, nên máy rộng hay hẹp đều dùng chung một lần tính.

const SNAKE = [24, 40, 62, 76, 60, 38]; // đi lượn, không ô nào đứng giữa để bên cạnh luôn đủ chỗ cho chữ
const STEP = 116; // từ tâm ô này tới tâm ô kế
export const RADIUS = 34;
const TOP = 50; // từ mép trên tới tâm ô đầu
const HERO = 62; // chỗ cho nhân vật đứng trên ô đang học
const GAP = 17; // khoảng cách giữa hai chấm
const WIDE = 335; // bề rộng dùng để ước độ dài đường nối

const bezier = (a, b, c, d, t) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
/** Các chấm trên đường cong từ ô `a` tới ô `b`, chừa chỗ hai ô và nhân vật. */
function dotsBetween(a, b) {
  const mid = (a.y + b.y) / 2;
  const from = a.y + RADIUS + 10;
  const to = b.y - RADIUS - (b.hero ? HERO : 0) - 6;
  const out = [];
  let last = null;
  for (let i = 0; i <= 200; i++) {
    const p = { x: bezier(a.x, a.x, b.x, b.x, i / 200), y: bezier(a.y, mid, mid, b.y, i / 200) };
    if (p.y < from || p.y > to) continue;
    if (last && Math.hypot(((p.x - last.x) * WIDE) / 100, p.y - last.y) < GAP) continue;
    out.push(last = p);
  }
  return out;
}

/**
 * Đường đi của một chặng: { nodes, height }. `count`: số màn, `hero`: thứ tự ô có nhân vật đứng, -1 là không có, `flip`: lượn ngược lại.
 * Mỗi nút: { x, y, side, dots }. `side`: chữ nằm bên nào của ô, `dots`: các chấm dẫn tới ô kế. Nút cuối là rương, đứng giữa.
 */
export function pathOf(count, hero = -1, flip = false) {
  const nodes = [];
  let y = TOP - STEP;
  for (let i = 0; i <= count; i++) {
    y += STEP + (i === hero ? HERO : 0);
    const x = i === count ? 50 : flip ? 100 - SNAKE[i % SNAKE.length] : SNAKE[i % SNAKE.length];
    nodes.push({ x, y, side: x < 50 ? 'right' : 'left', hero: i === hero });
  }
  return { nodes: nodes.map((node, i) => ({ ...node, dots: nodes[i + 1] ? dotsBetween(node, nodes[i + 1]) : [] })), height: y + 104 };
}

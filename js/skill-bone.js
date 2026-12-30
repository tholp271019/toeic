// Xương sống cho các con vật trong js/skill-legend.js: đường cong trơn và khung của từng đốt.

const smooth = (t) => { const k = t < 0 ? 0 : t > 1 ? 1 : t; return k * k * (3 - 2 * k); };
/** 0 khi v ở `a`, 1 khi v ở `b`, trơn ở hai đầu. */
export const ease = (v, a, b) => smooth((v - a) / (b - a));

/** Đường trơn đi qua `points`, chia đều thành các chấm cách nhau 1 ô: { x, y, n }, n là số chấm. `marks[i]`: điểm thứ i nằm ở chấm nào. */
export function pathOf(points) {
  const [xs, ys, marks] = [[points[0][0]], [points[0][1]], [0]];
  let [lx, ly, rest] = [points[0][0], points[0][1], 0];
  let gone = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((s) => points[Math.min(points.length - 1, Math.max(0, i + s))]);
    for (let s = 1; s <= 60; s++) {
      const t = s / 60;
      const [x, y] = [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
      const far = Math.hypot(x - lx, y - ly);
      let used = 1 - rest;
      while (used <= far) { xs.push(lx + ((x - lx) * used) / far); ys.push(ly + ((y - ly) * used) / far); used += 1; }
      rest = (rest + far) % 1; gone += far; [lx, ly] = [x, y];
    }
    marks.push(Math.round(gone));
  }
  return { x: Float32Array.from(xs), y: Float32Array.from(ys), n: xs.length, marks };
}
/** Điểm cách đầu đường `d` ô; ra ngoài hai đầu thì đi thẳng tiếp. */
export function onPath({ x, y, n }, d) {
  if (d < 0) return [x[0] + (x[0] - x[1]) * -d, y[0] + (y[0] - y[1]) * -d];
  if (d >= n - 1) { const over = d - (n - 1); return [x[n - 1] + (x[n - 1] - x[n - 2]) * over, y[n - 1] + (y[n - 1] - y[n - 2]) * over]; }
  const i = Math.floor(d); const k = d - i;
  return [x[i] + (x[i + 1] - x[i]) * k, y[i] + (y[i + 1] - y[i]) * k];
}
/** Khung của xương sống dài `long` ô: mỗi đốt có vị trí và hướng đi, hướng được làm trơn. `spot(s)`: đốt thứ s đang ở đâu. */
export function bonesOf(long, spot) {
  const n = long + 1;
  const [x, y, tx, ty] = [0, 0, 0, 0].map(() => new Float32Array(n));
  const EDGE = 5;
  const all = Array.from({ length: n + EDGE * 2 }, (_, i) => spot(i - EDGE));
  for (let i = 0; i < n; i++) {
    const [a, b, p] = [all[i], all[i + EDGE * 2], all[i + EDGE]];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    x[i] = p[0]; y[i] = p[1]; tx[i] = (b[0] - a[0]) / far; ty[i] = (b[1] - a[1]) / far;
  }
  return { x, y, tx, ty, n };
}

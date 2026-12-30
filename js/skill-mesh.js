// Uốn hình theo xương: chia tranh thành lưới ô vuông nhỏ, dời các nút lưới, rồi tô lại từng tam giác. Nhờ vậy thân con vật cong, cánh gập mà không hở khe.
// Đơn vị: tranh rộng 160 ô, mỗi ô là TEXEL × TEXEL điểm của tranh. Không đụng tới canvas nào ngoài lúc đọc tranh và lúc đặt kết quả lên, nên test chạy được trong node.
export const TEXEL = 2;
const smooth = (t) => { const k = t < 0 ? 0 : t > 1 ? 1 : t; return k * k * (3 - 2 * k); };
/** 0 khi v ở `a`, 1 khi v ở `b`, trơn ở hai đầu. */
export const ease = (v, a, b) => smooth((v - a) / (b - a));

/** Lưới của một lớp tranh. `tex`: { w, h, px } với px là Uint32Array. Chỉ giữ các ô có điểm vẽ. */
export function meshOf(tex, ox = 0, oy = 0, step = 8) {
  const [cols, rows] = [Math.ceil(tex.w / step), Math.ceil(tex.h / step)];
  const n = (cols + 1) * (rows + 1);
  const mesh = { tex, n, cols, step, u: new Float32Array(n), v: new Float32Array(n), x: new Float32Array(n), y: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), cells: [] };
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const k = j * (cols + 1) + i;
    mesh.u[k] = i * step; mesh.v[k] = j * step;
    mesh.x[k] = (ox + i * step) / TEXEL; mesh.y[k] = (oy + j * step) / TEXEL;
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let full = false;
    for (let y = j * step; y < Math.min(tex.h, (j + 1) * step) && !full; y++) for (let x = i * step; x < Math.min(tex.w, (i + 1) * step); x++) if (tex.px[y * tex.w + x]) { full = true; break; }
    if (full) mesh.cells.push(j * (cols + 1) + i);
  }
  return mesh;
}
/** Bỏ các ô mà `apart(a, b)` nói rằng hai nút không liền nhau trên thân, và xếp thứ tự vẽ theo `rank(nút)`. */
export function trim(mesh, apart, rank) {
  const c = mesh.cols + 1;
  mesh.cells = mesh.cells.filter((k) => !apart(k, k + 1) && !apart(k, k + c) && !apart(k + 1, k + c + 1) && !apart(k + c, k + c + 1));
  if (rank) mesh.cells.sort((a, b) => rank(a) - rank(b));
  return mesh;
}

/** Tô một tam giác của tranh lên `out` (rộng W, cao H điểm). Các đỉnh là nút a, b, c của lưới, chỗ mới ở mesh.px, mesh.py. Cạnh bị kéo dài quá `most` (bình phương) là mảnh rời, bỏ đi, trừ khi cả ba nút thuộc phần thân chắc `firm`. */
function triangle(out, W, H, { tex, u, v, px, py, most = Infinity, firm }, a, b, c) {
  let area = (px[b] - px[a]) * (py[c] - py[a]) - (px[c] - px[a]) * (py[b] - py[a]);
  if (area < 0) { const k = b; b = c; c = k; area = -area; }
  if (!(area > 0.01)) return;
  const [ax, ay, bx, by, cx, cy] = [px[a], py[a], px[b], py[b], px[c], py[c]];
  if (!(firm?.[a] && firm[b] && firm[c]) && Math.max((ax - bx) ** 2 + (ay - by) ** 2, (bx - cx) ** 2 + (by - cy) ** 2, (cx - ax) ** 2 + (cy - ay) ** 2) > most) return;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))); const x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))); const y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
  if (x0 > x1 || y0 > y1) return;
  const near = -0.002 * area; // hai tam giác chung cạnh thì cùng tô cạnh ấy, để không hở
  const [da, db, dc] = [by - cy, cy - ay, ay - by]; // mỗi bước sang phải thì trọng số đổi chừng này
  const [ua, ub, uc, va, vb, vc] = [u[a] / area, u[b] / area, u[c] / area, v[a] / area, v[b] / area, v[c] / area];
  const [tw, th, src] = [tex.w, tex.h, tex.px];
  const [du, dv] = [da * ua + db * ub + dc * uc, da * va + db * vb + dc * vc];
  for (let y = y0; y <= y1; y++) {
    const [qx, qy] = [x0 + 0.5, y + 0.5];
    let wa = (qx - bx) * (by - cy) + (qy - by) * (cx - bx);
    let wb = (qx - cx) * (cy - ay) + (qy - cy) * (ax - cx);
    let wc = (qx - ax) * (ay - by) + (qy - ay) * (bx - ax);
    let s = wa * ua + wb * ub + wc * uc;
    let r = wa * va + wb * vb + wc * vc;
    let at = y * W + x0;
    for (let x = x0; x <= x1; x++, at++, wa += da, wb += db, wc += dc, s += du, r += dv) {
      if (wa < near || wb < near || wc < near) continue;
      const i = s | 0; const j = r | 0;
      if (i < 0 || j < 0 || i >= tw || j >= th) continue;
      const color = src[j * tw + i];
      if (color) out[at] = color;
    }
  }
}
/** Tô cả lưới. */
export function raster(out, W, H, mesh) {
  const c = mesh.cols + 1;
  for (const k of mesh.cells) { triangle(out, W, H, mesh, k, k + 1, k + c); triangle(out, W, H, mesh, k + 1, k + c + 1, k + c); }
}

/* ---------- Đường cong và xương sống ---------- */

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
/** Hai nút kề nhau mà cách quá chừng này đốt là hai khúc thân khác nhau. */
export const SPLIT = 70;
/** Gắn từng nút của lưới vào đốt gần nhất, rồi san đều giữa các nút kề nhau để chỗ thân gập không bị xé: `s` đốt nào, `a` lệch dọc thân, `b` lệch ngang thân (dương là bên phải hướng đi). `weigh(nút, đốt)`: cộng thêm khoảng cách, để ép nút về đúng khúc thân. */
export function bind(mesh, bones, weigh = () => 0, calm = 14) {
  const [s, a, b] = [new Float32Array(mesh.n), new Float32Array(mesh.n), new Float32Array(mesh.n)];
  for (let k = 0; k < mesh.n; k++) {
    let best = Infinity; let at = 0;
    for (let i = 0; i < bones.n; i++) { const d = Math.hypot(mesh.x[k] - bones.x[i], mesh.y[k] - bones.y[i]) + weigh(k, i); if (d < best) { best = d; at = i; } }
    s[k] = at;
  }
  const c = mesh.cols + 1;
  for (let turn = 0; turn < calm; turn++) {
    const [sum, count] = [new Float32Array(mesh.n), new Uint8Array(mesh.n)];
    const link = (p, q) => { if (Math.abs(s[p] - s[q]) > SPLIT) return; sum[p] += s[q]; sum[q] += s[p]; count[p]++; count[q]++; };
    for (const k of mesh.cells) { link(k, k + 1); link(k, k + c); link(k + 1, k + c + 1); link(k + c, k + c + 1); }
    for (let k = 0; k < mesh.n; k++) if (count[k]) s[k] = (s[k] + sum[k] / count[k]) / 2;
  }
  for (let k = 0; k < mesh.n; k++) {
    s[k] = Math.round(s[k]); // rơi đúng vào một đốt thì lúc nghỉ hình y như tranh
    const [dx, dy] = [mesh.x[k] - bones.x[s[k]], mesh.y[k] - bones.y[s[k]]];
    a[k] = dx * bones.tx[s[k]] + dy * bones.ty[s[k]]; b[k] = -dx * bones.ty[s[k]] + dy * bones.tx[s[k]];
  }
  return { s, a, b };
}

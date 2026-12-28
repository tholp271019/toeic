// Dáng của nhân vật theo thời gian: đi, đứng thở, chớp mắt, vẫy tay, nhảy, ngồi. Chỉ là số, không đụng tới DOM; hình vẽ ở js/avatar-draw.js và js/town-draw.js.
const { PI, sin, cos, round, floor, max, abs } = Math;

export const FRAMES = 8; // số khung của một vòng bước, hai bước chân
export const CYCLE = 2.4; // số ô đi được trong một vòng bước
const NONE = [[0, 0], [0, 0]];
/**
 * Đứng yên. Đơn vị là điểm ảnh của khuôn 32 × 38. `legs`, `arms`: [ngang, dọc] của chân và tay bên trái hình rồi bên phải.
 * `bob`: thân và đầu nhích lên (âm) hay xuống, `drag`: đồ mềm bị kéo lại phía sau, `flow`: nhịp bay của đồ mềm từ 0 tới 7, -1 là không bay, `soft`: bay mạnh tới đâu.
 * `glance`: liếc sang trái (-1) hay phải (1), `up`: tay nào đang giơ lên, [trái, phải], số là độ nghiêng. `lift`: cả người rời mặt đất. `key`: tên của khung, trùng tên là trùng hình.
 */
export const STAND = { key: 'stand', legs: NONE, arms: NONE, bob: 0, drag: 0, flow: -1, soft: 0, glance: 0, blink: false, up: [null, null], lift: 0, sit: false };

/** Số nguyên gần nhất, không để ra -0 vì tên khung và phép so sánh sẽ lệch. */
const whole = (n) => round(n) + 0;
/** Khung thứ `n` của vòng bước. Nhìn ngang thì chân sải trước sau, nhìn thẳng thì chân nhấc lên. Tay luôn ngược với chân. */
function stride(n, dir) {
  const a = (n / FRAMES) * 2 * PI;
  const [s, c] = [sin(a), cos(a)];
  const side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const legs = side ? [[whole(c * 4) * side, -whole(max(0, -s) * 3)], [-whole(c * 4) * side, -whole(max(0, s) * 3)]]
    : [[0, -whole(max(0, s) * 4)], [0, -whole(max(0, -s) * 4)]];
  const arms = side ? [[-whole(c * 2) * side, -whole(abs(c))], [whole(c * 2) * side, -whole(abs(c))]]
    : [[0, -whole(max(0, -s) * 3)], [0, -whole(max(0, s) * 3)]];
  return { ...STAND, key: `walk ${dir} ${n}`, legs, arms, bob: -whole((side ? 1 - abs(c) : abs(s)) * 1.4), drag: -side * 2, flow: n, soft: 2 };
}
const strides = new Map();
/** Dáng đi. `far`: quãng đường đã đi, tính theo ô. */
export function walkPose(far, dir) {
  const n = floor((((far / CYCLE) % 1) + 1) % 1 * FRAMES) % FRAMES;
  const key = `${dir}${n}`;
  if (!strides.has(key)) strides.set(key, stride(n, dir));
  return strides.get(key);
}

const at = (time, every, from, long) => { const t = ((time % every) + every) % every; return t >= from && t < from + long; };
/** Đang nhắm mắt không: vài giây một lần, thỉnh thoảng chớp hai cái liền. `seed`: để mọi người không chớp cùng lúc. */
export const isBlink = (time, seed = 0) => at(time + seed * 1.37, 3.8, 0, 0.13) || at(time + seed * 1.37, 7.6, 0.28, 0.12);
/** Nhịp thở: 1 là đang thở ra, người hạ xuống một chút. */
export const breath = (time, seed = 0) => (sin((time + seed * 0.7) * 2.1) > 0.25 ? 1 : 0);
/** Đứng yên: thở, chớp mắt, chốc chốc ngó sang hai bên, đồ mềm đung đưa nhẹ. */
export function idlePose(time, { seed = 0, look = true } = {}) {
  const bob = breath(time, seed);
  const blink = isBlink(time, seed);
  const glance = !look ? 0 : at(time, 11, 6, 1.1) ? -1 : at(time, 11, 7.4, 1.1) ? 1 : 0;
  const flow = floor((((time * 1.6) % FRAMES) + FRAMES) % FRAMES);
  return { ...STAND, key: `idle ${bob}${blink ? 'b' : ''}${glance} ${flow}`, bob, blink, glance, flow, soft: 1 };
}
export const WAVE = 1.3; // giây cho một lần vẫy tay
/** Vẫy tay phải. `t`: số giây từ lúc bắt đầu. */
export function wavePose(t, time) {
  const swing = floor(t * 7) % 2;
  return { ...idlePose(time, { look: false }), key: `wave ${swing} ${breath(time)}`, blink: false, flow: 0, up: [null, swing ? 2 : -1] };
}
export const CHEER = 0.9; // giây cho hai cái nhảy mừng
/** Nhảy mừng hai cái, cái sau thấp hơn. */
export function cheerPose(t) {
  const [hop, high] = t < CHEER / 2 ? [t, 9] : [t - CHEER / 2, 5];
  const lift = max(0, whole(sin((hop / (CHEER / 2)) * PI) * high));
  const air = lift > 1;
  return { ...STAND, key: `cheer ${air ? 1 : 0}`, bob: air ? 0 : 1, lift, up: air ? [1, 1] : [null, null], arms: air ? NONE : [[-1, 0], [1, 0]], legs: air ? [[-1, -1], [1, -1]] : NONE };
}
export const SHAKE = 0.6;
/** Lắc đầu khi chưa đúng: ngó trái, ngó phải. */
export const shakePose = (t) => { const glance = [-1, 1, -1, 1, 0][Math.min(4, floor((t / SHAKE) * 4))]; return { ...STAND, key: `shake ${glance}`, glance, bob: 1 }; };
/** Ngồi, chân đung đưa. */
export function sitPose(time) {
  const idle = idlePose(time);
  const n = floor(time * 2.2) % 4;
  return { ...idle, key: `sit ${n} ${idle.key}`, sit: true, bob: 3 + idle.bob, legs: [[0, [0, -1, 0, 0][n]], [0, [0, 0, 0, -1][n]]] };
}

/** Bạn đồng hành: { hop, squash }, `hop`: nhấc lên mấy điểm ảnh, `squash`: dẹt xuống khi chạm đất. `far`: quãng đường nó đã đi, `moving`: có đang chạy không. */
export function matePose(time, far, moving, lively = false) {
  if (moving) { const s = abs(sin((far / CYCLE) * 2 * PI * 1.5)); return { hop: s * 3, squash: s < 0.25 ? 1 : 0 }; }
  // Đứng chờ thì thở, chốc chốc nhún hai cái cho đỡ chán.
  const play = lively ? at(time, 1.4, 0, 0.7) : at(time, 6.5, 4, 0.8);
  return { hop: play ? abs(sin(time * 8)) * 2.2 : 0, squash: play ? 0 : sin(time * 2.6) > 0.3 ? 1 : 0 };
}

/**
 * Đường của bạn đồng hành: đi đúng vệt người chơi đã qua, chậm hơn `gap` ô, nên khi rẽ thì nó cũng rẽ theo chứ không nhảy sang chỗ khác.
 * `move(x, y)` gọi mỗi khung hình, trả về { x, y, dir, far, moving }.
 */
export function makeTail(gap = 0.9) {
  let trail = [];
  let [far, before, dir] = [0, null, 'right'];
  return {
    reset(x, y, [dx, dy] = [-1, 0]) { trail = [{ x: x + dx * gap, y: y + dy * gap }, { x, y }]; before = null; },
    move(x, y) {
      const last = trail.at(-1);
      if (last && (last.x !== x || last.y !== y)) trail.push({ x, y });
      let left = gap;
      let spot = trail[0] ?? { x, y };
      for (let i = trail.length - 1; i > 0; i--) {
        const [a, b] = [trail[i], trail[i - 1]];
        const long = Math.hypot(a.x - b.x, a.y - b.y);
        if (long >= left) { const k = left / long; spot = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; trail = trail.slice(i - 1); break; }
        left -= long;
      }
      const step = before ? Math.hypot(spot.x - before.x, spot.y - before.y) : 0;
      if (step > 0.001 && abs(spot.x - before.x) > 0.001) dir = spot.x > before.x ? 'right' : 'left';
      far += step;
      before = spot;
      return { ...spot, dir, far, moving: step > 0.001 };
    },
  };
}

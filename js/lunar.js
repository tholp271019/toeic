// Lịch âm Việt Nam (giờ GMT+7), tính ngay trên máy nên không cần mạng. Không đụng tới DOM hay bộ nhớ.
// Tháng âm bắt đầu vào ngày có trăng mới; tháng 11 luôn chứa Đông chí; năm có 13 tháng thì tháng nhuận là tháng đầu tiên không có trung khí.
// Vị trí Mặt Trăng và Mặt Trời theo công thức trong sách của Jean Meeus, đủ chính xác cho nhiều chục năm quanh hiện tại.

const ZONE = 7 / 24;
const sin = (deg) => Math.sin((deg * Math.PI) / 180);
const EPOCH = 2440588; // số ngày Julius của 1/1/1970
const dayNumber = (y, m, d) => Date.UTC(y, m - 1, d) / 86_400_000 + EPOCH;
const pad = (n) => String(n).padStart(2, '0');
function keyOf(number) {
  const d = new Date((number - EPOCH) * 86_400_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

const MONTH = 29.530588853; // số ngày trung bình giữa hai lần trăng mới
const FIRST = 2415021.076998695; // lần trăng mới số 0, đầu năm 1900
/** Ngày có trăng mới lần thứ `k` kể từ đầu năm 1900. */
function newMoon(k) {
  const T = k / 1236.85;
  const sun = 359.2242 + 29.10535608 * k - 0.0000333 * T ** 2 - 0.00000347 * T ** 3;
  const moon = 306.0253 + 385.81691806 * k + 0.0107306 * T ** 2 + 0.00001236 * T ** 3;
  const node = 21.2964 + 390.67050646 * k - 0.0016528 * T ** 2 - 0.00000239 * T ** 3;
  const mean = 2415020.75933 + 29.53058868 * k + 0.0001178 * T ** 2 - 0.000000155 * T ** 3 + 0.00033 * sin(166.56 + 132.87 * T - 0.009173 * T ** 2);
  const shift = (0.1734 - 0.000393 * T) * sin(sun) + 0.0021 * sin(2 * sun) - 0.4068 * sin(moon) + 0.0161 * sin(2 * moon) - 0.0004 * sin(3 * moon)
    + 0.0104 * sin(2 * node) - 0.0051 * sin(sun + moon) - 0.0074 * sin(sun - moon) + 0.0004 * sin(2 * node + sun) - 0.0004 * sin(2 * node - sun)
    - 0.0006 * sin(2 * node + moon) + 0.001 * sin(2 * node - moon) + 0.0005 * sin(2 * moon + sun);
  const clock = -0.000278 + 0.000265 * T + 0.000262 * T ** 2; // Trái Đất quay chậm dần
  return Math.floor(mean + shift - clock + 0.5 + ZONE);
}
/** Mặt Trời đang ở cung nào trong 12 cung lúc bắt đầu một ngày. Cung 9 bắt đầu từ Đông chí. */
function sunSign(number) {
  const T = (number - 2451545.5 - ZONE) / 36525;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T ** 2;
  const L = 280.46645 + 36000.76983 * T + 0.0003032 * T ** 2 + (1.9146 - 0.004817 * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.00029 * sin(3 * M);
  return Math.floor((((L % 360) + 360) % 360) / 30);
}
/** Thứ tự lần trăng mới mở đầu tháng 11 âm của năm `y`. */
function winterMoon(y) {
  const k = Math.floor((dayNumber(y, 12, 31) - 2415021) / MONTH);
  return sunSign(newMoon(k)) >= 9 ? k - 1 : k;
}
/** Tháng nhuận đứng thứ mấy sau tháng 11 bắt đầu ở lần trăng mới `k`. */
function leapAfter(k) {
  let i = 1;
  while (i < 14 && sunSign(newMoon(k + i)) !== sunSign(newMoon(k + i + 1))) i++;
  return i;
}

/** Ngày dương của ngày `day` tháng `month` (không phải tháng nhuận) thuộc năm âm `year`, dạng "2026-02-17". */
export function fromLunar(year, month, day) {
  const from = month < 11 ? year - 1 : year;
  const [k, end] = [winterMoon(from), winterMoon(from + 1)];
  let after = (month + 1) % 12; // tháng 11 là 0, tháng Chạp là 1, tháng Giêng là 2
  if (end - k > 12 && after >= leapAfter(k)) after++;
  return keyOf(newMoon(k + after) + day - 1);
}

/** Ngày âm của một ngày dương "2026-02-17": { year, month, day, leap }. `leap`: tháng nhuận. */
export function toLunar(key) {
  const number = dayNumber(...key.split('-').map(Number));
  let k = Math.floor((number - 2415021) / MONTH) + 1;
  while (newMoon(k) > number) k--;
  let from = Number(key.slice(0, 4));
  if (winterMoon(from) > k) from--;
  const start = winterMoon(from);
  let after = k - start;
  const extra = winterMoon(from + 1) - start > 12 ? leapAfter(start) : Infinity;
  const leap = after === extra;
  if (after >= extra) after--;
  return { year: after < 2 ? from : from + 1, month: ((after + 10) % 12) + 1, day: number - newMoon(k) + 1, leap };
}

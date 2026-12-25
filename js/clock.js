// Đếm thời gian học thật: chỉ tính khi app đang mở và người dùng còn chạm vào màn hình.
import { blockName } from './plan.js';
import { addTime } from './progress.js';
import { toast } from './ui.js';

const IDLE = 180_000;      // không chạm gì lâu hơn mức này thì ngừng tính
const SAVE_EVERY = 5_000;
const LONGEST_TICK = 2_000; // máy vừa ngủ dậy thì không tính cả quãng ngủ

let kind = null;
let pending = 0;
let last = 0;
let touched = 0;

function save() {
  const seconds = Math.round(pending / 1000);
  if (!kind || !seconds) return;
  pending -= seconds * 1000;
  addTime(kind, seconds).then((done) => {
    for (const block of done) toast(`${blockName(block)}: đủ ${block.target} phút hôm nay.`);
  }).catch(() => {}); // lỗi lưu thời gian không được chặn lượt học
}

function tick() {
  const now = Date.now();
  if (kind && !document.hidden && now - touched < IDLE) pending += Math.min(now - last, LONGEST_TICK);
  last = now;
  if (pending >= SAVE_EVERY) save();
}

/** Đang học gì: 'words', một part, hoặc null khi đã dừng. */
export function studying(next) {
  if (next !== kind) {
    tick();
    save();
    kind = next;
    pending = 0;
  }
  touched = last = Date.now();
}

/** Bắt đầu theo dõi, gọi một lần khi mở app. */
export function startClock() {
  for (const name of ['pointerdown', 'keydown', 'scroll']) addEventListener(name, () => { touched = Date.now(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { tick(); save(); } else touched = last = Date.now(); });
  setInterval(tick, 1000);
}

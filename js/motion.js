// Nhịp chung cho mọi hình cử động: mỗi giây chừng tám khung, chỉ vẽ hình đang nằm trong màn hình, và ngừng hẳn khi app chạy ngầm.
import * as store from './store.js';

const EVERY = 120; // mili giây giữa hai khung
const FAST = 32; // cho hình đang đi lại
const WAIT = 4000; // hình tạo ra mà quá lâu không được đặt lên trang thì bỏ
export const STILL = 0.6; // lúc đứng yên thì vẽ khung ở giây này

const jobs = new Map(); // phần tử → { draw, seen, placed, born }
let frame = 0;
let last = 0;
let lastFast = 0;
const eye = globalThis.IntersectionObserver && new IntersectionObserver((list) => {
  for (const { target, isIntersecting } of list) { const job = jobs.get(target); if (job) job.seen = isIntersecting; }
});
function tick(now) {
  frame = jobs.size ? requestAnimationFrame(tick) : 0;
  if (now - lastFast < FAST) return;
  lastFast = now;
  const due = now - last >= EVERY;
  if (due) last = now;
  for (const [el, job] of jobs) {
    if (el.isConnected) {
      job.placed = true;
      if (job.seen && (due || job.fast)) job.draw(now / 1000);
    } else if (job.placed || now - job.born > WAIT) {
      jobs.delete(el);
      eye?.unobserve(el);
    }
  }
}

/** Máy có yêu cầu bớt chuyển động không. */
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Đồ Huyền thoại có được cử động không: tắt được ở trang Trưng bày, và tự tắt khi máy yêu cầu bớt chuyển động. */
export const canMove = () => !isCalm() && store.wallet.fx?.move !== false;
/**
 * Vẽ một lần ngay, rồi vẽ lại đều đặn khi được phép. `draw(giây)`. Gọi lại với cùng một hình thì thay cách vẽ cũ.
 * `always`: không theo công tắc, chỉ theo cài đặt của máy. `on`: false là chỉ vẽ một lần. `fast`: vẽ mỗi giây chừng ba mươi khung, cho hình đang đi lại.
 */
export function animate(el, draw, { always = false, on = true, fast = false } = {}) {
  const old = jobs.get(el);
  draw(STILL);
  if (!on || isCalm() || !(always || canMove())) {
    if (old) { jobs.delete(el); eye?.unobserve(el); }
    return el;
  }
  jobs.set(el, { draw, fast, seen: old?.seen ?? !eye, placed: old?.placed ?? false, born: performance.now() });
  if (!old) eye?.observe(el);
  frame ||= requestAnimationFrame(tick);
  return el;
}

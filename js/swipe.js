// Kéo thẻ sang trái hoặc phải bằng ngón tay hay chuột. Kéo chéo vẫn tính theo chiều ngang, chạm vẫn là chạm.
// Màn hình thẻ phải đứng yên (lớp `still` trong CSS), nếu không trình duyệt sẽ giành cử chỉ để cuộn trang.
const START = 8;         // px: dưới mức này là một lần chạm
const REACH = 84;        // px: kéo quá mức này rồi thả là chọn
const FLICK = 36;        // px: vuốt nhanh thì chỉ cần chừng này
const FLICK_SPEED = 0.25; // px/ms, đo ở đoạn cuối trước khi thả
const FLICK_MS = 100;    // ms: độ dài đoạn cuối đó
const EDGE = 24;         // px: vùng mép màn hình, nơi iPhone hiểu vuốt ngang là quay lại
const LEAVE_MS = 230;

/** `onswipe(1)` khi thả ở bên phải, `onswipe(-1)` khi thả ở bên trái. */
export function swipeable(el, onswipe) {
  let start = null;
  let dragging = false;
  let dx = 0;
  let dy = 0;
  let trail = []; // các vị trí đã qua, để biết lúc thả tay đang vuốt nhanh hay chậm

  // `--pull` chạy từ -1 (trái) đến 1 (phải), CSS dùng nó để hiện dần chữ Quên hoặc Nhớ.
  function paint(x, { y = 0, settle = false } = {}) {
    el.classList.toggle('settling', settle);
    el.style.transform = x || y ? `translate(${x}px, ${y}px) rotate(${Math.max(-16, Math.min(16, x / 24))}deg)` : '';
    el.style.setProperty('--pull', Math.max(-1, Math.min(1, x / REACH)).toFixed(3));
  }

  el.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY };
    dragging = false;
    dx = 0;
    dy = 0;
    trail = [{ x: 0, at: e.timeStamp }];
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== start?.id) return;
    dx = e.clientX - start.x;
    dy = e.clientY - start.y;
    if (!dragging) {
      if (Math.hypot(dx, dy) < START) return;
      dragging = true;
      el.setPointerCapture(e.pointerId);
    }
    trail.push({ x: dx, at: e.timeStamp });
    paint(dx, { y: dy * 0.25 });
  });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== start?.id) return;
    if (dragging) dx = e.clientX - start.x; // vuốt nhanh thì đoạn cuối có thể chưa kịp báo
    const side = Math.sign(dx);
    const far = Math.abs(dx);
    const from = trail.findLast((p) => e.timeStamp - p.at >= FLICK_MS) ?? trail[0];
    const speed = side * (dx - from.x) / Math.max(1, e.timeStamp - from.at);
    if (dragging) setTimeout(() => { dragging = false; }); // sau click do lần thả tay này sinh ra
    const sideways = far > Math.abs(dy) / 2; // kéo gần như thẳng đứng thì không tính
    const chosen = dragging && sideways && (far > REACH || (far > FLICK && speed > FLICK_SPEED));
    start = null;
    if (chosen) onswipe(side);
    else if (dragging) paint(0, { settle: true });
  });
  el.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== start?.id) return;
    start = null;
    if (dragging) paint(0, { settle: true });
    dragging = false;
  });
  // Thả tay sau khi kéo cũng sinh ra một click: bỏ click đó để thẻ không bị lật.
  el.addEventListener('click', (e) => {
    if (dragging) e.stopImmediatePropagation();
  }, true);
  el.addEventListener('touchstart', (e) => {
    if (e.touches[0].clientX < EDGE && e.cancelable) e.preventDefault();
  }, { passive: false });

  return {
    /** Cho thẻ bay ra khỏi màn hình; xong khi đã khuất. */
    leave(side) {
      paint(side * innerWidth * 1.2, { settle: true });
      return new Promise((resolve) => { setTimeout(resolve, LEAVE_MS); });
    },
    reset: () => paint(0, { settle: true }),
  };
}

// Kéo thẻ sang trái hoặc phải bằng ngón tay hay chuột. Kéo dọc vẫn cuộn trang, chạm vẫn là chạm.
const START = 8;         // px: dưới mức này là một lần chạm
const REACH = 96;        // px: kéo quá mức này rồi thả là chọn
const FLICK = 36;        // px: vuốt nhanh thì chỉ cần chừng này
const FLICK_SPEED = 0.5; // px/ms
const EDGE = 24;         // px: vùng mép màn hình, nơi iPhone hiểu vuốt ngang là quay lại
const LEAVE_MS = 230;

/** `onswipe(1)` khi thả ở bên phải, `onswipe(-1)` khi thả ở bên trái. */
export function swipeable(el, onswipe) {
  let start = null;
  let dragging = false;
  let dx = 0;

  // `--pull` chạy từ -1 (trái) đến 1 (phải), CSS dùng nó để hiện dần chữ Quên hoặc Nhớ.
  function paint(x, settle = false) {
    el.classList.toggle('settling', settle);
    el.style.transform = x ? `translateX(${x}px) rotate(${Math.max(-16, Math.min(16, x / 24))}deg)` : '';
    el.style.setProperty('--pull', Math.max(-1, Math.min(1, x / REACH)).toFixed(3));
  }

  el.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
    dragging = false;
    dx = 0;
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== start?.id) return;
    dx = e.clientX - start.x;
    if (!dragging) {
      const dy = Math.abs(e.clientY - start.y);
      if (Math.max(Math.abs(dx), dy) < START) return;
      if (dy > Math.abs(dx)) { start = null; return; }
      dragging = true;
      el.setPointerCapture(e.pointerId);
    }
    paint(dx);
  });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== start?.id) return;
    const far = Math.abs(dx);
    if (dragging) setTimeout(() => { dragging = false; }); // sau click do lần thả tay này sinh ra
    const chosen = dragging && (far > REACH || (far > FLICK && far / (e.timeStamp - start.at) > FLICK_SPEED));
    start = null;
    if (chosen) onswipe(Math.sign(dx));
    else if (dragging) paint(0, true);
  });
  el.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== start?.id) return;
    start = null;
    if (dragging) paint(0, true);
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
      paint(side * innerWidth * 1.2, true);
      return new Promise((resolve) => { setTimeout(resolve, LEAVE_MS); });
    },
    reset: () => paint(0, true),
  };
}

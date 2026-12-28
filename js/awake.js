// Giữ màn hình sáng trong lúc app đang làm việc dài. Máy không hỗ trợ thì bỏ qua.
export async function keepAwake() {
  try {
    return await navigator.wakeLock?.request('screen');
  } catch {
    return null;
  }
}

/** Giữ màn hình sáng tới khi gọi hàm trả về. Máy tự nhả khi app bị ẩn, nên mở lại thì xin lại. */
export function stayAwake() {
  let on = true;
  let lock;
  const hold = async () => {
    if (!on || document.hidden) return;
    const got = await keepAwake();
    if (on) lock = got;
    else got?.release().catch(() => {});
  };
  document.addEventListener('visibilitychange', hold);
  hold();
  return () => {
    on = false;
    document.removeEventListener('visibilitychange', hold);
    lock?.release().catch(() => {});
  };
}

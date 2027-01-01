// Nghe người dùng nói. Ba cách: nhận dạng giọng nói có sẵn của trình duyệt, ghi âm để tự nghe lại, và micro trên bàn phím iPhone.
// Trên iPhone app không ghi âm: mở micro ngay sau khi nhận dạng hỏng từng làm đơ app. Ở đó cách dự phòng là micro của bàn phím.
// App không gửi giọng nói đi đâu. Nhận dạng do Apple, Google hoặc Microsoft làm, tùy trình duyệt; đoạn ghi chỉ nằm trong bộ nhớ tạm.

const KEY_OK = 'toeic.talk.ok';       // máy này đã từng nghe được, nên thôi nhắc xin quyền
const KEY_CARDS = 'toeic.talk.cards'; // nút Nói thử trên thẻ từ
const Engine = () => globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
const START = 15000; // chờ mở micro. Lần đầu máy hỏi xin quyền, người dùng cần thời gian đọc
const LISTEN = 9000; // nghe tối đa
const QUIET = 1300;  // iPhone có khi không báo kết quả cuối, nên im chừng này thì lấy kết quả đang có
const GRACE = 1500;  // đã bảo dừng mà máy không trả lời thì coi như treo

export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const hasJudge = () => Boolean(Engine());
// Nhận dạng hay hỏng ở lần đầu, lúc iPhone còn đang hỏi quyền, rồi lần sau lại chạy. Vì vậy phải hỏng TRIES lần liền mới đổi cách, và mở lại app thì thử lại từ đầu.
const TRIES = 2;
let fails = 0;
export const canJudge = () => hasJudge() && fails < TRIES;
export const judgeFailed = () => { fails += 1; };
export const judgeAgain = () => { fails = 0; };
/** Lần đầu trên iPhone thì cần nhắc chọn Cho phép. */
export const needsHint = () => isIos() && !localStorage.getItem(KEY_OK);
/** Bàn phím iPhone có nút micro riêng, chữ đọc được hiện thẳng vào ô nhập. */
export const canDictate = isIos;
export const canRecord = () => !isIos() && Boolean(globalThis.MediaRecorder && navigator.mediaDevices?.getUserMedia);
/** Máy này có làm được Nói thử không, bằng một trong ba cách. */
export const canTalk = () => canJudge() || canDictate() || canRecord();
export const talkOnCards = () => localStorage.getItem(KEY_CARDS) !== 'off';
export const setTalkOnCards = (on) => localStorage.setItem(KEY_CARDS, on ? 'on' : 'off');

/** Chữ nghe được tới lúc này, chắc nhất đứng đầu. Câu dài có thể tới thành nhiều khúc. */
const textsOf = (results) => {
  const parts = [...results];
  const most = Math.max(0, ...parts.map((part) => part.length));
  return [...new Set(Array.from({ length: most }, (_, k) => parts.map((part) => (part[k] ?? part[0]).transcript).join(' ').trim()))].filter(Boolean);
};

/**
 * Nghe một lần. Phải gọi ngay trong lượt chạm. Trả về { done, stop }: `done` là lời hứa của { texts } hoặc { error },
 * `error`: 'denied' là không cho dùng micro, 'blocked' là nhận dạng hỏng hoặc treo, 'silent' là không nghe thấy gì, 'network', 'stopped'.
 * `onlive`: gọi khi micro đã mở, và mỗi khi có chữ mới.
 */
export function listenOnce({ onlive }) {
  const engine = new (Engine())();
  Object.assign(engine, { lang: 'en-US', maxAlternatives: 5, interimResults: true, continuous: false });
  let texts = [];
  let timer;
  let finish;
  let over = false;
  const done = new Promise((resolve) => { finish = resolve; });
  const end = (result) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    engine.onresult = engine.onerror = engine.onend = engine.onstart = engine.onaudiostart = null;
    try { engine.abort(); } catch { /* đã dừng rồi */ }
    if (result.texts) { fails = 0; localStorage.setItem(KEY_OK, '1'); }
    finish(result);
  };
  const wait = (ms, run) => { clearTimeout(timer); timer = setTimeout(run, ms); };
  // Bảo máy dừng và chờ kết quả cuối. Máy không trả lời gì là bị treo, thường gặp khi mở app từ màn hình chính iPhone.
  const wrap = () => { wait(GRACE, () => end(texts.length ? { texts } : { error: 'blocked' })); try { engine.stop(); } catch { end({ error: 'blocked' }); } };
  const live = () => { onlive(''); wait(LISTEN, wrap); };
  engine.onstart = live;
  engine.onaudiostart = live;
  engine.onresult = ({ results }) => {
    texts = textsOf(results);
    onlive(texts[0] ?? '');
    if (texts.length && results[results.length - 1].isFinal) end({ texts });
    else wait(QUIET, wrap);
  };
  engine.onerror = ({ error }) => {
    if (error === 'no-speech') end({ error: 'silent' });
    else if (error === 'network') end({ error: 'network' });
    else if (error === 'not-allowed' || error === 'audio-capture') end({ error: 'denied' });
    else end({ error: 'blocked' });
  };
  engine.onend = () => end(texts.length ? { texts } : { error: 'silent' });
  try {
    engine.start();
    wait(START, () => end({ error: 'blocked' }));
  } catch { end({ error: 'blocked' }); }
  return { done, stop: () => (texts.length ? wrap() : end({ error: 'stopped' })) };
}

/**
 * Ghi âm một đoạn. Trả về { done, stop }: `done` là lời hứa của { url } hoặc { error }, `url` nhớ thu hồi khi dùng xong.
 * Bước nào máy cũng có thể im lặng mãi, nên bước nào cũng có giờ hẹn, và bấm dừng thì luôn xong ngay.
 */
export function recordOnce({ onlive, most = 6000 }) {
  let recorder;
  let stream;
  let timer;
  let finish;
  let over = false;
  const bits = [];
  const done = new Promise((resolve) => { finish = resolve; });
  const free = () => stream?.getTracks().forEach((track) => track.stop());
  const end = (result) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    free();
    finish(result);
  };
  const wait = (ms, run) => { clearTimeout(timer); timer = setTimeout(run, ms); };
  const made = () => (bits.length ? { url: URL.createObjectURL(new Blob(bits, { type: recorder.mimeType || bits[0].type })) } : { error: 'silent' });
  const stop = () => {
    if (recorder?.state !== 'recording') return end(recorder ? made() : { error: 'stopped' });
    wait(GRACE, () => end(made()));
    try { recorder.stop(); } catch { end(made()); }
    return undefined;
  };
  wait(START, () => end({ error: 'stuck' }));
  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (over) { free(); return; } // máy mở micro quá muộn
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = ({ data }) => { if (data.size) bits.push(data); };
      recorder.onstop = () => end(made());
      recorder.onerror = () => end({ error: 'stuck' });
      recorder.start();
      wait(most, stop);
      onlive('');
    } catch (error) {
      end({ error: ['NotAllowedError', 'SecurityError', 'NotFoundError'].includes(error?.name) ? 'denied' : 'stuck' });
    }
  })();
  return { done, stop };
}

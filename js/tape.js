// Băng nghe của bài thi thật: phát liền một mạch, chừa giờ chọn đáp án, rồi tự sang câu sau. Không đụng tới DOM hay bộ nhớ.
import { TAPE } from './config.js';

const TALKS = ['part3', 'part4'];
export const asksGraphic = (q) => /\blook at the graphic\b/i.test(q.question);
const readingTime = (text) => Math.ceil(text.split(/\s+/).length / TAPE.pace);

/**
 * Các bước của một trang đề: { kind, file | wait | main, id }.
 * `lead`: lời dẫn. `main`: đoạn nghe. `ask`: đọc câu hỏi. `pick`: khoảng lặng để chọn đáp án.
 * `has(file)`: máy có file đó không. `spoken`: đề có số câu đúng như lời dẫn nên được phát lời dẫn. `first`: trang đầu của part.
 */
export function stepsOf(page, { has = () => false, spoken = false, first = false } = {}) {
  const [q] = page;
  const leads = spoken ? (q.lead_audio ?? []).filter(has) : [];
  const ask = (one) => (spoken && has(one.ask_audio) ? { kind: 'ask', id: one.id, file: one.ask_audio } : { kind: 'ask', id: one.id, wait: readingTime(one.question) });
  return [
    ...(leads.length ? leads.map((file) => ({ kind: 'lead', file })) : first ? [{ kind: 'lead', wait: TAPE.start }] : []),
    { kind: 'main', main: q },
    ...(TALKS.includes(q.type) ? page.flatMap((one) => [ask(one), { kind: 'pick', id: one.id, wait: asksGraphic(one) ? TAPE.graphic : TAPE.talk }]) : [{ kind: 'pick', id: q.id, wait: TAPE.short }]),
  ];
}

/**
 * Chạy các bước theo giờ thật: app bị ẩn hay bị đóng thì băng vẫn trôi, mở lại thì vào đúng chỗ băng đang tới.
 * `index`, `at`: bước đang dở và lúc bước đó bắt đầu. `play(step, late, { started, ended, blocked })`: phát tiếng từ giây `late`; `started(length)`: bắt đầu phát file dài `length` giây; `ended(over)`: hết, dư `over` giây.
 * `onstep(step, index, at)`: gọi khi sang bước mới. `ondone(late)`: hết băng từ `late` giây trước. `cut()`: tiếng có đang bị ngắt không. `alive()`: trang còn mở không.
 */
export function runTape(steps, { index = 0, at, play, onstep, ondone, onblock, cut = () => false, alive = () => true, now = Date.now, later = setTimeout, clear = clearTimeout }) {
  let i = index;
  let start = at ?? now();
  let mode = '';   // 'wait', 'load', 'play', 'block', 'over'
  let blockedAt = 0;
  let timer;
  let turn = 0;
  let size = Infinity; // độ dài file đang phát
  const late = () => Math.max(0, (now() - start) / 1000);
  /** App bị treo khi khóa màn hình thì hết file mà mãi sau mới biết: tính cả khoảng đó. Chênh một hai giây là do máy nạp file. */
  const overrun = () => (late() - size > 2 ? late() - size : 0);

  function run(n, behind) {
    clear(timer);
    if (mode === 'over' || !alive()) return;
    const mine = ++turn;
    i = n;
    if (i >= steps.length) { mode = 'over'; ondone(behind); return; }
    const step = steps[i];
    if (step.wait !== undefined && behind >= step.wait) { run(n + 1, behind - step.wait); return; }
    start = now() - behind * 1000;
    onstep(step, i, start);
    if (step.wait !== undefined) {
      mode = 'wait';
      timer = later(check, (step.wait - behind) * 1000);
      return;
    }
    mode = 'load';
    size = Infinity;
    const own = (go) => (...rest) => { if (mine === turn && mode !== 'over') go(...rest); };
    play(step, behind, {
      started: own((length = Infinity) => { mode = 'play'; size = length; start = now() - behind * 1000; onstep(step, i, start); }),
      ended: own((over = overrun()) => run(n + 1, over)),
      blocked: own(() => { mode = 'block'; blockedAt = behind; onblock?.(); }),
    });
  }
  /** Gọi mỗi giây và khi mở lại app. */
  function check() {
    if (!alive()) return;
    if (mode === 'wait') {
      const rest = steps[i].wait - late();
      if (rest <= 0) run(i + 1, Math.max(0, -rest));
      else { clear(timer); timer = later(check, rest * 1000); }
    } else if (mode === 'play' && cut()) run(i, late());
  }

  return {
    /** Bắt đầu. Tách riêng vì băng có thể trôi hết ngay lúc này, khi app bị đóng đã lâu. */
    start: () => run(i, late()),
    check,
    resume: () => { if (mode === 'block') run(i, blockedAt); },
    left: () => (mode === 'wait' ? Math.max(0, Math.ceil(steps[i].wait - late())) : null),
    stop: () => { mode = 'over'; clear(timer); },
  };
}

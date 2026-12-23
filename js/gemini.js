// Gọi Gemini API (Interactions API và Files API) thẳng từ trình duyệt.
// Không gửi header "Api-Revision": máy chủ của Google từ chối header này khi gọi từ trình duyệt (CORS).
import {
  GEMINI_MODELS, GEMINI_THINKING, GEMINI_MAX_OUTPUT_TOKENS, PDF_RESOLUTION,
  RETRY_LIMIT, RETRY_WAITS, RETRY_MAX_WAIT, REQUEST_TIMEOUT_MINUTES, UPLOAD_TIMEOUT_MINUTES,
} from './config.js';

const HOST = 'https://generativelanguage.googleapis.com';
const BLOCKED = ['safety', 'recitation', 'language', 'prohibited_content', 'spii', 'blocklist', 'content_blocked'];

/**
 * scope: 'run'   lỗi chung, phải dừng cả lượt (khóa sai, hết hạn mức ngày...)
 *        'group' chỉ nhóm trang này hỏng, các nhóm khác vẫn làm tiếp được
 *        'split' kết quả quá dài, nên chia nhỏ nhóm trang
 * model: 'busy'  model đang quá tải, nên thử model khác
 *        'spent' model hết hạn mức ngày, không dùng lại trong lượt này
 */
export class GeminiError extends Error {
  constructor(message, { scope = 'run', retry = false, wait = null, model = null } = {}) {
    super(message);
    this.name = 'GeminiError';
    Object.assign(this, { scope, retry, wait, model });
  }
}

const aborted = () => new DOMException('Đã dừng', 'AbortError');

function sleep(seconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(aborted());
    const stop = () => { clearTimeout(timer); reject(aborted()); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(); }, seconds * 1000);
    signal?.addEventListener('abort', stop, { once: true });
  });
}

/** Đổi phản hồi lỗi của Google thành lỗi có hướng xử lý. Hỗ trợ cả hai dạng lỗi mà API đang dùng. */
export function toError(status, text) {
  let error = {};
  try {
    const body = JSON.parse(text);
    error = (Array.isArray(body) ? body[0] : body)?.error ?? {};
  } catch { /* phản hồi không phải JSON */ }
  const code = String(error.code ?? '').toLowerCase();
  const details = Array.isArray(error.details) ? error.details : [];
  const said = error.message ? ` Gemini trả lời: "${String(error.message).slice(0, 300)}"` : '';

  if (status === 429) {
    const quotaIds = details.flatMap((d) => d.violations ?? []).map((v) => String(v.quotaId ?? ''));
    const delay = parseFloat(details.find((d) => d.retryDelay)?.retryDelay);
    const wait = Number.isFinite(delay) ? Math.ceil(delay) : null;
    // Có khi Google chỉ nói hết hạn mức ngày trong câu chữ: "limit: 20 requests per day".
    const daily = code === 'quota_exceeded' || quotaIds.some((id) => /PerDay/i.test(id)) || /\bper day\b/i.test(error.message);
    if (daily || wait > RETRY_MAX_WAIT) {
      return new GeminiError(`Đã hết hạn mức Gemini hôm nay. Hãy làm tiếp vào ngày mai.${said}`, { model: 'spent' });
    }
    return new GeminiError(`Gemini vẫn báo quá giới hạn tốc độ sau ${RETRY_LIMIT} lần thử. Hãy làm tiếp sau.${said}`, { retry: true, wait });
  }
  if (status === 408 || status >= 500) {
    return new GeminiError(`Máy chủ Gemini đang quá tải hoặc lỗi (${status}). Hãy làm tiếp sau ít phút.${said}`, { retry: true, model: 'busy' });
  }
  if (BLOCKED.includes(code)) return blockedError(code);
  if (status === 401 || details.some((d) => d.reason === 'API_KEY_INVALID')) {
    return new GeminiError('Khóa API không đúng. Nếu khóa vừa được tạo, hãy chờ khoảng một phút rồi thử lại.');
  }
  if (status === 403) return new GeminiError(`Khóa API không có quyền dùng Gemini.${said}`);
  if (status === 404) return new GeminiError(`Không tìm thấy model hoặc file trên Gemini. Kiểm tra GEMINI_MODELS trong js/config.js.${said}`);
  return new GeminiError(`Gemini từ chối yêu cầu (${status}).${said}`);
}

const blockedError = (code) => new GeminiError(
  code === 'recitation'
    ? 'Gemini từ chối vì kết quả quá giống tài liệu có bản quyền'
    : `Bộ lọc nội dung của Gemini chặn nhóm trang này (${code})`,
  { scope: 'group' },
);

async function call(url, { signal, minutes = REQUEST_TIMEOUT_MINUTES, ...options }) {
  if (signal?.aborted) throw aborted();
  const control = new AbortController();
  const stop = () => control.abort();
  let late = false;
  signal?.addEventListener('abort', stop);
  const timer = setTimeout(() => { late = true; stop(); }, minutes * 60_000);
  try {
    const res = await fetch(url, { ...options, signal: control.signal });
    const text = await res.text();
    if (!res.ok) throw toError(res.status, text);
    return { headers: res.headers, text };
  } catch (err) {
    if (err instanceof GeminiError) throw err;
    if (signal?.aborted) throw aborted();
    if (late) throw new GeminiError(`Gemini không trả lời sau ${minutes} phút. Hãy làm tiếp sau.`, { retry: true, model: 'busy' });
    throw new GeminiError('Không kết nối được tới Gemini. Kiểm tra mạng rồi làm tiếp.', { retry: true });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/** Chờ rồi thử lại khi gặp lỗi tạm thời (429, 408, 5xx, mất mạng). `onwait(giây)` để báo cho người dùng. */
async function withRetry(work, { signal, onwait }) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (err) {
      if (!err.retry || attempt >= RETRY_LIMIT) throw err;
      const seconds = err.wait ?? RETRY_WAITS[Math.min(attempt, RETRY_WAITS.length) - 1];
      const padded = seconds + Math.random(); // tránh gọi lại đúng ngay ranh giới
      onwait?.(padded);
      await sleep(padded, signal);
    }
  }
}

/** Tải PDF lên một lần; Google tự xóa sau 48 giờ, app xóa sớm hơn bằng removeFile. */
export async function uploadPdf(file, key, options = {}) {
  const { signal } = options;
  let uploaded = await withRetry(async () => {
    const start = await call(`${HOST}/upload/v1beta/files`, {
      method: 'POST', signal,
      headers: {
        'x-goog-api-key': key,
        'content-type': 'application/json',
        'x-goog-upload-protocol': 'resumable',
        'x-goog-upload-command': 'start',
        'x-goog-upload-header-content-length': String(file.size),
        'x-goog-upload-header-content-type': 'application/pdf',
      },
      body: JSON.stringify({ file: { display_name: 'toeic-pdf' } }),
    });
    const target = start.headers.get('x-goog-upload-url');
    if (!target) throw new GeminiError('Gemini không trả về địa chỉ để tải file lên.');
    const done = await call(target, {
      method: 'POST', signal, minutes: UPLOAD_TIMEOUT_MINUTES,
      headers: { 'x-goog-upload-offset': '0', 'x-goog-upload-command': 'upload, finalize' },
      body: file,
    });
    return JSON.parse(done.text).file;
  }, options);

  for (let i = 0; uploaded.state === 'PROCESSING' && i < 60; i++) {
    await sleep(2, signal);
    const res = await withRetry(() => call(`${HOST}/v1beta/${uploaded.name}`, { signal, headers: { 'x-goog-api-key': key } }), options);
    uploaded = JSON.parse(res.text);
  }
  if (uploaded.state && uploaded.state !== 'ACTIVE') throw new GeminiError('Gemini không đọc được file PDF này.');
  return uploaded;
}

export const removeFile = (uploaded, key) =>
  call(`${HOST}/v1beta/${uploaded.name}`, { method: 'DELETE', headers: { 'x-goog-api-key': key } });

/** Lấy JSON từ phản hồi của Interactions API. */
export function readInteraction(text) {
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new GeminiError('Gemini trả về phản hồi không đọc được', { scope: 'group' });
  }
  if (body.status === 'incomplete') throw new GeminiError('Kết quả quá dài nên bị cắt ngang', { scope: 'split' });
  const fault = body.errors?.[0];
  if (fault) {
    const code = String(fault.code ?? '').split('/').pop().toLowerCase();
    if (BLOCKED.includes(code)) throw blockedError(code);
  }
  const output = (body.steps ?? [])
    .filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === 'text')
    .map((c) => c.text)
    .join('');
  try {
    return JSON.parse(output);
  } catch {
    throw new GeminiError(fault?.message ? `Gemini báo lỗi: ${fault.message}` : 'Gemini không trả về JSON hợp lệ', { scope: 'group' });
  }
}

/** Danh sách model cho một lượt. Đứng đầu là model đang dùng được. */
export const modelQueue = () => [...GEMINI_MODELS];

/**
 * Hỏi Gemini về các trang from..to của file đã tải lên. Chỉ các trang này bị tính token.
 * Model quá tải thì chuyển ngay sang model kế tiếp trong `models`; chỉ chờ khi mọi model đều quá tải.
 * `models` được sắp lại tại chỗ, nên nhóm trang sau bắt đầu bằng model vừa chạy được.
 */
export async function askAboutPages({ uploaded, from, to, instructions, prompt, schema, key, models = modelQueue() }, options = {}) {
  const ask = (model) => call(`${HOST}/v1/interactions`, {
    method: 'POST',
    signal: options.signal,
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      store: false,
      system_instruction: instructions,
      input: [
        {
          type: 'document',
          uri: uploaded.uri,
          mime_type: 'application/pdf',
          resolution: PDF_RESOLUTION,
          processing: { type: 'static', page_options: { start_page: from, end_page: to } },
        },
        { type: 'text', text: prompt },
      ],
      response_format: { type: 'text', mime_type: 'application/json', schema },
      generation_config: { thinking_level: GEMINI_THINKING, max_output_tokens: GEMINI_MAX_OUTPUT_TOKENS },
    }),
  });

  return withRetry(async () => {
    for (let busy = 0; ;) {
      const model = models[0];
      options.onmodel?.(model);
      try {
        const res = await ask(model);
        return { model, data: readInteraction(res.text) };
      } catch (err) {
        if (err.model === 'spent' && models.length > 1) {
          models.shift();
        } else if (err.model === 'busy') {
          models.push(models.shift());
          if (++busy >= models.length) throw err;
        } else {
          throw err;
        }
      }
    }
  }, options);
}

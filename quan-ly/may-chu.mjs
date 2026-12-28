// Trang tạo giftcode, chỉ chạy trên máy này. Mở bằng file Tao-giftcode.bat, hoặc: node quan-ly/may-chu.mjs
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanCode, giftError } from '../js/giftcode.js';
import { git, publish, readCodes, siteOf } from './dang.mjs';

const PORT = Number(process.env.GIFT_PORT ?? 5190);
const HOME = `http://127.0.0.1:${PORT}`;
const REPO = process.env.GIFT_REPO ?? fileURLToPath(new URL('../', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const OWN = { '/': 'trang.html', '/trang.js': 'trang.js', '/trang.css': 'trang.css' };
const BODY_MAX = 100_000;

const openBrowser = () => { if (!process.env.GIFT_QUIET) spawn('cmd', ['/c', 'start', '', HOME], { windowsHide: true }).on('error', () => {}); };
const site = process.env.GIFT_SITE ?? await siteOf(REPO);

/** File của app lấy từ bản đang chạy trên GitHub, nên chỉ thấy những món mà mọi máy đã có. */
const appFile = (path) => git(REPO, ['show', `origin/main:${path}`]);

async function readBody(req) {
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > BODY_MAX) throw new Error('Dữ liệu quá lớn');
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

const API = {
  'GET /api/codes': async () => ({ ...(await readCodes(REPO)), site }),
  'POST /api/create': async ({ gift }) => {
    const wrong = giftError(gift);
    if (wrong) throw new Error(wrong);
    return { codes: await publish(REPO, `Giftcode mới: ${gift.code}`, (codes) => {
      if (codes.some(({ code }) => code === gift.code)) throw new Error(`Mã ${gift.code} đã có rồi. Hãy đặt mã khác, hoặc xóa mã cũ trước.`);
      return [...codes, gift];
    }) };
  },
  'POST /api/remove': async ({ code }) => ({ codes: await publish(REPO, `Xóa giftcode: ${cleanCode(code)}`, (codes) => codes.filter((one) => one.code !== code)) }),
  // Trang đang chạy đã có danh sách mới chưa.
  'GET /api/live': async () => {
    const res = await fetch(new URL(`data/giftcodes.json?x=${Date.now()}`, site), { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
    return { codes: res.ok ? (await res.json()).codes.map(({ code }) => code) : [] };
  },
};

/** Trang web khác đang mở trong trình duyệt không được gọi vào đây. */
function allowed(req) {
  if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return false;
  return req.method === 'GET' || (req.headers.origin === `http://${req.headers.host}` && req.headers['content-type'] === 'application/json');
}

const server = createServer(async (req, res) => {
  const send = (status, type, body) => { res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' }); res.end(body); };
  const json = (status, data) => send(status, 'application/json; charset=utf-8', JSON.stringify(data));
  const { pathname } = new URL(req.url, HOME);
  if (!allowed(req)) return json(403, { error: 'Không được phép' });
  const api = API[`${req.method} ${pathname}`];
  if (api) {
    try {
      return json(200, await api(req.method === 'POST' ? await readBody(req) : undefined));
    } catch (err) {
      console.error(err.message);
      return json(400, { error: err.message });
    }
  }
  try {
    if (req.method === 'GET' && OWN[pathname]) return send(200, TYPES[extname(OWN[pathname])], await readFile(new URL(OWN[pathname], import.meta.url)));
    if (req.method === 'GET' && /^\/(js|css|fonts|icons)\/[\w-]+\.\w+$/.test(pathname)) return send(200, TYPES[extname(pathname)] ?? 'application/octet-stream', await appFile(pathname.slice(1)));
  } catch { /* không có file đó */ }
  return send(404, 'text/plain; charset=utf-8', 'Không có trang này');
});

server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  console.log('Trang tạo giftcode đang mở sẵn ở cửa sổ khác.');
  openBrowser();
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Trang tạo giftcode: ${HOME}\nXong việc thì đóng cửa sổ này.`);
  openBrowser();
});

// Đọc và ghi data/giftcodes.json thẳng trên nhánh main của GitHub, bằng git có sẵn trên máy.
// Không đụng tới các file đang mở trong thư mục và không đổi nhánh, nên đang sửa app dở vẫn tạo mã được.
import { spawn } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { giftError } from '../js/giftcode.js';

const FILE = 'data/giftcodes.json';
const TRIES = 3; // có người vừa đẩy bản khác lên thì lấy bản mới rồi làm lại

/** Chạy git, trả về Buffer. `input`: chữ đưa vào stdin. */
export function git(repo, args, { input, env } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('git', args, { cwd: repo, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...env } });
    const out = [];
    let err = '';
    child.stdout.on('data', (part) => out.push(part));
    child.stderr.on('data', (part) => { err += part; });
    child.on('error', reject);
    child.on('close', (code) => (code ? reject(new Error(err.trim() || `git ${args[0]} lỗi ${code}`)) : resolve(Buffer.concat(out))));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}
const line = async (...args) => (await git(...args)).toString('utf8').trim();

/** Bản mới nhất trên GitHub: { base, codes }. `base`: commit của main lúc đọc. */
export async function readCodes(repo) {
  await git(repo, ['fetch', '-q', 'origin', 'main']);
  const base = await line(repo, ['rev-parse', 'origin/main']);
  const text = await line(repo, ['show', `${base}:${FILE}`]).catch(() => { throw new Error('Bản app đang chạy chưa có phần giftcode. Hãy đăng bản mới của app trước.'); });
  return { base, codes: JSON.parse(text).codes };
}

/** Sửa danh sách bằng `change(codes)` rồi đẩy lên main. Chỉ file giftcodes.json đổi. Trả về danh sách mới. */
export async function publish(repo, message, change) {
  for (let left = TRIES; ; left--) {
    const { base, codes } = await readCodes(repo);
    const next = change(codes);
    const wrong = next.map(giftError).find(Boolean);
    if (wrong) throw new Error(wrong);
    const index = join(tmpdir(), `giftcode-${process.pid}-${Date.now()}`);
    const env = { GIT_INDEX_FILE: index };
    try {
      const blob = await line(repo, ['hash-object', '-w', '--stdin'], { input: `${JSON.stringify({ codes: next }, null, 2)}\n` });
      await git(repo, ['read-tree', base], { env });
      await git(repo, ['update-index', '--add', '--cacheinfo', `100644,${blob},${FILE}`], { env });
      const tree = await line(repo, ['write-tree'], { env });
      // Tên và email lấy theo commit gần nhất của repo, để không lộ email khác ra trang công khai.
      const [name, email] = (await line(repo, ['log', '-1', '--format=%an%n%ae', base])).split('\n');
      const who = { GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email };
      const commit = await line(repo, ['commit-tree', tree, '-p', base], { input: `${message}\n`, env: who });
      await git(repo, ['push', '-q', 'origin', `${commit}:refs/heads/main`]);
      return next;
    } catch (err) {
      if (left <= 1 || !/rejected|fetch first|non-fast-forward|cannot lock ref/.test(err.message)) throw err;
    } finally {
      await rm(index, { force: true });
    }
  }
}

/** Địa chỉ app trên GitHub Pages, đoán từ địa chỉ của repo. */
export async function siteOf(repo) {
  const url = await line(repo, ['remote', 'get-url', 'origin']);
  const [, owner, name] = /github\.com[/:]([^/]+)\/(.+?)(?:\.git)?$/.exec(url) ?? [];
  return owner ? `https://${owner.toLowerCase()}.github.io/${name}/` : null;
}

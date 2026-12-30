// Nền thẻ huyền thoại phải trượt liền mạch: không chia nấc, và ô lặp khớp với hình để hết vòng không bị nhảy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PATTERNS } from '../js/wares.js';

const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');

test('nền thẻ trượt đều bằng transform, không chia nấc', () => {
  assert.match(css, /@keyframes paper-drift \{ to \{ transform: translate\(var\(--tile\), var\(--tile\)\); \} \}/);
  assert.match(css, /animation: paper-drift \d+s linear/);
});

test('mỗi nền huyền thoại có ô lặp bằng đúng cỡ hình', () => {
  const papers = PATTERNS.filter((item) => item.id.endsWith('-paper'));
  assert.ok(papers.length >= 6);
  for (const { id } of papers) {
    const rule = css.split('\n').find((row) => row.startsWith(`[data-pattern="${id}"]`));
    const [, wide, high] = /width='(\d+)' height='(\d+)'/.exec(rule);
    assert.equal(wide, high, id);
    assert.ok(rule.includes(`--tile: ${wide}px;`), id);
  }
});

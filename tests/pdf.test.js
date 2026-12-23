// Chạy: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { buildUnits, countPages, doneRanges, pdfPrefix, pdfUnitId, planGroups, unitBefore } from '../js/pdf.js';
import { askAboutPages, readInteraction, toError } from '../js/gemini.js';
import { validateUnit } from '../js/validate.js';

const pdf = (...parts) => new Blob(['%PDF-1.7\n', ...parts]);

test('đếm trang: cây trang thường, bỏ qua mục lục', async () => {
  assert.equal(await countPages(pdf(
    '1 0 obj\n<< /Type /Outlines /Count 99 >>\nendobj\n',
    '2 0 obj\n<< /Count 12 /Resources << /Font << /F1 5 0 R >> >> /Kids [3 0 R 4 0 R] /Type /Pages >>\nendobj\n',
    '3 0 obj\n<< /Type /Pages /Parent 2 0 R /Count 7 >>\nendobj\n')), 12);
});

test('đếm trang: file linearized, file nén, file không đếm được', async () => {
  assert.equal(await countPages(pdf('1 0 obj\n<</Linearized 1/L 9/H [ 1 2 ]/O 3/E 4/N 31/T 5>>\nendobj\n')), 31);
  const packed = deflateSync(Buffer.from('2 0 3 40 << /Type /Pages /Kids [3 0 R] /Count 250 >> << /Type /Page >>'));
  const stream = (length) => pdf(`9 0 obj\n<< /Type /ObjStm /N 2 /First 9 /Filter /FlateDecode /Length ${length} >>\nstream\r\n`, packed, '\r\nendstream\nendobj\n');
  assert.equal(await countPages(stream(packed.length)), 250);
  assert.equal(await countPages(stream('8 0 R')), 250);
  assert.equal(await countPages(pdf('rỗng')), null);
  await assert.rejects(countPages(new Blob(['hello'])), /không phải file PDF/);
});

test('chia nhóm trang và làm tiếp phần còn lại', () => {
  assert.deepEqual(planGroups(1, 25, 10), [{ from: 1, to: 10 }, { from: 11, to: 20 }, { from: 21, to: 25 }]);
  const prefix = pdfPrefix({ name: 'Đề thi Toeic 2024.PDF', size: 5000 });
  assert.equal(prefix, 'de-thi-toeic-2024-3uw');
  const ids = [pdfUnitId(prefix, 1, 5), pdfUnitId(prefix, 11, 20), 'unit-01', `${prefix}-pxyz`];
  assert.deepEqual(doneRanges(prefix, ids), [[1, 5], [11, 20]]);
  assert.deepEqual(planGroups(1, 25, 10, doneRanges(prefix, ids)), [{ from: 6, to: 10 }, { from: 21, to: 25 }]);
  assert.deepEqual(planGroups(1, 5, 10, [[1, 5]]), []);
  const byTopic = [`${pdfUnitId(prefix, 1, 10)}-s01`, `${pdfUnitId(prefix, 1, 10)}-s02`, pdfUnitId(prefix, 11, 20)];
  assert.deepEqual(doneRanges(prefix, byTopic), [[1, 10], [11, 20]]);
  const units = byTopic.map((unit_id) => ({ unit_id }));
  assert.equal(unitBefore(prefix, 11, units), units[1]);
  assert.equal(unitBefore(prefix, 21, units), null); // phần kiểu cũ không phải là một topic
  assert.equal(unitBefore(prefix, 5, units), null);
});

const word = (w) => ({ word: w, pos: 'noun', meaning_vi: 'x', example_en: 'e', example_vi: 'v' });
const quiz = (extra) => ({ type: 'part5', question: 'A ____ b', choices: ['(A) a', '(B) b', '(C) c', '(D) d'], answer_index: 1, explanation_vi: 'g', ...extra });

const ids = { groupId: 'f-p001-010', from: 1, to: 10, stamp: 's' };

test('dựng phần: đúng định dạng, bỏ mục hỏng, bỏ từ lặp', () => {
  const section = {
    title: ' T ',
    vocabulary: [{ ...word('Deal'), ipa: ' diːl ' }, word('deal'), { ...word('deal'), pos: 'verb' }, word(''), { ...word('plan'), ipa: '[plæn]' }],
    questions: [quiz(), quiz({ answer_index: 4 }), quiz({ choices: ['a', 'b', 'c'] }), quiz({ choices: ['a', 'a', 'b', 'c'] })],
  };
  const { units: [unit, ...more], dropped } = buildUnits({ sections: [section, { title: 'rỗng', vocabulary: [], questions: [] }] }, ids);
  assert.deepEqual(validateUnit(unit), []);
  assert.deepEqual([more.length, dropped, unit.unit_id, unit.title, unit.source_pages], [0, 4, 'f-p001-010-s01', 'T', '1-10']);
  assert.deepEqual(unit.vocabulary.map((v) => [v.id, v.word, v.pos, v.ipa]), [
    ['f-p001-010-s01-s-v001', 'Deal', 'noun', '/diːl/'], ['f-p001-010-s01-s-v002', 'deal', 'verb', undefined], ['f-p001-010-s01-s-v003', 'plan', 'noun', '/plæn/']]);
  assert.deepEqual(unit.questions.map((q) => q.choices), [['a', 'b', 'c', 'd']]);
  for (const junk of [null, {}, { sections: 'x' }, { sections: [null, { vocabulary: 'x', questions: [null] }] }]) assert.deepEqual(buildUnits(junk, ids).units, []);
});

test('chia theo topic, nối topic bị ngắt giữa hai nhóm trang', () => {
  const part = (title, ...words) => ({ title, vocabulary: words.map(word), questions: [quiz()] });
  const first = buildUnits({ sections: [part('1. Contracts', 'deal'), part('2. Marketing', 'brand')] }, ids).units;
  assert.deepEqual(first.map((u) => [u.unit_id, u.title]), [['f-p001-010-s01', '1. Contracts'], ['f-p001-010-s02', '2. Marketing']]);

  const next = { groupId: 'f-p011-020', from: 11, to: 20, before: first[1], stamp: 's' };
  const { units } = buildUnits({ sections: [part('2. marketing', 'brand', 'slogan'), part('3. Warranties', 'claim')] }, next);
  assert.deepEqual(units.map((u) => [u.unit_id, u.source_pages, u.vocabulary.map((v) => v.word), u.questions.length]), [
    ['f-p001-010-s02', '1-20', ['brand', 'slogan'], 2], ['f-p011-020-s02', '11-20', ['claim'], 1]]);
  assert.equal(first[1].vocabulary.length, 1); // không sửa phần đang lưu
  units.forEach((u, i) => assert.deepEqual(validateUnit(u, [first[0], ...units.slice(0, i)]), []));

  const only = buildUnits({ sections: [part('2. Marketing', 'slogan')] }, next).units;
  assert.deepEqual(only.map((u) => u.unit_id), ['f-p011-020-s01']);
});

test('phân loại lỗi của Gemini', () => {
  const badKey = toError(400, JSON.stringify([{ error: { code: 400, details: [{ reason: 'API_KEY_INVALID' }] } }]));
  assert.match(badKey.message, /Khóa API không đúng/);
  assert.equal(badKey.retry, false);
  const minute = toError(429, JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', details: [{ retryDelay: '37.2s' }] } }));
  assert.deepEqual([minute.retry, minute.wait], [true, 38]);
  assert.equal(toError(429, '{"error":{"code":"rate_limit_exceeded"}}').retry, true);
  assert.equal(toError(429, '{"error":{"code":"quota_exceeded"}}').retry, false);
  assert.equal(toError(429, '{"error":{"details":[{"violations":[{"quotaId":"RequestsPerDayPerModel-FreeTier"}]}]}}').retry, false);
  const said = 'Rate limit exceeded for model gemini-3.6-flash (limit: 20 requests per day on Free Tier). Please retry in 14h39m18s';
  assert.equal(toError(429, JSON.stringify({ error: { code: 'rate_limit_exceeded', message: said } })).model, 'spent');
  assert.equal(toError(429, JSON.stringify({ error: { message: 'limit: 10 requests per minute' } })).retry, true);
  assert.equal(toError(503, '<html>').retry, true);
  assert.equal(toError(400, '{"error":{"code":"recitation"}}').scope, 'group');
});

test('đọc phản hồi của Gemini', () => {
  const reply = (extra) => JSON.stringify({ status: 'completed', steps: [{ type: 'thought', signature: 'x' }, { type: 'model_output', content: [{ type: 'text', text: '{"a"' }, { type: 'text', text: ':1}' }] }], ...extra });
  assert.deepEqual(readInteraction(reply()), { a: 1 });
  assert.throws(() => readInteraction(reply({ status: 'incomplete' })), { scope: 'split' });
  assert.throws(() => readInteraction(reply({ steps: [] })), { scope: 'group' });
});

test('gặp 429 thì chờ rồi thử lại; dừng được trong lúc chờ', async () => {
  const real = globalThis.fetch;
  const ask = (options) => askAboutPages({ uploaded: { uri: 'u' }, from: 1, to: 2, instructions: '', prompt: '', schema: {}, key: 'k' }, options);
  try {
    let calls = 0;
    const waits = [];
    globalThis.fetch = async () => (++calls === 1
      ? new Response('{"error":{"details":[{"retryDelay":"0.2s"}]}}', { status: 429 })
      : new Response('{"status":"completed","steps":[{"type":"model_output","content":[{"type":"text","text":"{}"}]}]}'));
    assert.deepEqual((await ask({ onwait: (s) => waits.push(s) })).data, {});
    assert.equal(calls, 2);
    assert.ok(waits[0] >= 1 && waits[0] < 2);

    globalThis.fetch = async () => new Response('', { status: 503 });
    const control = new AbortController();
    await assert.rejects(ask({ signal: control.signal, onwait: () => setTimeout(() => control.abort(), 10) }), { name: 'AbortError' });
  } finally {
    globalThis.fetch = real;
  }
});

test('model quá tải thì đổi model ngay, model hết hạn mức ngày thì bỏ hẳn', async () => {
  const real = globalThis.fetch;
  const ok = '{"status":"completed","steps":[{"type":"model_output","content":[{"type":"text","text":"{}"}]}]}';
  const run = async (replies, models) => {
    const used = [];
    globalThis.fetch = async (_, { body }) => {
      const { model } = JSON.parse(body);
      used.push(model);
      const [status, text] = replies[model];
      return new Response(text, { status });
    };
    const waits = [];
    const control = new AbortController();
    const result = await askAboutPages(
      { uploaded: { uri: 'u' }, from: 1, to: 2, instructions: '', prompt: '', schema: {}, key: 'k', models },
      { signal: control.signal, onwait: () => { waits.push(1); control.abort(); } },
    ).catch((err) => err);
    return { used, waits: waits.length, result, models };
  };
  const busy = [503, '{"error":{"code":"service_unavailable"}}'];
  const spent = [429, '{"error":{"code":"quota_exceeded"}}'];
  try {
    const a = await run({ a: busy, b: [200, ok] }, ['a', 'b']);
    assert.deepEqual([a.used, a.waits, a.result.model, a.models], [['a', 'b'], 0, 'b', ['b', 'a']]);
    const b = await run({ a: spent, b: [200, ok] }, ['a', 'b']);
    assert.deepEqual([b.used, b.result.model, b.models], [['a', 'b'], 'b', ['b']]);
    const c = await run({ a: busy, b: busy }, ['a', 'b']);
    assert.deepEqual([c.used, c.waits, c.result.name], [['a', 'b'], 1, 'AbortError']);
    const d = await run({ a: spent }, ['a']);
    assert.match(d.result.message, /hết hạn mức/);
  } finally {
    globalThis.fetch = real;
  }
});

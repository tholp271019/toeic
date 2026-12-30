// Boss biết cử động và ra đòn: hình, đòn trả, chiêu. Phần chuyển động thì phải xem bằng mắt.
import assert from 'node:assert/strict';
import test from 'node:test';
import { fx, STRIKE_KINDS } from '../js/boss-fx.js';
import { BOSSES, BUG_STRIKES, MOODS, WEEK_BOSSES, bossArt, bugArt, lessonArt, lessonStrike } from '../js/bosses.js';

// Bản tối giản của trang web, đủ để dựng hình SVG rồi đọc lại thành chữ.
globalThis.document = {
  createTextNode: (text) => text,
  createElementNS: (_, tag) => ({
    tag, attrs: [], kids: [],
    setAttribute(name, value) { this.attrs.push(`${name}="${value}"`); },
    append(...kids) { this.kids.push(...kids); },
    toString() { return `<${[this.tag, ...this.attrs].join(' ')}>${this.kids.join('')}</${this.tag}>`; },
  }),
};

test('boss nào cũng có đòn trả khi người học sai, và đòn đó vẽ được', () => {
  for (const [id, boss] of Object.entries({ ...BOSSES, ...WEEK_BOSSES })) {
    assert.ok(boss.strike?.title, `${id} thiếu tên đòn`);
    assert.ok(STRIKE_KINDS.includes(boss.strike.kind), `${id}: chưa vẽ đòn "${boss.strike.kind}"`);
  }
  for (const strike of BUG_STRIKES) assert.ok(strike.title && STRIKE_KINDS.includes(strike.kind), `quái: chưa vẽ đòn "${strike.kind}"`);
  const strikes = Array.from({ length: 30 }, (_, i) => lessonStrike(i + 1));
  for (const strike of strikes) assert.ok(strike.title && STRIKE_KINDS.includes(strike.kind));
  assert.ok(new Set(strikes.map((strike) => strike.kind)).size >= 4, 'boss các tầng gần nhau nên khác đòn');
  for (let i = 1; i < strikes.length; i++) assert.notEqual(strikes[i].kind, strikes[i - 1].kind);
});

test('mỗi boss có bốn nét mặt khác nhau, nổi giận thì khác hẳn', () => {
  const arts = [...Object.keys(BOSSES), ...WEEK_BOSSES.map((boss) => boss.id)].map(bossArt);
  for (let i = 1; i <= 26; i++) arts.push(lessonArt(i, 'AM/IS'));
  arts.push(...BUG_STRIKES.map((_, i) => bugArt(i)));
  assert.equal(new Set(BUG_STRIKES.map((_, i) => bugArt(i).glow)).size, BUG_STRIKES.length, 'mỗi loại quái một màu');
  for (const art of arts) {
    const faces = MOODS.flatMap((mood) => [String(art.face(mood)), String(art.face(mood, true))]);
    assert.equal(new Set(faces).size, faces.length, `${art.key}: có hai hình trùng nhau`);
    for (const svg of [...faces, String(art.hand()), String(art.hand(true))]) assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
    assert.match(art.glow, /^(#|rgb|hsl)/);
  }
});

test('vẽ xong một nét mặt thì không để dấu lại cho hình sau', () => {
  const before = String(bossArt('part1').face('calm'));
  lessonArt(3, 'WAS').face('roar', true);
  bossArt('part5').face('hurt', true);
  assert.equal(String(bossArt('part1').face('calm')), before);
});

test('máy bật Giảm chuyển động thì không vẽ hiệu ứng nào', () => {
  globalThis.matchMedia = () => ({ matches: true });
  try { for (const kind of [...STRIKE_KINDS, 'slash', 'guard', 'burst']) assert.equal(fx(kind, { from: [0, 0], to: [1, 1] }), 0); } finally { delete globalThis.matchMedia; }
});

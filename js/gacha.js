// Luật quay thưởng: tỉ lệ từng bậc, ngày thường và trong sự kiện ngày lễ, lần quay chắc chắn có món hiếm, sử thi hoặc huyền thoại, và thưởng khi đủ bộ. Không đụng tới DOM hay bộ nhớ.
import { EPIC_CHEST, EPIC_PITY, EVENT_ODDS, LEGEND_CHEST, LEGEND_PITY, ODDS, PITY, SET_CHEST, SKILL_CHEST, SPARE } from './config.js';
import { festsOn } from './festivals.js';
import { chest } from './game.js';
import { GEAR, giveGear, ownsGear, setsOf } from './gear.js';
import { KIT } from './wares.js';

const RARE = ['rare', 'epic'];
const TOP = [...RARE, 'legend'];
/** Rương khi đủ một bộ. */
export const setChest = ({ epic, legend, skill }) => (skill ? SKILL_CHEST : legend ? LEGEND_CHEST : epic ? EPIC_CHEST : SET_CHEST);
const pick = (list, random) => list[Math.floor(random() * list.length)];
/** Chọn một khóa của `odds` theo tỉ lệ. */
function draw(odds, random) {
  const rows = Object.entries(odds);
  let at = random() * rows.reduce((sum, [, n]) => sum + n, 0);
  return (rows.find(([, n]) => (at -= n) < 0) ?? rows.at(-1))[0];
}

/** Còn mấy lần quay nữa thì chắc chắn có món hiếm trở lên, tính cả lần đó. */
export const pityLeft = (wallet) => PITY - wallet.pity;
/** Tỉ lệ trong sự kiện: bậc nào trong EVENT_ODDS thì nhân lên, bậc thường bớt đi đúng bằng ấy, nên tổng vẫn là 100. */
export const BOOSTED = Object.entries(EVENT_ODDS).reduce((odds, [tier, times]) => ({ ...odds, [tier]: ODDS[tier] * times, common: odds.common - ODDS[tier] * (times - 1) }), ODDS);
/** Tỉ lệ của ngày `day` (yyyy-mm-dd), dùng cho mọi món quay được. */
export const oddsOn = (day) => (festsOn(day).length ? BOOSTED : ODDS);

/** Còn mấy lần quay nữa thì chắc chắn có món sử thi, tính cả lần đó. */
export const epicLeft = (wallet) => Math.max(1, EPIC_PITY - wallet.dry);
/** Còn mấy lần quay nữa thì chắc chắn có món huyền thoại, tính cả lần đó. */
export const legendLeft = (wallet) => LEGEND_PITY - wallet.luck;

/** Bậc của lần quay này. Lần chắc chắn có món hiếm hoặc sử thi vẫn giữ đúng tỉ lệ của bậc huyền thoại; trúng huyền thoại thì món sử thi dời sang lần sau. */
export function tierOf(wallet, odds, random) {
  if (legendLeft(wallet) <= 1) return 'legend';
  const tier = draw(odds, random);
  if (tier === 'legend' || epicLeft(wallet) <= 1) return tier === 'legend' ? tier : 'epic';
  return pityLeft(wallet) > 1 || TOP.includes(tier) ? tier : draw(Object.fromEntries(RARE.map((key) => [key, odds[key]])), random);
}

/** Một lần quay: { wallet, got }. `got`: { tier, item } món mới, { tier, kit } đồ hỗ trợ, hoặc { tier, gold | gems } khi bậc đó đã đủ món. */
function turn(wallet, odds, random) {
  const tier = tierOf(wallet, odds, random);
  const next = { ...wallet, pity: TOP.includes(tier) ? 0 : wallet.pity + 1, dry: tier === 'epic' ? 0 : wallet.dry + 1, luck: tier === 'legend' ? 0 : wallet.luck + 1 };
  if (tier === 'helper') {
    const open = KIT.filter((thing) => (wallet.kit[thing.id] ?? 0) < thing.max);
    const kit = open.length && pick(open, random);
    if (kit) return { got: { tier, kit: kit.id }, wallet: { ...next, kit: { ...wallet.kit, [kit.id]: (wallet.kit[kit.id] ?? 0) + 1 } } };
  } else {
    const fresh = GEAR.filter((thing) => thing.tier === tier && !ownsGear(wallet, thing));
    const item = fresh.length && pick(fresh, random);
    if (item) return { got: { tier, item }, wallet: giveGear(next, item) };
  }
  const { gold = 0, gems = 0 } = SPARE[tier];
  return { got: { tier, ...SPARE[tier] }, wallet: { ...next, gold: next.gold + gold, gems: next.gems + gems } };
}

/** Quay `n` lần theo tỉ lệ `odds` (xem oddsOn), mỗi lần một vé: { wallet, got: [...], full: [bộ vừa đủ] }, hoặc null khi không đủ vé. Không bao giờ ra món đã có. Đủ bộ thì được một rương. */
export function pull(wallet, n, random = Math.random, odds = ODDS) {
  if (!(n >= 1) || wallet.tickets < n) return null;
  let next = { ...wallet, tickets: wallet.tickets - n };
  const got = [];
  for (let i = 0; i < n; i++) {
    const made = turn(next, odds, random);
    next = made.wallet;
    got.push(made.got);
  }
  return { got, ...payFull(next) };
}

/** Trao rương cho các bộ vừa đủ: { wallet, full: [bộ vừa đủ] }. */
export function payFull(wallet) {
  const full = setsOf(wallet).filter((set) => set.full && !wallet.sets.includes(set.id));
  if (!full.length) return { wallet, full };
  return { full, wallet: { ...wallet, sets: [...wallet.sets, ...full.map((set) => set.id)], chests: [...wallet.chests, ...full.map((set) => chest('set', set.id, `Đủ bộ ${set.title}`, setChest(set)))] } };
}

const ORDER = ['helper', 'common', ...TOP];
/** Bậc cao nhất trong một lượt quay, để chọn màu ánh sáng. */
export const bestTier = (got) => ORDER[Math.max(...got.map(({ tier }) => ORDER.indexOf(tier)))];

// Luật quay thưởng: tỉ lệ từng bậc, lần quay chắc chắn có món hiếm hoặc món huyền thoại, và thưởng khi đủ bộ. Không đụng tới DOM hay bộ nhớ.
import { LEGEND_CHEST, LEGEND_PITY, ODDS, PITY, SET_CHEST, SPARE } from './config.js';
import { chest } from './game.js';
import { GEAR, giveGear, ownsGear, setsOf } from './gear.js';
import { KIT } from './wares.js';

const RARE = ['rare', 'epic'];
const TOP = [...RARE, 'legend'];
const pick = (list, random) => list[Math.floor(random() * list.length)];
/** Chọn một khóa của `odds` theo tỉ lệ. */
function draw(odds, random) {
  const rows = Object.entries(odds);
  let at = random() * rows.reduce((sum, [, n]) => sum + n, 0);
  return (rows.find(([, n]) => (at -= n) < 0) ?? rows.at(-1))[0];
}

/** Còn mấy lần quay nữa thì chắc chắn có món hiếm trở lên, tính cả lần đó. */
export const pityLeft = (wallet) => PITY - wallet.pity;
/** Còn mấy lần quay nữa thì chắc chắn có món huyền thoại, tính cả lần đó. */
export const legendLeft = (wallet) => LEGEND_PITY - wallet.luck;

/** Bậc của lần quay này. Lần chắc chắn có món hiếm vẫn giữ đúng tỉ lệ gốc của bậc huyền thoại. */
function tierOf(wallet, random) {
  if (legendLeft(wallet) <= 1) return 'legend';
  const tier = draw(ODDS, random);
  return pityLeft(wallet) > 1 || TOP.includes(tier) ? tier : draw(Object.fromEntries(RARE.map((key) => [key, ODDS[key]])), random);
}

/** Một lần quay: { wallet, got }. `got`: { tier, item } món mới, { tier, kit } đồ hỗ trợ, hoặc { tier, gold | gems } khi bậc đó đã đủ món. */
function turn(wallet, random) {
  const tier = tierOf(wallet, random);
  const next = { ...wallet, pity: TOP.includes(tier) ? 0 : wallet.pity + 1, luck: tier === 'legend' ? 0 : wallet.luck + 1 };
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

/** Quay `n` lần, mỗi lần một vé: { wallet, got: [...], full: [bộ vừa đủ] }, hoặc null khi không đủ vé. Không bao giờ ra món đã có. Đủ bộ thì được một rương. */
export function pull(wallet, n, random = Math.random) {
  if (!(n >= 1) || wallet.tickets < n) return null;
  let next = { ...wallet, tickets: wallet.tickets - n };
  const got = [];
  for (let i = 0; i < n; i++) {
    const made = turn(next, random);
    next = made.wallet;
    got.push(made.got);
  }
  return { got, ...payFull(next) };
}

/** Trao rương cho các bộ vừa đủ: { wallet, full: [bộ vừa đủ] }. */
function payFull(wallet) {
  const full = setsOf(wallet).filter((set) => set.full && !wallet.sets.includes(set.id));
  if (!full.length) return { wallet, full };
  return { full, wallet: { ...wallet, sets: [...wallet.sets, ...full.map((set) => set.id)], chests: [...wallet.chests, ...full.map((set) => chest('set', set.id, `Đủ bộ ${set.title}`, set.legend ? LEGEND_CHEST : SET_CHEST))] } };
}

/** Tặng một món huyền thoại chưa có: { wallet, item }. Đã đủ cả thì đổi thành kim cương: { wallet, gems }. Không đụng tới bộ đếm của lượt quay. */
export function giveLegend(wallet, random = Math.random) {
  const fresh = GEAR.filter((thing) => thing.tier === 'legend' && !ownsGear(wallet, thing));
  if (!fresh.length) return { wallet: { ...wallet, gems: wallet.gems + SPARE.legend.gems }, gems: SPARE.legend.gems };
  const item = pick(fresh, random);
  return { wallet: payFull(giveGear(wallet, item)).wallet, item };
}

const ORDER = ['helper', 'common', ...TOP];
/** Bậc cao nhất trong một lượt quay, để chọn màu ánh sáng. */
export const bestTier = (got) => ORDER[Math.max(...got.map(({ tier }) => ORDER.indexOf(tier)))];

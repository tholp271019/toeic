// Luật quay thưởng: tỉ lệ từng bậc, lần quay chắc chắn có món hiếm, và thưởng khi đủ bộ. Không đụng tới DOM hay bộ nhớ.
import { ODDS, PITY, SET_CHEST, SPARE } from './config.js';
import { chest } from './game.js';
import { GEAR, giveGear, ownsGear, setsOf } from './gear.js';
import { KIT } from './wares.js';

const RARE = ['rare', 'epic'];
const pick = (list, random) => list[Math.floor(random() * list.length)];
/** Chọn một khóa của `odds` theo tỉ lệ. */
function draw(odds, random) {
  const rows = Object.entries(odds);
  let at = random() * rows.reduce((sum, [, n]) => sum + n, 0);
  return (rows.find(([, n]) => (at -= n) < 0) ?? rows.at(-1))[0];
}

/** Còn mấy lần quay nữa thì chắc chắn có món hiếm trở lên, tính cả lần đó. */
export const pityLeft = (wallet) => PITY - wallet.pity;

/** Một lần quay: { wallet, got }. `got`: { tier, item } món mới, { tier, kit } đồ hỗ trợ, hoặc { tier, gold | gems } khi bậc đó đã đủ món. */
function turn(wallet, random) {
  const sure = pityLeft(wallet) <= 1;
  const tier = draw(sure ? Object.fromEntries(RARE.map((key) => [key, ODDS[key]])) : ODDS, random);
  const next = { ...wallet, pity: RARE.includes(tier) ? 0 : wallet.pity + 1 };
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
  const full = setsOf(next).filter((set) => set.full && !next.sets.includes(set.id));
  if (full.length) {
    next = { ...next, sets: [...next.sets, ...full.map((set) => set.id)], chests: [...next.chests, ...full.map((set) => chest('set', set.id, `Đủ bộ ${set.title}`, SET_CHEST))] };
  }
  return { wallet: next, got, full };
}

const ORDER = ['helper', 'common', 'rare', 'epic'];
/** Bậc cao nhất trong một lượt quay, để chọn màu ánh sáng. */
export const bestTier = (got) => ORDER[Math.max(...got.map(({ tier }) => ORDER.indexOf(tier)))];

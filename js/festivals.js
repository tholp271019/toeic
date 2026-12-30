// Sự kiện vào các ngày lễ trong năm, theo lịch Việt Nam: ngày nào, nhiệm vụ gì, trao quà ra sao. Danh sách món quà ở js/gear.js, trang sự kiện ở js/view-festival.js. Không đụng tới DOM hay bộ nhớ.
import { FEST } from './config.js';
import { addDays, chest, daysTo } from './game.js';
import { FESTIVE, countSet, giveGear, ownsGear } from './gear.js';
import { fromLunar } from './lunar.js';

/**
 * `at`: [tháng, ngày] dương lịch, hoặc `moon`: [tháng, ngày] âm lịch. Sự kiện mở từ `before` ngày trước tới `after` ngày sau ngày chính.
 * `wish`: câu chúc bằng tiếng Anh và nghĩa. `air`: thứ bay trong không khí ở TOEIC Town suốt sự kiện, xem AIR trong js/effects.js. `tone`: màu của sự kiện.
 */
export const FESTIVALS = [
  { id: 'newyear', title: 'Tết Dương lịch', en: 'New Year’s Day', ipa: '/ˌnuː jɪrz ˈdeɪ/', at: [1, 1], before: 4, after: 2, air: 'firework', tone: '#5a4fcf',
    about: 'Đón năm mới dương lịch. Người Việt được nghỉ ngày 1 tháng 1.', wish: ['Happy New Year! May all your plans work out.', 'Chúc mừng năm mới! Mong mọi kế hoạch của bạn đều thành.'] },
  { id: 'tet', title: 'Tết Nguyên Đán', en: 'Lunar New Year', ipa: '/ˌluːnər nuː ˈjɪr/', moon: [1, 1], before: 5, after: 5, air: 'blossom', tone: '#c2353f',
    about: 'Tết lớn nhất trong năm, bắt đầu từ mùng 1 tháng Giêng âm lịch.', wish: ['Wishing you health, happiness and prosperity.', 'Chúc bạn sức khỏe, hạnh phúc và thịnh vượng.'] },
  { id: 'lantern', title: 'Rằm tháng Giêng', en: 'First Full Moon', ipa: '/ˌfɜːrst fʊl ˈmuːn/', moon: [1, 15], before: 1, after: 1, air: 'lantern', tone: '#b8641a',
    about: 'Rằm đầu tiên của năm âm lịch. Nhiều gia đình đi lễ chùa cầu bình an.', wish: ['May the year ahead be peaceful.', 'Mong năm mới của bạn bình an.'] },
  { id: 'valentine', title: 'Lễ Tình nhân', en: 'Valentine’s Day', ipa: '/ˈvæləntaɪnz deɪ/', at: [2, 14], before: 1, after: 1, air: 'heart', tone: '#d1457a',
    about: 'Ngày 14 tháng 2, dịp tặng quà cho người mình yêu quý.', wish: ['Sending you all my love.', 'Gửi tới bạn cả tấm lòng.'] },
  { id: 'women', title: 'Quốc tế Phụ nữ', en: 'International Women’s Day', ipa: '/ˌɪntərˈnæʃnəl ˈwɪmɪnz deɪ/', at: [3, 8], before: 1, after: 1, air: 'petal', tone: '#c4548f',
    about: 'Ngày 8 tháng 3, dịp cảm ơn những người phụ nữ quanh mình.', wish: ['Thank you for everything you do.', 'Cảm ơn vì tất cả những gì bạn đã làm.'] },
  { id: 'kings', title: 'Giỗ Tổ Hùng Vương', en: 'Commemoration Day', ipa: '/kəˌmeməˈreɪʃn deɪ/', moon: [3, 10], before: 1, after: 1, air: 'leaf', tone: '#8a5a1e',
    about: 'Mùng 10 tháng 3 âm lịch, tưởng nhớ các vua Hùng dựng nước.', wish: ['We honor those who came before us.', 'Chúng ta tưởng nhớ những người đi trước.'] },
  { id: 'reunion', title: 'Lễ 30/4 và 1/5', en: 'Reunification Day', ipa: '/ˌriːˌjuːnɪfɪˈkeɪʃn deɪ/', at: [4, 30], before: 1, after: 2, air: 'confetti', tone: '#c23b2b',
    about: 'Ngày Thống nhất đất nước và ngày Quốc tế Lao động nằm sát nhau.', wish: ['Enjoy your long weekend!', 'Chúc bạn kỳ nghỉ dài thật vui!'] },
  { id: 'children', title: 'Quốc tế Thiếu nhi', en: 'Children’s Day', ipa: '/ˈtʃɪldrənz deɪ/', at: [6, 1], before: 1, after: 2, air: 'balloon', tone: '#2f8fd0',
    about: 'Ngày 1 tháng 6, ngày hội của trẻ em, và của ai còn thích chơi.', wish: ['Stay curious and keep playing.', 'Hãy luôn tò mò và cứ vui chơi.'] },
  { id: 'national', title: 'Quốc khánh', en: 'National Day', ipa: '/ˌnæʃnəl ˈdeɪ/', at: [9, 2], before: 1, after: 2, air: 'confetti', tone: '#c2272d',
    about: 'Ngày 2 tháng 9 năm 1945, nước Việt Nam Dân chủ Cộng hòa ra đời.', wish: ['Happy National Day, Vietnam!', 'Mừng ngày Quốc khánh Việt Nam!'] },
  { id: 'moon', title: 'Tết Trung thu', en: 'Mid-Autumn Festival', ipa: '/ˌmɪd ˈɔːtəm ˈfestɪvl/', moon: [8, 15], before: 3, after: 1, air: 'lantern', tone: '#d9831c',
    about: 'Rằm tháng Tám âm lịch: rước đèn, phá cỗ, ngắm trăng.', wish: ['Let’s share a mooncake under the full moon.', 'Cùng ăn bánh trung thu dưới trăng rằm nhé.'] },
  { id: 'vnwomen', title: 'Phụ nữ Việt Nam', en: 'Vietnamese Women’s Day', ipa: '/ˌviːetnəˈmiːz ˈwɪmɪnz deɪ/', at: [10, 20], before: 1, after: 1, air: 'petal', tone: '#b8427c',
    about: 'Ngày 20 tháng 10, kỷ niệm ngày thành lập Hội Phụ nữ Việt Nam.', wish: ['You make the world a better place.', 'Bạn làm thế giới này tốt đẹp hơn.'] },
  { id: 'teachers', title: 'Nhà giáo Việt Nam', en: 'Vietnamese Teachers’ Day', ipa: '/ˌviːetnəˈmiːz ˈtiːtʃərz deɪ/', at: [11, 20], before: 1, after: 1, air: 'leaf', tone: '#2f7f5b',
    about: 'Ngày 20 tháng 11, học trò cũ và mới tới cảm ơn thầy cô.', wish: ['Thank you for believing in me.', 'Cảm ơn thầy cô đã tin ở em.'] },
  { id: 'noel', title: 'Giáng sinh', en: 'Christmas', ipa: '/ˈkrɪsməs/', at: [12, 25], before: 5, after: 1, air: 'snow', tone: '#1f7f4c',
    about: 'Đêm 24 và ngày 25 tháng 12, phố xá trang trí đèn và cây thông.', wish: ['Merry Christmas and happy holidays!', 'Giáng sinh an lành, nghỉ lễ vui vẻ!'] },
];

/** Bốn mốc của một sự kiện: [số đếm trong nhật ký ngày, đích]. Tính tổng của các ngày trong sự kiện, làm mốc nào trước cũng được. */
const STEPS = { short: [['moves', 15], ['quiz', 15], ['days', 2], ['moves', 80]], long: [['moves', 20], ['quiz', 30], ['days', 3], ['moves', 150]] };
const LONG = 5; // sự kiện từ chừng này ngày trở lên là dài
export const stepsOf = ({ before, after }) => STEPS[before + after + 1 >= LONG ? 'long' : 'short'].map(([key, target]) => ({ key, target }));
/** Các món của một sự kiện: mốc thứ mấy thì được món thứ ấy. Sự kiện có ba món thì mốc cuối chỉ có rương lớn. */
export const itemsOf = ({ id }) => FESTIVE.filter((thing) => thing.fest === id);

const pad = (n) => String(n).padStart(2, '0');
/** Sự kiện của một năm: { ...fest, key, start, main, end }. */
function inYear(fest, year) {
  const main = fest.moon ? fromLunar(year, ...fest.moon) : `${year}-${fest.at.map(pad).join('-')}`;
  return { ...fest, key: `${fest.id}:${year}`, main, start: addDays(main, -fest.before), end: addDays(main, fest.after) };
}
const byStart = (a, b) => (a.start < b.start ? -1 : 1);
const near = (day) => { const year = Number(day.slice(0, 4)); return [year, year + 1].flatMap((y) => FESTIVALS.map((fest) => inYear(fest, y))); };
/** Các sự kiện đang mở. Thường là một, đôi khi Tết và Lễ Tình nhân trùng nhau. */
export const festsOn = (day) => near(day).filter(({ start, end }) => start <= day && day <= end).sort(byStart);
/** Mỗi sự kiện một lần, lần gần nhất chưa qua, xếp theo ngày. */
export function comingFests(day) {
  const list = near(day).filter(({ end }) => end >= day).sort(byStart);
  return list.filter((fest, i) => list.findIndex(({ id }) => id === fest.id) === i);
}
/** Quà của từng ngày lễ, cùng dạng với một bộ trong setsOf ở js/gear.js, kèm `fest` là lần gần nhất của ngày lễ đó. Ngày lễ gần nhất xếp trước. */
export const festSets = (wallet, day) => comingFests(day).map((fest) => countSet(wallet, { id: fest.id, title: fest.title, en: fest.en, fest }, itemsOf(fest)));
/** Các sự kiện có ít nhất một ngày từ `from` tới `to`, xếp theo ngày. */
export const festsIn = (from, to) => [...new Set([Number(from.slice(0, 4)), Number(to.slice(0, 4)), Number(to.slice(0, 4)) + 1])]
  .flatMap((year) => FESTIVALS.map((fest) => inYear(fest, year))).filter(({ start, end }) => start <= to && end >= from).sort(byStart);
/** Tháng cách `month` ("2026-12") `n` tháng. */
export function addMonths(month, n) {
  const count = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + n;
  return `${Math.floor(count / 12)}-${pad((count % 12) + 1)}`;
}
/** Các ngày của một tháng để xếp vào lịch bắt đầu từ thứ Hai: { blanks: số ô trống đầu tháng, days, range: [ngày đầu, ngày cuối] }. */
export function monthDays(month) {
  const [year, number] = month.split('-').map(Number);
  const days = Array.from({ length: new Date(year, number, 0).getDate() }, (_, i) => `${month}-${pad(i + 1)}`);
  return { blanks: (new Date(year, number - 1, 1).getDay() + 6) % 7, days, range: [days[0], days.at(-1)] };
}
export const festOf = (id, day) => comingFests(day).find((fest) => fest.id === id);

/** Tổng của một loại số đếm trong các ngày của sự kiện. */
function totalIn({ start, end }, days) {
  const rows = Array.from({ length: daysTo(start, end) + 1 }, (_, i) => days.get(addDays(start, i))).filter(Boolean);
  return (key) => (key === 'days' ? rows.filter((day) => day.done).length : rows.reduce((sum, day) => sum + (day[key] ?? 0), 0));
}
const recordOf = (wallet, { key }) => wallet.fests[key] ?? { steps: [], days: [] };
/** Đang tới đâu: { steps: [{ key, target, have, paid, item }], today: đã nhận quà của ngày `day` chưa, left: còn mấy ngày nữa là hết, done }. */
export function progressOf(fest, wallet, days, day) {
  const { steps: paid, days: gifts } = recordOf(wallet, fest);
  const total = totalIn(fest, days);
  const items = itemsOf(fest);
  const steps = stepsOf(fest).map((step, i) => ({ ...step, have: paid.includes(i) ? step.target : Math.min(step.target, total(step.key)), paid: paid.includes(i), item: items[i] }));
  return { steps, today: gifts.includes(day), left: daysTo(day, fest.end), done: steps.every((step) => step.paid) };
}

/** Trao quà của ngày hôm nay và của các mốc vừa đạt trong mọi sự kiện đang mở. Món đã có từ năm trước thì đổi thành vàng. Không có gì mới thì trả về đúng ví cũ. */
export function payFests(wallet, days, day) {
  let next = wallet;
  for (const fest of festsOn(day)) {
    const before = recordOf(next, fest);
    const { steps, done } = progressOf(fest, next, days, day);
    const gift = Boolean(days.get(day)?.done) && !before.days.includes(day);
    const reached = steps.map((step, i) => (!step.paid && step.have >= step.target ? i : -1)).filter((i) => i >= 0);
    if (!gift && !reached.length) continue;
    next = { ...next, fests: { ...next.fests, [fest.key]: { steps: [...before.steps, ...reached], days: gift ? [...before.days, day] : before.days } } };
    if (gift) next = { ...next, chests: [...next.chests, chest(`fest-day-${fest.id}`, day, `${fest.title}: quà hôm nay`, FEST.day)] };
    for (const { item } of reached.map((i) => steps[i])) {
      if (!item) continue;
      next = ownsGear(next, item) ? { ...next, gold: next.gold + FEST.again } : giveGear(next, item);
    }
    if (!done && before.steps.length + reached.length === steps.length) next = { ...next, chests: [...next.chests, chest('fest', fest.key, `Trọn sự kiện ${fest.title}`, FEST.chest)] };
  }
  return next;
}

// TOEIC Town trang trí theo ngày lễ: khi nào treo, khi nào gỡ, người trong thị trấn chào thế nào và dạy từ gì. Hình vẽ ở js/town-fest-draw.js.
import { FESTIVALS, comingFests, festsIn } from './festivals.js';
import { addDays, daysTo } from './game.js';

const [LEAD, TAIL] = [3, 0]; // treo trước khi sự kiện mở mấy ngày, để lại sau khi sự kiện hết mấy ngày
const LONGER = { tet: [9, 4] }; // Tết Nguyên Đán: treo từ hai tuần trước mùng 1 tới hết mùng 10

/**
 * `sign`: chữ trên băng rôn, chỉ dùng chữ tiếng Anh không dấu. `night`: thị trấn vào đêm để đèn và pháo hoa nổi hơn.
 * `hello`: lời chào thêm vào đầu câu của mọi người. `words`: từ tiếng Anh của dịp lễ [từ, phiên âm, nghĩa], mỗi người dạy một từ. `tune`: bản nhạc trong js/music.js.
 */
export const TOWN_FESTS = {
  newyear: { sign: 'HAPPY NEW YEAR', tune: 'auld', night: true,
    hello: [['Happy New Year!', 'Chúc mừng năm mới!'], ['I hope this year brings you good news!', 'Mong năm nay mang tới cho bạn nhiều tin vui!']],
    words: [['fireworks', '/ˈfaɪərwɜːrks/', 'pháo hoa'], ['countdown', '/ˈkaʊntdaʊn/', 'đếm ngược'], ['resolution', '/ˌrezəˈluːʃn/', 'quyết tâm cho năm mới'], ['midnight', '/ˈmɪdnaɪt/', 'nửa đêm'], ['celebrate', '/ˈselɪbreɪt/', 'ăn mừng'], ['confetti', '/kənˈfeti/', 'giấy màu tung lên khi ăn mừng']] },
  tet: { sign: 'HAPPY LUNAR NEW YEAR', tune: 'spring',
    hello: [['Happy Lunar New Year!', 'Chúc mừng năm mới!'], ['Wishing you good health and good luck!', 'Chúc bạn dồi dào sức khỏe và gặp nhiều may mắn!']],
    words: [['apricot blossom', '/ˈæprɪkɑːt ˌblɑːsəm/', 'hoa mai'], ['peach blossom', '/ˈpiːtʃ ˌblɑːsəm/', 'hoa đào'], ['lucky money', '/ˌlʌki ˈmʌni/', 'tiền lì xì'], ['lion dance', '/ˈlaɪən dæns/', 'múa lân'], ['reunion', '/ˌriːˈjuːniən/', 'sự sum họp'], ['ancestor', '/ˈænsestər/', 'tổ tiên'], ['prosperity', '/prɑːˈsperəti/', 'sự thịnh vượng']] },
  lantern: { sign: 'FIRST FULL MOON', tune: 'moonlight', night: true,
    hello: [['What a beautiful full moon tonight!', 'Trăng rằm đêm nay đẹp quá!'], ['May the year ahead be peaceful!', 'Mong năm mới của bạn bình an!']],
    words: [['lantern', '/ˈlæntərn/', 'đèn lồng'], ['pagoda', '/pəˈɡoʊdə/', 'ngôi chùa'], ['incense', '/ˈɪnsens/', 'nhang, hương'], ['offering', '/ˈɔːfərɪŋ/', 'lễ vật'], ['peaceful', '/ˈpiːsfl/', 'yên bình']] },
  valentine: { sign: 'BE MY VALENTINE', tune: 'gentle',
    hello: [["Happy Valentine's Day!", 'Chúc mừng Lễ Tình nhân!'], ['Did you remember to buy flowers?', 'Bạn có nhớ mua hoa không đấy?']],
    words: [['bouquet', '/buˈkeɪ/', 'bó hoa'], ['affection', '/əˈfekʃn/', 'tình cảm yêu mến'], ['romantic', '/roʊˈmæntɪk/', 'lãng mạn'], ['anniversary', '/ˌænɪˈvɜːrsəri/', 'ngày kỷ niệm'], ['gift wrap', '/ˈɡɪft ræp/', 'giấy gói quà']] },
  women: { sign: "HAPPY WOMEN'S DAY", tune: 'gentle',
    hello: [["Happy International Women's Day!", 'Chúc mừng ngày Quốc tế Phụ nữ!'], ['The flowers look lovely today!', 'Hoa hôm nay đẹp quá!']],
    words: [['appreciate', '/əˈpriːʃieɪt/', 'trân trọng, biết ơn'], ['achievement', '/əˈtʃiːvmənt/', 'thành tựu'], ['equality', '/iˈkwɑːləti/', 'sự bình đẳng'], ['tulip', '/ˈtuːlɪp/', 'hoa tulip'], ['admire', '/ədˈmaɪər/', 'ngưỡng mộ']] },
  kings: { sign: "HUNG KINGS' DAY", tune: 'gentle',
    hello: [['The ceremony begins this morning!', 'Buổi lễ bắt đầu sáng nay đấy!'], ['Today we remember our founders.', 'Hôm nay chúng ta tưởng nhớ những người dựng nước.']],
    words: [['ancestor', '/ˈænsestər/', 'tổ tiên'], ['heritage', '/ˈherɪtɪdʒ/', 'di sản'], ['ceremony', '/ˈserəmoʊni/', 'buổi lễ'], ['founder', '/ˈfaʊndər/', 'người sáng lập'], ['tradition', '/trəˈdɪʃn/', 'truyền thống']] },
  reunion: { sign: 'HAPPY HOLIDAYS', tune: 'fair',
    hello: [['Enjoy the long weekend!', 'Chúc bạn kỳ nghỉ dài vui vẻ!'], ['The parade was wonderful!', 'Buổi diễu hành tuyệt lắm!']],
    words: [['parade', '/pəˈreɪd/', 'cuộc diễu hành'], ['public holiday', '/ˌpʌblɪk ˈhɑːlədeɪ/', 'ngày nghỉ lễ'], ['reunification', '/ˌriːˌjuːnɪfɪˈkeɪʃn/', 'sự thống nhất'], ['labor', '/ˈleɪbər/', 'lao động'], ['crowd', '/kraʊd/', 'đám đông']] },
  children: { sign: "HAPPY CHILDREN'S DAY", tune: 'fair',
    hello: [["Happy Children's Day!", 'Chúc mừng ngày Quốc tế Thiếu nhi!'], ['Everyone is a child today!', 'Hôm nay ai cũng là trẻ con!']],
    words: [['balloon', '/bəˈluːn/', 'bóng bay'], ['carousel', '/ˌkærəˈsel/', 'vòng quay ngựa gỗ'], ['playground', '/ˈpleɪɡraʊnd/', 'sân chơi'], ['ice cream', '/ˈaɪs kriːm/', 'kem'], ['childhood', '/ˈtʃaɪldhʊd/', 'tuổi thơ']] },
  national: { sign: 'NATIONAL DAY', tune: 'fair',
    hello: [['Happy National Day!', 'Mừng ngày Quốc khánh!'], ['The flags look great in the sun!', 'Cờ bay dưới nắng đẹp quá!']],
    words: [['independence', '/ˌɪndɪˈpendəns/', 'nền độc lập'], ['flag', '/flæɡ/', 'lá cờ'], ['national anthem', '/ˌnæʃnəl ˈænθəm/', 'quốc ca'], ['declaration', '/ˌdekləˈreɪʃn/', 'bản tuyên ngôn'], ['proud', '/praʊd/', 'tự hào']] },
  moon: { sign: 'MID-AUTUMN FESTIVAL', tune: 'moonlight', night: true,
    hello: [['Happy Mid-Autumn Festival!', 'Chúc mừng Tết Trung thu!'], ['Would you like a piece of mooncake?', 'Bạn ăn một miếng bánh trung thu nhé?']],
    words: [['mooncake', '/ˈmuːnkeɪk/', 'bánh trung thu'], ['star lantern', '/ˈstɑːr ˌlæntərn/', 'đèn ông sao'], ['full moon', '/ˌfʊl ˈmuːn/', 'trăng tròn'], ['procession', '/prəˈseʃn/', 'đoàn rước'], ['pomelo', '/ˈpɑːməloʊ/', 'quả bưởi'], ['legend', '/ˈledʒənd/', 'truyền thuyết']] },
  vnwomen: { sign: "HAPPY WOMEN'S DAY", tune: 'gentle',
    hello: [["Happy Vietnamese Women's Day!", 'Chúc mừng ngày Phụ nữ Việt Nam!'], ['Have you called your mother today?', 'Hôm nay bạn đã gọi cho mẹ chưa?']],
    words: [['lotus', '/ˈloʊtəs/', 'hoa sen'], ['conical hat', '/ˌkɑːnɪkl ˈhæt/', 'nón lá'], ['gratitude', '/ˈɡrætɪtuːd/', 'lòng biết ơn'], ['graceful', '/ˈɡreɪsfl/', 'duyên dáng'], ['dedication', '/ˌdedɪˈkeɪʃn/', 'sự tận tụy']] },
  teachers: { sign: "HAPPY TEACHERS' DAY", tune: 'gentle',
    hello: [["Happy Teachers' Day!", 'Chúc mừng ngày Nhà giáo!'], ['A good teacher changes your life!', 'Một người thầy giỏi thay đổi cả đời bạn!']],
    words: [['mentor', '/ˈmentɔːr/', 'người dìu dắt'], ['inspire', '/ɪnˈspaɪər/', 'truyền cảm hứng'], ['knowledge', '/ˈnɑːlɪdʒ/', 'kiến thức'], ['graduate', '/ˈɡrædʒueɪt/', 'tốt nghiệp'], ['chalkboard', '/ˈtʃɔːkbɔːrd/', 'bảng viết phấn']] },
  noel: { sign: 'MERRY CHRISTMAS', tune: 'bells',
    hello: [['Merry Christmas!', 'Giáng sinh an lành!'], ['It finally feels like winter!', 'Cuối cùng cũng có không khí mùa đông!']],
    words: [['ornament', '/ˈɔːrnəmənt/', 'đồ trang trí cây thông'], ['reindeer', '/ˈreɪndɪr/', 'tuần lộc'], ['sleigh', '/sleɪ/', 'xe trượt tuyết'], ['snowman', '/ˈsnoʊmæn/', 'người tuyết'], ['stocking', '/ˈstɑːkɪŋ/', 'tất treo đựng quà'], ['wreath', '/riːθ/', 'vòng lá treo cửa']] },
};

/** Khoảng ngày treo trang trí của một sự kiện đã có năm, xem inYear trong js/festivals.js. */
export function decorSpan({ id, start, end }) {
  const [lead, tail] = LONGER[id] ?? [LEAD, TAIL];
  return [addDays(start, -lead), addDays(end, tail)];
}
/** Sự kiện mà thị trấn trang trí trong ngày này, hoặc undefined. Trùng nhau thì chọn sự kiện đang mở, rồi tới sự kiện vừa qua, rồi sự kiện sắp tới. */
export function decorOn(day) {
  const rank = ({ start, end, main }) => (day > end ? 1000 : day < start ? 2000 : 0) + Math.abs(daysTo(day, main));
  return festsIn(addDays(day, -20), addDays(day, 20)).filter((fest) => { const [from, to] = decorSpan(fest); return from <= day && day <= to; }).sort((a, b) => rank(a) - rank(b))[0];
}
/** Sự kiện để xem thử, của lần gần nhất sắp tới. Mã lạ thì trả về undefined. */
export const decorFor = (id, day) => (FESTIVALS.some((fest) => fest.id === id) ? comingFests(day).find((fest) => fest.id === id) : undefined);

/** Lời chào ngày lễ của người thứ `n`: { en, vi, word: [từ, phiên âm, nghĩa] }. */
export function greetingOf({ id }, n) {
  const { hello, words } = TOWN_FESTS[id];
  const [en, vi] = hello[n % hello.length];
  return { en, vi, word: words[n % words.length] };
}

/* ---------- Ba công tắc, lưu riêng trên từng máy ---------- */

const KEYS = { decor: 'toeic.town.decor', air: 'toeic.town.air', music: 'toeic.town.music' };
/** `decor`: đồ trang trí, `air`: tuyết, pháo hoa và các thứ bay hay nhấp nháy, tắt đi cho đỡ tốn pin, `music`: nhạc ngày lễ trong thị trấn. */
export const festOn = (what) => localStorage.getItem(KEYS[what]) !== 'off';
export const setFestOn = (what, on) => localStorage.setItem(KEYS[what], on ? 'on' : 'off');
/** Bộ đang treo trong ngày này, tính cả công tắc. */
export const townFest = (day) => (festOn('decor') ? decorOn(day) : undefined);

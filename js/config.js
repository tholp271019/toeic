// Các giá trị cấu hình của app. Đổi ở đây, không cần sửa nơi khác.

// Phiên bản hiện trên màn hình. Đăng bản mới thì tăng cùng với CACHE trong sw.js, có bài test so hai chỗ.
export const VERSION = 'v62';

// Nguồn dữ liệu mặc định: file index liệt kê các phần (đường dẫn tương đối hoặc URL đầy đủ).
export const DEFAULT_INDEX_URL = 'data/index.json';
// Danh sách giftcode, tạo bằng trang quan-ly/ trên máy tính. `GIFT`: mức cao nhất của mỗi loại quà trong một mã, để gõ thừa số 0 thì biết ngay.
export const GIFT_URL = 'data/giftcodes.json';
export const GIFT = { gold: 100_000, gems: 10_000, tickets: 1000 };

// Lịch ôn theo đường cong quên, xem js/memory.js.
export const KEEP_RECALL = 0.9;           // ôn lại khi khả năng nhớ giảm còn 90%
export const MAX_WAIT_DAYS = 180;         // không để từ nào quá nửa năm mới gặp lại
export const FORGOT_MINUTES = 10;         // "Quên": gặp lại sau vài phút
export const LEVEL_DAYS = [7, 21, 60];    // nhớ được từ 7, 21, 60 ngày trở lên là mức 3, 4, 5
export const MASTERED_BOX = 4;            // từ mức này trở lên tính là "đã thuộc"

/* ---------- Chuỗi ngày, nhiệm vụ, thưởng ---------- */

export const DAY_MOVES = 10;              // số lượt học để một ngày được tính vào chuỗi
export const DAY_GOLD = 100;              // vàng tối đa mỗi ngày từ các lượt học, chưa tính nhiệm vụ
// Nói thử, xem js/view-say.js. `gold`: vàng cho mỗi từ hoặc câu đọc đúng, mỗi ngày tính `daily` lần. Còn lại là số mili giây tối đa của một đoạn ghi, theo số chữ.
export const TALK = { gold: 1, daily: 10, shortest: 3000, perLetter: 120, longest: 12000 };
export const MOVE_GOLD = { card: 1, quiz: 2, drill: 2 }; // vàng cho mỗi thẻ, mỗi câu quiz đúng, mỗi bài luyện tập đúng
export const QUEST_GOLD = { review: 30, fresh: 30, quiz: 25, drill: 20, fixed: 30, moves: 20, hear: 25, combo: 25, kind: 25, race: 20, errand: 30, fight: 40 };
// `tickets`: số vé quay thưởng trong rương, xem js/gacha.js. Vé chỉ có được nhờ học, không bán.
export const DAY_CHEST = { gold: [15, 40], gems: [1, 3], tickets: 2 }; // xong cả ba nhiệm vụ trong ngày
export const STEP_GOLD = 20;              // mỗi bước của chuỗi nhiệm vụ tuần
export const CHAIN_CHEST = { gold: [80, 160], gems: [8, 20], tickets: 5 }; // xong cả chuỗi
export const WEEK_DAYS = 5;               // học đủ số ngày này trong tuần
// Số kim cương trong rương: [ít nhất, nhiều nhất]. Mở ra mới biết được bao nhiêu.
export const WEEK_CHEST = { gems: [1, 10], tickets: 4 };   // học đủ tuần
export const SUNDAY_CHEST = { gems: [1, 10], tickets: 3 }; // xong nhiệm vụ Chủ nhật
export const STREAK_TICKETS = 5;           // mỗi cột mốc chuỗi ngày
export const MILESTONES = [[3, [1, 10]], [7, [1, 10]], [14, [5, 15]], [30, [10, 30]], [60, [15, 45]], [100, [25, 75]], [200, [40, 120]], [365, [60, 180]]]; // [số ngày, kim cương trong rương]
export const SUNDAY_QUESTS = { moves: 40, quiz: 20, hear: 10, drill: 20 }; // đích của các nhiệm vụ Chủ nhật
// Bài kiểm tra ngày cuối tháng: số câu mỗi part, phải đúng nhiều hơn tỉ lệ `pass`, và phần thưởng trong rương.
export const EXAM = { each: 5, pass: 0.7, gold: [50, 100], gems: [5, 10], tickets: 5 };
// Đề TOEIC Listening & Reading hiện nay: số câu mỗi part, và số phút của từng phần. https://www.iibc-global.org/english/toeic/test/lr/about/format.html
export const TOEIC = { part1: 6, part2: 25, part3: 39, part4: 30, part5: 30, part6: 16, part7: 54 };
export const MOCKS = {
  // Bài ngắn có `total` câu: mỗi part nhiều nhất chừng này câu và giữ trọn đoạn nghe, đoạn văn; part `filler` góp cho đủ. Nghe và đọc chung một đồng hồ.
  // 20 phút là đúng nhịp của đề thật: nghe 27 giây một câu, đọc 45 giây một câu.
  short: { title: 'Thi ngắn 7 Part', total: 30, parts: { part1: 3, part2: 5, part3: 3, part4: 3, part6: 4, part7: 6 }, filler: 'part5', minutes: { all: 20 } },
  // `real`: như trong phòng thi. Băng nghe tự chạy, đồng hồ không dừng khi thoát ra, phiếu tô đủ 200 câu.
  full: { title: 'Cả đề 120 phút', parts: TOEIC, minutes: { listening: 45, reading: 75 }, real: true },
  part5: { title: 'Part 5 bấm giờ', parts: { part5: 30 }, minutes: { reading: 10 } }, // đã thay bằng bài ngắn; giữ lại để xem kết quả cũ và làm nốt bài dở
};
// Băng nghe của bài thi thật, tính bằng giây: thời gian chọn đáp án ở Part 1, 2 (short), Part 3, 4 (talk) và câu xem hình (graphic). `spare`: băng dài hơn 45 phút thì được chạy thêm tới chừng này để không mất câu cuối.
// `start`: chờ ở đầu mỗi part khi gói sách không có lời dẫn. `pace`: số từ đọc trong một giây, để chừa giờ khi gói không có tiếng đọc câu hỏi.
export const TAPE = { short: 5, talk: 8, graphic: 12, start: 10, pace: 2.6, spare: 240 };
export const MOCKS_KEPT = 40;              // mỗi loại đề giữ lại chừng này lần thi để xem
export const SHORT_REST = 7;               // bài ngắn tránh các câu vừa làm trong chừng này ngày, khi còn câu khác
export const PACE = { part5: 25, part6: 35, part7: 60 }; // số giây nên dành cho một câu, để kịp giờ khi thi thật
// Thưởng theo mốc điểm của cả đề 120 phút, mỗi mốc một lần. `set`: kèm cả một bộ đồ, xem PERFECT trong js/gear.js. PEAK_AGAIN: đạt lại mốc cũ.
export const PEAKS = [
  [450, { gold: [100, 200], gems: [10, 20], tickets: 5 }],
  [550, { gold: [150, 300], gems: [15, 25], tickets: 8 }],
  [650, { gold: [200, 400], gems: [20, 35], tickets: 12 }],
  [750, { gold: [300, 500], gems: [30, 50], tickets: 18 }],
  [850, { gold: [500, 800], gems: [50, 80], tickets: 25 }],
  [990, { gold: [2000, 2000], gems: [200, 200], tickets: 100, set: 'perfect' }],
];
export const PEAK_AGAIN = { gold: [50, 100], gems: [5, 10], tickets: 5 };
export const MOCK_FRESH = 140;             // đề phải có chừng này câu mới (chưa làm trong FRESH_DAYS ngày) thì điểm mới tính vào mốc
export const TARGET = 700;                // điểm muốn đạt
export const SCORE_MIN = 20;              // mỗi phần nghe, đọc cần chừng này câu trong tuần thì mới ước tính điểm
export const FRESH_DAYS = 30;             // câu làm lại sớm hơn mức này không tính vào điểm ước tính, vì còn nhớ đáp án
export const PART_DAYS = 28;              // số ngày gần đây dùng để tìm part yếu
export const PART_MIN = 10;               // mỗi part cần chừng này câu thì mới so được
export const REDO_DAILY = 10;             // số câu trong sổ lỗi sai làm lại mỗi ngày
export const HITS = 3;                    // câu từng làm sai phải đúng liên tiếp chừng này lần mới ra khỏi sổ
export const REDO_HURT = 7;               // trong số câu làm lại mỗi ngày, ưu tiên tối đa chừng này câu đã đúng lại một, hai lần
export const PLAN = { words: 20, weak: 20, listen: 20 }; // số phút mỗi phần của kế hoạch trong ngày
// Điểm kinh nghiệm cho mỗi câu đúng, mỗi bài luyện từ đúng, mỗi phút học, và lần đầu xong một nhiệm vụ ở TOEIC Town. Cấp n cần (n - 1)² × XP_STEP điểm.
export const XP = { right: 10, drill: 5, minute: 5, errand: 30 };
export const XP_STEP = 250;
export const LEVEL_MARKS = [[5, 400], [10, 500], [15, 600], [20, 700]]; // [cấp, mốc điểm TOEIC], qua mốc thì được rương
export const LEVEL_CHEST = { gems: [10, 30], tickets: 5 };
// Đánh boss, luật ở js/fight.js. `hits`: sát thương của câu đúng thứ 1, 2, 3… liên tiếp, `rage`: máu còn chừng này phần thì boss dùng chiêu,
// `size`: số câu tối đa, `shieldSize`: có khiên thì thêm chừng này câu. Vàng và kim cương là khoảng trong rương.
export const BOSS = {
  size: 12, life: 120, hearts: 3, hits: [10, 12, 14, 16, 18, 20], rage: 0.5, shieldSize: 2, gold: [20, 50], gems: [1, 5], tickets: 3,
  hard: { size: 14, life: 150, gold: [40, 100], gems: [5, 12], tickets: 5 },
  week: { least: 6, gold: [30, 60], gems: [3, 8], tickets: 4 }, // cần ít nhất `least` câu từng làm sai
};
// Boss của từng bài ngữ pháp, ở Tháp Ngữ pháp. `open`: làm chừng này câu của bài thì cửa mở, `seconds`: thời gian cho mỗi câu khi boss dùng chiêu.
export const LESSON_BOSS = { open: 10, seconds: 30, gold: [10, 30], gems: [1, 3], tickets: 2 };
// TOEIC Dungeon, luật ở js/dungeon.js. `ask`: số câu một con quái hỏi, phải đúng hết mới thắng.
// Mỗi tầng: `maze` là số ngách ngang và dọc, `loops` là số chỗ đục thông để có thêm lối vòng, `rooms` là số phòng rộng. `foes` là số quái chặn đường tới rương lớn [ít nhất, nhiều nhất], `kinds` là các loài có thể gặp (xem CAVE_FOES trong js/bosses.js), `gold` là vàng mỗi con rơi ra,
// `chest` là rương lớn cuối tầng, `boss` là con canh rương đó, hỏi nhiều câu hơn và khó hơn. Rương phụ ở các ngõ cụt: `free` là rương không ai canh, `held` là rương có quái canh, mỗi loại { count, chest }.
export const DUNGEON = {
  ask: 3,
  free: 2, cost: 5, // mỗi ngày mấy chuyến miễn phí, rồi mỗi chuyến thêm tốn mấy vé quay; phải nhiều hơn số vé trong các rương của một chuyến, không thì đi mãi vẫn lời vé
  mimic: 0.5, // cơ hội để một rương phụ có quái canh ở mỗi tầng là rương giả
  floors: [
    { name: 'Hang Rêu', maze: [6, 7], loops: 3, rooms: 1, foes: [2, 2], kinds: ['slime', 'shroom', 'bat', 'spider', 'snail'], gold: 5, chest: { gold: [15, 30], tickets: 1 },
      free: { count: 2, chest: { gold: [5, 10] } }, held: { count: 1, chest: { gold: [10, 20], gems: [1, 1] } } },
    { name: 'Hang Pha Lê', maze: [7, 7], loops: 4, rooms: 2, foes: [2, 3], kinds: ['bat', 'ghost', 'bones', 'crab', 'watcher'], gold: 8, chest: { gold: [30, 60], gems: [1, 2], tickets: 1 },
      free: { count: 2, chest: { gold: [8, 15] } }, held: { count: 2, chest: { gold: [15, 30], gems: [1, 1] } } },
    { name: 'Hang Dung Nham', maze: [7, 8], loops: 4, rooms: 2, foes: [2, 3], kinds: ['bones', 'imp', 'golem', 'worm', 'knight'], gold: 12, boss: { kind: 'drake', ask: 5, gold: 25 }, chest: { gold: [60, 120], gems: [2, 5], tickets: 2 },
      free: { count: 2, chest: { gold: [10, 20] } }, held: { count: 3, chest: { gold: [20, 40], gems: [1, 2] } } },
  ],
};
export const CANDY_TURNS = 3; // kẹo ngủ: boss không dùng chiêu trong chừng này câu
export const BLITZ = { seconds: 60, min: 30 }; // Đấu nhanh Part 5, cần ít nhất `min` câu trên máy
export const CLEAN_MIN = 30;              // huy hiệu Sạch lỗi: phải làm ít nhất chừng này câu của part
export const FAST = { speed: 1.25, run: 10 }; // huy hiệu nghe nhanh: tốc độ, và số câu đúng liên tiếp
// TOEIC Town. `size`: số từ hoặc câu lẻ của một nhiệm vụ, `least`: ít hơn thì gộp vào nhiệm vụ trước, `pass`: tỉ lệ đúng để qua,
// `gate`: số nhiệm vụ để được thẻ mở khu kế tiếp, `sideDays`: câu sai sau chừng này ngày thì thành nhiệm vụ phụ.
export const TOWN = { size: 6, least: 3, pass: 2 / 3, gate: 4, sideDays: 3 };
// Truyện tuần ở TOEIC Town: `xp` điểm kinh nghiệm trong tuần thì mở một chương, gấp đôi thì mở thêm chương còn nợ, tối đa `perWeek` chương một tuần.
export const STORY = { xp: 600, perWeek: 2 };
export const CHAPTER_CHEST = { gold: [30, 60], gems: [2, 5], tickets: 2 };
export const EVENT_CHEST = { gold: [20, 50], gems: [1, 2], tickets: 1 }; // chuyện bất ngờ trong ngày
export const PLACE_CHEST = { gold: [30, 60], gems: [2, 4], tickets: 1 }; // lần đầu xong mỗi việc ở một nơi vào được, xem js/town-places.js
// Tình bạn. Điểm cho mỗi lần trò chuyện, đáp đúng, giúp xong một việc, đáp đúng một câu trong truyện, trả đồ thất lạc.
// `hearts`: số điểm để có 1, 2, 3… tim, `gifts`: vàng tặng ở từng mức, `photo`: mức được tặng ảnh.
export const FRIEND = { chat: 1, chatRight: 2, errand: 1, reply: 2, found: 3, hearts: [4, 10, 20, 34, 50], gifts: [30, 50, 80, 120, 200], photo: 3 };
// Quay thưởng. `ODDS`: tỉ lệ phần trăm của từng bậc, 'helper' là vật phẩm đánh boss. Cứ `PITY` lần thì chắc chắn có món hiếm trở lên, cứ `LEGEND_PITY` lần thì chắc chắn có một món huyền thoại.
// `SPARE`: nhận thay khi bậc đó không còn món mới. `SET_CHEST`: rương khi đủ một bộ, `EPIC_CHEST`: khi đủ một bộ sử thi, `LEGEND_CHEST`: khi đủ một bộ huyền thoại.
export const FIRST_TICKETS = 3;            // tặng để quay thử
export const ODDS = { common: 54, helper: 17, rare: 22, epic: 6, legend: 1 };
export const PITY = 10;
export const LEGEND_PITY = 100;
export const EPIC_PITY = 30; // cứ chừng này lần thì chắc chắn có một món sử thi
export const EVENT_ODDS = { epic: 2, legend: 5 }; // trong sự kiện ngày lễ, tỉ lệ của bậc này nhân lên mấy lần; phần tăng thêm lấy từ bậc thường
export const SPARE = { helper: { gold: 40 }, common: { gold: 40 }, rare: { gems: 4 }, epic: { gems: 12 }, legend: { gems: 60 } };
export const SET_CHEST = { gold: [100, 200], gems: [10, 20], tickets: 5 };
export const EPIC_CHEST = { gold: [250, 400], gems: [25, 40], tickets: 7 };
export const SKILL_CHEST = { gold: [250, 400], gems: [25, 40] }; // đủ một bộ kỹ năng; không có vé, vì kỹ năng mua được mà vé thì không bán
export const SKILL_PRICES = { common: [300, 'gold'], rare: [800, 'gold'], epic: [80, 'gem'], legend: [250, 'gem'] };
// Chiêu cuối: cứ `every` câu đúng liên tiếp thì tung một lần, đòn đó mạnh gấp `force` lần.
export const ULT = { every: 5, force: 2, price: [500, 'gem'] };
export const LEGEND_CHEST = { gold: [500, 800], gems: [50, 80], tickets: 10 };
// Sự kiện ngày lễ, xem js/festivals.js. `day`: rương mỗi ngày học đủ DAY_MOVES lượt, `chest`: rương khi qua đủ các mốc, `again`: vàng nhận thay cho món đã có từ năm trước.
export const FEST = { day: { gold: [10, 30], tickets: 2 }, chest: { gold: [100, 200], gems: [10, 20], tickets: 8 }, again: 100 };
// Lộ trình 0 → 990, xem js/road.js. Số từ và số câu của mỗi tuần trong một màn; `single`: đoạn văn có nhiều câu hơn mức này là bài nhiều đoạn.
export const ROAD = {
  words: 60, parts: { part1: 10, part2: 20, part3: 18, part4: 18, part5: 40, part6: 16, part7: 20 }, listening: 40, single: 4, fix: 10, weak: 20,
  today: { lesson: 10, practice: 20 }, // số câu mỗi ngày của phần ngữ pháp và phần luyện Part
  levelChest: { gold: [30, 60], gems: [2, 5], tickets: 2 }, stageChest: { gold: [400, 600], gems: [40, 60], tickets: 15 },
};
// Khu rừng: cây mọc từ từ mới và lớn theo chuỗi ngày.
export const TREE_WORDS = 10;             // số từ mới để trồng được một cây
export const GROW_DAYS = 5;               // số ngày chuỗi để cây lớn thêm một mức
export const TREE_LEVELS = 6;             // mức trưởng thành, tức là sau 30 ngày chuỗi
export const NEW_GOALS = [5, 10, 15, 20, 30]; // các mức chọn cho số từ mới mỗi ngày
export const NEW_GOAL = 10;
export const LEARNED_MIN = 5;             // số từ đã học tối thiểu để có nhiệm vụ hỏi về từ đã học
// Ba nhiệm vụ một ngày chỉ chừng 10 phút, nên ôn và học từ mới có mức tối đa. Phần còn lại vẫn có ở trang Học.
export const REVIEW_QUEST_MAX = 20;
export const FRESH_QUEST_MAX = 10;
export const FREEZE = { price: 200, coin: 'gold', max: 2 }; // giá các món khác nằm trong js/wares.js

export const CARDS_PER_SESSION = 20;
export const QUESTIONS_PER_SESSION = 20;
export const PRACTICE_SIZE = 10; // số câu trong một lượt luyện tập
export const JUDGE = { size: 20, seconds: 7 }; // Đúng hay sai: số câu một lượt, và số giây cho mỗi câu
export const FLIP = { pairs: 6, boards: 2, turns: 15 }; // Lật thẻ: số cặp mỗi bàn, số bàn, và số lần lật (hai thẻ một lần) để được tính là qua
export const COMBO = 5; // đúng liền chừng này bài là một lần tính cho nhiệm vụ
export const MATCH_PAIRS = 5;    // số cặp trong một bảng nối
export const MATCH_BOARDS = 4;   // số bảng khi chỉ luyện nối cặp

/* ---------- Tạo từ PDF bằng Gemini ---------- */

// Đổi model ở đây. Danh sách model: https://ai.google.dev/gemini-api/docs/models
// App dùng model đầu tiên; khi model đó quá tải hoặc hết hạn mức ngày thì chuyển sang model kế tiếp.
export const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
export const GEMINI_THINKING = 'medium';        // low | medium | high
export const GEMINI_MAX_OUTPUT_TOKENS = 65536;  // giới hạn của model, tính cả phần suy nghĩ
export const PDF_RESOLUTION = 'high';           // low | medium | high: càng cao càng đọc rõ chữ nhỏ, càng tốn token
export const PAGES_PER_UNIT = 10;               // số trang mặc định cho mỗi lần gửi Gemini
export const PDF_MAX_MB = 50;                   // giới hạn của Gemini cho một file PDF

export const RETRY_LIMIT = 6;                          // số lần thử tối đa cho mỗi yêu cầu
export const RETRY_WAITS = [10, 20, 40, 60, 60];       // giây chờ khi Gemini không nói rõ cần chờ bao lâu
export const RETRY_MAX_WAIT = 180;                     // Gemini bảo chờ lâu hơn mức này thì dừng hẳn
export const REQUEST_TIMEOUT_MINUTES = 4;               // chờ một nhóm trang lâu hơn mức này thì coi như model quá tải
export const UPLOAD_TIMEOUT_MINUTES = 15;

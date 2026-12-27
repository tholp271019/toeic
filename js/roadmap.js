// Dữ liệu lộ trình TOEIC 0 → 990: 4 chặng, mỗi chặng gồm nhiều màn. Chỉ có dữ liệu, luật nằm ở js/road.js.
// `content` là việc của màn. " x4" ở cuối: làm bốn lần, bốn đề hoặc bốn boss. Các việc:
//   vocab:600:1-100       từ thứ 1 tới 100 của chặng 1        vocab:new        từ mới của chặng
//   bigstep1:part2, part5 câu của một part, ưu tiên sách đó    bigstep1:listening  cả bốn part nghe
//   part7:single, part7:multi  bài đọc một đoạn, nhiều đoạn    basics           Part 5 mức nền
//   bigstep2:paper, ets:paper  cả đề trong sách                grammar:20       bài ngữ pháp 20 (gặp lại thì phải đúng 80%)
//   grammar:weak, mistakes     ngữ pháp yếu, sổ lỗi sai        boss:part, boss:lesson, boss:tower   đánh boss
//   short_test, full_test      thi thử, hoặc cửa qua chặng nếu ở màn cuối
//   phonics                    cả gói bài phát âm, xong bài này mở bài kế
//   dictation, shadowing, reading   app chưa có, hiện "Sắp có"

/** Bài học mỗi ngày: số phút của từng phần. Chủ nhật chỉ ôn nhẹ. */
export const DAILY = { review: 10, words: 15, grammar: 15, practice: 20 };
export const LIGHT = { review: 10, town: 10 };

export const STAGES = [
  {
    from: 0, to: 350, weeks: 12, title: 'Nền tảng', goal: 'Nghe được âm tiếng Anh, biết 600 từ thường gặp, hiểu câu ngắn một mệnh đề.',
    levels: [
      { weeks: [1, 2], focus: 'Phát âm 44 âm, nguyên âm dài ngắn, âm cuối s/ed', tasks: ['100 từ đầu', 'Part 1 tranh dễ'], content: ['phonics', 'vocab:600:1-100', 'bigstep1:part1'] },
      { weeks: [3, 4], focus: 'Câu cơ bản, to be, số nhiều', tasks: ['100 từ tiếp', 'Part 1'], content: ['basics', 'vocab:600:101-200', 'bigstep1:part1'] },
      { weeks: [5, 6], focus: 'Hiện tại và quá khứ đơn', tasks: ['100 từ tiếp', 'Part 2 Who/Where/When'], content: ['grammar:1', 'grammar:3', 'vocab:600:201-300', 'bigstep1:part2'] },
      { weeks: [7, 8], focus: 'Danh từ, mạo từ, đại từ', tasks: ['100 từ tiếp', 'Part 2 What/Why/How'], content: ['grammar:10', 'grammar:11', 'grammar:12', 'vocab:600:301-400', 'bigstep1:part2'] },
      { weeks: [9, 10], focus: 'Tính từ, trạng từ, giới từ', tasks: ['100 từ tiếp', 'Part 5 chọn từ loại'], content: ['grammar:14', 'grammar:16', 'vocab:600:401-500', 'part5'] },
      { weeks: [11], focus: 'Tương lai, ôn sổ lỗi', tasks: ['100 từ cuối', 'Boss ngữ pháp các bài đã học'], content: ['grammar:5', 'vocab:600:501-600', 'boss:lesson x4', 'mistakes'] },
      { weeks: [12], focus: 'Kiểm tra qua chặng', tasks: ['Bài thi ngắn 7 Part, hai lần'], content: ['short_test'] },
    ],
    gate: { kind: 'short', times: 2, listening: 50, reading: 35, words: 500 },
  },
  {
    from: 350, to: 550, weeks: 16, title: 'Vững cơ bản', goal: 'Nắm đủ các thì và từ loại, nghe ý chính hội thoại ngắn, đọc email và thông báo một đoạn.',
    levels: [
      { weeks: [1, 2], focus: 'Hiện tại hoàn thành, tổng hợp thì', tasks: ['Part 2 các bẫy', '60 từ mỗi tuần'], content: ['grammar:2', 'grammar:7', 'bigstep1:part2', 'vocab:new'] },
      { weeks: [3, 4], focus: 'to V, V-ing, động từ khuyết thiếu', tasks: ['Part 3 hội thoại ngắn, đọc câu hỏi trước'], content: ['grammar:8', 'grammar:9', 'bigstep1:part3', 'vocab:new'] },
      { weeks: [5, 6], focus: 'Bị động, hòa hợp chủ ngữ', tasks: ['Part 5, 20 câu mỗi ngày'], content: ['grammar:17', 'grammar:18', 'part5', 'vocab:new'] },
      { weeks: [7, 8], focus: 'Câu hỏi, so sánh', tasks: ['Part 4 thông báo, tin nhắn thoại'], content: ['grammar:13', 'grammar:15', 'bigstep1:part4', 'vocab:new'] },
      { weeks: [9], focus: 'Kiểm tra giữa chặng', tasks: ['Bài thi ngắn 7 Part, chép lỗi'], content: ['short_test', 'mistakes'] },
      { weeks: [10, 11], focus: 'Quá khứ và tương lai hoàn thành', tasks: ['Part 7 bài đọc một đoạn'], content: ['grammar:4', 'grammar:6', 'part7:single', 'vocab:new'] },
      { weeks: [12, 13], focus: 'Ôn bài 10–16 với câu khó', tasks: ['Part 6 và Part 1 bẫy'], content: ['grammar:10', 'grammar:11', 'grammar:12', 'grammar:13', 'grammar:14', 'grammar:15', 'grammar:16', 'part6', 'bigstep1:part1'] },
      { weeks: [14, 15], focus: 'Ôn tổng hợp, boss các Part', tasks: ['Bài nghe Big Step 1 theo Part'], content: ['boss:part x7', 'bigstep1:listening'] },
      { weeks: [16], focus: 'Kiểm tra qua chặng', tasks: ['Hai đề thi thử đầy đủ 120 phút'], content: ['full_test'] },
    ],
    gate: { kind: 'full', times: 2, score: 550, listening: 65, reading: 55, part5: 60 },
  },
  {
    from: 550, to: 750, weeks: 20, title: 'Tăng tốc', goal: 'Hiểu câu dài có mệnh đề, nhận ra câu nói lại bằng từ khác, làm xong 200 câu đúng giờ.',
    note: 'Chia giờ phần đọc: Part 5 mười phút, Part 6 tám phút, Part 7 năm mươi bảy phút.',
    levels: [
      { weeks: [1, 2], focus: 'Mệnh đề quan hệ và rút gọn', tasks: ['Part 3 câu hỏi có bảng biểu'], content: ['grammar:20', 'grammar:21', 'bigstep2:part3', 'vocab:new'] },
      { weeks: [3, 4], focus: 'Mệnh đề trạng ngữ, liên từ', tasks: ['Part 5 liên từ và giới từ'], content: ['grammar:23', 'grammar:24', 'part5', 'vocab:new'] },
      { weeks: [5, 6], focus: 'Điều kiện, mệnh đề danh ngữ', tasks: ['Part 4 câu hỏi ý ngầm'], content: ['grammar:19', 'grammar:22', 'bigstep2:part4', 'vocab:new'] },
      { weeks: [7, 8], focus: 'Phân từ, giả định', tasks: ['Part 6 câu chèn'], content: ['grammar:25', 'grammar:26', 'bigstep2:part6', 'vocab:new'] },
      { weeks: [9, 10], focus: 'Cách nói lại bằng từ khác, cặp từ đồng nghĩa', tasks: ['Part 7 bài hai đoạn'], content: ['bigstep2:part7', 'vocab:new'] },
      { weeks: [11], focus: 'Kiểm tra giữa chặng', tasks: ['Đề đầy đủ, chép lỗi'], content: ['full_test', 'mistakes'] },
      { weeks: [12, 13, 14], focus: 'Ôn ngữ pháp yếu theo sổ lỗi', tasks: ['Part 7 nhiều đoạn, bấm giờ'], content: ['mistakes', 'grammar:weak', 'part7:multi'] },
      { weeks: [15, 16, 17], focus: 'Luyện đề theo phần', tasks: ['Mỗi hai tuần một đề đầy đủ', 'Boss Tháp Ngữ pháp'], content: ['full_test x2', 'boss:tower x10'] },
      { weeks: [18, 19], focus: 'Nghe chép chính tả một đoạn Part 3 mỗi ngày', tasks: ['Actual Test trong Big Step'], content: ['dictation', 'bigstep2:paper'] },
      { weeks: [20], focus: 'Kiểm tra qua chặng', tasks: ['Hai đề đầy đủ 120 phút'], content: ['full_test'] },
    ],
    gate: { kind: 'full', times: 2, score: 750, listening: 80, reading: 70, guesses: 5 },
  },
  {
    from: 750, to: 990, weeks: 24, title: 'Về đích', goal: 'Gần như không sai phần nghe, đọc kịp 54 câu Part 7 và còn thời gian dò lại.',
    levels: [
      { weeks: [1, 2, 3, 4], focus: 'Từ khó, từ nhiều nghĩa', tasks: ['Part 7 nhiều đoạn mỗi ngày, bấm giờ'], content: ['vocab:new', 'part7:multi'] },
      { weeks: [5, 6, 7, 8], focus: 'Nhại theo Part 3 và 4, nhiều giọng', tasks: ['Mỗi tuần một đề đầy đủ'], content: ['shadowing', 'full_test x4'] },
      { weeks: [9, 10, 11, 12], focus: 'Từ gần nghĩa Part 5', tasks: ['Actual Test trong Big Step 3'], content: ['part5', 'bigstep3:paper x2'] },
      { weeks: [13, 14, 15, 16], focus: 'Ôn sổ lỗi theo nhóm', tasks: ['Mỗi tuần một đề, làm lại câu sai sau ba ngày'], content: ['mistakes', 'full_test x4'] },
      { weeks: [17, 18, 19, 20], focus: 'Đọc thêm tiếng Anh thật', tasks: ['Đề mới nhất của ETS'], content: ['reading', 'ets:paper x2'] },
      { weeks: [21, 22, 23, 24], focus: 'Luyện cả đề như thi thật', tasks: ['Mỗi tuần hai đề, không nghe lại'], content: ['full_test'] },
    ],
    gate: { kind: 'full', times: 3, score: 900, listening: 93, reading: 90 },
  },
];

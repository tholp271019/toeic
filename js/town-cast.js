// TOEIC Town: các khu, nhân vật và bảng tin. Câu hỏi không nằm ở đây, chúng được sinh từ dữ liệu trong js/town.js.

/** `pass`: thẻ cần có để vào khu. `from`: làm việc ở các khu này thì được thẻ, `by`: người báo tin. */
export const ZONES = {
  office: { name: 'Khu văn phòng' },
  food: { name: 'Khu nhà hàng' },
  city: { name: 'Khu trung tâm' },
  airport: {
    name: 'Sân bay',
    pass: {
      title: 'Thẻ vào sân bay', from: ['office', 'food'], by: 'linda',
      en: 'You have been a great help! I left an airport pass in your bag. Marco is waiting at the service desk.',
      vi: 'Bạn giúp được nhiều việc quá! Mình để thẻ vào sân bay trong túi của bạn rồi. Marco đang đợi ở quầy dịch vụ.',
    },
  },
  hotel: {
    name: 'Khách sạn Harbor',
    pass: {
      title: 'Thẻ khách sạn Harbor', from: ['airport'], by: 'marco',
      en: 'Thanks to you, everything is running on time. Take this key card. Grace needs a hand at the Harbor Hotel.',
      vi: 'Nhờ bạn mà mọi việc đều đúng giờ. Cầm thẻ này nhé, Grace ở khách sạn Harbor đang cần người giúp.',
    },
  },
};

/**
 * `topics`: tên bài có một trong các từ này thì bài thuộc về nhân vật đó. Dấu * cuối từ: phía sau còn chữ cũng nhận.
 * `hello`: các lời nhờ việc, `thanks`: lời cảm ơn khi xong việc.
 */
export const PEOPLE = [
  {
    id: 'linda', name: 'Linda', role: 'Quản lý văn phòng', zone: 'office',
    topics: ['office*', 'compan*', 'business', 'contract*', 'correspondence', 'meeting*', 'committee*', 'department*', 'e-mail*', 'email*', 'letter*', 'memo*', 'computer*', 'electronic*', 'technolog*', 'công ty', 'văn phòng', 'công việc', 'hợp đồng', 'thư tín', 'cuộc họp', 'máy tính', 'công nghệ'],
    look: { skin: '#f0c8a0', hair: '#5a3a22', shirt: '#1f7a8c', pants: '#2d3a4a', long: true, wear: 'blazer' },
    hello: [
      { en: "Good morning! I'm getting the files ready for today. Could you help me with this part?", vi: 'Chào buổi sáng! Mình đang chuẩn bị hồ sơ cho hôm nay. Bạn giúp mình phần này nhé?' },
      { en: 'Our meeting starts soon, and I still need to check these. Do you have a minute?', vi: 'Sắp họp rồi mà mình còn phải kiểm tra mấy mục này. Bạn có rảnh một chút không?' }],
    thanks: { en: "Great work! You'll fit right in here.", vi: 'Làm tốt lắm! Bạn sẽ quen việc ở đây nhanh thôi.' },
  },
  {
    id: 'daniel', name: 'Daniel', role: 'Phòng nhân sự', zone: 'office',
    topics: ['job*', 'recruit*', 'hiring', 'interview*', 'applying', 'salar*', 'benefit*', 'promotion*', 'pension*', 'training', 'personnel', 'career*', 'tuyển dụng', 'phỏng vấn', 'nhân sự', 'tiền lương', 'nghề nghiệp', 'đào tạo', 'xin việc'],
    look: { skin: '#e2b088', hair: '#22242c', shirt: '#6a5acd', pants: '#30364a', wear: 'tie' },
    hello: [
      { en: 'We have several new employees this week. Can you look over the training notes with me?', vi: 'Tuần này có mấy nhân viên mới. Bạn xem lại tài liệu đào tạo cùng tôi được không?' },
      { en: 'Before the interviews begin, I want to be sure these are correct. Could you check them?', vi: 'Trước khi phỏng vấn, tôi muốn chắc là mấy mục này đều đúng. Bạn kiểm tra giúp nhé?' }],
    thanks: { en: "That saves me a lot of time. I'll mention it to your manager.", vi: 'Nhờ bạn mà tôi đỡ được nhiều thời gian. Tôi sẽ nói lại với quản lý của bạn.' },
  },
  {
    id: 'priya', name: 'Priya', role: 'Phòng kế toán', zone: 'office',
    topics: ['bank*', 'account*', 'invest*', 'tax', 'taxes', 'financ*', 'invoice*', 'insurance', 'budget*', 'ngân hàng', 'kế toán', 'tài chính', 'đầu tư', 'thuế', 'hóa đơn', 'bảo hiểm', 'ngân sách', 'bưu điện'],
    look: { skin: '#c68f63', hair: '#1c1512', shirt: '#c2477f', pants: '#3a2a3d', long: true },
    hello: [
      { en: "The numbers are fine, but the wording isn't. Would you mind helping me fix it?", vi: 'Số liệu thì ổn rồi, nhưng câu chữ thì chưa. Bạn sửa giúp mình được không?' },
      { en: 'This report is due by the end of the day. Can you go through these with me?', vi: 'Báo cáo này phải nộp trước cuối ngày. Bạn xem cùng mình mấy mục này nhé?' }],
    thanks: { en: 'Everything adds up now. Thank you!', vi: 'Giờ thì mọi thứ khớp hết rồi. Cảm ơn bạn!' },
  },
  {
    id: 'omar', name: 'Omar', role: 'Phòng tiếp thị', zone: 'office',
    topics: ['market*', 'advertis*', 'warrant*', 'quality', 'product*', 'sales', 'media', 'quảng cáo', 'tiếp thị', 'bảo hành', 'chất lượng', 'sản phẩm', 'kinh doanh', 'bán hàng'],
    look: { skin: '#a8734b', hair: '#17120f', shirt: '#e07a2f', pants: '#3b3a36', beard: true },
    hello: [
      { en: "We're launching a new product next week. Could you help me finish the brochure?", vi: 'Tuần sau chúng tôi ra mắt sản phẩm mới. Bạn giúp tôi hoàn thành tờ giới thiệu nhé?' },
      { en: 'Our customers notice every small mistake. Can you check these before we print?', vi: 'Khách hàng để ý từng lỗi nhỏ. Bạn kiểm tra giúp mấy mục này trước khi in được không?' }],
    thanks: { en: 'Excellent! This is ready to go to the printer.', vi: 'Tuyệt vời! Bản này đem in được rồi.' },
  },
  {
    id: 'rosa', name: 'Rosa', role: 'Chủ nhà hàng', zone: 'food',
    topics: ['restaurant*', 'eating', 'lunch*', 'dinner*', 'breakfast*', 'food*', 'cook*', 'menu*', 'meal*', 'kitchen*', 'nhà hàng', 'ăn uống', 'món ăn', 'nấu ăn', 'đồ uống', 'bữa ăn'],
    look: { skin: '#edbf98', hair: '#8c3b22', shirt: '#f4f1ea', pants: '#7a2f2a', long: true, cap: '#ffffff', tall: true, wear: 'apron' },
    hello: [
      { en: 'Welcome! A large group is coming tonight. Could you help me get everything ready?', vi: 'Chào bạn! Tối nay có một đoàn khách đông. Bạn giúp tôi chuẩn bị nhé?' },
      { en: "The kitchen is busy, and I can't leave. Would you take care of this for me?", vi: 'Bếp đang bận nên tôi không rời ra được. Bạn lo giúp tôi việc này nhé?' }],
    thanks: { en: 'Wonderful! Lunch is on the house today.', vi: 'Tuyệt quá! Bữa trưa hôm nay tôi mời.' },
  },
  {
    id: 'ken', name: 'Ken', role: 'Quản lý cửa hàng', zone: 'food',
    topics: ['shop*', 'store*', 'ordering', 'suppl*', 'inventor*', 'shipping', 'retail*', 'customer*', 'clothes', 'clothing', 'mua sắm', 'cửa hàng', 'đặt hàng', 'kho hàng', 'giao hàng', 'quần áo'],
    look: { skin: '#f3d0a8', hair: '#2a2320', shirt: '#2e8b57', pants: '#394049', cap: '#2e8b57', wear: 'badge' },
    hello: [
      { en: 'A big delivery has just arrived. Can you help me check the list?', vi: 'Vừa có một chuyến hàng lớn tới. Bạn kiểm tra danh sách giúp tôi nhé?' },
      { en: "We're running low on a few items. Let's go over the order form together.", vi: 'Vài mặt hàng sắp hết. Mình cùng xem lại phiếu đặt hàng nhé.' }],
    thanks: { en: 'Perfect. The shelves will be full by tomorrow.', vi: 'Hoàn hảo. Ngày mai là kệ hàng lại đầy.' },
  },
  {
    id: 'hana', name: 'Hana', role: 'Nhà thuốc đầu phố', zone: 'food',
    topics: ['health*', 'doctor*', 'dentist*', 'dental', 'hospital*', 'pharmac*', 'medic*', 'sức khỏe', 'bác sĩ', 'nha khoa', 'bệnh viện', 'nhà thuốc', 'y tế'],
    look: { skin: '#f6d6b8', hair: '#3a2a4a', shirt: '#6fb7c9', pants: '#7fa8b8', long: true, wear: 'coat' },
    hello: [
      { en: 'Hello! These instructions must be clear for every patient. Can you help me check them?', vi: 'Chào bạn! Hướng dẫn này phải thật rõ cho mọi bệnh nhân. Bạn kiểm tra giúp mình nhé?' },
      { en: "It's been a busy morning at the pharmacy. Could you give me a hand?", vi: 'Sáng nay nhà thuốc đông quá. Bạn giúp mình một tay được không?' }],
    thanks: { en: 'Thank you. Remember to get some rest, too!', vi: 'Cảm ơn bạn. Bạn cũng nhớ nghỉ ngơi nhé!' },
  },
  {
    id: 'marco', name: 'Marco', role: 'Quầy dịch vụ sân bay', zone: 'airport',
    topics: ['airline*', 'airport*', 'flight*', 'travel*', 'sân bay', 'chuyến bay', 'du lịch', 'hàng không'],
    look: { skin: '#c99368', hair: '#1e1a17', shirt: '#2b6cb0', pants: '#2d3a4a', cap: '#2b4c7e', wear: 'badge' },
    hello: [
      { en: 'Boarding begins in twenty minutes. Could you help me with these passengers?', vi: 'Hai mươi phút nữa là lên máy bay. Bạn giúp tôi lo cho nhóm hành khách này nhé?' },
      { en: 'The departures board was just updated. Can you check the announcement with me?', vi: 'Bảng giờ khởi hành vừa cập nhật. Bạn kiểm tra thông báo cùng tôi được không?' }],
    thanks: { en: 'Right on time! The flight can leave now.', vi: 'Vừa kịp giờ! Chuyến bay khởi hành được rồi.' },
  },
  {
    id: 'nina', name: 'Nina', role: 'Bến tàu xe', zone: 'airport',
    topics: ['train', 'trains', 'transport*', 'traffic', 'car rental*', 'bus', 'buses', 'taxi*', 'street*', 'road*', 'subway*', 'tàu', 'xe', 'đường phố', 'giao thông'],
    look: { skin: '#e8b78f', hair: '#c9932f', shirt: '#b23a48', pants: '#2f3440', long: true, wear: 'scarf' },
    hello: [
      { en: 'The schedule has changed again. Could you help me update these signs?', vi: 'Lịch chạy lại đổi rồi. Bạn giúp mình cập nhật mấy tấm biển này nhé?' },
      { en: 'Many visitors are asking for directions today. Can you help me answer them?', vi: 'Hôm nay nhiều khách hỏi đường quá. Bạn trả lời giúp mình được không?' }],
    thanks: { en: 'Great! Now nobody will miss their train.', vi: 'Hay quá! Giờ thì không ai lỡ tàu nữa.' },
  },
  {
    id: 'tom', name: 'Tom', role: 'Hướng dẫn viên', zone: 'airport',
    topics: ['tour*', 'sightsee*', 'weather', 'nature', 'landscape*', 'scenery', 'news', 'tham quan', 'phong cảnh', 'thiên nhiên', 'thời tiết', 'tin tức', 'hình ảnh', 'hình'],
    look: { skin: '#f2c9a2', hair: '#a1562b', shirt: '#7a9a3a', pants: '#8a6d45', cap: '#c9a35a' },
    hello: [
      { en: 'My tour group is almost here. Can you help me go over what to say?', vi: 'Đoàn khách của tôi sắp tới rồi. Bạn cùng tôi ôn lại phần giới thiệu nhé?' },
      { en: 'I took a lot of notes on this trip. Would you help me put them in order?', vi: 'Chuyến này tôi ghi chép nhiều lắm. Bạn giúp tôi sắp xếp lại nhé?' }],
    thanks: { en: 'Well done! You could lead the next tour.', vi: 'Giỏi lắm! Chuyến sau bạn dẫn đoàn được đấy.' },
  },
  {
    id: 'grace', name: 'Grace', role: 'Lễ tân khách sạn', zone: 'hotel',
    topics: ['hotel*', 'reservation*', 'renting', 'rent', 'leas*', 'property', 'housing', 'apartment*', 'real estate', 'khách sạn', 'đặt phòng', 'thuê nhà', 'nhà ở', 'bất động sản'],
    look: { skin: '#f1cda6', hair: '#2b2b2b', shirt: '#2f7f73', pants: '#1f2f33', long: true, wear: 'vest' },
    hello: [
      { en: 'Welcome to the Harbor Hotel. Our guests have a few requests. Could you help me?', vi: 'Chào mừng đến khách sạn Harbor. Khách đang có vài yêu cầu, bạn giúp mình nhé?' },
      { en: "I'm preparing a notice for our guests. Can you check it for me?", vi: 'Mình đang soạn thông báo cho khách. Bạn xem lại giúp mình được không?' }],
    thanks: { en: 'Our guests will be very pleased. Thank you!', vi: 'Khách sẽ hài lòng lắm. Cảm ơn bạn!' },
  },
  {
    id: 'victor', name: 'Victor', role: 'Tổ chức sự kiện', zone: 'hotel',
    topics: ['event*', 'conference*', 'convention*', 'exhibit*', 'party', 'ceremon*', 'award*', 'sự kiện', 'hội nghị', 'hội thảo', 'triển lãm', 'tiệc'],
    look: { skin: '#8d5a3a', hair: '#14100e', shirt: '#4a527a', pants: '#1d2030', wear: 'tie' },
    hello: [
      { en: 'The conference opens tomorrow, and the program is not finished. Can you help?', vi: 'Mai hội nghị khai mạc mà chương trình vẫn chưa xong. Bạn giúp tôi được không?' },
      { en: 'Two hundred people have registered. Let me show you what still needs to be done.', vi: 'Có hai trăm người đăng ký rồi. Để tôi cho bạn xem những việc còn lại.' }],
    thanks: { en: 'Everything is ready for the opening. Great job!', vi: 'Mọi thứ đã sẵn sàng cho buổi khai mạc. Làm tốt lắm!' },
  },
  {
    id: 'mei', name: 'Mei', role: 'Câu lạc bộ giải trí', zone: 'hotel',
    topics: ['movie*', 'film*', 'theater*', 'theatre*', 'music*', 'museum*', 'concert*', 'sport*', 'entertain*', 'hobb*', 'weekend*', 'leisure', 'phim', 'âm nhạc', 'nhà hát', 'bảo tàng', 'thể thao', 'giải trí', 'cuối tuần'],
    look: { skin: '#f7d9b5', hair: '#d0567a', shirt: '#f2b632', pants: '#4b3f72', long: true },
    hello: [
      { en: "Tonight's show is sold out! Could you help me with the last few details?", vi: 'Buổi diễn tối nay hết vé rồi! Bạn giúp mình mấy việc cuối cùng nhé?' },
      { en: 'Guests always ask what to do on the weekend. Can you help me write some answers?', vi: 'Khách hay hỏi cuối tuần nên làm gì. Bạn giúp mình soạn câu trả lời nhé?' }],
    thanks: { en: "Bravo! I'll save you a seat in the front row.", vi: 'Hoan hô! Mình sẽ để dành cho bạn một ghế hàng đầu.' },
  },
];

/** Thứ tự xét chủ đề: nghề có chủ đề hẹp đứng trước, để "Health Insurance" về nhà thuốc chứ không về kế toán. */
export const TOPIC_ORDER = ['hana', 'rosa', 'nina', 'daniel', 'priya', 'ken', 'marco', 'mei', 'victor', 'grace', 'omar', 'linda', 'tom'];

/** Bảng tin của mỗi khu: nơi nhận nhiệm vụ phụ. */
export const BOARDS = [
  { id: 'bulletin', name: 'Bảng tin văn phòng', zone: 'office' },
  { id: 'menu', name: 'Bảng thực đơn', zone: 'food' },
  { id: 'flights', name: 'Bảng giờ bay', zone: 'airport' },
  { id: 'notice', name: 'Bảng thông báo khách sạn', zone: 'hotel' },
];

/** Ba thứ dùng được trong công viên: câu hỏi hôm nay, hộp thư giftcode, đài phun nước để quay thưởng. */
export const SPOTS = [
  { id: 'daily', name: 'Câu hỏi hôm nay', zone: 'city' },
  { id: 'mail', name: 'Hộp thư', zone: 'city' },
  { id: 'wish', name: 'Đài phun nước ước nguyện', zone: 'city' },
];

export const FAILED = { en: 'Not quite yet. Read the explanations and try again. You can do it!', vi: 'Vẫn chưa đạt. Đọc lại lời giải rồi thử lần nữa nhé, bạn làm được mà!' };
export const ALL_DONE = { en: 'You have finished everything on my list. Thank you so much!', vi: 'Bạn đã làm xong hết việc trong danh sách của tôi. Cảm ơn bạn rất nhiều!' };
export const NOTHING = { en: "I don't have any work for you right now. Please come back later.", vi: 'Hiện tôi chưa có việc nào cho bạn. Bạn quay lại sau nhé.' };
export const BOARD_TASK = { en: 'Some questions came back. Please take another look at them.', vi: 'Vài câu bạn từng sai đã quay lại. Hãy làm lại nhé.' };

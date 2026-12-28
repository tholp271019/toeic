// Những nơi vào được ở TOEIC Town: văn phòng, nhà hàng, sân bay, ngân hàng, bệnh viện. Mỗi nơi có một người hỏi từ vựng và một người đóng vai, cùng chủ đề với nơi đó.
// Nội dung tự soạn, không lấy từ sách nào. Hình ở js/town-place-draw.js, hộp thoại ở js/view-place.js. File này không đụng tới DOM.
import { PLACE_CHEST } from './config.js';
import { chest } from './game.js';
import { LEVELS, roadOf } from './road.js';

/** Từ vựng: [từ, phiên âm, từ loại, nghĩa, câu ví dụ, nghĩa câu]. */
const word = (place) => ([text, ipa, pos, meaning_vi, example_en, example_vi], i) => ({ id: `town-${place}-${i + 1}`, town: true, word: text, ipa, pos, meaning_vi, example_en, example_vi });

/**
 * `need`: số màn của lộ trình phải qua thì cửa mở. `floor`: xem FLOORS trong js/town-place-draw.js.
 * `things`: [món, x, y] trong phòng rộng ROOM_SIZE. `people`: `at` là chỗ đứng, `job` là 'words' hoặc 'talks'.
 * `talks`: các cuộc đóng vai, viết như truyện trong js/town-story.js: câu nói, nghĩa, câu đáp hợp, rồi hai câu chưa hợp kèm lý do.
 */
const LIST = [
  {
    id: 'office', name: 'Văn phòng', sign: 'OFFICE', need: 0, floor: 'carpet', wall: '#dfe7ea',
    things: [['window', 1, 0], ['board', 4, 0], ['window', 8, 0], ['shelf', 0, 2], ['cooler', 10, 2], ['desk', 1, 4], ['desk', 8, 4], ['desk', 1, 7], ['copier', 9, 7], ['plant', 0, 9], ['plant', 10, 9]],
    people: [
      { id: 'emma', name: 'Emma', role: 'Thư ký văn phòng', job: 'words', at: [3, 5], look: { skin: '#f3cfae', hair: '#b5542e', shirt: '#4a6fa5', pants: '#2f3446', long: true },
        hello: { en: 'Hi there! I keep this office running. Shall we go over some words we use every day?', vi: 'Chào bạn! Mình lo mọi việc ở văn phòng này. Cùng ôn vài từ dùng hằng ngày nhé?' },
        thanks: { en: 'You already sound like one of the team!', vi: 'Nghe bạn nói là biết người của nhóm rồi!' } },
      { id: 'paul', name: 'Paul', role: 'Trưởng phòng dự án', job: 'talks', at: [7, 6], look: { skin: '#d9a679', hair: '#3a3a3f', shirt: '#f4f1ea', pants: '#2a3454', beard: true },
        hello: { en: 'Good timing. I have a few things to sort out before the meeting. Can we talk?', vi: 'Bạn tới đúng lúc. Tôi có vài việc cần giải quyết trước cuộc họp. Mình nói chuyện chút nhé?' },
        thanks: { en: 'That settles everything. Thanks for your help!', vi: 'Thế là xong hết việc. Cảm ơn bạn đã giúp!' } },
    ],
    words: [
      ['deadline', '/ˈdedlaɪn/', 'noun', 'hạn chót', 'We finished the report one day before the deadline.', 'Chúng tôi xong báo cáo trước hạn chót một ngày.'],
      ['agenda', '/əˈdʒendə/', 'noun', 'chương trình họp', 'The budget is the first item on the agenda.', 'Ngân sách là mục đầu tiên trong chương trình họp.'],
      ['colleague', '/ˈkɑːliːɡ/', 'noun', 'đồng nghiệp', 'A colleague showed me how to use the new software.', 'Một đồng nghiệp chỉ tôi cách dùng phần mềm mới.'],
      ['photocopier', '/ˈfoʊtoʊkɑːpiər/', 'noun', 'máy photocopy', 'The photocopier on the third floor is out of paper.', 'Máy photocopy ở tầng ba hết giấy rồi.'],
      ['headquarters', '/ˈhedkwɔːrtərz/', 'noun', 'trụ sở chính', 'The company moved its headquarters to Boston.', 'Công ty chuyển trụ sở chính tới Boston.'],
      ['supervisor', '/ˈsuːpərvaɪzər/', 'noun', 'người giám sát, cấp trên trực tiếp', 'Please ask your supervisor to sign this form.', 'Hãy nhờ cấp trên của bạn ký vào mẫu này.'],
      ['stationery', '/ˈsteɪʃəneri/', 'noun', 'văn phòng phẩm', 'Pens and other stationery are kept in this drawer.', 'Bút và văn phòng phẩm khác để trong ngăn kéo này.'],
      ['attachment', '/əˈtætʃmənt/', 'noun', 'tệp đính kèm', 'I forgot to add the attachment to my e-mail.', 'Tôi quên thêm tệp đính kèm vào email.'],
      ['postpone', '/poʊˈspoʊn/', 'verb', 'hoãn lại', 'They decided to postpone the meeting until Friday.', 'Họ quyết định hoãn cuộc họp tới thứ Sáu.'],
      ['submit', '/səbˈmɪt/', 'verb', 'nộp', 'You must submit your expense report by noon.', 'Bạn phải nộp báo cáo chi phí trước buổi trưa.'],
      ['approve', '/əˈpruːv/', 'verb', 'phê duyệt', 'The director has to approve every purchase.', 'Giám đốc phải phê duyệt mọi khoản mua.'],
      ['renovate', '/ˈrenəveɪt/', 'verb', 'sửa sang, cải tạo', 'We plan to renovate the lobby this summer.', 'Chúng tôi định sửa sang sảnh vào mùa hè này.'],
    ],
    talks: [
      { title: 'Chuẩn bị cuộc họp', steps: [
        ['paul', 'Has the conference room been booked for this afternoon?', 'Phòng họp chiều nay đã đặt chưa?', ['Yes, from two to four.', 'Rồi, từ hai tới bốn giờ.'],
          ['I read the whole book.', 'Tôi đọc hết cuốn sách rồi.', '"Book" ở đây là cuốn sách, còn "booked" là đã đặt trước.'], ['There were ten people in the room.', 'Có mười người trong phòng.', 'Nhắc lại "room", nhưng không trả lời đã đặt hay chưa.']],
        ['paul', 'How many copies of the agenda should we print?', 'Mình nên in mấy bản chương trình họp?', ['A dozen should be enough.', 'Một chục bản chắc là đủ.'],
          ['Coffee with milk, please.', 'Cho tôi cà phê sữa.', '"Coffee" nghe giống "copies" nhưng nghĩa là cà phê.'], ['On the second floor.', 'Ở tầng hai.', 'Trả lời cho câu hỏi "ở đâu".']],
        ['paul', 'The projector isn’t working again.', 'Máy chiếu lại hỏng rồi.', ['I’ll call the technician.', 'Để tôi gọi kỹ thuật viên.'],
          ['The project ends in June.', 'Dự án kết thúc vào tháng Sáu.', '"Project" là dự án, còn "projector" là máy chiếu.'], ['No, he works in sales.', 'Không, anh ấy làm ở phòng kinh doanh.', '"Work" ở đây là làm việc, còn câu kia nói máy không chạy.']],
      ] },
      { title: 'Ngày đầu của nhân viên mới', steps: [
        ['paul', 'Who is going to train the new assistant?', 'Ai sẽ hướng dẫn trợ lý mới?', ['Emma offered to do it.', 'Emma nhận làm rồi.'],
          ['The train leaves at nine.', 'Tàu chạy lúc chín giờ.', '"Train" ở đây là tàu hỏa, còn câu hỏi dùng nghĩa hướng dẫn.'], ['It’s brand new.', 'Nó mới tinh.', 'Nhắc lại "new", nhưng không trả lời câu hỏi "ai".']],
        ['paul', 'Should I give her a tour now or after lunch?', 'Tôi nên dẫn cô ấy đi xem bây giờ hay sau bữa trưa?', ['After lunch would be better.', 'Sau bữa trưa thì hợp hơn.'],
          ['Yes, please do.', 'Vâng, bạn làm đi.', 'Câu hỏi chọn một trong hai thì không trả lời bằng Yes hoặc No.'], ['The tour bus is full.', 'Xe tham quan hết chỗ rồi.', '"Tour" ở đây là đi du lịch, không phải đi xem văn phòng.']],
        ['paul', 'Why don’t we order her a new computer?', 'Hay mình đặt cho cô ấy một máy tính mới nhé?', ['Good idea. I’ll fill out the form.', 'Ý hay đấy. Để tôi điền mẫu đơn.'],
          ['Because it was too expensive.', 'Vì nó đắt quá.', '"Why don’t we" là lời rủ, không phải câu hỏi lý do.'], ['They’re in alphabetical order.', 'Chúng xếp theo thứ tự chữ cái.', '"Order" ở đây là thứ tự, không phải đặt hàng.']],
      ] },
    ],
  },
  {
    id: 'bistro', name: 'Nhà hàng', sign: 'BISTRO', need: 0, floor: 'check', wall: '#f3dcb8',
    things: [['menuboard', 1, 0], ['window', 4, 0], ['window', 8, 0], ['counter', 0, 2], ['counter', 2, 2], ['stove', 9, 2], ['dining', 1, 5], ['dining', 8, 5], ['dining', 1, 8], ['dining', 8, 8]],
    people: [
      { id: 'luca', name: 'Luca', role: 'Bếp trưởng', job: 'words', at: [4, 3], look: { skin: '#efc39a', hair: '#3b2a20', shirt: '#ffffff', pants: '#4a4f57', cap: '#ffffff', tall: true, flat: true },
        hello: { en: 'Welcome to my kitchen! Before we cook, let me teach you how we talk here.', vi: 'Chào mừng tới bếp của tôi! Trước khi nấu, để tôi dạy bạn cách nói chuyện ở đây.' },
        thanks: { en: 'Bravo! You can work in any restaurant now.', vi: 'Hoan hô! Giờ bạn làm ở nhà hàng nào cũng được.' } },
      { id: 'ivy', name: 'Ivy', role: 'Phục vụ bàn', job: 'talks', at: [5, 6], look: { skin: '#f6d6b8', hair: '#22242c', shirt: '#b5432f', pants: '#2b2b33', long: true },
        hello: { en: 'Good evening! Have a seat, and I’ll be right with you.', vi: 'Chào buổi tối! Mời bạn ngồi, tôi tới ngay.' },
        thanks: { en: 'It was a pleasure serving you. Please come again!', vi: 'Rất vui được phục vụ bạn. Lần sau lại ghé nhé!' } },
    ],
    words: [
      ['reservation', '/ˌrezərˈveɪʃn/', 'noun', 'việc đặt chỗ trước', 'I made a reservation for four people at seven.', 'Tôi đã đặt chỗ cho bốn người lúc bảy giờ.'],
      ['appetizer', '/ˈæpɪtaɪzər/', 'noun', 'món khai vị', 'Would you like to start with an appetizer?', 'Bạn có muốn bắt đầu bằng món khai vị không?'],
      ['beverage', '/ˈbevərɪdʒ/', 'noun', 'đồ uống', 'Every lunch set comes with a free beverage.', 'Mỗi suất trưa kèm một đồ uống miễn phí.'],
      ['cuisine', '/kwɪˈziːn/', 'noun', 'ẩm thực, kiểu nấu ăn', 'The restaurant is famous for its Italian cuisine.', 'Nhà hàng nổi tiếng về ẩm thực Ý.'],
      ['ingredient', '/ɪnˈɡriːdiənt/', 'noun', 'nguyên liệu', 'Fresh basil is the main ingredient in this sauce.', 'Húng quế tươi là nguyên liệu chính của nước xốt này.'],
      ['utensil', '/juːˈtensl/', 'noun', 'dụng cụ nhà bếp, dụng cụ ăn', 'Please put each utensil back in its place.', 'Hãy để mỗi dụng cụ về đúng chỗ.'],
      ['patron', '/ˈpeɪtrən/', 'noun', 'khách quen, khách hàng', 'A regular patron asked for the window table.', 'Một khách quen xin ngồi bàn cạnh cửa sổ.'],
      ['vegetarian', '/ˌvedʒəˈteriən/', 'adjective', 'chay, dành cho người ăn chay', 'We offer three vegetarian dishes every day.', 'Mỗi ngày chúng tôi có ba món chay.'],
      ['complimentary', '/ˌkɑːmplɪˈmentri/', 'adjective', 'miễn phí, được mời', 'Guests receive a complimentary dessert on their birthday.', 'Khách được mời món tráng miệng vào ngày sinh nhật.'],
      ['cater', '/ˈkeɪtər/', 'verb', 'phục vụ ăn uống cho sự kiện', 'They will cater the company party next week.', 'Họ sẽ lo ăn uống cho tiệc công ty tuần sau.'],
      ['recommend', '/ˌrekəˈmend/', 'verb', 'giới thiệu, khuyên dùng', 'Can you recommend a dish that isn’t too spicy?', 'Bạn giới thiệu món nào không cay lắm được không?'],
      ['accommodate', '/əˈkɑːmədeɪt/', 'verb', 'có đủ chỗ cho', 'The back room can accommodate up to thirty people.', 'Phòng phía sau chứa được tới ba mươi người.'],
    ],
    talks: [
      { title: 'Gọi món', steps: [
        ['ivy', 'Are you ready to order, or do you need more time?', 'Bạn gọi món luôn hay cần thêm thời gian?', ['Could I have a few more minutes?', 'Cho tôi thêm vài phút nhé?'],
          ['It’s ten past seven.', 'Bảy giờ mười rồi.', '"Time" ở đây là giờ trên đồng hồ, không phải thời gian để chọn món.'], ['Yes, they’re in order.', 'Vâng, chúng đúng thứ tự.', '"Order" ở đây là thứ tự, không phải gọi món.']],
        ['ivy', 'How would you like your steak?', 'Bạn muốn bít tết chín tới mức nào?', ['Medium, please.', 'Chín vừa nhé.'],
          ['I like it very much.', 'Tôi thích món đó lắm.', '"How would you like" hỏi bạn muốn làm thế nào, không hỏi có thích không.'], ['It’s a big mistake.', 'Đó là một sai lầm lớn.', '"Mistake" nghe giống "steak" nhưng nghĩa là sai lầm.']],
        ['ivy', 'Would you care for something to drink?', 'Bạn dùng đồ uống gì không?', ['Just water, thank you.', 'Nước lọc thôi, cảm ơn.'],
          ['I’ll take care of it.', 'Để tôi lo việc đó.', '"Take care of" là lo liệu, còn "care for" là muốn dùng.'], ['The sink is over there.', 'Bồn rửa ở đằng kia.', '"Sink" nghe giống "drink" nhưng là bồn rửa.']],
      ] },
      { title: 'Đặt bàn và thanh toán', steps: [
        ['ivy', 'Do you have a reservation with us tonight?', 'Tối nay bạn có đặt bàn trước không?', ['Yes, it’s under the name Baker.', 'Có, đặt theo tên Baker.'],
          ['I have some reservations about the plan.', 'Tôi còn băn khoăn về kế hoạch đó.', '"Reservations" ở đây là sự băn khoăn, không phải đặt chỗ.'], ['The table is made of wood.', 'Cái bàn làm bằng gỗ.', 'Không trả lời có đặt trước hay chưa.']],
        ['ivy', 'How was everything this evening?', 'Bữa tối nay thế nào ạ?', ['Delicious, especially the soup.', 'Ngon lắm, nhất là món súp.'],
          ['It starts at eight.', 'Tám giờ bắt đầu.', 'Trả lời cho câu hỏi "mấy giờ".'], ['Every evening except Monday.', 'Tối nào cũng có, trừ thứ Hai.', 'Trả lời cho câu hỏi "bao lâu một lần".']],
        ['ivy', 'Will you be paying together or separately?', 'Mình tính chung hay tính riêng ạ?', ['Separately, if that’s all right.', 'Tính riêng, nếu được.'],
          ['Yes, we will.', 'Vâng, chúng tôi sẽ trả.', 'Câu hỏi chọn một trong hai thì không trả lời bằng Yes hoặc No.'], ['We went there together.', 'Chúng tôi đi cùng nhau tới đó.', 'Nhắc lại "together", nhưng không nói về cách trả tiền.']],
      ] },
    ],
  },
  {
    id: 'terminal', name: 'Nhà ga sân bay', sign: 'AIRPORT', need: 1, floor: 'tile', wall: '#cfe0ea',
    things: [['flights', 1, 0], ['bigwindow', 4, 0], ['checkin', 0, 3], ['checkin', 2, 3], ['scanner', 8, 3], ['belt', 0, 7], ['seats', 7, 7], ['seats', 7, 9], ['plant', 10, 2]],
    people: [
      { id: 'leo', name: 'Leo', role: 'Nhân viên hành lý', job: 'words', at: [4, 7], look: { skin: '#b98054', hair: '#1b1613', shirt: '#f2b632', pants: '#33406a', cap: '#33406a' },
        hello: { en: 'Hello! Travelers ask me the same things all day. Let’s learn the words you need.', vi: 'Chào bạn! Cả ngày khách hỏi tôi mấy chuyện giống nhau. Cùng học những từ cần dùng nhé.' },
        thanks: { en: 'Nice work! You’re ready for takeoff.', vi: 'Làm tốt lắm! Bạn sẵn sàng cất cánh rồi.' } },
      { id: 'sara', name: 'Sara', role: 'Quầy làm thủ tục', job: 'talks', at: [5, 4], look: { skin: '#f0c8a0', hair: '#6b3a22', shirt: '#2b6cb0', pants: '#22335c', long: true, cap: '#2b6cb0', flat: true },
        hello: { en: 'Good morning. Welcome to the check-in counter. May I help you?', vi: 'Chào buổi sáng. Đây là quầy làm thủ tục. Tôi giúp gì được cho bạn?' },
        thanks: { en: 'You’re all set. Have a wonderful flight!', vi: 'Xong hết rồi. Chúc bạn bay vui vẻ!' } },
    ],
    words: [
      ['boarding pass', '/ˈbɔːrdɪŋ pæs/', 'noun', 'thẻ lên máy bay', 'Please show your boarding pass at the gate.', 'Hãy xuất trình thẻ lên máy bay ở cửa.'],
      ['luggage', '/ˈlʌɡɪdʒ/', 'noun', 'hành lý', 'Each passenger may check two pieces of luggage.', 'Mỗi hành khách được ký gửi hai kiện hành lý.'],
      ['itinerary', '/aɪˈtɪnəreri/', 'noun', 'lịch trình chuyến đi', 'The travel agent sent me a detailed itinerary.', 'Đại lý du lịch gửi tôi lịch trình chi tiết.'],
      ['departure', '/dɪˈpɑːrtʃər/', 'noun', 'sự khởi hành', 'Arrive two hours before your departure.', 'Hãy tới trước giờ khởi hành hai tiếng.'],
      ['aisle', '/aɪl/', 'noun', 'lối đi giữa các hàng ghế', 'I’d prefer a seat on the aisle.', 'Tôi thích ghế cạnh lối đi hơn.'],
      ['carousel', '/ˌkærəˈsel/', 'noun', 'băng chuyền trả hành lý', 'Bags from this flight are on carousel three.', 'Hành lý của chuyến này ở băng chuyền số ba.'],
      ['customs', '/ˈkʌstəmz/', 'noun', 'hải quan', 'It took an hour to get through customs.', 'Mất một tiếng mới qua được hải quan.'],
      ['layover', '/ˈleɪoʊvər/', 'noun', 'thời gian chờ nối chuyến', 'We have a three-hour layover in Seoul.', 'Chúng tôi chờ nối chuyến ba tiếng ở Seoul.'],
      ['passenger', '/ˈpæsɪndʒər/', 'noun', 'hành khách', 'One passenger is still missing from the flight.', 'Vẫn còn thiếu một hành khách của chuyến bay.'],
      ['declare', '/dɪˈkler/', 'verb', 'khai báo', 'You must declare any food you bring into the country.', 'Bạn phải khai báo mọi đồ ăn mang vào nước này.'],
      ['depart', '/dɪˈpɑːrt/', 'verb', 'khởi hành', 'The last flight will depart at midnight.', 'Chuyến bay cuối sẽ khởi hành lúc nửa đêm.'],
      ['delay', '/dɪˈleɪ/', 'verb', 'làm chậm trễ', 'Heavy snow may delay several flights today.', 'Tuyết dày có thể làm trễ vài chuyến bay hôm nay.'],
    ],
    talks: [
      { title: 'Làm thủ tục bay', steps: [
        ['sara', 'Would you prefer a window seat or an aisle seat?', 'Bạn muốn ghế cạnh cửa sổ hay cạnh lối đi?', ['An aisle seat, please.', 'Cho tôi ghế cạnh lối đi.'],
          ['Please close the window.', 'Làm ơn đóng cửa sổ.', 'Nhắc lại "window", nhưng không chọn ghế nào.'], ['It’s a lovely island.', 'Hòn đảo đẹp lắm.', '"Island" nghe gần giống "aisle" nhưng nghĩa là hòn đảo.']],
        ['sara', 'How many bags are you checking in today?', 'Hôm nay bạn ký gửi mấy túi?', ['Just this one suitcase.', 'Chỉ một vali này thôi.'],
          ['I’ll pay by check.', 'Tôi trả bằng séc.', '"Check" ở đây là tờ séc, còn "check in" là ký gửi.'], ['Since last Tuesday.', 'Từ thứ Ba tuần trước.', 'Trả lời cho câu hỏi "từ khi nào".']],
        ['sara', 'Did you pack your bags yourself?', 'Bạn tự xếp hành lý phải không?', ['Yes, I did it last night.', 'Vâng, tôi xếp tối qua.'],
          ['The back door is locked.', 'Cửa sau khóa rồi.', '"Back" nghe giống "pack" nhưng nghĩa là phía sau.'], ['A pack of batteries.', 'Một vỉ pin.', '"Pack" ở đây là một gói, không phải xếp đồ.']],
      ] },
      { title: 'Chuyến bay bị trễ', steps: [
        ['sara', 'I’m afraid your flight has been delayed.', 'Rất tiếc là chuyến bay của bạn bị trễ.', ['Do you know how long the wait will be?', 'Bạn có biết phải chờ bao lâu không?'],
          ['Don’t be afraid of flying.', 'Đừng sợ đi máy bay.', '"I’m afraid" là cách nói lịch sự khi báo tin không vui, không phải là sợ.'], ['It weighs twenty kilos.', 'Nó nặng hai mươi ký.', '"Weigh" nghe giống "wait" nhưng nghĩa là cân nặng.']],
        ['sara', 'Can I offer you a meal voucher while you wait?', 'Trong lúc chờ, tôi gửi bạn phiếu ăn nhé?', ['That would be great, thank you.', 'Thế thì tuyệt quá, cảm ơn bạn.'],
          ['I left it at the office.', 'Tôi để nó ở văn phòng.', '"Office" nghe giống "offer" nhưng nghĩa là văn phòng.'], ['He’s the new waiter.', 'Anh ấy là bồi bàn mới.', '"Waiter" là bồi bàn, còn "wait" là chờ.']],
        ['sara', 'Which gate should I write on your pass?', 'Tôi ghi cửa nào lên thẻ của bạn đây?', ['The screen says gate twelve.', 'Màn hình ghi cửa mười hai.'],
          ['It’s too late.', 'Muộn quá rồi.', '"Late" nghe giống "gate" nhưng nghĩa là muộn.'], ['Turn right at the corner.', 'Rẽ phải ở góc đường.', '"Right" nghe giống "write", và câu này là chỉ đường.']],
      ] },
    ],
  },
  {
    id: 'bank', name: 'Ngân hàng', sign: 'BANK', need: 2, floor: 'marble', wall: '#e8dfc9',
    things: [['clock', 5, 0], ['window', 1, 0], ['window', 8, 0], ['teller', 0, 3], ['teller', 3, 3], ['vault', 8, 2], ['rope', 1, 6], ['atm', 10, 6], ['seats', 7, 9], ['plant', 0, 9]],
    people: [
      { id: 'joan', name: 'Joan', role: 'Giao dịch viên', job: 'words', at: [6, 4], look: { skin: '#e8b78f', hair: '#8d8f98', shirt: '#2f7a5b', pants: '#2b3440', long: true },
        hello: { en: 'Good day. Banking has its own language. Let’s go through the key terms together.', vi: 'Xin chào. Ngân hàng có ngôn ngữ riêng. Cùng xem qua các từ chính nhé.' },
        thanks: { en: 'Excellent. Your knowledge is growing with interest!', vi: 'Xuất sắc. Vốn từ của bạn đang sinh lời đấy!' } },
      { id: 'walter', name: 'Walter', role: 'Chuyên viên tín dụng', job: 'talks', at: [4, 7], look: { skin: '#f1cda6', hair: '#d9d9de', shirt: '#33406a', pants: '#22283a', beard: true },
        hello: { en: 'Please, take a seat. Let’s talk about what the bank can do for you.', vi: 'Mời bạn ngồi. Mình nói về những gì ngân hàng giúp được bạn nhé.' },
        thanks: { en: 'Everything is in order. I’ll send you the papers.', vi: 'Mọi thứ đâu vào đó rồi. Tôi sẽ gửi giấy tờ cho bạn.' } },
    ],
    words: [
      ['teller', '/ˈtelər/', 'noun', 'giao dịch viên ngân hàng', 'The teller counted the bills twice.', 'Giao dịch viên đếm tiền hai lần.'],
      ['balance', '/ˈbæləns/', 'noun', 'số dư', 'You can check your balance on the bank’s app.', 'Bạn có thể xem số dư trên ứng dụng của ngân hàng.'],
      ['loan', '/loʊn/', 'noun', 'khoản vay', 'She applied for a loan to open a bakery.', 'Cô ấy xin một khoản vay để mở tiệm bánh.'],
      ['transaction', '/trænˈzækʃn/', 'noun', 'giao dịch', 'Each transaction appears on your monthly statement.', 'Mỗi giao dịch đều hiện trên sao kê hằng tháng.'],
      ['deposit', '/dɪˈpɑːzɪt/', 'verb', 'gửi tiền vào', 'I need to deposit this check today.', 'Hôm nay tôi cần gửi tấm séc này vào tài khoản.'],
      ['withdraw', '/wɪðˈdrɔː/', 'verb', 'rút tiền', 'You can withdraw cash from any machine in town.', 'Bạn rút được tiền mặt ở mọi máy trong thị trấn.'],
      ['mortgage', '/ˈmɔːrɡɪdʒ/', 'noun', 'khoản vay mua nhà', 'They took out a mortgage to buy their first home.', 'Họ vay thế chấp để mua căn nhà đầu tiên.'],
      ['interest rate', '/ˈɪntrəst reɪt/', 'noun', 'lãi suất', 'The interest rate on this account is two percent.', 'Lãi suất của tài khoản này là hai phần trăm.'],
      ['currency', '/ˈkɜːrənsi/', 'noun', 'tiền tệ', 'You can exchange foreign currency at window five.', 'Bạn đổi được ngoại tệ ở quầy số năm.'],
      ['branch', '/bræntʃ/', 'noun', 'chi nhánh', 'Our downtown branch is open on Saturdays.', 'Chi nhánh trung tâm mở cửa thứ Bảy.'],
      ['transfer', '/trænsˈfɜːr/', 'verb', 'chuyển khoản, chuyển', 'I’d like to transfer money to my savings account.', 'Tôi muốn chuyển tiền sang tài khoản tiết kiệm.'],
      ['eligible', '/ˈelɪdʒəbl/', 'adjective', 'đủ điều kiện', 'Students are eligible for a free account.', 'Sinh viên đủ điều kiện mở tài khoản miễn phí.'],
    ],
    talks: [
      { title: 'Mở tài khoản', steps: [
        ['walter', 'What kind of account are you interested in?', 'Bạn quan tâm tới loại tài khoản nào?', ['A savings account, I think.', 'Chắc là tài khoản tiết kiệm.'],
          ['The interest is two percent.', 'Lãi là hai phần trăm.', '"Interest" ở đây là tiền lãi, còn "interested" là quan tâm.'], ['That’s very kind of you.', 'Bạn tử tế quá.', '"Kind" ở đây là tử tế, còn câu hỏi dùng nghĩa "loại".']],
        ['walter', 'Did you bring some form of identification?', 'Bạn có mang giấy tờ tùy thân không?', ['Yes, here’s my passport.', 'Có, hộ chiếu của tôi đây.'],
          ['I filled out the form.', 'Tôi điền mẫu đơn rồi.', '"Form" ở đây là mẫu đơn, còn câu hỏi hỏi về giấy tờ.'], ['No, I can’t identify the car.', 'Không, tôi không nhận ra chiếc xe.', '"Identify" là nhận ra, không phải giấy tờ.']],
        ['walter', 'When will you make your first deposit?', 'Khi nào bạn gửi khoản tiền đầu tiên?', ['As soon as I get paid.', 'Ngay khi tôi nhận lương.'],
          ['At the first window.', 'Ở quầy đầu tiên.', 'Trả lời cho câu hỏi "ở đâu".'], ['It’s a good position.', 'Đó là một vị trí tốt.', '"Position" nghe giống "deposit" nhưng nghĩa là vị trí.']],
      ] },
      { title: 'Hỏi vay vốn', steps: [
        ['walter', 'Why are you applying for a loan?', 'Vì sao bạn xin vay?', ['To expand my small business.', 'Để mở rộng việc kinh doanh nhỏ của tôi.'],
          ['I live alone.', 'Tôi sống một mình.', '"Alone" nghe giống "a loan" nhưng nghĩa là một mình.'], ['By the end of the month.', 'Trước cuối tháng.', 'Trả lời cho câu hỏi "khi nào".']],
        ['walter', 'You’ll need to provide two months of bank statements.', 'Bạn cần nộp sao kê ngân hàng hai tháng.', ['I can e-mail them to you today.', 'Hôm nay tôi gửi email cho anh được.'],
          ['He made a statement to the press.', 'Ông ấy ra tuyên bố với báo chí.', '"Statement" ở đây là lời tuyên bố, không phải sao kê.'], ['We walked along the river bank.', 'Chúng tôi đi dọc bờ sông.', '"Bank" ở đây là bờ sông.']],
        ['walter', 'How long would you like to take to repay it?', 'Bạn muốn trả trong bao lâu?', ['Five years, if possible.', 'Năm năm, nếu được.'],
          ['About two meters.', 'Khoảng hai mét.', '"How long" ở đây hỏi thời gian, không hỏi chiều dài.'], ['It was a long meeting.', 'Cuộc họp dài lắm.', 'Nhắc lại "long", nhưng không nói thời hạn trả.']],
      ] },
    ],
  },
  {
    id: 'hospital', name: 'Bệnh viện', sign: 'HOSPITAL', need: 3, floor: 'clean', wall: '#d6ece8',
    things: [['cross', 5, 0], ['window', 1, 0], ['window', 8, 0], ['bed', 0, 3], ['bed', 0, 6], ['cabinet', 9, 2], ['cooler', 8, 2], ['reception', 6, 4], ['seats', 7, 8], ['scale', 3, 3], ['plant', 10, 9]],
    people: [
      { id: 'amy', name: 'Dr. Amy', role: 'Bác sĩ', job: 'words', at: [4, 5], look: { skin: '#f3d0a8', hair: '#4a2f1c', shirt: '#ffffff', pants: '#5b8f9c', long: true },
        hello: { en: 'Hello, come in. Clear words save lives, so let’s practice a few.', vi: 'Chào bạn, mời vào. Nói rõ ràng có khi cứu được mạng người, nên mình tập vài từ nhé.' },
        thanks: { en: 'Perfect score or not, you’re in great health!', vi: 'Điểm tuyệt đối hay chưa thì bạn vẫn rất khỏe!' } },
      { id: 'felix', name: 'Felix', role: 'Lễ tân bệnh viện', job: 'talks', at: [6, 6], look: { skin: '#a8734b', hair: '#17120f', shirt: '#6fc3df', pants: '#33506a' },
        hello: { en: 'Welcome. Please speak softly, and tell me how I can help.', vi: 'Chào bạn. Xin nói khẽ, và cho tôi biết bạn cần gì.' },
        thanks: { en: 'Thank you for your patience. Take care!', vi: 'Cảm ơn bạn đã kiên nhẫn. Giữ sức khỏe nhé!' } },
    ],
    words: [
      ['appointment', '/əˈpɔɪntmənt/', 'noun', 'lịch hẹn', 'I have an appointment with the dentist at three.', 'Tôi có hẹn với nha sĩ lúc ba giờ.'],
      ['prescription', '/prɪˈskrɪpʃn/', 'noun', 'đơn thuốc', 'Take this prescription to the pharmacy downstairs.', 'Hãy mang đơn thuốc này xuống nhà thuốc ở tầng dưới.'],
      ['symptom', '/ˈsɪmptəm/', 'noun', 'triệu chứng', 'A high fever is a common symptom of the flu.', 'Sốt cao là triệu chứng thường gặp của cúm.'],
      ['physician', '/fɪˈzɪʃn/', 'noun', 'bác sĩ', 'Ask your physician before taking this medicine.', 'Hãy hỏi bác sĩ trước khi uống thuốc này.'],
      ['pharmacist', '/ˈfɑːrməsɪst/', 'noun', 'dược sĩ', 'The pharmacist explained how to take the pills.', 'Dược sĩ giải thích cách uống thuốc.'],
      ['insurance', '/ɪnˈʃʊrəns/', 'noun', 'bảo hiểm', 'My insurance covers most of the cost.', 'Bảo hiểm của tôi trả phần lớn chi phí.'],
      ['patient', '/ˈpeɪʃnt/', 'noun', 'bệnh nhân', 'The nurse checks on each patient every hour.', 'Y tá kiểm tra từng bệnh nhân mỗi giờ.'],
      ['diagnosis', '/ˌdaɪəɡˈnoʊsɪs/', 'noun', 'chẩn đoán', 'The test results confirmed the diagnosis.', 'Kết quả xét nghiệm xác nhận chẩn đoán.'],
      ['treatment', '/ˈtriːtmənt/', 'noun', 'sự điều trị', 'The treatment usually takes about two weeks.', 'Việc điều trị thường mất khoảng hai tuần.'],
      ['examine', '/ɪɡˈzæmɪn/', 'verb', 'khám', 'The doctor will examine you in a few minutes.', 'Vài phút nữa bác sĩ sẽ khám cho bạn.'],
      ['recover', '/rɪˈkʌvər/', 'verb', 'bình phục', 'It took him a month to recover from surgery.', 'Anh ấy mất một tháng để bình phục sau ca mổ.'],
      ['dosage', '/ˈdoʊsɪdʒ/', 'noun', 'liều lượng', 'Never change the dosage without asking a doctor.', 'Đừng bao giờ đổi liều lượng khi chưa hỏi bác sĩ.'],
    ],
    talks: [
      { title: 'Đăng ký khám', steps: [
        ['felix', 'Do you have an appointment this morning?', 'Sáng nay bạn có hẹn trước không?', ['Yes, at ten with Dr. Amy.', 'Có, mười giờ với bác sĩ Amy.'],
          ['You have a good point.', 'Bạn nói đúng đấy.', '"Point" nghe giống một phần của "appointment" nhưng nghĩa là ý kiến.'], ['Good morning to you, too.', 'Chào buổi sáng bạn.', 'Nhắc lại "morning", nhưng không trả lời có hẹn hay không.']],
        ['felix', 'Is this your first visit to our clinic?', 'Đây là lần đầu bạn tới phòng khám phải không?', ['No, I was here last spring.', 'Không, mùa xuân năm ngoái tôi có tới.'],
          ['It’s on the first floor.', 'Nó ở tầng một.', 'Nhắc lại "first", nhưng trả lời cho câu hỏi "ở đâu".'], ['We visited the museum.', 'Chúng tôi đi thăm bảo tàng.', '"Visit" ở đây là đi thăm, không nói gì tới phòng khám.']],
        ['felix', 'Could you fill out this form while you wait?', 'Trong lúc chờ, bạn điền mẫu này nhé?', ['Of course. May I borrow a pen?', 'Được chứ. Cho tôi mượn cây bút?'],
          ['The glass is already full.', 'Cái cốc đầy rồi.', '"Full" nghe giống "fill" nhưng nghĩa là đầy.'], ['I’ve lost some weight.', 'Tôi giảm được ít cân.', '"Weight" nghe giống "wait" nhưng nghĩa là cân nặng.']],
      ] },
      { title: 'Lấy thuốc và hẹn lại', steps: [
        ['felix', 'Where should we send your prescription?', 'Chúng tôi gửi đơn thuốc của bạn tới đâu?', ['To the pharmacy on Main Street, please.', 'Gửi tới nhà thuốc trên phố Main giúp tôi.'],
          ['Twice a day after meals.', 'Hai lần một ngày sau bữa ăn.', 'Trả lời cho câu hỏi "uống thế nào".'], ['I sent it yesterday.', 'Tôi gửi hôm qua rồi.', 'Trả lời cho câu hỏi "khi nào".']],
        ['felix', 'Your insurance card has expired.', 'Thẻ bảo hiểm của bạn hết hạn rồi.', ['Really? I’ll bring the new one next time.', 'Thật à? Lần sau tôi mang thẻ mới tới.'],
          ['I’m sure he was hired.', 'Tôi chắc là anh ấy được nhận rồi.', '"Hired" nghe giống "expired" nhưng nghĩa là được tuyển.'], ['It’s a birthday card.', 'Đó là thiệp sinh nhật.', '"Card" ở đây là tấm thiệp.']],
        ['felix', 'The doctor would like to see you again in two weeks.', 'Bác sĩ muốn gặp lại bạn sau hai tuần.', ['Would the fifteenth work?', 'Ngày mười lăm được không?'],
          ['I didn’t see the sign.', 'Tôi không thấy tấm biển.', '"See" ở đây là nhìn thấy, không phải khám.'], ['My knees feel weak.', 'Đầu gối tôi yếu quá.', '"Weak" nghe giống "week" nhưng nghĩa là yếu.']],
      ] },
    ],
  },
];
export const PLACES = LIST.map((place) => ({ ...place, words: place.words.map(word(place.id)) }));
export const placeNamed = (id) => PLACES.find((place) => place.id === id);
export const LOCALS = PLACES.flatMap((place) => place.people.map((who) => ({ ...who, place: place.id })));

/* ---------- Mở cửa theo lộ trình ---------- */

/** Số màn của lộ trình đã qua. Chặng thấp hơn chặng đang học thì tính là đã qua, để người vào thẳng chặng cao không phải chờ. */
export function levelsPassed(wallet) {
  const { stage = 0, cleared } = roadOf(wallet);
  return LEVELS.filter((level) => level.stage < stage || cleared[level.id]).length;
}
export const isPlaceOpen = (place, wallet) => levelsPassed(wallet) >= place.need;

/* ---------- Việc ở từng nơi: hai lượt từ vựng, hai lượt đóng vai ---------- */

const HALF = 6; // số từ một lượt
/** Các việc của một người: [{ id, title, words }] hoặc [{ id, title, steps }]. */
export function jobsOf(who) {
  const place = placeNamed(who.place);
  if (who.job === 'words') return [0, 1].map((i) => ({ id: `quest:place:${place.id}:words${i + 1}`, title: `Từ vựng ${place.name.toLowerCase()}, phần ${i + 1}`, words: place.words.slice(i * HALF, (i + 1) * HALF) }));
  return place.talks.map(({ title, steps }, i) => ({ id: `quest:place:${place.id}:talk${i + 1}`, title, steps }));
}
export const jobsIn = (place) => LOCALS.filter((who) => who.place === place.id).flatMap(jobsOf);
export const isJobDone = (wallet, { id }) => Boolean(wallet.town.jobs?.includes(id));
export const nextJob = (wallet, who) => jobsOf(who).find((job) => !isJobDone(wallet, job));
export const doneIn = (wallet, place) => jobsIn(place).filter((job) => isJobDone(wallet, job)).length;
/** Xong một việc: lần đầu thì có một rương nhỏ. */
export function payJob(wallet, { id, title }) {
  if (isJobDone(wallet, { id })) return wallet;
  return { ...wallet, town: { ...wallet.town, jobs: [...(wallet.town.jobs ?? []), id] }, chests: [...wallet.chests, chest('place', id.slice('quest:place:'.length), title, PLACE_CHEST)] };
}

/* ---------- Bản đồ của một phòng ---------- */

export const ROOM_SIZE = { w: 11, h: 11, wall: 2 };
/** Ô mà mỗi món chiếm: [rộng, cao]. Món treo tường thì không có ở đây. */
export const SOLID = { shelf: [2, 1], cooler: [1, 1], desk: [2, 1], copier: [1, 1], plant: [1, 1], counter: [2, 1], stove: [2, 1], dining: [2, 1], checkin: [2, 1], scanner: [2, 1], belt: [3, 2], seats: [3, 1], teller: [2, 1], vault: [2, 2], rope: [3, 1], atm: [1, 1], bed: [2, 1], cabinet: [2, 1], reception: [3, 1], scale: [1, 1] };
/** Phòng để đưa vào enterRoom trong js/town-map.js: cỡ phòng, ô không vào được, chỗ đứng của mọi người, và cửa ra ở giữa cạnh dưới. */
export function roomOf(place) {
  const { w, h, wall } = ROOM_SIZE;
  const blocked = new Set();
  for (let y = 0; y < wall; y++) for (let x = 0; x < w; x++) blocked.add(`${x},${y}`);
  for (const [kind, x, y] of place.things) if (SOLID[kind]) for (let j = 0; j < SOLID[kind][1]; j++) for (let i = 0; i < SOLID[kind][0]; i++) blocked.add(`${x + i},${y + j}`);
  return { id: place.id, w, h, blocked, spots: Object.fromEntries(place.people.map((who) => [who.id, who.at])), exit: { x: 5, y: h - 1 } };
}

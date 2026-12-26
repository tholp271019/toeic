// Mẹo làm bài và bẫy hay gặp của từng dạng câu, hiện sau khi trả lời. Không đụng tới DOM hay bộ nhớ.
import { formName, formOf } from './forms.js';

// Mỗi dạng có một vài cặp [mẹo, bẫy, khi nào]. Cặp có mẫu "khi nào" chỉ dùng cho câu khớp mẫu đó, và được chọn trước; khớp nhiều cặp thì lấy cặp cuối.
// Các cặp còn lại thay phiên giữa các câu, nhưng một câu thì luôn hiện cùng một cặp.
const TIME_WORD = '(?:\\d{1,2}(?::\\d\\d)?\\s?[ap]\\.?m|noon|midnight|(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|may|june|july|august|september|october|november|december|minutes?|hours?|days?|weeks?|months?|years?|morning|afternoon|evening|night|weekend|quarter|century|(?:19|20)\\d\\d)';
const NEAR_TIME = new RegExp(`_{2,}\\W+(?:[\\w'-]+\\W+){0,3}?${TIME_WORD}\\b`, 'i');
const GRAMMAR = {
  verb: [
    ['Tìm động từ chính của câu trước. Chưa có thì chỗ trống phải là động từ đã chia; có rồi thì thường là to V, V-ing hoặc V3.', 'V-ing hay to V đứng một mình không làm động từ chính được, dù nghĩa nghe hợp.'],
    ['Tìm dấu hiệu thời gian: last, ago đi với quá khứ đơn; since, so far, recently hay đi với hiện tại hoàn thành; tomorrow, next với tương lai.', 'Quên xét chủ động hay bị động. Chủ ngữ là vật được làm, sau chỗ trống không có tân ngữ, thì nghĩ tới be + V3.',
      /\b(?:ago|since|yesterday|tomorrow|so far|recently|lately|already|by the time|(?:last|next) \w+)\b/i],
    ['Nhìn từ ngay trước chỗ trống: sau will, can, should là V nguyên mẫu; sau giới từ là V-ing; sau have, has là V3.', 'Danh từ sát chỗ trống chưa chắc là chủ ngữ: The list of items is ready, không phải are.',
      /\b(?:will|can|could|should|must|may|might|would|have|has|had|of|by|for|before|after|without|from)(?: not| also| \w+ly)? _{2,}/i],
    ['Sau be: chủ ngữ được làm việc đó thì dùng V3, chủ ngữ tự làm thì dùng V-ing.', 'Nhìn phía sau chỗ trống. Còn tân ngữ thì thường là V-ing, không còn thì thường là V3.',
      /\b(?:be|is|are|was|were|been|being)(?: not| also| \w+ly)? _{2,}/i],
  ],
  family: [
    ['Không cần dịch cả câu. Nhìn hai bên chỗ trống: trước danh từ cần tính từ, sau a, the, your cần danh từ, bổ nghĩa cho động từ cần trạng từ.', 'Có hai danh từ trong đáp án thì xem người hay vật, số ít hay số nhiều: applicant là người nộp đơn, application là đơn.'],
    ['Nhận từ loại qua đuôi: -tion, -ment, -ness là danh từ; -ive, -ous, -ful thường là tính từ; tính từ thêm -ly thành trạng từ.', 'Có từ đánh lừa: timely, costly, friendly là tính từ; proposal, approval là danh từ; representative cũng hay là danh từ.'],
    ['Sau be hay have, nhìn tiếp phía sau: đã có V3 thì chỗ trống là trạng từ. Chưa có thì sau have là V3, sau be, become, remain thường là tính từ hoặc V3.', 'Trạng từ không bổ nghĩa cho danh từ: rapid growth, không phải rapidly growth.',
      /\b(?:be|is|are|was|were|been|becomes?|became|remains?|remained|seems?|have|has|had) _{2,}/i],
    ['Sau will, can, could, should, must cần động từ nguyên mẫu.', 'Danh từ hay V-ing có thể nghe hợp nghĩa nhưng sai vị trí.', /\b(?:will|can|could|should|must|may|might|would)(?: not)? _{2,}/i],
  ],
  preposition: [
    ['Thời gian: at với giờ, on với ngày, in với tháng và năm. by là hạn chót, within là trong vòng.', 'by và until đều dịch là "đến": by Friday là xong trước hoặc trong thứ Sáu, until Friday là kéo dài tới thứ Sáu.', NEAR_TIME],
    ['Nhìn từ đứng trước chỗ trống. Nhiều từ có giới từ cố định, nên học cả cụm: comply with, responsible for, eligible for.', 'during đi với tên sự việc (during the meeting), for đi với độ dài thời gian (for two weeks).'],
  ],
  linker: [
    ['Xem phía sau chỗ trống. Có chủ ngữ và động từ thì cần liên từ (because, although, while); chỉ có cụm danh từ thì cần giới từ (because of, despite, during).', 'Cặp cùng nghĩa nhưng khác cách dùng: although và despite, because và due to, while và during.'],
    ['Dịch nhanh hai vế rồi chọn quan hệ: nguyên nhân, trái ngược, điều kiện hay thời gian.', 'however, therefore, moreover là trạng từ, không nối hai vế trong một câu như although hay because.'],
    ['Tìm cặp đi chung: either với or, neither với nor, both với and, not only với but also.', 'since vừa là "từ khi" vừa là "bởi vì", while vừa là "trong khi" vừa là "nhưng". Đừng chỉ nhớ một nghĩa.', /\b(?:either|neither|nor|both)\b/i],
  ],
  pronoun: [
    ['Xét vai trò: trước động từ là chủ ngữ (they), sau động từ hay giới từ là tân ngữ (them), trước danh từ là sở hữu (their).', 'Câu đã đủ chủ ngữ và tân ngữ mà vẫn còn chỗ trống thì thường cần đại từ phản thân: himself, themselves.'],
    ['another là một cái khác bất kỳ, the other là cái còn lại trong hai cái, others là những cái khác.', 'Tìm đúng danh từ mà đại từ thay cho. the company đi với its, the employees đi với their.', /\b(?:an)?others?\b/i],
  ],
  relative: [
    ['Nhìn danh từ đứng trước: người thì who, vật thì which. Sau chỗ trống là một danh từ thuộc về nó thì dùng whose.', 'that không đứng sau dấu phẩy hay sau giới từ khi làm đại từ quan hệ; what thì không có danh từ đứng trước.'],
  ],
  amount: [
    ['many, few, several đi với danh từ số nhiều; much, little đi với danh từ không đếm được; each, every đi với danh từ số ít.', 'most đi thẳng với danh từ (most people), most of cần the, these hoặc my theo sau. almost là trạng từ.'],
  ],
  compare: [
    ['Có than thì dùng so sánh hơn. Có the cùng một phạm vi như in the city, of all thì dùng so sánh nhất. Giữa as và as là dạng gốc.', 'Không dùng more cùng với đuôi -er. Muốn nhấn mạnh so sánh hơn thì thêm much, far, even, không thêm very.'],
  ],
  meaning: [
    ['Các đáp án cùng từ loại thì xét từ đi kèm: meet a deadline, submit an application, place an order.', 'Chọn từ quen mặt nhất. Hãy thử đặt từng từ vào câu rồi mới chọn.'],
    ['Nhìn giới từ sau chỗ trống: eligible for, capable of, comply with. Giới từ thường loại được vài đáp án.', 'Từ viết gần giống mà nghĩa khác hẳn: considerable là đáng kể, considerate là chu đáo.',
      /_{2,} (?:to|for|of|with|in|on|from|by|about|against)\b/i],
    ['Tìm từ khóa ở nửa còn lại của câu. Nó thường gợi ra nghĩa của từ cần điền.', 'Hợp nghĩa nhưng sai cách dùng: rise không có tân ngữ, raise cần tân ngữ.'],
  ],
};
const COPIED = 'Đáp án đúng hay nói lại bằng từ khác. Đáp án lặp nguyên một từ nghe được có thể là bẫy.';
const TALK = {
  main: [['Ý chính thường nằm ở một, hai câu đầu. Đọc câu hỏi trước khi nghe.', 'Đáp án chỉ đúng với một chi tiết trong bài, không phải điều cả bài nói tới.']],
  place: [['Gom các từ khóa về nghề và nơi chốn, như boarding, prescription, reservation.', 'Nơi được nhắc tới chưa chắc là nơi đang nói chuyện.']],
  detail: [
    ['Nhìn từ khóa trong câu hỏi (tên, ngày, con số) rồi chờ đúng chỗ đó trong bài.', COPIED],
    ['Các câu hỏi thường theo thứ tự của bài nghe. Xong câu này thì mắt chuyển ngay sang câu kế.', 'Bài nhắc nhiều ngày giờ, con số. Nghe xem số nào đi với việc đang được hỏi.', /^(?:when|how (?:much|many|long|often)|what (?:time|day|date))\b/i],
  ],
  action: [['Chờ các cụm Could you, Please, Why don\'t you, You should, I\'d recommend.', 'Để ý ai nhờ ai. Việc được nhờ khác với việc người nói tự làm.']],
  next: [['Câu trả lời thường ở cuối bài, sau I\'ll, Let me hoặc I\'m going to.', 'Việc đã làm xong, hoặc mới được gợi ý mà bị từ chối, không phải việc sắp làm.']],
  implied: [['Đáp án không được nói thẳng, nhưng phải có một câu trong bài làm chỗ dựa.', 'Đáp án nghe hợp lý ngoài đời mà bài không hề nhắc tới.']],
  except: [['Dò từng đáp án: cái nào có trong bài thì loại, còn lại là đáp án.', 'Quên chữ NOT rồi chọn điều bài có nói.']],
  synonym: [['Đặt từng đáp án vào câu có từ đó, xem câu nào giữ nguyên ý.', 'Chọn nghĩa quen nhất. Hãy chọn theo nghĩa trong câu của bài.']],
};
const TIPS = {
  part1: {
    people: [
      ['Trước khi nghe, nhìn hình và tự gọi tên: ai, đang làm gì, ở đâu, cầm gì.', 'Câu nhắc đúng đồ vật trong hình nhưng sai hành động. Nghe kỹ động từ, đừng chỉ bắt danh từ.'],
      ['Nghe thấy tên một vật không có trong hình thì loại ngay câu đó.', 'Các từ nghe gần giống nhau, như walking và working, copy và coffee.'],
    ],
    things: [
      ['Để ý vị trí và trạng thái của đồ vật: next to, in front of, is parked, are stacked.', 'is being + V3 thường là đang có người làm việc đó. Hình không có ai làm thì nhiều khả năng sai, trừ being displayed.', /\bbeing\b/i],
      ['Nhìn cả hậu cảnh, không chỉ vật ở giữa. Câu đúng có khi tả một chi tiết ở xa.', 'Câu tả đúng vật nhưng sai chỗ, hoặc suy đoán điều hình không cho thấy.'],
    ],
  },
  part2: {
    who: [['Chờ nghe tên người, chức vụ hoặc phòng ban. "Tôi chưa rõ" cũng có thể đúng.', 'Đáp án nói về nơi chốn hay thời gian.']],
    where: [['Chờ nghe nơi chốn, thường có in, at, on, next to.', 'Where và When nghe gần giống nhau. Phải bắt được từ đầu tiên.']],
    when: [['Chờ nghe mốc thời gian: at three, in two weeks, not until Friday.', 'When hỏi thời điểm. Đáp án nói độ dài, như for two hours, là trả lời cho How long.']],
    what: [['Nghe cả danh từ ngay sau What hoặc Which: What time, Which color. Danh từ đó quyết định câu trả lời.', 'Chỉ bắt được chữ What rồi đoán. What time và What kind cần hai kiểu trả lời khác hẳn.']],
    why: [['Câu trả lời nêu lý do, có khi không có because: To save money, The road is closed. Còn Why don\'t we là lời rủ.', 'Đáp án nói lúc nào hay ở đâu mà không nêu lý do.']],
    how: [['Nghe từ đứng sau How: How long, How often, How much, How many hỏi bốn thứ khác nhau.', 'Lẫn How long (bao lâu) với How far (bao xa) hoặc How often (bao nhiêu lần).']],
    yesno: [['Câu đúng có thể không có Yes hay No: I\'ll check, He already left, Not that I know of.', 'Đáp án mở đầu bằng Yes hay No nghe hợp nhưng phần sau nói chuyện khác. Nghe hết câu.']],
    negative: [['Bỏ chữ not rồi trả lời như câu hỏi thường. Isn\'t it open?: có mở thì Yes, không mở thì No.', 'Kiểu trả lời "Vâng, không có" của tiếng Việt là ngược. Có thì Yes, không thì No.']],
    tag: [['Bỏ phần đuôi, coi như câu hỏi Yes/No.', 'Đuôi isn\'t it hay is it không đổi câu trả lời. Chỉ xét việc đó có đúng không.']],
    either: [['Câu đúng thường chọn một trong hai, hoặc nói cái nào cũng được: Either is fine.', 'Hỏi A hay B thì đáp án mở đầu bằng Yes hoặc No thường sai.']],
    invite: [
      ['Chờ câu nhận lời hoặc từ chối khéo: Sure, That sounds good, I\'d love to, but …', 'Đáp án mở đầu bằng Yes hay Sure nhưng phần sau không khớp với lời mời. Nghe hết câu.'],
      ['Chờ câu nhận lời hoặc từ chối khéo. Với Would you mind …?, đồng ý thì trả lời Not at all.', 'Would you mind hỏi "bạn có phiền không", nên trả lời Yes là từ chối.', /\bmind\b/i],
    ],
    indirect: [['Câu hỏi thật nằm ở giữa: Do you know where … thì trả lời như câu hỏi Where.', 'Chỉ nghe được Do you know rồi chờ Yes hay No.']],
    statement: [['Câu kể không hỏi gì. Chọn câu đồng tình, hỏi thêm hoặc đề nghị giúp.', 'Đáp án dùng lại từ trong câu kể nhưng nói sang chuyện khác.']],
  },
  part3: TALK,
  part4: { ...TALK, action: [['Chờ các cụm please, you should, make sure to, I\'d like you to.', 'Để ý ai phải làm: người nghe được dặn, hay chính người nói sẽ làm.']] },
  part5: GRAMMAR,
  part6: {
    ...GRAMMAR,
    verb: [...GRAMMAR.verb, ['Part 6 hay hỏi thì theo cả đoạn. Xem các câu xung quanh nói việc đã xong hay sắp tới.', 'Chỉ đọc câu có chỗ trống. Đứng riêng thì nhiều thì nghe đều đúng.']],
    linker: [...GRAMMAR.linker, ['Đọc câu trước và câu sau chỗ trống: chúng bổ sung, trái ngược, hay là kết quả của nhau.', 'Chọn từ nối quen mặt mà không so hai câu với nhau.']],
    meaning: [...GRAMMAR.meaning, ['Đọc cả câu trước và câu sau. Từ cần điền thường nhắc lại một ý đã có trong đoạn.', 'Từ hợp với riêng câu đó nhưng lạc với cả đoạn.']],
  },
  part7: {
    main: [['Đọc tiêu đề, câu đầu và câu cuối. I am writing to … thường nêu thẳng mục đích.', 'Đáp án chỉ đúng với một chi tiết, không phải lý do viết cả bài.']],
    place: [['Xem lời chào, chữ ký, tiêu đề và các từ chuyên ngành trong bài.', 'Người được nhắc tên trong bài chưa chắc là người viết hay người đọc.']],
    detail: [
      ['Lấy từ khóa trong câu hỏi dò trong bài, rồi đọc kỹ câu chứa nó và câu kế.', 'Đáp án đúng hay thay từ: purchase thành buy, complimentary thành free.'],
      ['Câu hỏi thường theo thứ tự các đoạn. Tìm từ chỗ vừa trả lời trở xuống.', 'Dấu sao, chữ nhỏ và phần điều kiện ở cuối bài hay làm đổi câu trả lời.'],
    ],
    action: [['Dò các cụm must, should, please, be required to.', 'Lẫn việc bắt buộc với việc chỉ nên làm, hoặc bỏ sót điều kiện đi kèm.']],
    implied: [['Đáp án không được viết thẳng, nhưng phải có một câu trong bài làm chỗ dựa.', 'Đáp án nghe hợp lý ngoài đời mà bài không hề nhắc tới.']],
    except: [['Dò từng đáp án trong bài, có thì loại. Loại câu này tốn thời gian, nên làm sau.', 'Quên chữ NOT rồi chọn điều bài có nói.']],
    synonym: TALK.synonym,
  },
};

/* ---------- Bẫy thấy được trong chính câu Part 2 ---------- */

const COMMON = new Set(`about after again also another before could does doing done don't down from have haven't having here i'll into isn't just know like make many more much need next please really should
  some take than that that's their them then there there's they they're think this those time today tomorrow want we'll were what what's when where which will with would you'll your you're didn't doesn't aren't wasn't can't won't
  very over it's going been being because`.split(/\s+/));
const contentWords = (text) => [...new Set(text.replace(/[’]/g, "'").match(/[a-z][a-z'-]{3,}/gi) ?? [])].filter((w) => !COMMON.has(w.toLowerCase()));
const WH = { who: 'Who', where: 'Where', when: 'When', what: 'What, Which', why: 'Why', how: 'How' };
const YES_NO = /^(yes|no)\b(?! one)/i;

/** Từ trong đáp án nghe giống một từ của câu hỏi: [từ trong đáp án, từ trong câu hỏi], hoặc undefined. */
function echo(choice, question) {
  for (const w of contentWords(choice)) {
    const [mine, start] = [w.toLowerCase(), w.toLowerCase().slice(0, 5)];
    const near = contentWords(question).find((x) => x.toLowerCase() === mine || (start.length === 5 && x.toLowerCase().startsWith(start)));
    if (near) return [w, near];
  }
  return undefined;
}

function trapIn(q, form) {
  if (q.type !== 'part2') return undefined;
  const wrong = q.choices.map((text, i) => ({ text, letter: 'ABCD'[i], i })).filter((c) => c.i !== q.answer_index);
  const yes = WH[form] && !YES_NO.test(q.choices[q.answer_index]) && wrong.find((c) => YES_NO.test(c.text));
  if (yes) return `${yes.letter} mở đầu bằng ${YES_NO.exec(yes.text)[1]}. Hỏi ${WH[form]} thì không trả lời bằng Yes hay No.`;
  if (echo(q.choices[q.answer_index], q.question)) return undefined; // câu đúng cũng lặp từ thì quy tắc này không giúp gì
  for (const c of wrong) {
    const [mine, theirs] = echo(c.text, q.question) ?? [];
    if (mine) return mine.toLowerCase() === theirs.toLowerCase() ? `${c.letter} lặp lại từ "${mine}" của câu hỏi nhưng trả lời sang chuyện khác.` : `${c.letter} có "${mine}", nghe giống "${theirs}" trong câu hỏi.`;
  }
  return undefined;
}

const turnOf = (q, size) => [...q.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % size;
/** Dạng câu, mẹo và bẫy của một câu: { form, tip, trap }, hoặc null khi câu không thuộc part nào. Câu của bài ngữ pháp thì lấy mẹo của bài, không có bẫy. */
export function tipOf(q) {
  if (q.lesson) return q.tips.length ? { form: q.topic, tip: q.tips[turnOf(q, q.tips.length)] } : null;
  const form = formOf(q);
  const list = TIPS[q.type]?.[form];
  if (!list) return null;
  const text = [q.question, ...q.choices].join(' | ');
  const common = list.filter(([, , when]) => !when);
  const [tip, trap] = list.findLast(([, , when]) => when?.test(text)) ?? common[turnOf(q, common.length)];
  return { form: formName(q.type, form), tip, trap: trapIn(q, form) ?? trap };
}

// Nhân vật nhắc học: chọn việc nên làm nhất từ số liệu thật của người học. Chỉ có luật, không đụng tới DOM hay bộ nhớ. Phần hiện ra ở js/view-coach.js.

const EVENING = 18; // từ giờ này mà chưa học thì nhắc giữ chuỗi trước
const GRAMMAR_LEAST = 3; // một dạng ngữ pháp có từ chừng này câu sai thì đáng nhắc riêng
const WEAK_BELOW = 75; // part đúng dưới chừng này phần trăm thì là part cần luyện

/**
 * Các việc nên làm, việc gấp nhất đứng trước: [{ key, mood, text, label, href }]. Luôn có ít nhất một dòng.
 * `facts`: giờ trong ngày `hour`, chuỗi `streak`, hôm nay đã đủ lượt chưa `done`, còn mấy lượt `movesLeft`, số từ đến hạn `due`, số từ mới còn lại của hôm nay `learn`,
 * dạng ngữ pháp sai nhiều nhất `grammar` { name, wrong, href }, bài ngữ pháp nên học tiếp `lesson` { name, number, href }, số câu làm lại hôm nay `redo`, part yếu `weak` { name, percent, href },
 * số nhiệm vụ chưa xong `quests` và nơi làm nhiệm vụ đầu tiên `questHref`, số rương `chests`, số vé `tickets`.
 */
export function adviceOf({ hour, streak, done, movesLeft, due = 0, learn = 0, grammar, lesson, redo = 0, weak, quests = 0, questHref, chests = 0, tickets = 0 }) {
  return [
    streak > 0 && !done && hour >= EVENING && {
      key: 'streak', mood: 'worried', text: `Hôm nay chưa đủ lượt học. Làm ${movesLeft} lượt nữa để giữ chuỗi ${streak} ngày.`, label: 'Học ngay', href: due || learn ? '#/cards/*' : '#/drill/*/mix' },
    due > 0 && { key: 'due', mood: 'worried', text: `${due} từ vựng sắp quên. Ôn lúc này là nhớ lâu nhất.`, label: 'Ôn từ vựng', href: '#/cards/*/due' },
    grammar?.wrong >= GRAMMAR_LEAST && { key: 'grammar', mood: 'calm', text: `Ngữ pháp cần ôn: ${grammar.name}, đang có ${grammar.wrong} câu sai.`, label: 'Ôn ngữ pháp', href: grammar.href },
    redo > 0 && { key: 'redo', mood: 'calm', text: `Sổ lỗi sai có ${redo} câu cần làm lại hôm nay.`, label: 'Làm lại câu sai', href: '#/quiz/*/daily' },
    learn > 0 && { key: 'learn', mood: 'calm', text: `Còn ${learn} từ mới trong mục tiêu hôm nay.`, label: 'Học từ mới', href: '#/cards/*/new' },
    lesson && { key: 'lesson', mood: 'calm', text: `Học tiếp ngữ pháp, bài ${lesson.number}: ${lesson.name}.`, label: 'Mở bài', href: lesson.href },
    weak?.percent < WEAK_BELOW && { key: 'weak', mood: 'calm', text: `${weak.name} mới đúng ${weak.percent}%. Luyện thêm phần này sẽ lên điểm nhanh.`, label: `Luyện ${weak.name}`, href: weak.href },
    quests > 0 && { key: 'quests', mood: 'calm', text: `Còn ${quests} nhiệm vụ nữa là có rương và vé quay.`, label: 'Làm nhiệm vụ', href: questHref },
    chests > 0 && { key: 'chests', mood: 'happy', text: `Bạn có ${chests} rương chưa mở.`, label: 'Mở rương', href: '#/rewards/quests' },
    tickets > 0 && { key: 'tickets', mood: 'happy', text: `Bạn có ${tickets} vé quay chưa dùng.`, label: 'Quay thưởng', href: '#/me/pull' },
    { key: 'rest', mood: done ? 'happy' : 'calm', text: done ? 'Hôm nay bạn đã học đủ. Nghỉ một lát, hoặc ghé TOEIC Town.' : 'Làm vài bài luyện tập để bắt đầu ngày hôm nay.', label: done ? 'Tới TOEIC Town' : 'Luyện tập', href: done ? '#/town' : '#/drill/*/mix' },
  ].filter(Boolean);
}

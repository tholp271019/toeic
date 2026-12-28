// Nhân vật nhắc học ở trang Học và cuối lượt học. Luật chọn việc ở js/coach.js.
import { avatarFace } from './avatar-draw.js';
import { shortPart } from './books.js';
import { nextLesson } from './view-grammar.js';
import { adviceOf } from './coach.js';
import { DAY_MOVES } from './config.js';
import { formName } from './forms.js';
import { avatarOf } from './gear.js';
import { dayKey } from './game.js';
import { OTHER, notebook, redoGoal } from './notebook.js';
import { questLink } from './pieces.js';
import { partResults, streak, today } from './progress.js';
import { formScope, homeOf, questionsIn, summarize, usable } from './scope.js';
import { isKnown } from './score.js';
import * as store from './store.js';
import { isWrong } from './study.js';
import { button, go, h, icon, linkButton } from './ui.js';
import { giftLater, giftNote, giftText, newGift, openGift } from './view-gift.js';

const FLAG_OFF = 'toeic.coach.off';
const SEEN = 'toeic.coach'; // { day, hidden: [các việc đã tắt hôm nay], after: số lần nhắc cuối lượt học hôm nay }
const HUSH = 2; // tắt chừng này lời nhắc trong ngày thì hôm đó thôi nhắc
const AFTER_MAX = 4; // cuối lượt học thì nhắc tối đa chừng này lần một ngày
const REWARDS = ['chests', 'tickets', 'rest']; // cuối lượt học chỉ nhắc việc học, còn rương thì màn kết quả đã báo
const enc = encodeURIComponent;

export const remindersOn = () => localStorage.getItem(FLAG_OFF) !== '1';
export const setReminders = (on) => (on ? localStorage.removeItem(FLAG_OFF) : localStorage.setItem(FLAG_OFF, '1'));

function seen() {
  const fresh = { day: dayKey(), hidden: [], after: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(SEEN));
    return saved?.day === fresh.day && Array.isArray(saved.hidden) ? { ...fresh, ...saved } : fresh;
  } catch { return fresh; }
}
const keep = (change) => localStorage.setItem(SEEN, JSON.stringify({ ...seen(), ...change }));

/** Dạng ngữ pháp đang sai nhiều nhất trong Part 5 và Part 6. */
function weakGrammar(questions) {
  const wrong = questions.filter((q) => (q.type === 'part5' || q.type === 'part6') && isWrong(store.answers.get(q.id)));
  const rows = notebook(wrong, store.answers)
    .flatMap(({ part, forms }) => forms.filter(({ form }) => form !== 'meaning' && form !== OTHER).map((row) => ({ ...row, part })));
  const worst = rows.sort((a, b) => b.wrong - a.wrong)[0];
  return worst && { name: (worst.name ?? formName(worst.part, worst.form)).toLowerCase(), wrong: worst.wrong, href: worst.name ? homeOf(worst.form) : `#/quiz/${enc(formScope(worst.part, worst.form))}/wrong` };
}
/** Bài ngữ pháp nên học tiếp. Hôm nay đã làm bài ngữ pháp rồi thì thôi. */
function newLesson(questions) {
  const today = dayKey();
  if (questions.some((q) => q.lesson && dayKey(store.answers.get(q.id)?.last_at ?? 0) === today)) return undefined;
  const unit = nextLesson();
  return unit && { name: unit.grammar.title_vi, number: unit.grammar.lesson, href: homeOf(unit.unit_id) };
}

/** Các việc nên làm lúc này, bỏ những việc đã tắt hôm nay. */
function advice() {
  const day = today();
  const all = summarize('*');
  const questions = questionsIn('*');
  const parts = partResults();
  const { weak } = day.plan ?? {};
  const [n, right] = parts[weak] ?? [0, 0];
  const { done, target } = redoGoal(questions.filter(usable), store.answers, day);
  const open = day.quests.filter((q) => !q.paid);
  const { hidden } = seen();
  return adviceOf({
    hour: new Date().getHours(), streak: streak(), done: day.done || day.leave, movesLeft: Math.max(1, DAY_MOVES - day.moves), due: all.due, learn: Math.min(all.fresh, Math.max(0, store.wallet.goal - day.fresh)),
    grammar: weakGrammar(questions), lesson: newLesson(questions), redo: target - done, weak: weak && isKnown(parts, weak) && { name: shortPart(weak), percent: Math.round((right / n) * 100), href: `#/quiz/${enc(formScope(weak))}/focus` },
    quests: open.length, questHref: open.length ? questLink(open[0].key) : undefined, chests: store.wallet.chests.length, tickets: store.wallet.tickets,
  }).filter(({ key }) => !hidden.includes(key));
}

const face = (mood) => h('a', { class: 'coach-face', href: '#/me', 'aria-label': 'Nhân vật của bạn' }, avatarFace(avatarOf(store.wallet), mood));
/** Bong bóng lời nhắc: câu nói, nút tới việc đó, và nút tắt lời nhắc này tới hết ngày. */
const look = () => avatarOf(store.wallet).say; // kiểu bong bóng đang dùng
const bubble = ({ key, label, href }, text, kind, gone) => h('div', { class: 'coach-say', 'data-say': look() }, h('p', null, text), linkButton(label, href, `compact ${kind}`),
  h('button', { type: 'button', class: 'coach-close', 'aria-label': 'Hôm nay thôi nhắc việc này', onclick: () => { keep({ hidden: [...seen().hidden, key] }); gone(); } }, icon('close')));
let last = ''; // lời nhắc hiện lần trước, để chỉ nảy ra khi có lời mới

/** Nhân vật báo có giftcode mới. Nhận được ngay, không phải gõ mã. */
const giftCall = (gift) => h('div', { class: 'coach pop' }, face('happy'), h('div', { class: 'coach-say gift', 'data-say': look() },
  h('p', null, h('b', null, gift.say ?? 'Bạn có giftcode mới!')),
  h('p', null, `${gift.title}: ${giftText(gift)}.`), h('p', { class: 'muted small' }, giftNote(gift)),
  h('div', { class: 'row' }, button('Nhận quà', async () => { await openGift(gift); go('#/'); }, 'compact primary'), button('Để sau', () => { giftLater(); drawHead(); }, 'compact'))));

const head = { box: null, plain: '', code: undefined }; // khối đang hiện ở trang Học, và mã đang được nhắc
function drawHead() {
  const gift = newGift();
  head.code = gift?.code;
  head.box.replaceChildren(gift ? giftCall(gift) : studyCall(head.plain));
}
/** Nhân vật và lời nhắc ở đầu trang Học. Có giftcode mới thì báo trước, xong mới nhắc học. `plain`: câu thay thế khi người học không muốn được nhắc. */
export function coachHead(plain) {
  Object.assign(head, { box: h('div', { class: 'coach-box' }), plain });
  drawHead();
  return head.box;
}
/** Vừa tải lại danh sách mã: có mã mới, hoặc mã đang nhắc vừa bị xóa, thì đổi lời nhắc ngay. */
export function refreshCoach() {
  if (head.box?.isConnected && newGift()?.code !== head.code) drawHead();
}

function studyCall(plain) {
  if (!remindersOn()) return h('p', null, plain);
  const quiet = () => h('div', { class: 'coach quiet' }, face('happy'), h('p', null, plain));
  const [tip] = seen().hidden.length < HUSH ? advice() : [];
  if (!tip) return quiet();
  const pop = last !== tip.text;
  last = tip.text;
  const root = h('div', { class: `coach ${pop ? 'pop' : ''}` }, face(tip.mood), bubble(tip, tip.text, 'primary', () => root.replaceWith(quiet())));
  return root;
}

/** Lời nhắc ở màn kết quả: việc nên làm tiếp theo. `but`: các việc vừa làm xong, không nhắc lại. */
export function coachNext(...but) {
  const { hidden, after } = seen();
  if (!remindersOn() || hidden.length >= HUSH || after >= AFTER_MAX) return null;
  const tip = advice().find(({ key }) => !REWARDS.includes(key) && !but.includes(key));
  if (!tip) return null;
  keep({ after: after + 1 });
  const root = h('div', { class: 'coach next pop' }, face('happy'), bubble(tip, [h('b', null, 'Tiếp theo: '), tip.text], '', () => root.remove()));
  return root;
}

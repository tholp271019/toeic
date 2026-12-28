// Hộp thoại của những nơi vào được ở TOEIC Town và ba thứ trong công viên. Nội dung và luật ở js/town-places.js, khung hộp thoại do js/view-town.js đưa vào.
import { townLook } from './avatar-draw.js';
import { dayKey } from './game.js';
import { animate } from './motion.js';
import { CHEER, SHAKE, STAND, cheerPose, idlePose, shakePose } from './poses.js';
import { answerTalk, earnedSince, finishErrand, mark, payTownJob } from './progress.js';
import { earnings } from './pieces.js';
import { isStarted } from './road.js';
import { usable } from './scope.js';
import { play } from './sfx.js';
import * as store from './store.js';
import { needOf } from './town.js';
import { PLACES, doneIn, isJobDone, isPlaceOpen, jobsIn, jobsOf, levelsPassed, nextJob } from './town-places.js';
import { button, h, icon, linkButton, meter, toast } from './ui.js';
import { runErrand, spokenLine } from './view-errand.js';
import { giftNote, giftText, newGift, openGift } from './view-gift.js';
import { runTalk } from './view-talk.js';

const [WIDE, HIGH, SCALE] = [20, 30, 5]; // khuôn của người đứng cạnh nút, tính theo điểm ảnh của bản đồ
/** Nhân vật của người học đứng cạnh nút: đúng thì nhảy mừng, chưa đúng thì lắc đầu, rồi đứng thở. */
export function mascot(good) {
  const el = Object.assign(document.createElement('canvas'), { width: WIDE * SCALE, height: HIGH * SCALE, className: 'town-me' });
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d');
  const look = townLook(store.wallet);
  const mood = good ? 'happy' : 'worried';
  let begin;
  let calls = 0;
  return animate(el, (t) => {
    // Lần vẽ đầu là hình đứng yên cho máy yêu cầu bớt chuyển động.
    if (calls++) begin ??= t;
    const ago = t - (begin ?? t);
    const pose = begin === undefined ? STAND : good && ago < CHEER ? cheerPose(ago) : !good && ago < SHAKE ? shakePose(ago) : idlePose(t, { look: false });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    look.walk(ctx, (WIDE - 16) / 2, HIGH - 16, 'down', pose, t, SCALE, mood);
  }, { always: true, fast: true });
}

/** Mở tới đâu rồi, viết thành lời. */
const needText = (place) => `Qua ${place.need} màn của lộ trình thì cửa mở. Bạn đã qua ${levelsPassed(store.wallet)} màn.`;

/**
 * `show`, `close`, `leave`: như trong js/view-town.js. `pool()`: mọi từ trong kho, `questions()`: mọi câu hỏi trong kho.
 * `refresh()`: cập nhật dấu trên đầu mọi người sau khi có gì đổi. `go(place)`: đi tới cửa của một nơi.
 */
export function placeTalks({ show, close, leave, pool, questions, refresh, go }) {
  /** Từ có trong sách của người học thì dùng chính thẻ của sách, để lần trả lời này tính vào lịch ôn. */
  function own(words) {
    const known = new Map(pool().map((w) => [w.word.trim().toLowerCase(), w]));
    return words.map((w) => known.get(w.word.toLowerCase()) ?? w);
  }
  const allWords = () => PLACES.flatMap((place) => place.words);

  function jobRow(who, job) {
    const done = isJobDone(store.wallet, job);
    return h('li', null, h('button', { type: 'button', class: 'action fold', onclick: () => start(who, job) },
      h('span', null, h('b', null, job.title), h('small', null, done ? 'Đã xong, làm lại để ôn' : job.words ? `${job.words.length} từ` : `Đóng vai, ${job.steps.length} câu đáp`)), icon(done ? 'check' : 'next')));
  }
  /** Gặp một người trong phòng. */
  function meet(who) {
    const next = nextJob(store.wallet, who);
    const jobs = jobsOf(who);
    show({
      who, tag: who.role, right: `${jobs.filter((job) => isJobDone(store.wallet, job)).length}/${jobs.length} việc`,
      body: [h('h2', { class: 'sr-only', tabindex: '-1' }, who.name), spokenLine(who.hello), h('ul', { class: 'list' }, jobs.map((job) => jobRow(who, job))),
        next && h('p', { class: 'muted small' }, 'Lần đầu xong mỗi việc thì được một rương có vé quay.')],
      foot: [button(next ? 'Bắt đầu' : 'Ôn lại', () => start(who, next ?? jobs[0]), 'primary'), button('Để sau', close)],
    });
  }
  const start = (who, job) => (job.words ? askWords(who, job) : playPart(who, job));

  /** Nút sau khi xong: việc kế tiếp của người này, hoặc đi tiếp. */
  function after(who) {
    const more = nextJob(store.wallet, who);
    return [more && button('Việc tiếp', () => start(who, more), 'primary'), button(more ? 'Đi tiếp' : 'Đóng', close, more ? '' : 'primary')].filter(Boolean);
  }
  function askWords(who, job) {
    runErrand({
      errand: { id: job.id, side: true, preview: true, words: own(job.words), questions: [] }, pool: [...pool(), ...allWords()], leave, thanks: who.thanks,
      show: (content) => show({ who, tag: job.title, ...content }),
      after: async (passed) => {
        if (passed) await payTownJob(job);
        refresh();
        return { foot: after(who) };
      },
    });
  }
  function playPart(who, job) {
    const begin = mark();
    runTalk({
      steps: job.steps, cast: () => who, tag: job.title, show, onclose: leave,
      onend: async (results) => {
        const right = results.filter((r) => r.right).length;
        const need = needOf(results.length);
        const passed = right >= need;
        try {
          await finishErrand(job.id, passed);
          if (passed) await payTownJob(job);
        } catch { toast('Chưa lưu được. Hãy thử lại.'); return close(); }
        refresh();
        play('finish', { share: passed ? 1 : 0 });
        show({
          who, tag: job.title, cheer: passed,
          body: [h('div', { class: `town-end ${passed ? '' : 'failed'}` }, h('h2', { tabindex: '-1' }, passed ? 'Xong việc' : 'Chưa đạt'),
            h('p', null, `Đáp hợp ${right} trong ${results.length} câu. `, passed ? '' : `Cần đúng ${need} câu.`), earnings(earnedSince(begin))), passed && spokenLine(who.thanks)],
          foot: passed ? after(who) : [button('Làm lại', () => playPart(who, job), 'primary'), button('Để sau', close)],
        });
      },
    });
  }

  /** Cửa còn khóa. */
  function locked(place) {
    show({
      body: [h('h2', { tabindex: '-1' }, `${place.name} chưa mở cửa`), h('p', null, needText(place)), meter(levelsPassed(store.wallet), place.need)],
      foot: [linkButton(isStarted(store.wallet) ? 'Mở lộ trình' : 'Bắt đầu lộ trình', '#/road', 'primary'), button('Để sau', close)],
    });
  }

  /* ---------- Công viên ---------- */

  const dailyId = () => `quest:day:${dayKey()}`;
  const isAsked = () => (store.answers.get(dailyId())?.attempts ?? 0) > 0;
  /** Câu của hôm nay: ưu tiên câu ngắn không kèm đoạn văn, cả ngày vẫn là một câu. Kho chưa có câu hỏi thì hỏi một từ. */
  function todaysErrand() {
    const seed = [...dayKey()].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 99991, 7);
    const ready = questions().filter(usable);
    const short = ready.filter((q) => !q.passage && !q.audio && !q.image);
    const list = short.length ? short : ready;
    const words = allWords();
    return { id: dailyId(), side: true, words: list.length ? [] : own([words[seed % words.length]]), questions: list.length ? [list[seed % list.length]] : [] };
  }
  const THANKS = { en: 'Nice! Come back tomorrow for a new question.', vi: 'Hay lắm! Mai quay lại có câu mới nhé.' };
  function daily(who) {
    if (isAsked()) {
      return show({ who, tag: 'Công viên', body: [h('h2', { tabindex: '-1' }, 'Hôm nay bạn đã trả lời'), h('p', null, 'Mỗi ngày bảng này có một câu mới. Mai ghé lại nhé.')], foot: [button('Đóng', close, 'primary')] });
    }
    show({
      who, tag: 'Công viên', body: [h('h2', { tabindex: '-1' }, 'Một câu cho hôm nay'), h('p', null, 'Chỉ một câu, lấy từ kho của bạn. Đúng hay sai thì mai cũng có câu mới.')],
      foot: [button('Trả lời', () => runErrand({
        errand: todaysErrand(), pool: [...pool(), ...allWords()], leave, thanks: THANKS, show: (content) => show({ who, tag: 'Công viên', ...content }),
        after: async () => { refresh(); return { foot: [button('Đi dạo tiếp', close, 'primary')] }; },
      }), 'primary'), button('Để sau', close)],
    });
  }
  function mail(who) {
    const gift = newGift();
    show({
      who, tag: 'Công viên',
      body: gift ? [h('h2', { tabindex: '-1' }, gift.title), h('p', null, giftText(gift)), h('p', { class: 'muted small' }, giftNote(gift))]
        : [h('h2', { tabindex: '-1' }, 'Hộp thư đang trống'), h('p', null, 'Có giftcode mới thì thư sẽ nằm ở đây.')],
      foot: [gift && button('Nhận quà', async () => { await openGift(gift); refresh(); close(); }, 'primary'), button(gift ? 'Để sau' : 'Đóng', close, gift ? '' : 'primary')].filter(Boolean),
    });
  }
  function wish(who) {
    const { tickets } = store.wallet;
    show({
      who, tag: 'Công viên', body: [h('h2', { tabindex: '-1' }, 'Ném một vé, ước một món'), h('p', null, tickets ? `Bạn đang có ${tickets} vé quay.` : 'Bạn chưa có vé nào. Học và làm nhiệm vụ để có vé.')],
      foot: [tickets > 0 && linkButton('Đi quay thưởng', '#/me', 'primary'), button(tickets ? 'Để sau' : 'Đóng', close, tickets ? '' : 'primary')].filter(Boolean),
    });
  }
  const SPOT = { daily, mail, wish };

  return {
    meet, locked, spot: (who) => SPOT[who.id](who),
    /** Dấu trên đầu mọi người và trên cửa: Map id → loại dấu. */
    bubbles(people) {
      const out = new Map();
      for (const who of people) if (nextJob(store.wallet, who)) out.set(who.id, 'work');
      if (!isAsked()) out.set('daily', 'side');
      if (newGift()) out.set('mail', 'event');
      for (const place of PLACES) if (isPlaceOpen(place, store.wallet) && doneIn(store.wallet, place) < jobsIn(place).length) out.set(`door:${place.id}`, 'work');
      return out;
    },
    /** Mục trong túi đồ: các nơi vào được và đã xong mấy việc. */
    section: () => h('section', null, h('h3', null, 'Những nơi vào được'), h('ul', { class: 'list' }, PLACES.map((place) => {
      const open = isPlaceOpen(place, store.wallet);
      const [done, all] = [doneIn(store.wallet, place), jobsIn(place).length];
      return h('li', null, h('button', { type: 'button', class: 'action', onclick: () => (open ? go(place) : locked(place)) }, h('span', { class: 'action-icon' }, icon(open ? 'home' : 'lock')),
        h('span', null, h('b', null, place.name), h('small', null, open ? `${done}/${all} việc` : `Qua ${place.need} màn của lộ trình`)), icon(done === all ? 'check' : 'next')));
    }))),
  };
}

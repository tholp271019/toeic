// Hội thoại ở TOEIC Town: truyện theo tuần, trò chuyện hằng ngày và khách bất ngờ. Mỗi cảnh một màn hình, câu hỏi thì chọn câu đáp hợp như Part 2.
import { studying } from './clock.js';
import { unlockAudio } from './listening.js';
import { answerTalk } from './progress.js';
import { autoTalk, newVoice, speak } from './speech.js';
import { shuffle } from './study.js';
import { PEOPLE } from './town-cast.js';
import { scenesOf } from './town-life.js';
import { decorOf } from './town-room.js';
import { decorPicture } from './town-room-draw.js';
import { button, h, icon, toast } from './ui.js';
import { spokenLine } from './view-errand.js';
import { answerStrip, choiceList, markSound } from './view-session.js';

/** Hàng tim của một người. */
export const heartRow = (hearts, most) => h('span', { class: 'hearts', role: 'img', 'aria-label': `Thân ${hearts} trên ${most} tim` },
  Array.from({ length: most }, (_, i) => icon(i < hearts ? 'heart' : 'lost')));

/**
 * Chạy một cuộc nói chuyện. `steps`: xem js/town-story.js. `cast(who)`: nhân vật { name, role, look } của một id.
 * `show`: như trong js/view-town.js. `counted`: câu đáp có tính công không, đọc lại thì không.
 * Xong thì gọi `onend(results)`, `results`: [{ who, right }].
 */
export function runTalk({ steps, cast, tag, show, onend, onclose, counted = true }) {
  const scenes = scenesOf(steps);
  const asked = scenes.filter((scene) => scene.ask).length;
  const results = [];
  unlockAudio();

  function scene(index, order, picked) {
    const { who, lines, ask } = scenes[index];
    const answered = picked !== undefined;
    const said = lines.filter((line) => line.en);
    const speech = said.length > 0 && { en: said.map((line) => line.en).join(' '), vi: said.map((line) => line.vi).join(' ') };
    const last = index === scenes.length - 1;
    const choices = ask && (order ?? shuffle(ask.choices.map((_, i) => i)));
    let busy = false;

    async function pick(i) {
      if (busy) return;
      busy = true;
      const right = choices[i] === ask.answer;
      try {
        if (counted) await answerTalk(right);
      } catch {
        toast('Chưa lưu được kết quả. Hãy chọn lại.');
        busy = false;
        return;
      }
      results.push({ who, right });
      markSound(results.map((r) => r.right));
      scene(index, choices, i);
    }

    studying('words');
    if (!answered) newVoice();
    show({
      who: who ? cast(who) : null, tag: who ? cast(who).role : tag, onclose: () => onclose(results.length > 0), keep: answered, cheer: answered ? choices[picked] === ask.answer : undefined,
      right: asked > 1 && answerStrip(results.map((r) => r.right), asked, results.length), count: asked > 1 && `Câu ${Math.min(asked, results.length + 1)} trên ${asked}`,
      body: [
        h('h2', { class: 'sr-only', tabindex: '-1' }, tag),
        lines.filter((line) => !line.en).map((line) => h('p', { class: 'town-tale' }, line.vi)),
        speech && spokenLine(speech),
        ask && !answered && h('p', { class: 'town-ask' }, 'Bạn đáp thế nào?'),
        ask && choiceList(choices.map((i) => ask.choices[i].en), choices.indexOf(ask.answer), picked, pick),
        answered && replyNote(ask, ask.choices[choices[picked]])],
      foot: ask && !answered ? [] : [button(last ? 'Xong' : 'Tiếp', () => (last ? end() : scene(index + 1)), 'primary')],
    });
    if (answered && autoTalk()) speak(ask.choices[ask.answer].en); // lời của nhân vật thì hộp thoại đã tự đọc
  }
  function end() {
    studying(null);
    onend(results);
  }
  scene(0);
}

/** Lời giải: vì sao câu đã chọn hợp hay không, và nghĩa của câu đáp đúng. */
function replyNote(ask, chosen) {
  const good = ask.choices[ask.answer];
  const right = chosen === good;
  return h('div', { class: `note answer ${right ? 'good' : 'bad'}`, tabindex: '-1' },
    h('b', null, right ? 'Đáp hợp lắm' : 'Chưa hợp'),
    h('p', null, h('span', { class: 'en', lang: 'en' }, good.en), h('br'), h('span', { class: 'muted' }, good.vi)),
    !right && h('p', null, h('span', { class: 'en', lang: 'en' }, chosen.en), h('br'), h('span', { class: 'muted' }, chosen.vi), h('br'), chosen.why));
}

/** Tình bạn và đồ trang trí vừa được, xem giftsOf trong js/town-life.js. Vàng và rương thì đã có trong earnings. */
export const giftNews = ({ friends, decor }) => [
  friends.map(({ id, points, hearts }) => {
    const { name } = PEOPLE.find((person) => person.id === id);
    return h('p', { class: 'gift-line' }, icon('heart'), hearts ? `Bạn và ${name} đã thân tới ${hearts} tim` : `Thân với ${name} thêm ${points} điểm`);
  }),
  decor.map((id) => h('div', { class: 'won decor-won' }, decorPicture(decorOf(id)), h('span', null, h('b', null, decorOf(id).title), h('small', null, 'Quà cho phòng của bạn'))))];

// Kiểm tra dữ liệu trước khi lưu. Mọi hàm trả về mảng lỗi; mảng rỗng nghĩa là hợp lệ.

import { decorOf, roomNamed } from './town-room.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isFilled = (v) => typeof v === 'string' && v.trim() !== '';

// Trường bắt buộc phải có nội dung, và trường bắt buộc nhưng được phép là chuỗi rỗng.
const VOCAB_FILLED = ['id', 'word', 'pos', 'meaning_vi'];
const VOCAB_TEXT = ['example_en', 'example_vi'];
const VOCAB_OPTIONAL = ['ipa']; // có thì phải là chuỗi
const QUESTION_FILLED = ['id', 'type', 'question'];
const QUESTION_TEXT = ['explanation_vi'];
const QUESTION_FILES = ['audio', 'image', 'ask_audio']; // tên file nghe và hình trong gói ZIP, không bắt buộc

const MIN_CHOICES = 2; // sách có cả bài chọn 1 trong 2 từ, và Đúng/Sai
const MAX_CHOICES = 5; // bài ngữ pháp có câu năm lựa chọn

function checkFields(obj, filled, text, where, errors) {
  for (const key of [...filled, ...text]) {
    if (!(key in obj)) errors.push(`${where}: thiếu trường "${key}"`);
    else if (typeof obj[key] !== 'string') errors.push(`${where}: "${key}" phải là chuỗi`);
    else if (filled.includes(key) && !isFilled(obj[key])) errors.push(`${where}: "${key}" đang để trống`);
  }
}

/** Phần lý thuyết của một bài ngữ pháp, xem js/view-grammar.js. */
function checkGrammar(grammar, errors) {
  if (!isObject(grammar)) return errors.push('Phần: "grammar" phải là một đối tượng');
  if (!Number.isInteger(grammar.lesson) || grammar.lesson < 1) errors.push('Ngữ pháp: "lesson" phải là số thứ tự của bài');
  checkFields(grammar, ['title_vi'], ['title_en', 'summary_vi'], 'Ngữ pháp', errors);
  for (const [key, filled, text] of [['rules', ['name'], ['formula', 'note_vi']], ['examples', ['en'], ['vi']]]) {
    if (!Array.isArray(grammar[key])) errors.push(`Ngữ pháp: "${key}" phải là một mảng`);
    else grammar[key].forEach((row, i) => (isObject(row) ? checkFields(row, filled, text, `Ngữ pháp, "${key}" #${i + 1}`, errors) : errors.push(`Ngữ pháp, "${key}" #${i + 1}: phải là một đối tượng`)));
  }
  if (!Array.isArray(grammar.tips_vi) || !grammar.tips_vi.every(isFilled)) errors.push('Ngữ pháp: "tips_vi" phải là mảng các câu');
  return undefined;
}

const SOUND_LISTS = { sounds: ['ipa', 'name_vi'], minimal_pairs: ['a', 'b'], rules: ['name'], examples: ['en'] };
/** Phần lý thuyết của một bài phát âm, xem js/view-phonics.js. Bài nối âm, trọng âm không có `sounds`; mục nào thiếu thì trang bài bỏ qua mục đó. */
function checkPhonics(phonics, errors) {
  if (!isObject(phonics)) return errors.push('Phần: "phonics" phải là một đối tượng');
  if (!Number.isInteger(phonics.lesson) || phonics.lesson < 1) errors.push('Phát âm: "lesson" phải là số thứ tự của bài');
  checkFields(phonics, ['title_vi'], [], 'Phát âm', errors);
  const rows = (list, key, filled, where) => {
    if (list === undefined) return;
    if (!Array.isArray(list)) { errors.push(`${where}: "${key}" phải là một mảng`); return; }
    list.forEach((row, i) => {
      const at = `${where}, "${key}" #${i + 1}`;
      if (!isObject(row)) { errors.push(`${at}: phải là một đối tượng`); return; }
      checkFields(row, filled, [], at, errors);
      for (const [name, value] of Object.entries(row)) if (!filled.includes(name) && /_vi$|ipa$|^(?:vi|formula)$/.test(name) && value != null && typeof value !== 'string') errors.push(`${at}: "${name}" phải là chuỗi`);
      if (key === 'sounds') rows(row.examples, 'examples', ['word'], at);
    });
  };
  for (const [key, filled] of Object.entries(SOUND_LISTS)) rows(phonics[key], key, filled, 'Phát âm');
  for (const key of ['title_en', 'summary_vi']) if (key in phonics && typeof phonics[key] !== 'string') errors.push(`Phát âm: "${key}" phải là chuỗi`);
  if (phonics.tips_vi !== undefined && !(Array.isArray(phonics.tips_vi) && phonics.tips_vi.every(isFilled))) errors.push('Phát âm: "tips_vi" phải là mảng các câu');
  return undefined;
}

/**
 * @param unit nội dung một file phần
 * @param otherUnits các phần khác đang có, để phát hiện id trùng giữa các phần
 */
export function validateUnit(unit, otherUnits = []) {
  if (!isObject(unit)) return ['File không chứa một đối tượng JSON'];
  if ('cards' in unit && 'answers' in unit) return ['Đây là bản sao lưu. Hãy dùng nút "Nhập bản sao lưu"'];
  if (Array.isArray(unit.units)) {
    return ['Đây là file index. Hãy chọn các file phần (unit-XX.json), hoặc tải file index bằng URL'];
  }

  const errors = [];
  checkFields(unit, ['unit_id', 'title'], ['source_pages'], 'Phần', errors);
  if ('book' in unit && !isFilled(unit.book)) errors.push('Phần: "book" phải là tên sách');
  if ('grammar' in unit) checkGrammar(unit.grammar, errors);
  if ('phonics' in unit) checkPhonics(unit.phonics, errors);
  const passages = unit.passages ?? [];
  if (!Array.isArray(passages) || !passages.every(isFilled)) errors.push('Phần: "passages" phải là mảng các đoạn văn');

  const owner = new Map();
  for (const other of otherUnits) {
    if (other.unit_id === unit.unit_id) continue; // nạp lại cùng phần = thay thế
    for (const item of [...other.vocabulary, ...other.questions]) owner.set(item.id, other.unit_id);
  }
  const seen = new Map();
  const checkId = (id, where) => {
    if (!isFilled(id)) return;
    if (seen.has(id)) errors.push(`${where}: id "${id}" trùng với ${seen.get(id)}`);
    else if (owner.has(id)) errors.push(`${where}: id "${id}" đã có trong phần "${owner.get(id)}"`);
    else seen.set(id, where);
  };

  for (const key of ['vocabulary', 'questions']) {
    if (!(key in unit)) errors.push(`Phần: thiếu trường "${key}"`);
    else if (!Array.isArray(unit[key])) errors.push(`Phần: "${key}" phải là một mảng`);
  }

  if (Array.isArray(unit.vocabulary)) {
    unit.vocabulary.forEach((v, i) => {
      const where = `Từ vựng #${i + 1}`;
      if (!isObject(v)) return errors.push(`${where}: phải là một đối tượng`);
      checkFields(v, VOCAB_FILLED, VOCAB_TEXT, where, errors);
      for (const key of VOCAB_OPTIONAL) if (key in v && typeof v[key] !== 'string') errors.push(`${where}: "${key}" phải là chuỗi`);
      checkId(v.id, where);
    });
  }

  if (Array.isArray(unit.questions)) {
    unit.questions.forEach((q, i) => {
      const where = `Câu hỏi #${i + 1}`;
      if (!isObject(q)) return errors.push(`${where}: phải là một đối tượng`);
      checkFields(q, QUESTION_FILLED, QUESTION_TEXT, where, errors);
      if ('format' in q && !isFilled(q.format)) errors.push(`${where}: "format" phải là tên dạng bài`);
      for (const key of QUESTION_FILES) if (key in q && !isFilled(q[key])) errors.push(`${where}: "${key}" phải là tên file`);
      if ('lead_audio' in q && !(Array.isArray(q.lead_audio) && q.lead_audio.every(isFilled))) errors.push(`${where}: "lead_audio" phải là mảng tên file`);
      if (q.tts_text != null && typeof q.tts_text !== 'string') errors.push(`${where}: "tts_text" phải là chữ để đọc`);
      checkId(q.id, where);

      if (!('choices' in q)) errors.push(`${where}: thiếu trường "choices"`);
      else if (!Array.isArray(q.choices) || q.choices.length < MIN_CHOICES || q.choices.length > MAX_CHOICES || !q.choices.every(isFilled)) {
        errors.push(`${where}: "choices" phải gồm từ ${MIN_CHOICES} đến ${MAX_CHOICES} đáp án có nội dung`);
      } else if (new Set(q.choices.map((c) => c.trim())).size !== q.choices.length) {
        errors.push(`${where}: "choices" có đáp án bị lặp`);
      }

      if (!('answer_index' in q)) errors.push(`${where}: thiếu trường "answer_index"`);
      else {
        const top = (Array.isArray(q.choices) ? q.choices.length : MAX_CHOICES) - 1;
        if (!Number.isInteger(q.answer_index) || q.answer_index < 0 || q.answer_index > top) {
          errors.push(`${where}: "answer_index" là ${JSON.stringify(q.answer_index)}, phải là số nguyên từ 0 đến ${top}`);
        }
      }
      if ('passage_index' in q && !(Number.isInteger(q.passage_index) && q.passage_index in passages)) {
        errors.push(`${where}: "passage_index" là ${JSON.stringify(q.passage_index)}, không có đoạn văn này trong "passages"`);
      }
    });
  }

  if (!errors.length && !unit.vocabulary.length && !unit.questions.length) {
    errors.push('Phần không có từ vựng hay câu hỏi nào');
  }
  return errors;
}

export function validateIndex(index) {
  if (!isObject(index) || !Array.isArray(index.units)) return ['File index phải có dạng { "units": ["unit-01.json"] }'];
  if (!index.units.length) return ['File index không liệt kê phần nào'];
  if (!index.units.every(isFilled)) return ['Mỗi mục trong "units" phải là tên file'];
  return [];
}

const isCount = (n) => Number.isInteger(n) && n >= 0;
const DAY_COUNTS = ['moves', 'fresh', 'review', 'quiz', 'drill', 'fixed', 'gold'];

const isSpan = (span) => span === undefined || (Array.isArray(span) && span.length === 2 && span.every(isCount) && span[0] <= span[1]);

/** Mục nào có thì phải đúng dạng, thiếu thì coi như chưa chơi tới. */
const isTown = ({ story, friends, talked, event, held, jobs } = {}) => (jobs === undefined || (Array.isArray(jobs) && jobs.every(isFilled))) && (story === undefined || (isObject(story) && isFilled(story.start) && isFilled(story.week) && [story.opened, story.count, story.read].every(isCount)))
  && (friends === undefined || (isObject(friends) && Object.values(friends).every(isCount)))
  && (talked === undefined || (isObject(talked) && isFilled(talked.day) && Array.isArray(talked.ids)))
  && [event, held].every((day) => day === undefined || isFilled(day));
const isRoom = ({ own, put, paper, ground, at, more } = {}) => (at === undefined || isFilled(at)) && (more === undefined || (isObject(more) && Object.entries(more).every(([id, room]) => Boolean(roomNamed(id)) && isObject(room) && isRoom({ put: room.put, paper: room.paper, ground: room.ground }))))
  && (own === undefined || (Array.isArray(own) && own.every(isFilled)))
  && (put === undefined || (Array.isArray(put) && put.every((p) => isObject(p) && Boolean(decorOf(p.id)?.w) && isCount(p.x) && isCount(p.y) && [undefined, 0, 1, 2, 3].includes(p.r))))
  && [paper, ground].every((id) => id === undefined || Boolean(decorOf(id)));

const isRoad = ({ stage, since, cleared = {}, skips = [], stages = {} }) => (stage === undefined || (isCount(stage) && Number.isFinite(since)))
  && [cleared, stages].every((list) => isObject(list) && Object.values(list).every(isFilled)) && Array.isArray(skips) && skips.every(isFilled);

export function validateBackup(data) {
  if (!isObject(data) || data.app !== 'toeic-pwa') return ['Đây không phải bản sao lưu của app này'];
  if (data.version !== 1) return [`Không hỗ trợ bản sao lưu phiên bản ${JSON.stringify(data.version)}`];
  for (const key of ['units', 'cards', 'answers']) {
    if (!Array.isArray(data[key])) return [`Bản sao lưu thiếu mảng "${key}"`];
  }

  const errors = [];
  const checked = [];
  const unitIds = new Set();
  data.units.forEach((unit, i) => {
    const found = validateUnit(unit, checked);
    errors.push(...found.map((e) => `Phần thứ ${i + 1}: ${e}`));
    if (found.length) return;
    if (unitIds.has(unit.unit_id)) errors.push(`Phần thứ ${i + 1}: unit_id "${unit.unit_id}" bị lặp`);
    unitIds.add(unit.unit_id);
    checked.push(unit);
  });
  data.cards.forEach((c, i) => {
    const ok = isObject(c) && isFilled(c.id) && Number.isInteger(c.box) && c.box >= 1 && c.box <= 5 && Number.isFinite(c.due)
      && (c.stability === undefined || (c.stability > 0 && c.difficulty >= 1 && c.difficulty <= 10 && Number.isFinite(c.last_at)));
    if (!ok) errors.push(`Tiến độ thẻ #${i + 1} không hợp lệ`);
  });
  data.answers.forEach((a, i) => {
    const ok = isObject(a) && isFilled(a.id) && isCount(a.attempts) && isCount(a.correct)
      && a.correct <= a.attempts && typeof a.last_correct === 'boolean' && Number.isFinite(a.last_at) && (a.left === undefined || isCount(a.left));
    if (!ok) errors.push(`Kết quả quiz #${i + 1} không hợp lệ`);
  });
  // Bản sao lưu cũ chưa có nhật ký ngày và ví.
  const { days = [], wallet = [], notes = [] } = data;
  if (!Array.isArray(notes) || !notes.every((n) => isObject(n) && VOCAB_FILLED.every((key) => isFilled(n[key])) && Number.isFinite(n.at)
    && ['ipa', 'example_en', 'example_vi', 'seen'].every((key) => typeof n[key] === 'string'))) errors.push('Sổ từ vựng không hợp lệ');
  if (!Array.isArray(days) || !Array.isArray(wallet)) return [...errors, 'Nhật ký ngày học không hợp lệ'];
  days.forEach((d, i) => {
    const ok = isObject(d) && /^\d{4}-\d\d-\d\d$/.test(d.day) && DAY_COUNTS.every((key) => isCount(d[key]))
      && Array.isArray(d.quests) && d.quests.every((q) => isObject(q) && isFilled(q.key) && isCount(q.target) && isCount(q.gold))
      && [d.talk, d.hear, d.redo, d.xp, d.fight, d.errand, d.race, d.combo].every((n) => n === undefined || isCount(n))
      && (d.time === undefined || (isObject(d.time) && Object.values(d.time).every((n) => Number.isFinite(n) && n >= 0)))
      && (d.parts === undefined || (isObject(d.parts) && Object.values(d.parts).every((p) => Array.isArray(p) && p.length === 2 && p.every(isCount) && p[1] <= p[0])))
      && (d.plan === undefined || isObject(d.plan))
      && (d.extra === undefined || (Array.isArray(d.extra) && d.extra.every((q) => isObject(q) && isFilled(q.key) && isCount(q.target))));
    if (!ok) errors.push(`Ngày học #${i + 1} không hợp lệ`);
  });
  wallet.forEach((w) => {
    const ok = isObject(w) && w.id === 'me' && ['gold', 'gems', 'freezes', 'best', 'goal'].every((key) => isCount(w[key]))
      && ['looks', 'wishes', 'spent'].every((key) => Array.isArray(w[key])) && w.looks.every(isFilled)
      && [...w.wishes, ...w.spent].every((x) => isObject(x) && isFilled(x.title) && isCount(x.price) && ['gold', 'gem'].includes(x.coin))
      // Các mục thêm sau: ví cũ chưa có.
      && (w.swaps === undefined || isCount(w.swaps)) && (w.items === undefined || (Array.isArray(w.items) && w.items.every(isFilled)))
      && (w.wear === undefined || isObject(w.wear)) && (w.records === undefined || (isObject(w.records) && Object.values(w.records).every(isCount)))
      && (w.seeds === undefined || (Array.isArray(w.seeds) && w.seeds.every((s) => isObject(s) && isCount(s.from) && Array.isArray(s.kinds) && s.kinds.length > 0 && s.kinds.every(isFilled))))
      && (w.chests === undefined || (Array.isArray(w.chests) && w.chests.every((c) => isObject(c) && isFilled(c.id) && isFilled(c.title) && isSpan(c.gold) && isSpan(c.gems) && [c.tickets, c.legend].every((n) => n === undefined || isCount(n)) && (c.set === undefined || isFilled(c.set)))))
      && (w.mocks === undefined || (Array.isArray(w.mocks) && w.mocks.every((x) => isObject(x) && isFilled(x.kind) && Number.isFinite(x.at) && isCount(x.right) && isCount(x.total) && (x.score === undefined || (isObject(x.score) && isCount(x.score.total))) && (x.fresh === undefined || isCount(x.fresh)) && (x.paper === undefined || isFilled(x.paper)))))
      && (w.peaks === undefined || (isObject(w.peaks) && Object.values(w.peaks).every(isFilled)))
      && (w.chain === undefined || (isObject(w.chain) && isFilled(w.chain.week) && isCount(w.chain.paid) && Array.isArray(w.chain.steps) && w.chain.steps.every((x) => isObject(x) && isFilled(x.key) && isCount(x.target))))
      && (w.kit === undefined || (isObject(w.kit) && Object.values(w.kit).every(isCount)))
      && (w.town === undefined || isTown(w.town)) && (w.room === undefined || isRoom(w.room))
      && (w.passes === undefined || (Array.isArray(w.passes) && w.passes.every(isFilled)))
      && [w.marked, w.fast].every((n) => n === undefined || isCount(n)) && (w.medals === undefined || (isObject(w.medals) && Object.values(w.medals).every(isFilled)))
      && (w.bosses === undefined || (isObject(w.bosses) && Object.values(w.bosses).every((b) => isObject(b) && isCount(b.wins) && isCount(b.tries) && (b.lost === undefined || isCount(b.lost)))))
      && [w.tickets, w.pity, w.dry, w.luck].every((n) => n === undefined || isCount(n)) && [w.gear, w.sets].every((list) => list === undefined || (Array.isArray(list) && list.every(isFilled))) && (w.avatar === undefined || isObject(w.avatar)) && (w.fx === undefined || isObject(w.fx))
      && (w.fests === undefined || (isObject(w.fests) && Object.values(w.fests).every((f) => isObject(f) && Array.isArray(f.steps) && f.steps.every(isCount) && Array.isArray(f.days) && f.days.every(isFilled))))
      && (w.codes === undefined || (isObject(w.codes) && Object.values(w.codes).every(isFilled)))
      && (w.road === undefined || (isObject(w.road) && isRoad(w.road)))
      && (w.exams === undefined || (isObject(w.exams) && Object.values(w.exams).every((x) => isObject(x) && isCount(x.right) && isCount(x.total))));
    if (!ok) errors.push('Ví thưởng không hợp lệ');
  });
  return errors;
}

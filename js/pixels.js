// Hình điểm ảnh cho phần trò chơi: biểu tượng 12 × 12 vẽ bằng chữ, và cách đổi một hình vẽ nét tròn thành hình điểm ảnh.
import { animate } from './motion.js';

const NS = 'http://www.w3.org/2000/svg';
const COLORS = {
  k: '#0c0e1f', w: '#ffffff', y: '#ffc93c', o: '#c9821c', r: '#ff6b7d', R: '#b3324a', b: '#8fe0f7', B: '#2f9cc2', p: '#cdb0ff', P: '#8257d6', g: '#6fdc8c', G: '#2f9a54',
  n: '#c0763a', N: '#7a431b', s: '#aab4e0', f: '#ff9142', F: '#d4541b', m: '#ffb6d0', M: '#ff6fa3', u: '#7fb2f5', U: '#3f72c2', c: '#d8f0ff', d: '#3b4280', x: 'currentColor',
};
const HEART = '/..kkk..kkk../.krrrkkrrrk./krwwrrrrrrRk/krwrrrrrrrRk/krrrrrrrrrRk/.krrrrrrrRk./..krrrrrRk../...krrrRk.../....krRk..../.....kk.....';
/** Mỗi hình 12 hàng nối bằng dấu /, mỗi chữ là một ô màu. `x` lấy màu chữ quanh nó. */
const ART = {
  gold: '....kkkk..../..kkyyyykk../.kyywwyyyyk./.kywyyyyyok./kyyyyooyyyok/kyyyyooyyyok/kyyyyooyyyok/kyyyyooyyyok/.kyyyyyyyok./.kyyyyyyook./..kkooookk../....kkkk....',
  gem: '/..kkkkkkkk../.kwbbbbbbBk./kwbbwbbbbbBk/kkkkkkkkkkkk/kbbbkbbkBBBk/.kbbkbbkBBk./..kbbbbBBk../...kbbBBk.../....kbBk..../.....kk.....',
  xp: '......kkkk../.....kpppk../....kpppk.../...kpppk..../..kpppkkkk../.kppppppPk../.kkkkpppk.../....kppPk.../...kppPk..../...kpPk...../..kpPk....../..kkk.......',
  ticket: '//kkkkkkkkkkkk/kmMMMMMkMMMk/kMMMyMMMMMMk/.kMyyyMkMMk./.kMMyMMMMMk./kMMMMMMkMMMk/kRRRRRRRRRRk/kkkkkkkkkkkk',
  heart: HEART,
  lost: HEART.replace(/[rwR]/g, 'd'),
  shield: '.kkkkkkkkkk./.kwuuuuuuUk./.kuuuwwuuUk./.kuwwwwwwUk./.kuwwwwwwUk./.kuuuwwuuUk./.kuuuwwuuUk./.kuuuuuuuUk./..kuuuuuUk../...kuuuUk.../....kuUk..../.....kk.....',
  lens: '..kkkkk...../.kcwwcck..../kcwccccck.../kcwccccck.../kccccccck.../kccccccck.../.kccccck..../..kkkkknk.../.......knnk./........knnk/.........kkk',
  candy: '//kk........kk/kmk.kkkk.kmk/kmmkMMMMkmmk/kmkMwMMMMkmk/kmkMMMMmMkmk/kmmkMMMMkmmk/kmk.kkkk.kmk/kk........kk',
  combo: '.....kk...../....kfk...../....kffk..../..k.kfffk.../.kfkkffffk../.kffffyffk../kffffyyfffk./kfffyyyyffk./kffyywyyyfk./kffyywwyyFk./.kffywwyFk../..kkkkkkk...',
  sprout: '/.kkk...kkkk./kgggk.kggggk/kggggkgggGk./.kgggkgGGk../..kkkGkkk.../....kGk...../....kGk...../....kGk...../..kkkkkkk.../.kNNNNNNNk../.kkkkkkkkk..',
  crown: '//.....kk...../kk..kyyk..kk/kykkyyyykkyk/kyyyyyyyyyyk/kyyyyyyyyyyk/kyyryyyyryok/kyyyyrryyyok/kooooooooook/kkkkkkkkkkkk',
  star: '.....kk...../....kyyk..../....kywk..../kkkkyywykkkk/kyyyyyyyyyyk/.kyyyyyyyyk./..kyyyyyyk../..kyyyyyyk../.kyyyyyyyok./.kyyokkoyok./kyokk..kkoyk/kkk......kkk',
  chest: '/..kkkkkkkk../.knnnnnnnnk./knnnnnnnnnNk/knnnnnnnnnNk/kNNNkyykNNNk/kkkkkyykkkkk/knnnkkkknnNk/knnnnnnnnnNk/knnnnnnnnNNk/kkkkkkkkkkkk',
  sword: '.........kkk/........kwsk/.......kwsk./......kwsk../.....kwsk.../.kk.kwsk..../.kykwsk...../..kysk....../.kNkyk....../kNNkkyk...../kNk..kk...../kkk.........',
  gift: '..kkk..kkk../.krrrkkrrrk./.krkrrrrkrk./kkkkkrrkkkkk/kyyyyrryyyyk/kkkkkrrkkkkk/.kyyyrryyok./.kyyyrryyok./.kyyyrryyok./.kyyyrryyok./.kkkkkkkkkk.',
  clover: '..kkk..kkk../.kgggkkgggk./.kggggggGgk./.kgggggggGk./..kkggggkk../..kkggggkk../.kggggggGgk./.kgggGggGGk./.kgGkkGkGGk./..kk.kGkkk../......kGk.../.......kk...',
  owl: 'kk........kk/kPkkkkkkkkPk/kPPPPPPPPPPk/kPwwwPPwwwPk/kPwkwPPwkwPk/kPwwwyywwwPk/kPPPPyyPPPPk/kPppppppppPk/kPpPppppPpPk/.kPppppppPk./..kPPPPPPk../...kkkkkk...',
  rocket: '.....kk...../....kwsk..../...kwwssk.../...kwbBsk.../...kwbBsk.../...kwwssk.../..kkwwsskk../.krkwwsskrk./.krkkkkkkrk./.kk.kffk.kk./....kyyk..../.....kk.....',
  plane: '.....kk...../....kwuk..../....kuuk..../....kuuk..../...kkuukk.../..kuuuuuUk../.kuuuuuuuUk./kuukkuuUkkUk/.kk.kuUk.kk./...kkuUkk.../..kuuuUUUk../..kkkkkkkk..',
  mug: '...w..w...../..w..w....../...w..w...../.kkkkkkkk.../.knnnnnnkkk./.kwyyyyok.k./.kwyyyyok.k./.kwyyyyok.k./.kwyyyyokkk./.kwyyyyok.../..kooook..../...kkkk.....',
  bulb: '...kkkkkk.../..kyyyyyyk../.kywwyyyyok./.kywyyyyyok./.kyyyyyyyok./.kyyyoyyyok./..kyyoyyok../...kyoyok.../...kkkkkk.../...kssssk.../...kssssk.../....kkkk....',
  fire: '.....kk...../....kfk...../....kffk.k../..k.kfffkfk./.kfkkfffffk./.kfffffyffFk/kffffyyyfffk/kfffyyyyyfFk/kffyywwyyfFk/.kfyywwyyFk./..kffyyfFk../...kkkkkk...',
  cup: '/.kkkkkkkkkk./kykyywyyokyk/kykyywyyokyk/kykyyyyyokyk/.kkyyyyyokk./..kyyyyyok../...kyyyok.../....kyok..../....kyok..../..kkyyyokk../..kkkkkkkk..',
  check: '//..........xx/.........xxx/........xxx./xx.....xxx../xxx...xxx.../.xxx.xxx..../..xxxxx...../...xxx....../....x.......',
  next: '/....xx....../....xxx...../.....xxx..../......xxx.../.......xxx../.......xxx../......xxx.../.....xxx..../....xxx...../....xx......',
  back: '/......xx..../.....xxx..../....xxx...../...xxx....../..xxx......./..xxx......./...xxx....../....xxx...../.....xxx..../......xx....',
  close: '/.xx......xx./.xxx....xxx./..xxx..xxx../...xxxxxx.../....xxxx..../....xxxx..../...xxxxxx.../..xxx..xxx../.xxx....xxx./.xx......xx.',
  lock: '/....xxxx..../...xx..xx.../..xx....xx../..xx....xx../.xxxxxxxxxx./.xxxxxxxxxx./.xxxx..xxxx./.xxxx..xxxx./.xxxxxxxxxx./.xxxxxxxxxx.',
  bag: '....xxxx..../...xx..xx.../...xx..xx.../.xxxxxxxxxx./xxxxxxxxxxxx/xxx......xxx/xxxxxxxxxxxx/xxxxx..xxxxx/xxxxx..xxxxx/xxxxxxxxxxxx/xxxxxxxxxxxx/.xxxxxxxxxx.',
};

/** Các ô cùng màu nằm liền nhau trong một hàng thì gộp thành một hình chữ nhật. */
function draw(art) {
  const el = document.createElementNS(NS, 'svg');
  for (const [key, value] of Object.entries({ class: 'icon pixel', viewBox: '0 0 12 12', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' })) el.setAttribute(key, value);
  art.split('/').forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/([a-zA-Z])\1*/g)) {
      const rect = document.createElementNS(NS, 'rect');
      for (const [key, value] of Object.entries({ x, y, width: run.length, height: 1, fill: COLORS[run[0]] })) rect.setAttribute(key, value);
      el.append(rect);
    }
  });
  return el;
}

/** Biểu tượng điểm ảnh, hoặc undefined khi hình đó chưa có bản điểm ảnh. */
export const pixelIcon = (name) => (Object.hasOwn(ART, name) ? draw(ART[name]) : undefined);

const sprites = new Map();

/** Vẽ hình SVG vào lưới nhỏ, ô nào phủ chưa tới nửa thì bỏ, để mép hình thành bậc thang. */
async function shrink(picture, width, height, style) {
  const copy = picture.cloneNode(true);
  if (style) copy.prepend(Object.assign(document.createElementNS(NS, 'style'), { textContent: style }));
  for (const [key, value] of Object.entries({ xmlns: NS, width, height, 'shape-rendering': 'geometricPrecision' })) copy.setAttribute(key, value);
  const image = new Image();
  await new Promise((resolve, reject) => {
    Object.assign(image, { onload: resolve, onerror: reject });
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  });
  const small = document.createElement('canvas');
  Object.assign(small, { width, height });
  const pen = small.getContext('2d', { willReadFrequently: true });
  pen.drawImage(image, 0, 0, width, height);
  const dots = pen.getImageData(0, 0, width, height);
  for (let i = 3; i < dots.data.length; i += 4) dots.data[i] = dots.data[i] > 120 ? 255 : 0;
  pen.putImageData(dots, 0, 0);
  return small;
}

/**
 * Bản điểm ảnh của một hình SVG, là một canvas. `key`: tên để khỏi vẽ lại lần sau. `picture`: hình gốc có viewBox.
 * `width`: số ô theo chiều ngang. `style`: css của hình, vì hình được vẽ riêng nên không thấy css/style.css.
 * `live(ctx, hình nhỏ, giây)`: tự vẽ từng khung cho hình cử động, trên canvas có lưới dày gấp đôi, xem js/motion.js.
 * Lần đầu cần vài mili giây mới có hình. Máy không vẽ được thì hiện lại hình gốc.
 */
export function pixelated(key, picture, { width = 48, style, live } = {}) {
  const [, , w, h] = picture.getAttribute('viewBox').split(' ').map(Number);
  const canvas = document.createElement('canvas');
  const height = Math.round((width * h) / w);
  Object.assign(canvas, live ? { width: width * 2, height: height * 2 } : { width, height });
  const ctx = canvas.getContext('2d');
  const put = (small) => (live ? animate(canvas, (t) => { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.imageSmoothingEnabled = false; live(ctx, small, t); }) : ctx.drawImage(small, 0, 0));
  if (!sprites.has(key)) sprites.set(key, shrink(picture, width, height, style).then((small) => { sprites.set(key, small); return small; }));
  const known = sprites.get(key);
  if (known instanceof Promise) known.then(put, () => { sprites.delete(key); canvas.replaceWith(picture); });
  else put(known);
  return canvas;
}

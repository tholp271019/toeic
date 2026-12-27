// Thưởng theo mốc điểm của bài thi thật (cả đề 200 câu). Không đụng tới DOM hay bộ nhớ.
import { MOCKS_KEPT, MOCK_FRESH, PEAKS, PEAK_AGAIN } from './config.js';
import { chest } from './game.js';

/** Lần thi này có tính vào mốc điểm không: thi cả đề, và đủ câu mới. Các lần thi trước bản này không ghi số câu mới thì vẫn tính. */
export const isRanked = (mock) => mock.kind === 'full' && Boolean(mock.score) && (mock.fresh === undefined || mock.fresh >= MOCK_FRESH);
/** Điểm cao nhất trong các lần thi có tính. */
export const bestScore = (wallet) => Math.max(0, ...wallet.mocks.filter(isRanked).map((mock) => mock.score.total));
/** Mốc kế tiếp chưa đạt: [điểm, phần thưởng], hoặc undefined khi đã qua hết. */
export const nextPeak = (wallet) => PEAKS.find(([points]) => !wallet.peaks[points]);

/** Trao rương của mọi mốc đã đạt mà chưa thưởng. Không có gì mới thì trả về chính ví cũ. */
export function payPeaks(wallet, day) {
  const best = bestScore(wallet);
  const won = PEAKS.filter(([points]) => points <= best && !wallet.peaks[points]);
  if (!won.length) return wallet;
  return {
    ...wallet,
    peaks: { ...wallet.peaks, ...Object.fromEntries(won.map(([points]) => [points, day])) },
    chests: [...wallet.chests, ...won.map(([points, prize]) => chest('peak', points, `Thi thật đạt ${points} điểm`, prize))],
  };
}

/** Ghi kết quả một lần thi thử, rồi trao thưởng. Đạt lại mốc cũ thì được rương nhỏ. Mỗi loại đề giữ lại MOCKS_KEPT lần gần nhất. */
export function enterMock(wallet, mock, day) {
  const same = wallet.mocks.filter(({ kind }) => kind === mock.kind);
  const old = same.length >= MOCKS_KEPT ? same[0] : null;
  const next = payPeaks({ ...wallet, mocks: [...wallet.mocks.filter((one) => one !== old), mock] }, day);
  const again = isRanked(mock) && mock.score.total >= PEAKS[0][0] && !PEAKS.some(([points]) => next.peaks[points] && !wallet.peaks[points]);
  return again ? { ...next, chests: [...next.chests, chest('mock', mock.at, `Thi thật được ${mock.score.total} điểm`, PEAK_AGAIN)] } : next;
}

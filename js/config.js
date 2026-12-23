// Các giá trị cấu hình của app. Đổi ở đây, không cần sửa nơi khác.

// Nguồn dữ liệu mặc định: file index liệt kê các phần (đường dẫn tương đối hoặc URL đầy đủ).
export const DEFAULT_INDEX_URL = 'data/index.json';

// Leitner 5 hộp: số ngày chờ trước lần ôn tiếp theo khi thẻ nằm ở hộp 2..5.
export const BOX_DAYS = { 2: 2, 3: 4, 4: 8, 5: 16 };
export const FORGOT_MINUTES = 10; // "Quên": về hộp 1, ôn lại sau vài phút
export const HARD_DAYS = 1;       // "Khó": giữ nguyên hộp, ôn lại ngày mai
export const MASTERED_BOX = 4;    // Từ hộp này trở lên tính là "đã thuộc"

export const CARDS_PER_SESSION = 20;
export const QUESTIONS_PER_SESSION = 20;
export const PRACTICE_SIZE = 10; // số câu trong một lượt luyện tập
export const MATCH_PAIRS = 5;    // số cặp trong một bảng nối
export const MATCH_BOARDS = 4;   // số bảng khi chỉ luyện nối cặp

/* ---------- Tạo từ PDF bằng Gemini ---------- */

// Đổi model ở đây. Danh sách model: https://ai.google.dev/gemini-api/docs/models
// App dùng model đầu tiên; khi model đó quá tải hoặc hết hạn mức ngày thì chuyển sang model kế tiếp.
export const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
export const GEMINI_THINKING = 'medium';        // low | medium | high
export const GEMINI_MAX_OUTPUT_TOKENS = 65536;  // giới hạn của model, tính cả phần suy nghĩ
export const PDF_RESOLUTION = 'high';           // low | medium | high: càng cao càng đọc rõ chữ nhỏ, càng tốn token
export const PAGES_PER_UNIT = 10;               // số trang mặc định cho mỗi lần gửi Gemini
export const PDF_MAX_MB = 50;                   // giới hạn của Gemini cho một file PDF

export const RETRY_LIMIT = 6;                          // số lần thử tối đa cho mỗi yêu cầu
export const RETRY_WAITS = [10, 20, 40, 60, 60];       // giây chờ khi Gemini không nói rõ cần chờ bao lâu
export const RETRY_MAX_WAIT = 180;                     // Gemini bảo chờ lâu hơn mức này thì dừng hẳn
export const REQUEST_TIMEOUT_MINUTES = 4;               // chờ một nhóm trang lâu hơn mức này thì coi như model quá tải
export const UPLOAD_TIMEOUT_MINUTES = 15;

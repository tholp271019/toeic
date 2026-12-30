# Vẽ hình cho các kỹ năng Huyền thoại (rồng, đại bàng, nắm đấm, kiếm) rồi ghi vào js/skill-art.js.
# Mỗi hình vẽ bằng nét cong ở cỡ lớn gấp S lần, rồi mỗi ô lấy màu chiếm nhiều nhất, nên ra điểm ảnh gọn, không bị nhòe.
# Chạy: python docs/ve-ky-nang.py [thư mục để xem thử]
import base64, io, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

S = 8
INK = '#150a1e'
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


class Art:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.img = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def poly(self, pts, color):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill=rgb(color) + (255,))

    def blob(self, pts, color):
        self.poly(curve(pts, True), color)

    def oval(self, x, y, rx, ry, color):
        self.d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill=rgb(color) + (255,))

    def taper(self, pts, wide, color):
        """Nét cong thon dần. `wide`: bề rộng ở đầu và ở cuối, hoặc một hàm."""
        line = curve(pts, False)
        n = len(line) - 1
        f = wide if callable(wide) else (lambda k: wide[0] + (wide[1] - wide[0]) * k)
        left, right = [], []
        for i, (x, y) in enumerate(line):
            a, b = line[max(0, i - 1)], line[min(n, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            m = math.hypot(dx, dy) or 1
            r = f(i / n) / 2
            left.append((x - dy / m * r, y + dx / m * r)); right.append((x + dy / m * r, y - dx / m * r))
        self.poly(left + right[::-1], color)

    def done(self, line=INK, turn=0):
        img = self.img.rotate(turn, Image.NEAREST) if turn else self.img
        a = np.array(img).reshape(self.h, S, self.w, S, 4).swapaxes(1, 2).reshape(self.h, self.w, S * S, 4)
        keys = (a[..., 0].astype(np.int64) << 16) | (a[..., 1].astype(np.int64) << 8) | a[..., 2]
        keys[a[..., 3] == 0] = -1
        out = np.zeros((self.h, self.w, 4), np.uint8)
        for y in range(self.h):
            for x in range(self.w):
                k = keys[y, x]; solid = k[k >= 0]
                if len(solid) < S * S * 0.45: continue
                v, c = np.unique(solid, return_counts=True); m = int(v[c.argmax()])
                out[y, x] = (m >> 16, m >> 8 & 255, m & 255, 255)
        if line:
            on = out[..., 3] > 0
            near = np.zeros_like(on)
            near[1:] |= on[:-1]; near[:-1] |= on[1:]; near[:, 1:] |= on[:, :-1]; near[:, :-1] |= on[:, 1:]
            out[near & ~on] = rgb(line) + (255,)
        return Image.fromarray(out)


def curve(pts, closed, steps=14):
    n = len(pts); res = []
    for i in range(n if closed else n - 1):
        p = [pts[(i + k) % n] if closed else pts[min(n - 1, max(0, i + k))] for k in (-1, 0, 1, 2)]
        for s in range(steps):
            t = s / steps
            res.append(tuple(0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3) for a in (0, 1)))
    if not closed: res.append(pts[-1])
    return res


# ---------- Rồng: đầu nhìn nghiêng, há miệng, quay sang phải ----------
def dragon():
    a = Art(104, 88)
    D, M, L, H = '#7d1420', '#c9241f', '#ef4a2a', '#ff8a3c'
    # Bờm lửa sau đầu
    for pts, w, c in [
        ([(48, 40), (30, 30), (16, 30), (2, 20)], 13, '#a81a1c'), ([(46, 48), (28, 46), (14, 52), (0, 48)], 14, '#a81a1c'), ([(46, 58), (30, 62), (18, 72), (4, 74)], 14, '#a81a1c'), ([(50, 62), (40, 72), (32, 82), (20, 86)], 12, '#a81a1c'),
        ([(48, 42), (32, 36), (20, 38), (8, 32)], 10, '#f0641e'), ([(46, 52), (30, 54), (18, 60), (6, 61)], 10, '#f0641e'), ([(48, 60), (36, 68), (26, 78), (14, 80)], 9, '#f0641e'),
        ([(48, 45), (36, 42), (26, 45), (16, 42)], 6, '#ffc23d'), ([(47, 55), (35, 59), (26, 66), (16, 68)], 6, '#ffc23d')]:
        a.taper(pts, (w, 0.4), c)
    # Sừng có nhánh
    for dx, dy, c, e in [(7, 1, '#b98a4a', '#8c6230'), (0, 0, '#f6dc9c', '#cda25a')]:
        a.taper([(50 + dx, 28 + dy), (42 + dx, 18 + dy), (30 + dx, 11 + dy), (16 + dx, 3 + dy)], (8, 1), c)
        a.taper([(38 + dx, 15 + dy), (36 + dx, 7 + dy), (30 + dx, 1 + dy)], (4.5, 0.6), c)
        a.taper([(51 + dx, 30 + dy), (43 + dx, 21 + dy), (32 + dx, 14.5 + dy), (20 + dx, 7 + dy)], (2.6, 0.5), e)
    # Hàm dưới
    a.blob([(44, 52), (50, 62), (60, 70), (74, 76), (86, 75), (91, 69), (86, 65), (74, 65), (62, 58), (54, 48)], M)
    a.blob([(46, 60), (56, 69), (70, 76), (84, 77), (80, 80), (66, 79), (52, 71)], '#ffb469')
    a.blob([(50, 48), (58, 57), (72, 64), (86, 64), (92, 60), (78, 44), (60, 40)], '#4a0818')  # trong miệng
    a.taper([(58, 54), (68, 60), (78, 60), (87, 55)], (6, 2), '#ff7a86')
    a.taper([(60, 53), (69, 58), (78, 58), (84, 55)], (2, 1), '#ffb3b0')
    for x, y, t in [(87, 65, 9), (80, 65.5, 5), (74, 65, 5), (68, 62.5, 4)]: a.poly([(x - 2.4, y + 1), (x + 2.4, y + 1), (x + 0.6, y - t)], '#fff8e4')
    # Râu cằm
    for pts in ([(58, 72), (56, 80), (50, 87)], [(66, 76), (66, 82), (62, 88)], [(74, 78), (76, 83), (73, 88)]): a.taper(pts, (5, 0.5), '#ffc23d')
    # Hàm trên và sọ
    a.blob([(40, 46), (41, 34), (49, 25), (59, 23), (67, 28), (76, 28), (84, 23), (93, 24), (99, 31), (98, 39), (92, 43), (82, 42), (72, 44), (62, 48), (54, 54), (46, 54)], M)
    a.blob([(43, 36), (50, 27), (59, 24.5), (67, 29.5), (77, 29.5), (85, 24.5), (93, 25.5), (97, 30), (88, 31), (78, 35), (68, 35), (58, 32), (50, 36)], L)
    a.taper([(47, 31), (54, 27), (61, 27), (68, 31.5), (77, 31), (86, 26), (92, 27)], (1.6, 1.6), H)
    a.taper([(97, 40), (90, 43), (82, 41.6), (72, 43.6), (62, 47.6), (54, 53.6)], (3, 3), '#ffb469')  # môi
    for x, y, t in [(94, 42, 11), (86, 42, 6), (80, 42, 6), (74, 43.5, 5.5), (68, 45.5, 5)]: a.poly([(x - 2.7, y - 1), (x + 2.7, y - 1), (x - 0.8, y + t)], '#fff8e4')
    a.oval(92.5, 31, 2.6, 1.8, '#4a0818')
    a.taper([(88, 35), (91, 35.5), (95, 35)], (1.4, 1.4), D)
    # Mắt giận dữ
    a.blob([(56, 36), (62, 32.5), (70, 35), (68, 39), (60, 40)], '#3a0612')
    a.blob([(58, 36.4), (63, 34), (68.6, 35.6), (66.6, 38.2), (61, 38.6)], '#ffe94a')
    a.oval(64.4, 36.4, 1.3, 2.4, '#1a0410'); a.oval(63, 35.4, 0.8, 0.8, '#ffffff')
    a.taper([(51, 34), (59, 31.5), (66, 32), (73, 35.5)], (4.5, 2.4), D)
    a.taper([(51, 32.4), (59, 29.8), (66, 30.4), (72, 33)], (2, 1.2), H)
    # Vây má và vảy
    for pts, c in [([(52, 44), (44, 42), (36, 36)], '#ffc23d'), ([(52, 49), (42, 50), (33, 49)], '#ffc23d'), ([(53, 54), (45, 58), (38, 62)], '#ffc23d')]: a.taper(pts, (7, 0.5), c)
    a.blob([(50, 40), (56, 43), (58, 50), (53, 56), (48, 52), (47, 45)], L)
    for x, y in [(52, 45), (55, 49), (51, 51), (75, 38), (80, 37), (70, 40), (84, 36)]: a.taper([(x - 1.6, y - 1), (x, y + 0.6), (x + 1.6, y - 1)], (1, 1), D)
    # Ria dài
    a.taper([(95, 36), (102, 42), (100, 52), (93, 57), (94, 62)], (2.6, 0.8), '#ffd76a')
    return a.done()


# ---------- Đại bàng: cánh dang rộng, vuốt chìa ra trước. `lift`: cánh giơ lên (1) hay đập xuống (-1) ----------
def eagle(lift):
    a = Art(184, 126)
    cx, cy = 92, 74
    dark, mid, light, gold = '#4d2814', '#7a431c', '#ad6a2a', '#ffc94a'
    def wing(side):
        X = lambda x: cx + side * x
        sh, el, wr = (9, -6), (30, -14 - 14 * lift), (50, -12 - 22 * lift)
        P = lambda p: (X(p[0]), cy + p[1])
        base = 90 * lift  # hướng xòe của lông đầu cánh
        for i in range(8):  # lông cánh ngoài, xòe như ngón tay
            k = i / 7
            ang = math.radians((62 if lift > 0 else 8) - k * 92 - (0 if lift > 0 else 10))
            ln = 35 - abs(k - 0.3) * 13
            o = (wr[0] - k * 13, wr[1] + k * (3 + 3 * lift))
            e = (o[0] + math.cos(ang) * ln, o[1] - math.sin(ang) * ln)
            m = ((o[0] + e[0]) / 2 + 1.5, (o[1] + e[1]) / 2 - 1)
            for w, c, cut in ((9.4, dark, 1), (6, mid, 0.97), (2, light, 0.86)):
                f = (o[0] + (e[0] - o[0]) * cut, o[1] + (e[1] - o[1]) * cut)
                a.taper([P(o), P(m), P(f)], lambda q, w=w: w * (0.75 + 0.35 * math.sin(q * math.pi)) * (1 if q < 0.86 else max(0.12, (1 - q) / 0.14)), c)
            t = (o[0] + (e[0] - o[0]) * 0.86, o[1] + (e[1] - o[1]) * 0.86)
            a.taper([P(t), P(e)], (5.4, 0.8), gold)
        for i in range(8):  # lông cánh trong
            k = i / 7
            o = (wr[0] - 9 - k * 34, wr[1] + (sh[1] - wr[1]) * k * 0.95 + 3)
            e = (o[0] - 3 + 5 * (1 - k), o[1] + 27 - k * 5)
            a.taper([P(o), P(e)], lambda q: 8.4 * (1 if q < 0.8 else max(0.2, (1 - q) / 0.2)), dark)
            a.taper([P(o), P((e[0], e[1] - 1.6))], lambda q: 5.6 * (1 if q < 0.8 else max(0.2, (1 - q) / 0.2)), mid)
            a.taper([P((e[0], e[1] - 6)), P((e[0], e[1] - 1.4))], (3.6, 1.2), gold)
        a.taper([P((4, 0)), P(sh), P(el), P(wr), P((wr[0] + 5, wr[1] + 1))], lambda q: 15 - 6 * q, dark)
        a.taper([P((4, -1)), P(sh), P((el[0], el[1] - 1)), P((wr[0] + 3, wr[1]))], lambda q: 11 - 4.6 * q, light)
        for i in range(9):  # vảy lông nhỏ trên cánh
            k = i / 8
            x = 8 + (wr[0] - 8) * k
            y = (sh[1] + (el[1] - sh[1]) * min(1, k * 2)) if k < 0.5 else (el[1] + (wr[1] - el[1]) * (k * 2 - 1))
            a.taper([P((x - 2, y + 2.6)), P((x, y + 5)), P((x + 2, y + 2.6))], (1.6, 1.6), dark)
            a.taper([P((x - 1, y - 2)), P((x + 1, y)), P((x + 3, y - 2))], (1.1, 1.1), mid)
        a.taper([P(sh), P((el[0], el[1] - 5)), P((wr[0] + 4, wr[1] - 3))], (2.4, 1.6), '#e0a050')
    # Đuôi xòe
    for i in range(7):
        k = i - 3
        a.taper([(cx + k * 1.6, cy + 14), (cx + k * 4.6, cy + 30), (cx + k * 6.4, cy + 42 - abs(k) * 1.6)], lambda q: 7.6 * (1 if q < 0.86 else max(0.2, (1 - q) / 0.14)), '#b9c4de' if i % 2 else '#ffffff')
    wing(-1); wing(1)
    # Thân
    a.blob([(cx - 11, cy - 10), (cx, cy - 15), (cx + 11, cy - 10), (cx + 13, cy + 4), (cx + 8, cy + 18), (cx, cy + 24), (cx - 8, cy + 18), (cx - 13, cy + 4)], dark)
    a.blob([(cx - 8, cy - 9), (cx, cy - 13), (cx + 8, cy - 9), (cx + 10, cy + 4), (cx + 6, cy + 16), (cx, cy + 21), (cx - 6, cy + 16), (cx - 10, cy + 4)], mid)
    for row in range(5):
        for k in range(-2 + (row % 2), 3):
            x, y = cx + k * 4.4 - (row % 2) * 2.2, cy - 2 + row * 4.4
            if abs(x - cx) < 9 - row: a.taper([(x - 1.8, y), (x, y + 2.4), (x + 1.8, y)], (1.5, 1.5), light)
    # Chân và vuốt chìa ra
    for side in (-1, 1):
        x, y = cx + side * 8, cy + 18
        a.taper([(cx + side * 5, cy + 10), (x, y), (x + side * 2, y + 7)], (11, 7), dark)
        a.taper([(cx + side * 5, cy + 10), (x, y), (x + side * 2, y + 5)], (7, 4), light)
        a.taper([(x + side * 2, y + 6), (x + side * 2, y + 12)], (5, 5), '#ffb52e')
        for dx in (-6, 0, 6):
            a.taper([(x + side * 2, y + 11), (x + side * 2 + dx, y + 14), (x + side * 2 + dx * 1.35, y + 18)], (4.4, 3.4), '#ffb52e')
            a.taper([(x + side * 2 + dx * 1.35, y + 17), (x + side * 2 + dx * 1.5, y + 21), (x + side * 2 + dx * 1.1, y + 25)], (3.4, 0.5), '#2b2440')
    # Cổ và đầu trắng, quay sang phải, mỏ khoằm
    for i in range(7):
        k = i - 3
        a.taper([(cx + k * 2.2, cy - 16), (cx + k * 3.5, cy - 5 + (3 - abs(k)) * 1.4)], (6, 0.8), '#b9c4de' if i % 2 else '#ffffff')
    a.blob([(cx - 9, cy - 24), (cx - 5, cy - 33), (cx + 4, cy - 35), (cx + 12, cy - 30), (cx + 13, cy - 22), (cx + 8, cy - 13), (cx, cy - 10), (cx - 8, cy - 14)], '#ffffff')
    a.blob([(cx - 9, cy - 24), (cx - 6, cy - 30), (cx - 4, cy - 22), (cx - 1, cy - 14), (cx + 3, cy - 10), (cx - 4, cy - 11), (cx - 8, cy - 15)], '#c3cde6')
    a.blob([(cx + 9, cy - 29), (cx + 16, cy - 30), (cx + 24, cy - 26), (cx + 26, cy - 18), (cx + 23, cy - 13), (cx + 21, cy - 19), (cx + 15, cy - 20), (cx + 9, cy - 20)], '#ffb52e')
    a.blob([(cx + 10, cy - 28), (cx + 16, cy - 28.5), (cx + 22, cy - 25), (cx + 16, cy - 25.4), (cx + 10, cy - 25)], '#ffe28a')
    a.taper([(cx + 9, cy - 20), (cx + 15, cy - 18.5), (cx + 19, cy - 17)], (3.4, 1), '#d67a14')
    a.oval(cx + 15.5, cy - 26, 1, 0.8, '#7a3a08')
    a.oval(cx + 6, cy - 25.5, 3, 2.8, '#ffd83a'); a.oval(cx + 6.8, cy - 25.3, 1.6, 1.8, '#150a1e'); a.oval(cx + 6, cy - 26, 0.7, 0.7, '#ffffff')
    a.taper([(cx - 1, cy - 30.5), (cx + 5, cy - 29), (cx + 11, cy - 26.5)], (2.6, 2), '#5a4a78')
    return a.done()


# ---------- Nắm đấm gỗ đá của thần rừng, đấm thốc từ đất lên ----------
def fist():
    a = Art(104, 132)
    D, M, L, H = '#3d2416', '#6d4526', '#9a6a38', '#cf9d58'
    G = ['#1f5f33', '#37913f', '#74c94f', '#c8f07a']
    # Cẳng tay
    a.blob([(30, 74), (74, 74), (77, 96), (84, 134), (20, 134), (27, 96)], M)
    a.blob([(30, 74), (41, 74), (39, 100), (36, 134), (20, 134), (27, 96)], L)
    a.blob([(66, 74), (75, 74), (78, 96), (86, 134), (72, 134), (68, 100)], D)
    for x0, x1 in [(38, 33), (46, 44), (54, 55), (61, 65)]: a.taper([(x0, 78), (x0 + (x1 - x0) * 0.3 + 1.6, 96), (x1 - 1.4, 112), (x1, 134)], (1.8, 1.8), D)
    # Mu và lòng bàn tay
    a.blob([(12, 38), (18, 28), (52, 24), (88, 28), (93, 42), (92, 62), (84, 78), (66, 86), (38, 86), (20, 76), (12, 58)], M)
    a.blob([(66, 60), (92, 48), (91, 64), (83, 78), (66, 86), (46, 86), (60, 76)], D)
    # Bốn ngón gập lại, đốt trên và đốt dưới
    for x, top, w in [(13, 12, 20), (33.5, 6, 20), (54, 8, 19.5), (74, 15, 18)]:
        r = w / 2; c = x + r
        a.blob([(x, top + 9), (x + 3, top + 2), (c, top), (x + w - 3, top + 2), (x + w, top + 9), (x + w, top + 34), (x + w - 3, top + 41), (c, top + 43), (x + 3, top + 41), (x, top + 34)], D)
        a.blob([(x + 1.4, top + 9), (x + 4, top + 3), (c, top + 1.2), (x + w - 4, top + 3), (x + w - 2, top + 9), (x + w - 2, top + 20), (c, top + 23), (x + 1.4, top + 20)], L)
        a.blob([(x + 3, top + 8), (x + 5, top + 4), (c - 1, top + 2.4), (c + 2, top + 4), (c - 1, top + 9), (x + 5, top + 14), (x + 3, top + 12)], H)
        a.blob([(x + 1.6, top + 26), (c, top + 25), (x + w - 2, top + 26), (x + w - 2, top + 35), (c, top + 41), (x + 1.6, top + 35)], M)
        a.taper([(x + 4, top + 28), (c - 1, top + 27.4), (x + w - 5, top + 28)], (2, 1.4), L)
        a.taper([(c - 4, top + 17), (c, top + 18.6), (c + 5, top + 17)], (1.4, 1.4), M)
    # Ngón cái vắt ngang phía trước
    a.taper([(12, 46), (16, 58), (30, 65), (48, 64), (63, 57)], lambda q: 21 - 3 * q if q < 0.86 else max(5, 18 * (1 - (q - 0.86) / 0.2)), D)
    a.taper([(13, 47), (18, 57), (31, 63.6), (47, 62.4), (61, 56)], lambda q: 17 - 2.4 * q if q < 0.86 else max(4, 14.6 * (1 - (q - 0.86) / 0.2)), L)
    a.taper([(16, 47), (21, 55), (32, 60), (46, 58.6)], (6, 3.6), H)
    a.blob([(52, 54), (60, 51), (65, 54), (62, 60), (54, 62)], '#f0d59a')
    a.taper([(35, 57), (37, 62), (36, 68)], (1.6, 1.6), M)
    # Rêu và lá
    def leaf(x, y, dx, dy, c):
        a.taper([(x, y), (x + dx * 0.5, y + dy * 0.5), (x + dx, y + dy)], lambda q: 1 + 5.4 * math.sin(math.pi * min(1, q * 0.94 + 0.03)), c)
    a.blob([(80, 70), (86, 62), (93, 58), (95, 66), (91, 76), (86, 80), (83, 88), (78, 82), (72, 84)], G[1])
    a.blob([(82, 70), (87, 64), (92, 61), (92, 67), (87, 73), (82, 77)], G[2])
    # Dây leo quấn cổ tay
    for y in (84, 102, 120):
        a.taper([(24 - (y - 84) * 0.12, y + 7), (40, y + 3), (58, y - 2), (80 + (y - 84) * 0.12, y - 5)], (6.6, 6.6), G[0])
        a.taper([(24 - (y - 84) * 0.12, y + 6), (40, y + 2), (58, y - 3), (80 + (y - 84) * 0.12, y - 6)], (3, 3), G[1])
    for x, y, dx, dy, c in [(26, 88, -14, -4, 2), (29, 92, -12, 7, 1), (76, 80, 14, -5, 2), (77, 84, 13, 6, 1), (24, 108, -13, -3, 1), (80, 99, 14, -3, 2), (82, 117, 13, 4, 1), (22, 126, -12, 3, 2), (50, 86, 6, 9, 2), (58, 103, -6, 10, 2)]: leaf(x, y, dx, dy, G[c])
    # Ấn cổ phát sáng trên mu các ngón và cẳng tay
    for x, y in [(23, 26), (43.5, 20.5), (63.5, 22.5), (82.6, 34)]: a.oval(x, y - 6, 2.2, 2.2, '#eaffb0')
    a.poly([(52, 92), (58, 99), (52, 107), (46, 99)], G[3]); a.poly([(52, 95), (55.4, 99), (52, 104), (48.6, 99)], '#ffffff')
    return a.done()


# ---------- Kiếm ----------
def sword(turn):
    """Kiếm nhỏ, mũi quay theo góc `turn` độ (0 là sang phải, tăng dần theo chiều kim đồng hồ)."""
    n = 46; c = n / 2
    a = Art(n, n)
    a.poly([(12, c - 2.6), (39, c - 2.2), (45, c), (39, c + 2.2), (12, c + 2.6)], '#6fc9ff')
    a.poly([(12, c - 2.6), (39, c - 2.2), (45, c), (12, c)], '#f2fdff')
    a.poly([(9.6, c - 6.4), (12.6, c - 4.6), (12.6, c + 4.6), (9.6, c + 6.4)], '#ffc93c')
    a.poly([(3, c - 1.6), (10, c - 1.6), (10, c + 1.6), (3, c + 1.6)], '#8a4fd8')
    a.oval(2.4, c, 2.2, 2.2, '#ffc93c')
    return a.done('#1b2a66', -turn)


def great():
    """Thanh kiếm khổng lồ, mũi chúc xuống."""
    a = Art(60, 176); c = 30
    a.poly([(c - 11, 50), (c + 11, 50), (c + 10, 150), (c, 175), (c - 10, 150)], '#58b4f5')
    a.poly([(c - 11, 50), (c, 50), (c, 175), (c - 10, 150)], '#dff6ff')
    a.poly([(c - 8, 50), (c - 4, 50), (c - 4, 152), (c - 7, 146)], '#ffffff')
    a.poly([(c - 1.6, 54), (c + 1.6, 54), (c + 1.6, 150), (c, 160), (c - 1.6, 150)], '#2f7fd0')
    for i in range(6):  # chữ khắc sáng trên lưỡi
        y = 64 + i * 14
        a.poly([(c, y - 4), (c + 4, y), (c, y + 4), (c - 4, y)], '#fff2a0'); a.poly([(c, y - 1.6), (c + 1.6, y), (c, y + 1.6), (c - 1.6, y)], '#ff9f2e')
    a.blob([(c, 40), (c + 12, 38), (c + 27, 30), (c + 28, 38), (c + 20, 48), (c + 10, 54), (c, 56), (c - 10, 54), (c - 20, 48), (c - 28, 38), (c - 27, 30), (c - 12, 38)], '#e09a1e')
    a.blob([(c, 42), (c + 12, 41), (c + 25, 34), (c + 18, 44), (c + 8, 49), (c, 50), (c - 8, 49), (c - 18, 44), (c - 25, 34), (c - 12, 41)], '#ffd95a')
    a.oval(c, 47, 5.4, 5.4, '#a8321e'); a.oval(c, 47, 3.8, 3.8, '#ff5a4a'); a.oval(c - 1.2, 45.6, 1.2, 1.2, '#ffffff')
    a.poly([(c - 4.4, 12), (c + 4.4, 12), (c + 4.4, 41), (c - 4.4, 41)], '#6a35b8')
    for i in range(5): a.poly([(c - 4.4, 15 + i * 5.6), (c + 4.4, 12.6 + i * 5.6), (c + 4.4, 15 + i * 5.6), (c - 4.4, 17.4 + i * 5.6)], '#b98af5')
    a.oval(c, 8, 7, 6.4, '#e09a1e'); a.oval(c - 0.6, 7.2, 4.6, 4.2, '#ffd95a')
    return a.done('#1b2a66')


def main():
    look = sys.argv[1] if len(sys.argv) > 1 else None
    parts = {'dragon': [dragon()], 'eagle': [eagle(1), eagle(0.1), eagle(-0.8)], 'fist': [fist()], 'great': [great()], 'sword': [sword(i * 360 / 32) for i in range(32)]}
    wide = 480; x = y = tall = 0; boxes = {}
    sheet = Image.new('RGBA', (wide, 1200))
    for name, list_ in parts.items():
        boxes[name] = []
        for im in list_:
            if x + im.width > wide: x, y, tall = 0, y + tall, 0
            sheet.paste(im, (x, y)); boxes[name].append([x, y, im.width, im.height])
            x += im.width; tall = max(tall, im.height)
    sheet = sheet.crop((0, 0, wide, y + tall))
    if look:
        for name, list_ in parts.items():
            w = sum(i.width for i in list_[:8]); im = Image.new('RGBA', (w, list_[0].height), (34, 40, 92, 255)); q = 0
            for one in list_[:8]: im.alpha_composite(one, (q, 0)); q += one.width
            im.resize((im.width * 4, im.height * 4), 0).save(os.path.join(look, f'art-{name}.png'))
    colors = sorted({tuple(p) for p in np.array(sheet).reshape(-1, 4)})
    index = {c: i for i, c in enumerate(colors)}
    flat = Image.fromarray(np.array([index[tuple(p)] for p in np.array(sheet).reshape(-1, 4)], np.uint8).reshape(sheet.height, sheet.width), 'P')
    flat.putpalette([v for c in colors for v in c[:3]])
    raw = io.BytesIO(); flat.save(raw, 'PNG', optimize=True, transparency=index[(0, 0, 0, 0)])
    code = base64.b64encode(raw.getvalue()).decode()
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'skill-art.js')
    rows = ',\n'.join(f"  {k}: {v}" for k, v in boxes.items())
    with open(here, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Hình của các kỹ năng Huyền thoại, do docs/ve-ky-nang.py vẽ ra. Đừng sửa tay: sửa file kia rồi chạy lại.\n'
                f"/** Chỗ của từng hình trên tấm chung: [trái, trên, rộng, cao]. `sword` có 32 hướng, bắt đầu từ sang phải, theo chiều kim đồng hồ. */\nexport const CUTS = {{\n{rows},\n}};\nexport const SHEET = 'data:image/png;base64,{code}';\n")
    print(sheet.size, len(colors), len(raw.getvalue()) // 1024, 'KB')


main()

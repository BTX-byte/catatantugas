"""Takarir menurut aturan di references/takarir.md: dipenggal per frasa, tidak menutup wajah, dan aman dari tombol aplikasi.
Hasilnya captions/takarir.ass, yang digambar mosio di atas semua lapisan."""
from __future__ import annotations

import re
import struct
import urllib.error
import urllib.request
from pathlib import Path

import _alat as A

# ukuran = tinggi huruf (px) di layar 1080. kata dan baris = paling banyak sekali tampil. garis = tebal garis tepi hurufnya
GAYA = {
    "sorot": {"huruf": "tebal", "ukuran": 74, "kata": 4, "baris": 2, "letak": "bawah", "kapital": False, "garis": 0},  # kata yang diucapkan menyala
    "bersih": {"huruf": "sedang", "ukuran": 58, "kata": 8, "baris": 2, "letak": "bawah", "kapital": False, "garis": 0},  # tenang, hanya kata kunci yang berwarna
    "besar": {"huruf": "tebal", "ukuran": 128, "kata": 3, "baris": 2, "letak": "tengah", "kapital": True, "garis": 0},  # sedikit kata, huruf kapital besar
    "kotak": {"huruf": "tebal", "ukuran": 60, "kata": 5, "baris": 2, "letak": "bawah", "kapital": False, "garis": 0},  # di atas kotak putih, untuk gambar yang ramai
}
BAWAAN = {"tebal": "assets/fonts/sans-tebal.ttf", "sedang": "assets/fonts/sans-sedang.ttf"}
LETAK = {"9:16": {"atas": 0.2, "tengah": 0.62, "bawah": 0.7}, "lain": {"atas": 0.14, "tengah": 0.6, "bawah": 0.83}}  # tengah takarirnya, bagian dari tinggi layar
GELAP, PUTIH = "#0B0B0D", "#FFFFFF"

# Penggalan yang enak dibaca: kata yang membuka sesuatu tidak ditinggal di ujung, kata yang menempel ke belakang tidak dibuat memulai.
KUAT = set("di ke dari yang dan atau untuk buat dengan tanpa pada oleh dalam si para tidak nggak enggak gak ga ngga bukan belum jangan sangat lebih paling terlalu setiap tiap makin semakin sebuah seorang the a an of to in on at for with and or not".split())
SEDANG = set("karena kalau kalo jika saat ketika supaya biar agar bahwa tapi tetapi sebagai seperti kayak tentang antara sampai udah sudah akan bakal mau bisa harus cuma hanya bahkan masih lagi semua banyak satu dua tiga empat lima enam tujuh delapan sembilan sepuluh aku saya kamu gue gua lo lu kita kami dia mereka is are was my your i you we they but so if because".split())
TEMPEL = set("nih sih dong deh ya yah tuh lah pun kan banget aja saja juga itu ini tersebut sekali loh lho".split())
polos = lambda s: re.sub(r"[^\w]", "", s.lower())


def baca(teks: str, dasar: dict | None = None) -> dict | None:
    """"besar, aksen=#FFD400, huruf=Poppins, letak=tengah" -> isian lengkap. "mati" -> None."""
    isi = dict(dasar or {})
    for b in filter(None, (x.strip() for x in (teks or "").split(","))):
        k, ada, v = (x.strip() for x in b.partition("="))
        if ada:
            isi[k] = v
        else:
            isi = {q: w for q, w in isi.items() if q not in GAYA["sorot"] or q == "huruf"} | {"gaya": k}
    gaya = str(isi.pop("gaya", "sorot"))
    if gaya in ("mati", "tanpa", "tidak"):
        return None
    if gaya not in GAYA:
        A.berhenti(f'gaya takarir "{gaya}" tidak ada. Pilih: {", ".join(GAYA)}, atau mati')
    g = {"gaya": gaya, **GAYA[gaya], "warna": GELAP if gaya == "kotak" else PUTIH, "aksen": "", "kotak": PUTIH}
    for k, v in isi.items():
        if k not in g:
            A.berhenti(f'takarir tidak punya isian "{k}". Yang ada: {", ".join(x for x in g if x != "gaya")}')
        if k in ("warna", "aksen", "kotak") and not re.fullmatch(r"#[0-9A-Fa-f]{6}", str(v)):
            A.berhenti(f"warna {k} ditulis seperti #FFD400")
        if k == "letak" and v not in LETAK["9:16"]:
            A.berhenti("letak takarir: atas, tengah, atau bawah")
        if k == "kapital":
            v = v if isinstance(v, bool) else str(v).lower() in ("ya", "true", "1")
        g[k] = float(v) if k in ("ukuran", "garis") else max(1, int(v)) if k in ("kata", "baris") else v
    g["baris"] = min(2, g["baris"])
    return g


# ---------- huruf ----------
class Huruf:
    """Lebar tulisan dari berkas fontnya, dihitung dengan cara yang sama seperti saat digambar."""

    def __init__(self, file):
        import uharfbuzz as hb

        d = Path(file).read_bytes()
        if d[:4] not in (b"\0\1\0\0", b"OTTO", b"true"):
            A.berhenti(f"{Path(file).name} bukan font .ttf atau .otf")
        isi = {d[o : o + 4]: struct.unpack(">II", d[o + 8 : o + 16]) for o in range(12, 12 + 16 * struct.unpack(">H", d[4:6])[0], 16)}
        tabel = lambda n: d[isi[n][0] : sum(isi[n])]
        os2, nama = tabel(b"OS/2"), tabel(b"name")
        self.em = struct.unpack(">H", tabel(b"head")[18:20])[0]
        self.naik, self.turun = struct.unpack(">HH", os2[74:78])
        self.kapital = struct.unpack(">h", os2[88:90])[0] if len(os2) >= 90 else round(0.7 * self.em)
        banyak, awal = struct.unpack(">HH", nama[2:6])
        self.nama = ""
        for o in range(6, 6 + 12 * banyak, 12):
            sistem, _, _, n, panjang, letak = struct.unpack(">6H", nama[o : o + 12])
            if n == 1 and (sistem == 3 or not self.nama):
                self.nama = nama[awal + letak : awal + letak + panjang].decode("utf-16-be" if sistem in (0, 3) else "latin1")
        self.hb, self.font = hb, hb.Font(hb.Face(d))

    def lebar(self, teks, px, sela=0.0):
        b = self.hb.Buffer()
        b.add_str(teks)
        b.guess_segment_properties()
        self.hb.shape(self.font, b)
        return sum(q.x_advance for q in b.glyph_positions) * px / self.em + sela * len(teks)


def ambil_huruf(p: Path, nama: str) -> str:
    """Berkas font di dalam proyek: bawaan, berkas milik pengguna, atau dari Google Fonts lewat namanya."""
    if nama in BAWAAN:
        return BAWAAN[nama]
    if re.search(r"\.(ttf|otf)$", nama, re.I):
        asal = next((f for f in (Path(nama).expanduser(), p / nama) if f.is_file()), None) or A.berhenti(f"font {nama} tidak ada")
        ke = f"assets/fonts/{re.sub(r'[^A-Za-z0-9._-]+', '-', asal.name)}"
        if asal.resolve() != (p / ke).resolve():
            (p / ke).write_bytes(asal.read_bytes())
        return ke
    ke = f"assets/fonts/takarir-{re.sub(r'[^a-z0-9]+', '-', nama.lower()).strip('-')}.ttf"
    if (p / ke).exists():
        return ke
    if not re.fullmatch(r"[A-Za-z0-9 ]{2,50}", nama):
        A.berhenti(f'huruf "{nama}" harus nama Google Fonts atau berkas .ttf / .otf')
    buka = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "edit-video-ai"}), timeout=40, context=A._sertifikat()).read()
    for tebal in (800, 700, 900, 600, 400):
        try:
            css = buka(f"https://fonts.googleapis.com/css2?family={nama.strip().replace(' ', '+')}:wght@{tebal}").decode()
            u = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.ttf)\)", css)
            if u:
                (p / ke).write_bytes(buka(u[1]))
                print(f"Font {nama} {tebal} dari Google Fonts")
                return ke
        except urllib.error.HTTPError:
            continue
        except OSError as e:
            A.berhenti(f"font {nama} tidak bisa diunduh ({e}). Pakai berkasnya: huruf=/letak/font.ttf")
    A.berhenti(f'"{nama}" tidak ada di Google Fonts. Cek ejaannya di fonts.google.com, atau pakai berkasnya: huruf=/letak/font.ttf')


# ---------- memenggal ----------
def putus(a, b):
    """Seberapa jelek memenggal di antara dua kata. 0 = pas sekali."""
    if re.search(r"[.?!…]$", a["teks"]):
        return 0.0
    jeda = b["dari"] - a["sampai"]
    n = 0.15 if a["teks"][-1] in ",;:" else 0.3 if jeda >= 0.25 else 1.0
    x, y = polos(a["teks"]), polos(b["teks"])
    if a["teks"][-1] not in ",;:":
        n += 3 if x in KUAT or re.fullmatch(r"(rp)?\d+", x) else 1.2 if x in SEDANG else 0
        n += 2.5 if y in TEMPEL and jeda < 0.2 else 0
        n += 1.2 if a["teks"][0].isupper() and b["teks"][0].isupper() and not a.get("awal") else 0  # nama orang atau merek
    return n


def halaman(kata, g, huruf, px, lebar, sela):
    """Membagi kata jadi halaman (sekali tampil) dan baris, dengan jumlah kejelekan paling kecil. Hasil: [(a, z, [indeks awal tiap baris], pengecil)]"""
    N, tulis = len(kata), [k["teks"].upper() if g["kapital"] else k["teks"] for k in kata]
    jumlah, spasi = [0.0], huruf.lebar(" ", px, sela)
    for t in tulis:
        jumlah.append(jumlah[-1] + huruf.lebar(t, px, sela))
    ukur = lambda a, z: jumlah[z] - jumlah[a] + spasi * (z - a - 1)
    for i, k in enumerate(kata):
        k["awal"] = i == 0 or bool(re.search(r"[.?!…]$", kata[i - 1]["teks"]))
    celah = [putus(a, b) for a, b in zip(kata, kata[1:])] + [0.0]
    pas = g["kata"] < 3  # diminta satu atau dua kata: dihitung apa adanya
    berat = [0.5 if len(polos(k["teks"])) <= 3 and not pas else 1 for k in kata]  # di, ke, gak, aku: dihitung setengah

    def baris(a, z):
        w = ukur(a, z)
        if w <= lebar * (0.88 if g["baris"] > 1 and z - a > 2 else 1):
            return 0.0, [a], 1.0
        if z - a == 1:
            return 0.0, [a], lebar / w
        pilih = [(9.0, [a], lebar / w)] if g["baris"] == 1 else []
        for m in range(a + 1, z) if g["baris"] > 1 else ():
            u, v = ukur(a, m), ukur(m, z)
            kecil = min(1.0, lebar / max(u, v))
            pilih.append((0.3 + 0.7 * celah[m - 1] + 0.9 * abs(u - v) / lebar + (0.2 if u > v else 0) + 14 * (1 - kecil), [a, m], kecil))
        return min(pilih, key=lambda q: q[0])

    baik = [(0.0, None)] + [(1e9, None)] * N
    for z in range(1, N + 1):
        for a in range(z - 1, max(-1, z - 2 * g["kata"] - 2), -1):
            if z - a > 1 and sum(berat[a:z]) > g["kata"] + (0 if pas else 0.5):
                break
            if any(celah[i] == 0 or kata[i + 1]["dari"] - kata[i]["sampai"] >= 0.7 for i in range(a, z - 1)):
                break  # satu halaman tidak menyeberang kalimat atau jeda panjang
            lama = kata[z - 1]["sampai"] - kata[a]["dari"]
            n, awal, kecil = baris(a, z)
            n = 0.5 * n + 1.2 + celah[z - 1] + 4 * max(0, 0.5 - lama) / 0.5 + sum(1.0 if celah[i] < 0.5 else 0 for i in range(a, z - 1))
            n += 1.2 if z - a == 1 and lama < 0.7 else 0
            if baik[a][0] + n < baik[z][0]:
                baik[z] = (baik[a][0] + n, (a, z, awal, kecil))
    out, z = [], N
    while z:
        out.append(baik[z][1])
        z = out[-1][0]
    return out[::-1]


def tekankan(kata, teks):
    """Menandai kata kunci: "modal, 5 juta, tutup#2"."""
    W, hilang = [polos(k["teks"]) for k in kata], []
    for b in filter(None, (x.strip() for x in (teks or "").split(","))):
        m = re.fullmatch(r"(.+?)(?:#(\d+))?", b)
        cari = [polos(x) for x in m[1].split()]
        kena = [i for i in range(len(W)) if W[i : i + len(cari)] == cari]
        kena = kena[int(m[2]) - 1 : int(m[2])] if m[2] else kena
        for i in kena:
            for k in kata[i : i + len(cari)]:
                k["kunci"] = True
        if not kena:
            hilang.append(b)
    if hilang:
        print("Kata kunci ini tidak ada di takarir: " + ", ".join(hilang))


# ---------- letak ----------
def letakkan(muncul, tinggi, muka, bidikan, L, T, letak, biasa):
    """Tengah takarir (px dari atas) untuk tiap halaman. Dalam satu bidikan letaknya sama, dan digeser hanya kalau menutup wajah.
    muncul = [(frame awal, frame akhir)], muka = [(frame, [kotak wajah])], biasa = halaman di adegan grafis: tidak digeser."""
    tegak = T / L > 1.6
    y0 = LETAK["9:16" if tegak else "lain"][letak] * T
    atas, bawah = (230, 1540) if tegak else (0.05 * T, 0.95 * T)
    y, mepet = [y0] * len(muncul), []
    for a, z in zip(bidikan, bidikan[1:]):
        isi = [i for i, (u, v) in enumerate(muncul) if not biasa[i] and min(v, z) - max(u, a) > 0.4 * (v - u)]
        if not isi:
            continue
        h = max(tinggi[i] for i in isi) / 2
        u, v = min(muncul[i][0] for i in isi), max(muncul[i][1] for i in isi)
        kotak = [k for f, w in muka if max(a, u) <= f < min(z, v) for k in w if k[2] > 0.1 * L and k[0] < 0.9 * L]
        bebas = lambda q: all(q + h + 14 < k[1] or q - h - 14 > k[3] for k in kotak)
        calon = [y0, *(k[3] + h + 26 for k in kotak), *(k[1] - h - 26 for k in kotak)]
        calon = [q for q in calon if atas + h <= q <= bawah - h and bebas(q)]
        q = min(calon, key=lambda q: abs(q - y0)) if calon else bawah - h
        if not calon:
            mepet.append(a)
        for i in isi:
            y[i] = q
    return y, mepet


# ---------- menulis ----------
def warna(h, bening=0):
    return f"&H{bening:02X}{h[5:7]}{h[3:5]}{h[1:3]}&".upper()


def kotak_bulat(w, h, r):
    k = r * 0.5523
    n = lambda *a: " ".join(f"{x:.0f}" for x in a)
    return f"m {n(r, 0)} l {n(w - r, 0)} b {n(w - r + k, 0, w, r - k, w, r)} l {n(w, h - r)} b {n(w, h - r + k, w - r + k, h, w - r, h)} l {n(r, h)} b {n(r - k, h, 0, h - r + k, 0, h - r)} l {n(0, r)} b {n(0, r - k, r - k, 0, r, 0)}"


def tulis(p: Path, kata, g, L, T, fps, muka=(), bidikan=(), grafis=(), tutup=()):
    """Menulis captions/takarir.ass. kata = [{"teks", "dari", "sampai", "kunci"}] dalam detik video, sisanya dalam frame:
    muka = wajah di layar, bidikan = batas gambar, grafis = adegan yang tetap bertakarir, tutup = adegan tanpa takarir. Hasil: berkas fontnya."""
    file = ambil_huruf(p, g["huruf"])
    huruf, s = Huruf(p / file), min(L, T) / 1080
    px, sela = g["ukuran"] * s, (-0.012 if g["huruf"] in BAWAAN else 0) * g["ukuran"] * s
    tegak, isi_kotak = T / L > 1.6, g["gaya"] == "kotak"
    lebar = (0.777 if tegak else 0.84 if T >= L else 0.66) * L - (2 * 0.42 * px if isi_kotak else 0)
    hal = halaman(kata, g, huruf, px, lebar, sela)
    renggang = 1.3 * px if isi_kotak else 1.14 * px  # jarak antarbaris
    f0 = lambda d: max(0, round(d * fps) - 1)  # satu frame lebih awal: mata lebih lambat dari telinga
    muncul = []
    for i, (a, z, *_) in enumerate(hal):
        awal, akhir = f0(kata[a]["dari"]), round((kata[z - 1]["sampai"] + 0.3) * fps)
        if i + 1 < len(hal) and (n := f0(kata[hal[i + 1][0]]["dari"])) - akhir < 0.25 * fps:
            akhir = n
        for u, v in tutup:  # tidak menumpang di adegan sebelah
            awal, akhir = v if u <= awal < v else awal, u if awal < u < akhir else akhir
        muncul.append((awal, max(awal + 1, akhir)))
    y, mepet = letakkan(muncul, [len(b) * renggang for _, _, b, _ in hal], muka, [*bidikan] or [0, 10**9], L, T, g["letak"], [any(q <= u < r for q, r in grafis) for u, _ in muncul])
    if mepet:
        print("Takarir menutup dagu di detik " + ", ".join(f"{a / fps:.1f}" for a in mepet[:6]) + ": wajahnya terlalu besar atau terlalu rendah. Naikkan wajahnya (--posisi) atau kecilkan zoom-nya.")
    jam = lambda f: (lambda c: f"{c // 360000}:{c // 6000 % 60:02d}:{c // 100 % 60:02d}.{c % 100:02d}")(int(f / fps * 100 + 1e-6))
    aksen, dasar = warna(g["aksen"] or "#FAD888"), warna(g["warna"])
    besar = lambda q: q * (huruf.naik + huruf.turun) / huruf.em  # ukuran font ASS dihitung dari tinggi barisnya
    geser = (huruf.naik - huruf.turun - huruf.kapital) / 2 / huruf.em  # tengah huruf kapital terhadap tengah barisnya
    acara, naskah = [], []
    for (a, z, awal, kecil), (u, v), yt in zip(hal, muncul, y):
        baris = [range(q, r) for q, r in zip(awal, [*awal[1:], z])]
        for n, b in enumerate(baris):
            q = px * kecil
            yb = yt + (n - (len(baris) - 1) / 2) * renggang
            potong = {}
            for i in b:
                t = kata[i]["teks"].strip("\"“”()[]")
                t = re.sub(r"[.,;:…]+$", "", t) if i == z - 1 or g["kapital"] else t
                potong[i] = (t.upper() if g["kapital"] else t).replace("\\", "").replace("{", "(").replace("}", ")")
            mulai = f"\\an5\\pos({L / 2:.0f},{yb + geser * q * -1:.1f})\\fs{besar(q):.1f}\\fsp{sela * kecil:.2f}"
            if isi_kotak:
                w, h = huruf.lebar(" ".join(potong.values()), q, sela * kecil) + 0.84 * q, 1.42 * q
                acara.append((0, u, v, f"{{\\an7\\pos({(L - w) / 2:.1f},{yb - h / 2:.1f})\\p1\\bord0\\shad0\\1c{warna(g['kotak'])}\\fad(60,0)}}{kotak_bulat(w, h, 0.3 * h)}"))
            else:  # bayangan lembut, supaya terbaca di latar apa pun tanpa garis tepi tebal
                acara.append((0, u, v, f"{{{mulai}\\1c{warna(GELAP)}\\3c{warna(GELAP)}\\1a&H50&\\3a&H50&\\bord{0.06 * q:.1f}\\blur{0.1 * q:.1f}}}" + " ".join(potong.values())))
            teks = []
            for i in b:
                tag = f"\\1c{aksen if kata[i].get('kunci') and g['gaya'] != 'sorot' else dasar}"
                if g["gaya"] == "sorot":
                    ms = lambda d: max(0, round((d * fps - 1 - u) / fps * 1000))
                    n0 = ms(kata[i]["dari"])
                    n1 = ms(kata[i + 1]["dari"]) if i + 1 < z else None
                    tag = f"\\1c{aksen}" if n0 < 20 else f"\\1c{dasar}\\t({n0},{n0 + 50},\\1c{aksen})"
                    if n1 is not None and not kata[i].get("kunci"):
                        tag += f"\\t({n1},{n1 + 90},\\1c{dasar})"
                teks.append(f"{{{tag}}}{potong[i]}")
            muncul_ = {"bersih": "\\fad(70,0)", "kotak": "\\fad(60,0)"}.get(g["gaya"]) or f"\\fscx{88 if g['gaya'] == 'besar' else 94}\\fscy{88 if g['gaya'] == 'besar' else 94}\\t(0,100,0.5,\\fscx100\\fscy100)"
            acara.append((1, u, v, f"{{{mulai}\\3c{warna(GELAP)}\\bord{g['garis'] * s * kecil:.1f}{muncul_}}}" + " ".join(teks)))
        naskah.append(f"{u / fps:6.2f}-{v / fps:.2f}  " + " / ".join(" ".join(f"*{kata[i]['teks']}*" if kata[i].get("kunci") else kata[i]["teks"] for i in b) for b in baris))
    gaya = f"Style: T,{huruf.nama},{besar(px):.1f},&H00FFFFFF,&H00FFFFFF,&H000D0B0B,&H000D0B0B,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1"
    isi = f"[Script Info]\n; Dibuat susun.py dari shared/kata.js. Ubah lewat susun.py --takarir dan --tekan, bukan di sini.\nScriptType: v4.00+\nPlayResX: {L}\nPlayResY: {T}\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n{gaya}\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    isi += "".join(f"Dialogue: {q},{jam(u)},{jam(v)},T,,0,0,0,,{t}\n" for q, u, v, t in acara)
    (p / "captions").mkdir(exist_ok=True)
    (p / "captions" / "takarir.ass").write_text(isi, encoding="utf-8")
    (p / "kerja" / "takarir.txt").write_text("\n".join(naskah) + "\n", encoding="utf-8")
    return file

# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "opencv-python-headless", "sherpa-onnx", "certifi", "uharfbuzz", "pyyaml"]
#
# [tool.uv]
# exclude-newer = "2026-12-29T00:00:00Z"
# ///
"""Transkrip dengan waktu per kata. Semuanya jalan di komputer sendiri, tanpa kunci API.

uv run transkrip.py video.mp4 [video2.mp4 ...] --ke PROYEK [--rentang 600-900] [--ringan] [--bahasa id]
uv run transkrip.py --ke PROYEK --perbaiki

Hasilnya PROYEK/kerja/transkrip.txt (untuk dibaca dan dibetulkan) dan transkrip.json (untuk susun.py).
--ringan    hanya model kecil: 5x lebih cepat, cocok untuk mencari momen di video panjang. Ejaannya kasar.
--perbaiki  setelah ejaan di transkrip.txt dibetulkan, waktu tiap kata dihitung ulang dari rekaman aslinya."""
from __future__ import annotations

import argparse
import re
import sys
import unicodedata
from pathlib import Path

sys.dont_write_bytecode = True  # folder skill tetap bersih
import _alat as A
import numpy as np

RILIS = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/"
SR = 16000
MAJU = 0.06  # model waktu selalu sedikit terlambat dari bunyinya
ISIAN = {"eee", "ee", "eh", "emm", "em", "hmm", "hm", "mm", "uh", "um", "anu", "ehm", "aa", "ah"}


def model_waktu(inti):
    import sherpa_onnx

    d = A.unduh_arsip(RILIS + "sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-v2-int8-2026-02-05.tar.bz2", A.MODEL / "omni", {"model.int8.onnx": "model.onnx", "tokens.txt": "tokens.txt"}, "951b32409aade32bd525310bb39e9666773ba3fc611a39e817f620936d76c631")
    return sherpa_onnx.OfflineRecognizer.from_omnilingual_asr_ctc(model=str(d / "model.onnx"), tokens=str(d / "tokens.txt"), num_threads=inti)


def model_teks(bahasa, inti):
    import sherpa_onnx

    d = A.unduh_arsip(RILIS + "sherpa-onnx-whisper-turbo.tar.bz2", A.MODEL / "whisper-turbo", {f"turbo-{n}": n for n in ("encoder.int8.onnx", "decoder.int8.onnx", "tokens.txt")}, "b11acbbcd660b44a8e0df33724feb5aaa709cf65668f2823d59f656312544f22")
    return sherpa_onnx.OfflineRecognizer.from_whisper(encoder=str(d / "encoder.int8.onnx"), decoder=str(d / "decoder.int8.onnx"), tokens=str(d / "tokens.txt"), language=bahasa, num_threads=inti)


def dengar(mesin, x, whisper=False):
    s = mesin.create_stream()
    if whisper:
        for nama, nilai in (("max_tokens_per_second", "14"), ("max_context_tokens", "440")):
            try:
                s.set_option(nama, nilai)
            except Exception:
                pass
    s.accept_waveform(SR, x)
    mesin.decode_stream(s)
    return s.result


def suara(file):
    p = A.lari([A.ffmpeg(), "-v", "error", "-i", file, "-vn", "-ac", 1, "-ar", SR, "-f", "f32le", "-"], text=False)
    return np.frombuffer(p.stdout, np.float32).copy()


def keras(x):
    """Kerasnya suara tiap 10 ms, dalam dB."""
    h = SR // 100
    n = len(x) // h
    return 10 * np.log10((x[: n * h].reshape(n, h) ** 2).mean(1) + 1e-10) if n else np.zeros(0)


def bagian(db, a, z):
    """Memotong rekaman jadi bagian paling panjang 24 detik, putusnya di titik paling sunyi."""
    out = []
    while z - a > 24:
        i, j = int((a + 14) * 100), int((a + 24) * 100)
        halus = np.convolve(db[i:j], np.ones(25) / 25, "same")
        p = (i + int(np.argmin(halus[12:-12])) + 12) / 100
        out.append((a, p))
        a = p
    if z - a > 0.3:
        out.append((a, z))
    return out


SATUAN = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"]


def terbilang(n):
    if n < 12:
        return SATUAN[n]
    if n < 20:
        return SATUAN[n - 10] + "belas"
    for batas, nama, satu in ((10**9, "miliar", 0), (10**6, "juta", 0), (1000, "ribu", 1), (100, "ratus", 1), (10, "puluh", 0)):
        if n >= batas:
            d, s = divmod(n, batas)
            return ("se" if satu and d == 1 else terbilang(d)) + nama + (terbilang(s) if s else "")
    return ""


def polos(kata, bahasa):
    k = re.sub(r"(?<=\d)[.,](?=\d{3}\b)", "", kata.lower())
    if bahasa in ("id", "ms"):
        k = re.sub(r"\d{1,12}", lambda m: terbilang(int(m[0])), k).replace("%", "persen")
    k = unicodedata.normalize("NFKD", k)
    return "".join(c for c in k if c.isalnum())


def cocokkan(kata, huruf, bahasa):
    """Waktu mulai dan selesai tiap kata, dari waktu tiap huruf. Hasil: [(mulai, selesai, cocok 0-1)]."""
    a = [(c, i) for i, k in enumerate(kata) for c in polos(k, bahasa)]
    b = [(c, t) for h, t in huruf for c in polos(h, "")]
    n, m = len(a), len(b)
    if not n or not m:
        return [None] * len(kata)
    B = np.array([ord(c) for c, _ in b])
    D = np.zeros((n + 1, m + 1), np.float32)
    D[0] = np.arange(m + 1)
    for i in range(1, n + 1):
        ganti = D[i - 1, :-1] + np.where(B == ord(a[i - 1][0]), 0, 1.5)
        baris = np.minimum(ganti, D[i - 1, 1:] + 1)
        v = np.concatenate([[i], baris]) - np.arange(m + 1)
        D[i] = np.minimum.accumulate(v) + np.arange(m + 1)
    kena = [[] for _ in kata]
    i, j = n, m
    while i and j:
        sama = a[i - 1][0] == b[j - 1][0]
        if abs(D[i, j] - D[i - 1, j - 1] - (0 if sama else 1.5)) < 1e-3:
            if sama:
                kena[a[i - 1][1]].append(b[j - 1][1])
            i, j = i - 1, j - 1
        elif abs(D[i, j] - D[i - 1, j] - 1) < 1e-3:
            i -= 1
        else:
            j -= 1
    out = []
    for k, t in zip(kata, kena):
        p = len(polos(k, bahasa))
        t = sorted(t)
        # huruf yang nyasar jauh dari teman-temannya tidak dihitung
        t = [v for v in t if abs(v - t[len(t) // 2]) < 0.12 * p + 0.35]
        out.append((t[0], t[-1], len(t) / max(1, p)) if t and len(t) >= 0.34 * p else None)
    return out


def waktu(kata, huruf, bahasa, db, awal, akhir):
    """Mengubah kata jadi [{teks, dari, sampai, yakin}] dalam detik."""
    if not kata:
        return []
    c = cocokkan(kata, huruf, bahasa)
    n = len(kata)
    dari, sampai, yakin = [None] * n, [None] * n, [0.0] * n
    for i, v in enumerate(c):
        if v:
            dari[i], sampai[i], yakin[i] = v[0] - MAJU, v[1] + 0.05, round(v[2], 2)
    i = 0
    while i < n:  # kata yang tidak ketemu dibagi rata di antara tetangganya
        if dari[i] is None:
            j = i
            while j < n and dari[j] is None:
                j += 1
            a = sampai[i - 1] if i else max(awal, (dari[j] if j < n else akhir) - 0.09 * sum(len(k) + 1 for k in kata[:j]))
            z = dari[j] if j < n else min(akhir, a + 0.09 * sum(len(k) + 1 for k in kata[i:]))
            p = np.cumsum([0] + [len(k) + 1 for k in kata[i:j]]) / sum(len(k) + 1 for k in kata[i:j])
            for q in range(i, j):
                dari[q], sampai[q] = a + (z - a) * p[q - i], a + (z - a) * p[q - i + 1]
            i = j
        i += 1
    batas = np.percentile(db, 95) - 30 if len(db) else -60
    for i in range(n):
        lalu = sampai[i - 1] if i else -9
        if dari[i] - lalu > 0.18:  # sesudah jeda: mulai tepat saat suaranya muncul
            a, z = int(max(lalu, dari[i] - 0.28, 0) * 100), int((dari[i] + 0.04) * 100)
            diam = np.nonzero(db[a:z] < batas)[0]
            if len(diam):
                dari[i] = min(dari[i] + 0.04, (a + diam[-1] + 1) / 100)
        dari[i] = max(dari[i], dari[i - 1] + 0.03 if i else 0)
    for i in range(n):
        z = dari[i + 1] if i + 1 < n else akhir + 0.4
        s = max(sampai[i], dari[i] + 0.06)
        while s < z and s * 100 < len(db) and db[int(s * 100)] > batas and s < sampai[i] + 0.35:
            s += 0.01
        sampai[i] = min(s, z) if z > dari[i] else dari[i] + 0.03
    return [{"teks": k, "dari": round(float(a), 3), "sampai": round(float(b), 3), "yakin": y} for k, a, b, y in zip(kata, dari, sampai, yakin)]


def tanpa_tumpang(kata):
    """Kata terakhir di satu bagian tidak boleh masih berbunyi saat kata pertama bagian berikutnya mulai."""
    for k, b in zip(kata, kata[1:]):
        if k["v"] == b["v"] and k["sampai"] > b["dari"]:
            k["sampai"] = round(max(k["dari"] + 0.03, min(k["sampai"], b["dari"])), 3)
    return kata


def kalimat(kata):
    g = []
    for k in kata:
        p = g[-1] if g else None
        if not p or k["v"] != p[-1]["v"] or k["dari"] - p[-1]["sampai"] > 0.7 or re.search(r"[.?!]$", p[-1]["teks"]) or len(p) >= 16:
            g.append([k])
        else:
            p.append(k)
    return g


def rapat(kata, a, z, v=1, sisa=0.26, pendek=0.8):
    """Potongan yang membuang bunyi isian dan jeda di antara dua waktu (menyisakan `sisa` detik). Potongan di bawah 0,8 detik digabung ke tetangganya supaya gambarnya tidak berkedip."""
    napas = sisa / 2
    k = [w for w in kata if w.get("v", 1) == v and w["sampai"] > a and w["dari"] < z and polos(w["teks"], "") not in ISIAN]
    out = []
    for w in k:
        p, q = max(a, w["dari"] - napas), min(z, w["sampai"] + napas)
        if out and p - out[-1][1] < 0.21:  # memotong sependek ini tidak ada gunanya
            out[-1][1] = max(out[-1][1], q)
        else:
            out.append([p, q])
    i = 0
    while i < len(out):
        p, q = out[i]
        kiri = p - out[i - 1][1] if i else 9
        kanan = out[i + 1][0] - q if i + 1 < len(out) else 9
        if q - p < pendek and min(kiri, kanan) < 0.9:
            j = i if kiri <= kanan else i + 1
            out[j - 1 : j + 1] = [[out[j - 1][0], out[j][1]]]
            i = max(0, j - 1)
        else:
            i += 1
    return [(round(p, 2), round(q, 2)) for p, q in out]


def simpan(ke, data):
    A.tulis(ke, data)
    baris = ["# Betulkan ejaannya di sini kalau perlu (nama orang, merek, istilah), lalu jalankan: transkrip.py --ke PROYEK --perbaiki", "# Jangan ubah angka waktunya. Baris boleh dihapus. Tanda [?] = kata yang perlu dicek."]
    v = 0
    for g in kalimat(data["kata"]):
        if g[0]["v"] != v:
            v = g[0]["v"]
            lalu = None
            baris.append(f"\n## video {v}: {Path(data['sumber'][v - 1]).name}")
        if lalu is not None and g[0]["dari"] - lalu > 0.6:
            baris.append(f"    (jeda {g[0]['dari'] - lalu:.1f} detik)")
        lalu = g[-1]["sampai"]
        baris.append(f"[{g[0]['dari']:.2f}-{lalu:.2f}] " + " ".join(k["teks"] + ("[?]" if k["yakin"] < 0.6 else "") for k in g))
    Path(ke).with_suffix(".txt").write_text("\n".join(baris) + "\n", encoding="utf-8")


def utama():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video", nargs="*")
    p.add_argument("--ke", required=True, metavar="PROYEK")
    p.add_argument("--bahasa", default="id")
    p.add_argument("--rentang", help="detik, misalnya 600-900. Tanpa ini: seluruh video")
    p.add_argument("--ringan", action="store_true")
    p.add_argument("--perbaiki", action="store_true")
    o = p.parse_args()
    ke = Path(o.ke).expanduser().resolve() / "kerja" / "transkrip.json"

    if o.perbaiki:
        txt = ke.with_suffix(".txt")
        if not ke.exists():
            A.berhenti(f"{ke} belum ada. Transkrip dulu videonya.")
        d = A.baca(ke)
        v, kata = 1, []
        for b in txt.read_text(encoding="utf-8").splitlines():
            if b.startswith("## video"):
                v = int(re.search(r"\d+", b)[0])
            m = re.match(r"\[([\d.]+)-([\d.]+)\]\s*(.*)", b)
            if m and m[3].strip():
                a, z = float(m[1]), float(m[2])
                h = [(c, t) for c, t in d["huruf"][v - 1] if a - 0.1 <= t - MAJU and t <= z + 0.15]
                kata += [{**k, "v": v} for k in waktu(m[3].replace("[?]", "").split(), h, d["bahasa"], np.array(d["db"][v - 1], np.float32), a, z)]
        d["kata"] = kata = tanpa_tumpang(kata)
        A.tulis(ke, d)
        print(f"{len(kata)} kata, waktunya sudah dihitung ulang. Kalau proyeknya sudah disusun, jalankan `susun.py --ke PROYEK` supaya ikut berubah.")
        return

    if not o.video:
        p.error("sebutkan videonya")
    data = {"sumber": [str(Path(f).expanduser().resolve()) for f in o.video], "bahasa": o.bahasa, "kata": [], "huruf": [], "db": []}
    waktu_m = model_waktu(A.INTI)
    teks_m = None if o.ringan else model_teks(o.bahasa, A.INTI)
    for v, f in enumerate(data["sumber"], 1):
        x = suara(f) if A.periksa(f, gambar=False)["suara"] else np.zeros(0, np.float32)
        db = keras(x)
        semua = []
        data["db"].append([round(float(q)) for q in db])
        data["huruf"].append(semua)
        if not len(x) or db.max() < -55:
            print(f"video {v}: tidak ada suara")
            continue
        potong = [(a, min(z, len(x) / SR)) for a, z in (A.rentang(o.rentang) if o.rentang else [(0, len(x) / SR)])]
        potong = [c for a, z in potong for c in bagian(db, a, z)]
        for i, (a, z) in enumerate(potong, 1):
            if db[int(a * 100) : int(z * 100)].max(initial=-99) < -50:
                continue
            y = x[int(a * SR) : int(z * SR)]
            y = y / max(1e-3, np.abs(y).max()) * 0.9
            r = dengar(waktu_m, y)
            huruf = [(c, round(float(t) + a, 2)) for c, t in zip(r.tokens, r.timestamps)]
            semua += huruf
            kasar = "".join(r.tokens).split()
            kata = kasar
            if teks_m:
                bagus = dengar(teks_m, y, True).text.split()
                c = cocokkan(bagus, huruf, o.bahasa)
                pas = sum(q is not None for q in c) / max(1, len(c))
                # kalau modelnya mengarang (berulang-ulang atau tidak cocok dengan bunyinya), pakai yang kasar
                if bagus and pas > 0.5 and len("".join(bagus)) < 1.7 * len("".join(kasar)) + 12:
                    kata = bagus
            data["kata"] += [{**k, "v": v} for k in waktu(kata, huruf, o.bahasa, db, a, z)]
            if len(potong) > 2:
                print(f"video {v}: {i}/{len(potong)} bagian")
    data["kata"] = tanpa_tumpang(data["kata"])
    simpan(ke, data)
    k = data["kata"]
    print(f"\n{len(k)} kata. Baca {ke.with_suffix('.txt')}")
    ragu = [f"{w['teks']} ({w['dari']:.1f})" for w in k if w["yakin"] < 0.6]
    if ragu:
        print("Cek ejaannya: " + ", ".join(ragu[:30]))


if __name__ == "__main__":
    utama()

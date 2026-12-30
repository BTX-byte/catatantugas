# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "opencv-python-headless", "sherpa-onnx", "certifi", "uharfbuzz", "pyyaml"]
#
# [tool.uv]
# exclude-newer = "2026-12-29T00:00:00Z"
# ///
"""Menyusun proyek mosio dari rekaman: memotong, membuang jeda, merapikan suara, menengahkan wajah, takarir, dan daftar adegan.

uv run susun.py video.mp4 [video2.mp4 ...] --ke PROYEK --lihat       # melihat isi videonya dulu, belum membuat proyek
uv run susun.py video.mp4 --ke PROYEK [--potong "12.4-18.9, 2:0-3.5"] [--rapat] [--rasio 9:16]
uv run susun.py layar.mp4 --layar --ke PROYEK [--rapat --jeda 0.5]   # rekaman layar: gambarnya utuh untuk dipakai di dalam adegan
uv run susun.py pengisi.mp3 --ke PROYEK                              # mengikuti suara pengisi, tanpa rekaman
uv run susun.py --kosong 25 --ke PROYEK                              # tanpa rekaman, 25 detik

Sesudah itu cukup sebut yang mau diubah, yang lain tetap (semua waktunya detik video jadi):
--adegan "buka=0-3.2, harga=6-9.4+takarir"  adegan grafis dan waktunya. Sisanya otomatis tembus ke rekaman. Takarir mati di adegan, kecuali ditulis +takarir
--zoom "3.2-5.1=1.5, 8-11=1>1.15"           membesar mendadak, atau pelan-pelan. Titik lain selain wajah: =1.5@0.7;0.4
--wajah "0-6.6=kiri"                        orang yang diikuti kamera: kiri, kanan, tengah, atau titiknya (0.18;0.6)
--orang "kata, 14-16"                       potong orangnya di adegan atau waktu ini, supaya teks adegan ada di belakangnya
--klip dapur=masak.mp4:3-7@12.5             B-roll dari detik 3-7 berkasnya, tampil penuh mulai detik 12.5. Tanpa @: hanya disiapkan untuk dipakai di adegan
--takarir "besar, letak=tengah"             gaya takarir: sorot (bawaan), bersih, besar, kotak, atau mati. Isian lain: huruf, ukuran, warna, aksen, kata, baris, letak, kapital, garis
--tekan "modal, 5 juta, tutup#2"            kata kunci yang ditonjolkan di takarir
--warna "#1F7A5C, #FFD84D"                  warna utama (untuk latar terang) dan aksen (untuk latar gelap dan takarir)
--kit NAMA                                  pakai gaya yang tersimpan (mosio kit list): warna, font, dan takarirnya
--benda NAMA=foto.jpg                       potong satu benda dari fotonya jadi assets/NAMA.png
--potong    bagian yang dipakai (detik rekaman asli), urut sesuai tampil. "2:" di depan berarti dari video kedua
--rapat     buang jeda dan bunyi isian (butuh transkrip.py dulu). --jeda = detik yang disisakan: 0.26, tutorial lebih enak 0.5
--ekor      detik tambahan sesudah kata terakhir, gambarnya ditahan (untuk ajakan)
--posisi    tinggi wajah di layar, 0 atas sampai 1 bawah. Bawaan 0.4
--vokal     bersih (bawaan kalau ada transkrip), asli, atau tanpa
--timpa     tetap susun ulang walaupun klipnya sudah diubah tangan di Studio"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import shutil
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.dont_write_bytecode = True  # folder skill tetap bersih
import _alat as A
import _gambar as G
import _takarir as K
import cv2
import numpy as np
import soundfile as sf

RASIO = {"9:16": (1080, 1920), "16:9": (1920, 1080), "1:1": (1080, 1080), "4:5": (1080, 1350)}
SR = 48000
CADANGAN = 1.0  # detik lebihan di kiri dan kanan tiap bagian, supaya potongannya masih bisa digeser di Studio
WARNA = {"exposure": 0, "contrast": 1.04, "saturation": 1.02, "temperature": 0}
ADEGAN = """<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="/shared/gerak.css">
<link rel="stylesheet" href="/shared/base.css">
</head>
<body data-mulai="0">
<!-- Waktunya detik video atau kata yang diucapkan. Daftar komponen: references/gerak.md -->
<script src="/shared/kata.js"></script>
<script src="/shared/gerak.js"></script>
</body>
</html>
"""


def sidik(isi) -> str:
    return hashlib.sha256(json.dumps(isi, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]


def kunci_berkas(f) -> list:
    s = Path(f).stat()
    return [str(f), s.st_size, int(s.st_mtime)]


def sebutkan(f, i):
    if "lebar" not in i:
        return f"{f.name}: suara saja, {i['durasi']:.1f} detik"
    return f"{f.name}: {i['lebar']}x{i['tinggi']}, {i['fps']:g} fps, {i['durasi']:.1f} detik" + (", HDR (diubah ke warna biasa)" if i["hdr"] else "") + ("" if i["suara"] else ", tanpa suara")


# ---------- membaca isian ----------
def baca_potong(teks, info):
    out = []
    for b in teks.split(","):
        if not b.strip():
            continue
        m = re.match(r"\s*(?:(\d+):(?=[\d.:]+-))?\s*([\d.:]+-[\d.:]+)\s*$", b)
        v, r = (int(m[1]), m[2]) if m and m[1] and len(info) > 1 else (1, b)
        a, z = A.rentang(r)[0]
        if v > len(info):
            A.berhenti(f"video ke-{v} tidak ada")
        if a >= info[v - 1]["durasi"]:
            A.berhenti(f"potongan {b.strip()} di luar video (durasinya {info[v - 1]['durasi']:.1f} detik)")
        out.append((v, a, min(z, info[v - 1]["durasi"])))
    return out


def baca_wajah(teks):
    """"0-6.6=kiri, 8-10=0.18;0.6" """
    out = []
    for b in filter(str.strip, teks.split(",")):
        r, _, c = b.partition("=")
        c = c.strip().lower()
        m = re.match(r"([\d.]+)\s*;\s*([\d.]+)$", c)
        if not (m or c in ("kiri", "kanan", "tengah")):
            A.berhenti('tulis --wajah seperti ini: "0-6.6=kiri" atau "0-6.6=0.18;0.6" (titik wajahnya, 0 sampai 1 dari kiri dan atas)')
        out.append((*A.rentang(r)[0], (float(m[1]), float(m[2])) if m else c))
    return out


def baca_zoom(teks):
    """"3.2-5.1=1.5, 8-11=1>1.15, 12-13=2@0.7;0.4" -> [(a, z, dari, ke, titik)]"""
    out = []
    for b in filter(str.strip, teks.split(",")):
        r, _, c = b.partition("=")
        m = re.match(r"\s*([\d.]+)\s*(?:>\s*([\d.]+))?\s*(?:@\s*([\d.]+)\s*;\s*([\d.]+))?\s*$", c)
        if not m or not 1 <= float(m[1]) <= 6 or not 1 <= float(m[2] or 1) <= 6:
            A.berhenti('tulis --zoom seperti ini: "3.2-5.1=1.5", "8-11=1>1.15", atau "8-11=2@0.7;0.4". Zoom 1 = gambarnya pas menutup layar')
        out.append((*A.rentang(r)[0], float(m[1]), float(m[2] or m[1]), (float(m[3]), float(m[4])) if m[3] else None))
    return out


def baca_adegan(teks):
    """"buka=0-3.2, harga=6-9.4+takarir" -> [(nama, a, z, takarir)]"""
    out = []
    for b in filter(str.strip, teks.split(",")):
        m = re.match(r"\s*([a-z][a-z0-9_-]*)\s*=\s*([\d.:]+\s*[-–]\s*[\d.:]+)\s*(\+\s*takarir)?\s*$", b)
        if not m or m[1] == "kosong" or m[1].startswith("rekaman"):
            A.berhenti(f'adegan "{b.strip()}" tidak terbaca. Contoh: "buka=0-3.2, harga=6-9.4+takarir". Namanya huruf kecil, selain kosong dan rekaman')
        out.append((m[1], *A.rentang(m[2])[0], bool(m[3])))
    out.sort(key=lambda x: x[1])
    for (n, _, z, _), (m_, a, _, _) in zip(out, out[1:]):
        if a < z - 0.02:
            A.berhenti(f'adegan "{n}" dan "{m_}" bertabrakan di detik {a:g}')
    if len({x[0] for x in out}) < len(out):
        A.berhenti("nama adegannya ada yang sama")
    return out


# ---------- rekaman ----------
def rencanakan(potong, info, fps):
    """Letak tiap potongan. ambil = [v, a, z, frame awal, banyak] di assets/media/rekaman.mp4;
    klip = {sumber: frame di berkas itu, n: banyak frame, mulai: frame di video jadi, a: detik di video asli}."""
    ambil = []
    for v, a, z in sorted(potong):
        a1, z1 = max(0, a - CADANGAN), min(info[v - 1]["durasi"], z + CADANGAN)
        if ambil and ambil[-1][0] == v and a1 - ambil[-1][2] < 2:
            ambil[-1][2] = max(ambil[-1][2], z1)
        else:
            ambil.append([v, a1, z1])
    letak = 0
    for r in ambil:
        n = max(1, round((r[2] - r[1]) * fps))
        r += [letak, n]
        letak += n
    klip, t = [], 0
    for v, a, z in potong:
        _, a1, _, o, n = next(r for r in ambil if r[0] == v and r[1] <= a + 1e-6 and z <= r[2] + 1e-6)
        i = o + min(n - 1, round((a - a1) * fps))
        m = min(max(1, round((z - a) * fps)), o + n - i)
        klip.append({"v": v, "a": a1 + (i - o) / fps, "sumber": i, "n": m, "mulai": t, "batas": o + n})
        t += m
    return ambil, klip, t


def ambil_suara(file, info, a, n, fps):
    m = round(n / fps * SR)
    if not info["suara"]:
        return np.zeros((m, 2), np.float32)
    p = A.lari([A.ffmpeg(), "-v", "error", "-ss", f"{a:.4f}", "-i", file, "-t", f"{n / fps + 0.2:.4f}", "-vn", "-af", "aresample=async=1:first_pts=0", "-ac", 2, "-ar", SR, "-f", "f32le", "-"], text=False)
    x = np.frombuffer(p.stdout, np.float32).reshape(-1, 2)[:m]
    return np.pad(x, ((0, m - len(x)), (0, 0)))


def buat_gambar(file, info, ambil, fps, w, h, ke, kerja, gop):
    masuk, graf = [], []
    for k, (v, a, _, _, n) in enumerate(ambil):
        masuk += ["-ss", f"{a:.4f}", "-t", f"{n / fps + 0.6:.4f}", "-i", file[v - 1]]
        graf.append(f"[{k}:v:0]{G.filter_gambar(info[v - 1], w, h, fps, kerja, True)},tpad=stop_mode=clone:stop_duration=3,trim=end_frame={n},setpts=PTS-STARTPTS[v{k}]")
    graf.append("".join(f"[v{k}]" for k in range(len(ambil))) + f"concat=n={len(ambil)}:v=1:a=0,fps={fps}[v]")
    ke.parent.mkdir(parents=True, exist_ok=True)
    sementara = ke.with_name("sebagian-" + ke.name)
    A.lari([A.ffmpeg(), "-v", "error", "-y", *masuk, "-filter_complex", ";".join(graf), "-map", "[v]", "-r", fps, "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", 15, "-g", gop, "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", "-movflags", "+faststart", sementara])
    sementara.replace(ke)


def buat_suara(file, info, ambil, fps, cara, ke):
    with ThreadPoolExecutor(min(4, A.INTI)) as t:
        x = np.concatenate(list(t.map(lambda r: ambil_suara(file[r[0] - 1], info[r[0] - 1], r[1], r[4], fps), ambil)))
    if np.abs(x).max(initial=0) < 1e-3:
        return "tidak ada suara"
    catat = "suara asli"
    if cara == "bersih":
        from _bunyi import rapikan_vokal, samakan

        v, _, catat = rapikan_vokal(x.astype(float))
        if v is not None:
            x, L = samakan(np.stack([v, v], 1), -16, -4)
            catat += f", {L:.1f} LUFS"
    ke.parent.mkdir(parents=True, exist_ok=True)
    sf.write(ke, np.clip(x, -1, 1), SR, subtype="PCM_16")
    return catat


def ukuran_simpan(i, L, T):
    """Ukuran berkas di proyek: cukup tajam untuk dibesarkan 1,3 kali, tapi tidak lebih besar dari aslinya."""
    s = min(1, max(L / i["lebar"], T / i["tinggi"]) * 1.3, math.sqrt(6.6e6 / (i["lebar"] * i["tinggi"])))
    return round(i["lebar"] * s / 2) * 2, round(i["tinggi"] * s / 2) * 2


# ---------- letak gambar di layar ----------
class Layar:
    """Hitungan `fit: cover` mosio: x dan y = geseran tengah gambar dari tengah layar (px), scale dikalikan ke ukuran pas menutup layar."""

    def __init__(self, L, T, w, h):
        self.L, self.T, self.w, self.h, self.pas = L, T, w, h, max(L / w, T / h)

    def letak(self, x, y, s, posisi):
        k = self.pas * s
        gx, gy = (self.w * k - self.L) / 2, (self.h * k - self.T) / 2  # paling jauh digeser sebelum tepinya kelihatan
        return {"x": round(float(np.clip((0.5 - x) * self.w * k, -gx, gx)), 1), "y": round(float(np.clip((posisi - 0.5) * self.T + (0.5 - y) * self.h * k, -gy, gy)), 1), "scale": round(s, 4)}

    def terlihat(self, t):
        """Bagian rekaman (px) yang tampak di layar dengan transform t."""
        k = self.pas * t["scale"]
        x, y = self.w / 2 + (-self.L / 2 - t["x"]) / k, self.h / 2 + (-self.T / 2 - t["y"]) / k
        return x, y, x + self.L / k, y + self.T / k


def tanpa_kedipan(klip, ganti, fps):
    """Potongan gambar mengikuti potongan suara, kecuali kalau kameranya berganti tepat di dekat sambungan: gambar yang cuma tampil sekejap
    diganti dengan memanjangkan tetangganya, dan suaranya tetap (potongan L dan J)."""
    g, pendek = [dict(k) for k in klip], round(0.6 * fps)
    aman = lambda a, z: not any(a < x < z for x in ganti)  # frame a sampai z-1 dari satu bidikan
    for a, b in zip(g, g[1:]):
        akhir = [x for x in ganti if a["sumber"] < x < a["sumber"] + a["n"]]
        if akhir and (m := a["sumber"] + a["n"] - akhir[-1]) < pendek and m < a["n"] and b["sumber"] - m >= akhir[-1] and aman(b["sumber"] - m, b["sumber"] + 1):
            a["n"] -= m
            b.update(sumber=b["sumber"] - m, mulai=b["mulai"] - m, n=b["n"] + m)
        awal = [x for x in ganti if b["sumber"] < x < b["sumber"] + b["n"]]
        if awal and (m := awal[0] - b["sumber"]) < pendek and a["sumber"] + a["n"] + m <= a["batas"] and aman(a["sumber"] + a["n"] - 1, a["sumber"] + a["n"] + m):
            a["n"] += m
            b.update(sumber=b["sumber"] + m, mulai=b["mulai"] + m, n=b["n"] - m)
    return g


def tempelkan(f, batas, fps):
    """Batas yang diminta (frame) ditempelkan ke sambungan gambar terdekat, supaya tidak ada gambar yang cuma tampil sekejap."""
    d = min(batas, key=lambda b: abs(b - f), default=f)
    return d if abs(d - f) <= 0.27 * fps else f


def bingkai(S, klip, amatan, n, layar, posisi):
    """Memecah potongan di ganti kamera dan di zoom, lalu menghitung letak gambarnya. Hasil: daftar klip mosio (dalam frame) dan ringkasannya."""
    fps, zoom = S["fps"], baca_zoom(S.get("zoom", ""))
    ganti_s, wajah_s = set(amatan["ganti"]), amatan["wajah"]
    klip = tanpa_kedipan(klip, sorted(ganti_s), fps)
    temuan, ganti, sambungan = {}, [], []
    for k in klip:
        for j in range(k["n"]):
            q = wajah_s.get(str(k["sumber"] + j))
            if q is not None:
                temuan[k["mulai"] + j] = q
            if j and k["sumber"] + j in ganti_s:
                ganti.append(k["mulai"] + j)
        sambungan.append(k["mulai"] + k["n"])
        for a, b in zip(klip, klip[1:]):  # potongan yang melompati ganti kamera = bidikan lain
            if b["v"] != a["v"] or any(min(a["sumber"] + a["n"] - 1, b["sumber"]) < g <= max(a["sumber"] + a["n"] - 1, b["sumber"]) for g in ganti_s):
                ganti.append(b["mulai"])
    ganti = sorted(set(ganti))
    asli = {0, n, *sambungan, *(k["mulai"] for k in klip), *ganti}
    f = lambda d: tempelkan(min(n, max(0, round(d * fps))), asli, fps)
    pilih = [(f(a), f(z), c) for a, z, c in baca_wajah(S.get("wajah", ""))]
    asli |= {b for a, z, _ in pilih for b in (a, z)}
    zoom = [(f(a), f(z), *q) for a, z, *q in zoom]
    wajah, ringkas = G.ikuti_wajah({"n": n, "fps": fps, "ganti": ganti, "sambungan": sambungan, "temuan": temuan}, pilih)
    wajah = np.array(wajah) if wajah else np.tile([0.5, 0.5, 0.0], (n, 1))
    ada = bool(ringkas)
    batas = {b for a, z, *_ in zoom for b in (a, z)} | {b for a, z, _ in pilih for b in (a, z)} | set(ganti)
    hasil, tingkat, lalu = [], 0, None
    for k in klip:
        pecah = sorted({k["mulai"], k["mulai"] + k["n"], *(b for b in batas if k["mulai"] < b < k["mulai"] + k["n"])})
        for a, z in zip(pecah, pecah[1:]):
            w = wajah[a:z]
            t = np.median(w, 0)
            if a == k["mulai"] and lalu is not None and ada and a not in ganti and abs(lalu[:2] - t[:2]).max() < 0.13:
                tingkat = 1 - tingkat  # kameranya sama: ukurannya diselang-seling supaya lompatannya terasa sengaja
            elif a in ganti:
                tingkat = 0
            lalu = t
            q = next((q for q in zoom if q[0] <= a < q[1]), None)
            s0 = s1 = 1.12 if tingkat else 1.0
            ps = posisi if ada else 0.5
            c = {"sumber": k["sumber"] + a - k["mulai"], "mulai": a, "n": z - a}
            x, y = t[0], t[1]
            if q:
                za, zz, s0, s1 = q[:4]
                if s0 != s1:  # zoom pelan yang terpotong sambungan tetap melanjutkan besarnya
                    s0, s1 = (s0 + (s1 - s0) * (v - za) / max(1, zz - za) for v in (a, z))
                if q[4]:
                    (x, y), ps = q[4], 0.5
            jalan = not (q and q[4]) and ada and np.ptp(w[:, 0]) * layar.w * layar.pas > 0.06 * layar.L
            if jalan or s0 != s1:
                langkah = max(2, round(0.5 * fps)) if jalan else z - a
                titik = sorted({0, z - a, *range(0, z - a, langkah)})
                if len(titik) > 2 and titik[-1] - titik[-2] < langkah / 2:
                    titik.pop(-2)
                c["transform_keys"] = [{"frame": g, **layar.letak(*(w[min(g, z - a - 1)][:2] if jalan else (x, y)), s0 + (s1 - s0) * g / (z - a), ps), "ease": "linear"} for g in titik]
                c["transform"] = {q_: c["transform_keys"][0][q_] for q_ in ("x", "y", "scale")}
            else:
                c["transform"] = layar.letak(x, y, s0, ps)
            p = hasil[-1] if hasil else None
            if p and p["sumber"] + p["n"] == c["sumber"] and "transform_keys" not in {**p, **c} and all(abs(p["transform"][q_] - c["transform"][q_]) < d for q_, d in (("x", 2), ("y", 2), ("scale", 1e-3))):
                p["n"] += c["n"]  # sambungannya tidak kelihatan, jadi satu klip saja
            else:
                hasil.append(c)
    return hasil, ringkas


def muka_di_layar(bagian, amatan, layar):
    """[(frame video, [kotak wajah dalam px layar])], supaya takarir bisa menghindarinya."""
    out = []
    for c in bagian:
        for j in range(1 if c.get("beku") else c["n"]):
            w = amatan["wajah"].get(str(c["sumber"] + j))
            if not w:
                continue
            x0, y0, x1, _ = layar.terlihat(di_saat(c, j))
            k = layar.L / (x1 - x0)
            out.append((c["mulai"] + j, [((x * layar.w - x0) * k - 0.4 * t, (y * layar.h - y0) * k - 0.5 * t, (x * layar.w - x0) * k + 0.4 * t, (y * layar.h - y0) * k + 0.5 * t) for x, y, h in w for t in [h * layar.h * k]]))
    return out


def di_saat(c, g):
    """transform klip c di frame ke-g."""
    k = c.get("transform_keys")
    if not k:
        return c["transform"]
    f = [q["frame"] for q in k]
    return {n: float(np.interp(g, f, [q[n] for q in k])) for n in ("x", "y", "scale")}


def klip_mosio(c, i, fps, awalan="r"):
    d = {"id": f"{awalan}{i:02d}", "src": "assets/media/rekaman.mp4", "start": c["mulai"], "frames": c["n"], "source_in": f"{c['sumber']}/{fps}", "fit": "cover", "transform": c["transform"], "grade": WARNA, "audio": False}
    if "transform_keys" in c:
        d["transform_keys"] = c["transform_keys"]
    if c.get("beku"):
        d["speed"] = 0
    return d


# ---------- memotong orang ----------
def potong_orang(p, S, bagian, adegan, layar, fps):
    """Orang di waktu yang diminta dipotong dari latarnya (mosio media cutout), lalu ditaruh tepat di atas rekamannya di jalur "orang"."""
    kerja, minta = [], []
    for b in filter(str.strip, S.get("orang", "").split(",")):
        nama = next((x for x in adegan if x[0] == b.strip()), None)
        minta.append(nama[1:3] if nama else [round(d * fps) for d in A.rentang(b)[0]] if re.match(r"\s*[\d.:]+\s*[-–]", b) else A.berhenti(f'adegan "{b.strip()}" untuk --orang tidak ada di --adegan'))
    for a, z in minta:
        for c in bagian:
            u, v = max(a, c["mulai"]), min(z, c["mulai"] + c["n"])
            if v > u and not c.get("beku"):
                kerja.append((c, u, v))
    if not kerja:
        return [], []
    tugas = []
    for i, (c, u, v) in enumerate(kerja, 1):
        lihat = np.array([layar.terlihat(di_saat(c, g - c["mulai"])) for g in (u, (u + v) // 2, v)])
        x0, y0 = np.maximum(0, np.floor((lihat[:, :2].min(0) - 24) / 2) * 2).astype(int)
        x1, y1 = np.minimum([layar.w, layar.h], np.ceil((lihat[:, 2:].max(0) + 24) / 2) * 2).astype(int)
        w, h, s = int(x1 - x0), int(y1 - y0), c["sumber"] + u - c["mulai"]
        kunci = sidik([S["media"], int(x0), int(y0), w, h, s, v - u])
        k = layar.pas / max(layar.L / w, layar.T / h)  # besar potongannya disamakan dengan rekamannya

        def pas(t):
            q = layar.pas * t["scale"]
            return {"x": round(t["x"] + (x0 + w / 2 - layar.w / 2) * q, 2), "y": round(t["y"] + (y0 + h / 2 - layar.h / 2) * q, 2), "scale": round(t["scale"] * k, 5)}

        d = {"id": f"o{i:02d}", "src": f"assets/media/orang-{kunci}.webm", "start": u, "frames": v - u, "source_in": 0, "fit": "cover", "transform": pas(di_saat(c, u - c["mulai"])), "grade": WARNA, "audio": False}
        if "transform_keys" in c:
            titik = sorted({0, v - u, *(q["frame"] + c["mulai"] - u for q in c["transform_keys"] if u < q["frame"] + c["mulai"] < v)})
            d["transform_keys"] = [{"frame": g, **pas(di_saat(c, g + u - c["mulai"])), "ease": "linear"} for g in titik]
        tugas.append((d, kunci, s, v - u, int(x0), int(y0), w, h))
    belum = [t for t in tugas if not (p / t[0]["src"]).exists()]
    if belum:
        A.jalankan("media", "cutout", "--fetch")
        n = sum(t[3] for t in belum)
        print(f"Memotong orang: {n} frame, kira-kira {max(1, round(n * 0.75 / 60))} menit")
        banyak = max(1, min(len(belum), A.INTI // 2))

        def satu(t):
            d, kunci, s, m, x, y, w, h = t
            mentah = p / "kerja" / "orang" / f"{kunci}.mp4"
            mentah.parent.mkdir(parents=True, exist_ok=True)
            A.lari([A.ffmpeg(), "-v", "error", "-y", "-ss", f"{max(0, s - 0.5) / fps:.5f}", "-i", p / "assets/media/rekaman.mp4", "-frames:v", m, "-an", "-vf", f"crop={w}:{h}:{x}:{y}", "-c:v", "libx264", "-preset", "veryfast", "-crf", 8, "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", mentah])
            A.jalankan("media", "cutout", mentah, "--threads", max(1, A.INTI // banyak), "-o", p / d["src"])
            (p / (d["src"] + ".cutout.json")).unlink(missing_ok=True)
            mentah.unlink()

        with ThreadPoolExecutor(banyak) as t:
            list(t.map(satu, belum))
    pakai = {t[0]["src"] for t in tugas}
    return [t[0] for t in tugas], sorted(pakai)


# ---------- B-roll dan benda ----------
def klip_lain(p, S, daftar):
    semua = S.setdefault("klip", {})
    for d in daftar:
        nama, _, sisa = d.partition("=")
        m = re.match(r"(.+?)(?::([\d.:]+-[\d.:]+))?(?:@([\d.:]+))?$", sisa)
        if not re.fullmatch(r"[a-z][a-z0-9_-]*", nama) or not m or nama in ("rekaman", "layar", "suara"):
            A.berhenti('tulis --klip seperti ini: dapur=masak.mp4:3-7@12.5 (nama=berkas:dari-sampai@detik tampil)')
        file = Path(m[1]).expanduser().resolve()
        i = A.periksa(file)
        a, z = A.rentang(m[2])[0] if m[2] else (0, i["durasi"])
        n = max(1, round((min(z, i["durasi"]) - a) * S["fps"]))
        w, h = ukuran_simpan(i, *S["ukuran"])
        kunci = sidik([kunci_berkas(file), a, n, w, h, S["fps"]])
        ke = p / "assets" / "media" / f"{nama}.mp4"
        if semua.get(nama, {}).get("kunci") != kunci or not ke.exists():
            buat_gambar([file], [i], [[1, a, z, 0, n]], S["fps"], w, h, ke, p / "kerja", 12)
        semua[nama] = {"kunci": kunci, "n": n, "lebar": w, "tinggi": h, "di": A.detik(m[3]) if m[3] else None}
        print(f"klip {nama}: {n / S['fps']:.1f} detik, {w}x{h}, " + (f"tampil penuh mulai detik {semua[nama]['di']:g}" if m[3] else f'pakai di adegan: <video class="klip" src="/assets/media/{nama}.mp4">'))


def benda(p, m, daftar):
    for d in daftar:
        nama, _, file = d.partition("=")
        if not re.fullmatch(r"[a-z][a-z0-9_-]*", nama) or not file:
            A.berhenti("tulis --benda seperti ini: NAMA=foto.jpg (namanya huruf kecil)")
        ke = p / "kerja" / "benda" / f"{nama}.png"
        ke.parent.mkdir(parents=True, exist_ok=True)
        print(f"Memotong {nama} dari fotonya (setengah sampai satu menit)")
        A.jalankan("media", "cutout", "--fetch", "--model", "subject")
        A.jalankan("media", "cutout", Path(file).expanduser().resolve(), "--model", "subject", "--threads", A.INTI, "-o", ke)
        g = cv2.imdecode(np.fromfile(ke, np.uint8), cv2.IMREAD_UNCHANGED)
        y, x = np.nonzero(g[:, :, 3] > 24)
        if not len(x):
            A.berhenti(f"tidak ada benda yang ketemu di {file}. Coba foto dengan satu benda yang jelas.")
        t = max(4, round(0.01 * max(g.shape[:2])))
        g = g[max(0, y.min() - t) : y.max() + t, max(0, x.min() - t) : x.max() + t]
        s = min(1, 1900 / max(g.shape[:2]))
        g = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) if s < 1 else g
        cv2.imencode(".png", g)[1].tofile(str(p / "assets" / f"{nama}.png"))
        A.daftarkan(m, f"assets/{nama}.png")
        print(f'benda {nama}: assets/{nama}.png, {g.shape[1]}x{g.shape[0]}. Pakai: <div class="benda"><img src="/assets/{nama}.png"></div>')


# ---------- proyek mosio ----------
def buat_proyek(p, S):
    if (p / "mosio.json").exists():
        return False
    L, T = S["ukuran"]
    p.mkdir(parents=True, exist_ok=True)
    A.jalankan("init", p, "--width", L, "--height", T, "--fps", S["fps"], "--seconds", 1, "--no-agents-md")
    shutil.copytree(A.SKILL / "assets" / "proyek", p, dirs_exist_ok=True)
    (p / "scenes" / "main.html").unlink(missing_ok=True)
    for f in [*(p / "shared").rglob("*"), *(p / "assets").rglob("*"), *(p / "scenes").rglob("*")]:  # folder skill kadang hanya-baca, salinannya jangan
        f.chmod(f.stat().st_mode | 0o600)
    m = A.baca(p / "mosio.json")
    m.update(background="#0B0B0D", libraries=[], shared=["shared/gerak.css", "shared/base.css", "shared/kata.js", "shared/gerak.js"], html_layer={"z": 0}, scenes=[], tracks=[])
    A.daftarkan(m, *(f"assets/fonts/{f.name}" for f in sorted((p / "assets" / "fonts").iterdir()) if f.suffix in (".woff2", ".ttf")), "assets/cahaya.webp")
    A.tulis(p / "mosio.json", m, True)
    return True


def letak_adegan(S, bagian, n):
    """[(nama, frame mulai, frame selesai, takarir)], ditempelkan ke sambungan gambar yang dekat."""
    fps, batas = S["fps"], [0, n, *(c["mulai"] for c in bagian)]
    out = []
    for nama, a, z, tampil in baca_adegan(S.get("adegan", "")):
        a, z = max(out[-1][2] if out else 0, tempelkan(round(a * fps), batas, fps)), min(n, tempelkan(round(z * fps), batas, fps))
        if z <= a:
            A.berhenti(f"adegan {nama} di luar video, yang panjangnya {n / fps:.2f} detik")
        out.append((nama, a, z, tampil))
    return out


def tulis_adegan(p, m, minta, fps, n):
    """Daftar adegan sepanjang n frame. Waktu yang tidak punya adegan memakai scenes/kosong.html, yang tembus ke rekaman."""
    if not minta and [s for s in m["scenes"] if not s["id"].startswith("rekaman")]:
        return  # daftar adegannya ditulis tangan di mosio.json: biarkan
    lama, baru, t, kosong = {s["id"]: s for s in m["scenes"]}, [], 0, 0

    def sela(a, z):
        nonlocal kosong
        if z > a:
            kosong += 1
            baru.append({"id": f"rekaman-{kosong}", "src": "scenes/kosong.html", "frames": z - a, "seek": "direct"})

    for nama, a, z, _ in minta:
        sela(t, a)
        f = p / "scenes" / f"{nama}.html"
        isi = f.read_text(encoding="utf-8") if f.exists() else ADEGAN
        baris, ada = re.subn(r'(<body\b[^>]*?\bdata-mulai=")[^"]*(")', lambda q: f"{q[1]}{round(a / fps, 4):g}{q[2]}", isi, count=1)
        if not ada:
            baris = re.sub(r"<body\b", f'<body data-mulai="{round(a / fps, 4):g}"', isi, count=1)
        if baris != isi or not f.exists():
            f.write_text(baris, encoding="utf-8")
        baru.append({**lama.get(nama, {}), "id": nama, "src": f"scenes/{nama}.html", "frames": z - a, "seek": "direct"})
        t = z
    sela(t, n)
    m["scenes"] = baru
    if m.get("transitions"):
        print("Catatan: transisi antaradegan di mosio.json menggeser waktu adegan sesudahnya, jadi tidak pas lagi dengan rekaman. Lebih aman tanpa itu.")


def tulis_kata(p, m, S, kata, minta, waktu, muka, bagian):
    """shared/kata.js (untuk adegan) dan takarirnya."""
    from transkrip import ISIAN

    isi = [{"text": k["teks"], "start": round(k["dari"], 3), "end": round(max(k["sampai"], k["dari"] + 0.03), 3)} for k in kata]
    teks = "window.KATA = { words: [\n" + "".join("  " + json.dumps(k, ensure_ascii=False) + ",\n" for k in isi) + "] };\n"
    if waktu:
        teks += f"window.WAKTU = {json.dumps(waktu)};\n"
    (p / "shared" / "kata.js").write_text(teks, encoding="utf-8")
    m["captions"] = [c for c in m.get("captions", []) if c["id"] != "takarir"]
    m["assets"] = [a for a in m["assets"] if not a.startswith(("captions/", "assets/fonts/takarir-"))]
    kit = baca_kit(p).get("takarir") or {}
    g = K.baca(S.get("takarir") or (kit if isinstance(kit, str) else ""), kit if isinstance(kit, dict) else None)
    tutup = [(a, z) for _, a, z, tampil in minta if not tampil]
    tampil = [dict(k) for k in kata if K.polos(k["teks"]) not in ISIAN and not any(a <= (k["dari"] + k["sampai"]) / 2 * S["fps"] < z for a, z in tutup)]
    if not g or not tampil:
        return
    g["aksen"] = g["aksen"] or warna_proyek(p)["utama" if g["gaya"] == "kotak" else "aksen"]
    K.tekankan(tampil, S.get("tekan"))
    batas = [*(c["mulai"] for c in bagian), bagian[-1]["mulai"] + bagian[-1]["n"]] if bagian else []
    font = K.tulis(p, tampil, g, *S["ukuran"], S["fps"], muka, batas, [(a, z) for _, a, z, t in minta if t], tutup)
    m["captions"].append({"id": "takarir", "src": "captions/takarir.ass", "z": 100, "fonts": [font]})
    A.daftarkan(m, "captions/takarir.ass", font)


def baca_kit(p) -> dict:
    """Bagian atas kit/kit.md: gaya yang disimpan pengguna."""
    import yaml

    f = p / "kit" / "kit.md"
    q = re.match(r"---\s*\n(.*?)\n---", f.read_text(encoding="utf-8"), re.S) if f.exists() else None
    d = yaml.safe_load(q[1]) if q else None
    return d if isinstance(d, dict) else {}


def warna_proyek(p) -> dict:
    """--utama dan --aksen yang berlaku: yang paling akhir ditulis."""
    isi = "".join((p / "shared" / f).read_text(encoding="utf-8") for f in ("gerak.css", "base.css"))
    return {n: re.findall(rf"--{n}:\s*(#[0-9A-Fa-f]{{6}})", isi)[-1] for n in ("utama", "aksen")}


def pasang_warna(p, teks):
    """Menulis warna utama dan aksen ke shared/base.css, lalu mengingatkan kalau tidak akan terbaca."""
    w = re.findall(r"#[0-9A-Fa-f]{6}", teks)
    if len(w) != 2:
        A.berhenti('tulis --warna seperti ini: "#1F7A5C, #FFD84D" (utama, lalu aksen)')
    f = p / "shared" / "base.css"
    isi = re.sub(r"\n?/\* warna \*/ .*", "", f.read_text(encoding="utf-8")).rstrip("\n")
    f.write_text(isi + f"\n/* warna */ :root {{ --utama: {w[0]}; --aksen: {w[1]}; }}\n", encoding="utf-8")

    def terang(h):
        c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
        return sum(k * (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for k, v in zip((0.2126, 0.7152, 0.0722), c))

    if (0.78 + 0.05) / (terang(w[0]) + 0.05) < 3:
        print(f"Warna utama {w[0]} terlalu muda untuk teks besar di latar terang. Pilih yang lebih tua.")
    if (terang(w[1]) + 0.05) / (0.01 + 0.05) < 4.5:
        print(f"Warna aksen {w[1]} terlalu tua untuk teks di latar gelap dan takarir. Pilih yang lebih muda.")


def tulis_naskah(p, kata, klip, fps):
    """Yang diucapkan di video jadi, dengan detiknya. Dari sini waktu adegan dan data-saat diambil."""
    import transkrip as T

    potong, baris = [k["mulai"] / fps for k in klip[1:]], []
    for g in T.kalimat([{**k, "v": 1} for k in kata]):
        baris.append(f"[{g[0]['dari']:.2f}-{g[-1]['sampai']:.2f}] " + " ".join(k["teks"] for k in g))
    isi = "\n".join(baris) + ("\n\nSambungan potongan di detik: " + " ".join(f"{x:.2f}" for x in potong) if potong else "") + "\n"
    (p / "kerja" / "naskah.txt").write_text(isi, encoding="utf-8")
    return isi


def lembar_bingkai(p, bagian, layar, fps):
    """Gambar tiap klip persis seperti yang tampil di layar (tanpa adegan), untuk mengecek letak wajahnya."""
    g, v = [], cv2.VideoCapture(str(p / "assets/media/rekaman.mp4"))
    pilih = bagian if len(bagian) <= 24 else [bagian[round(i)] for i in np.linspace(0, len(bagian) - 1, 24)]
    lebar = 220 if layar.T > layar.L else 330
    for c in pilih:
        j = c["n"] // 2
        v.set(cv2.CAP_PROP_POS_FRAMES, c["sumber"] + (0 if c.get("beku") else j))
        ok, q = v.read()
        if not ok:
            continue
        x0, y0, x1, y1 = layar.terlihat(di_saat(c, j))
        k = lebar / layar.L * 1.5
        s = k * layar.L / (x1 - x0)
        q = cv2.warpAffine(q, np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]]), (round(layar.L * k), round(layar.T * k)), flags=cv2.INTER_AREA)
        g.append((f"{(c['mulai'] + j) / fps:.1f}  z{di_saat(c, j)['scale']:.2f}", q))
    v.release()
    if g:
        print(f"Lihat {A.lembar(g, p / 'kerja' / 'lembar' / 'rekaman.jpg', 8 if layar.T > layar.L else 5, lebar)} (detik dan zoomnya)")


def lihat_mentahan(p, file, info):
    """Selembar gambar kecil dari video mentahnya, dengan detiknya, untuk mengenali isinya sebelum memotong."""
    kerja = []
    jumlah = max(6, 32 // len(file))
    for v, (f, i) in enumerate(zip(file, info), 1):
        s = (330 if i["lebar"] > i["tinggi"] else 220) / i["lebar"]
        vf = G.filter_gambar(i, round(i["lebar"] * s / 2) * 2, round(i["tinggi"] * s / 2) * 2, 30, p / "kerja")
        kerja += [(v, f, i, (k + 0.5) * i["durasi"] / jumlah, vf) for k in range(jumlah)]

    def satu(k):
        v, f, i, s, vf = k
        q = A.lari([A.ffmpeg(), "-v", "error", "-ss", f"{s:.2f}", "-i", f, "-an", "-frames:v", 1, "-vf", vf, "-f", "image2pipe", "-c:v", "png", "-"], text=False).stdout
        g = cv2.imdecode(np.frombuffer(q, np.uint8), 1) if q else None
        return None if g is None else ((f"{v}: " if len(file) > 1 else "") + (f"{s:.1f}" if i["durasi"] < 100 else f"{int(s // 60)}:{s % 60:04.1f}"), g)

    with ThreadPoolExecutor(min(4, A.INTI)) as t:
        g = [x for x in t.map(satu, kerja) if x]
    if not g:
        A.berhenti("tidak ada gambar yang bisa dibaca dari video ini")
    tegak = info[0]["tinggi"] > info[0]["lebar"]
    print(f"Lihat {A.lembar(g, p / 'kerja' / 'lembar' / 'mentahan.jpg', 8 if tegak else 6, 220 if tegak else 330)} (angkanya = detik)")


# ---------- alur utama ----------
def utama():
    o = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    o.add_argument("video", nargs="*")
    o.add_argument("--ke", required=True, metavar="PROYEK")
    for n in ("potong", "adegan", "zoom", "wajah", "orang", "takarir", "tekan", "warna", "kit"):
        o.add_argument("--" + n)
    o.add_argument("--rapat", action="store_true", default=None)
    o.add_argument("--layar", action="store_true")
    o.add_argument("--lihat", action="store_true")
    o.add_argument("--timpa", action="store_true")
    for n in ("jeda", "ekor", "posisi"):
        o.add_argument("--" + n, type=float)
    o.add_argument("--kosong", type=float, metavar="DETIK")
    o.add_argument("--rasio", choices=RASIO)
    o.add_argument("--fps", type=int, choices=(24, 25, 30, 50, 60))
    o.add_argument("--vokal", choices=("bersih", "asli", "tanpa"))
    o.add_argument("--klip", action="append", default=[])
    o.add_argument("--benda", action="append", default=[])
    o = o.parse_args()
    p = Path(o.ke).expanduser().resolve()
    if p == A.SKILL or A.SKILL in p.parents:
        A.berhenti("jangan membuat proyek di dalam folder skill. Pilih folder kerja pengguna.")
    file = [Path(f).expanduser().resolve() for f in o.video]
    if o.lihat:
        info = [A.periksa(f) for f in file] or A.berhenti("sebutkan videonya")
        for f, i in zip(file, info):
            print(sebutkan(f, i))
        return lihat_mentahan(p, file, info)

    S = A.baca(p / "kerja" / "susun.json", {})
    lama = {k: S.get(k) for k in ("file", "potong", "rapat", "jeda")}
    if file:
        info = [A.periksa(f, gambar=len(file) > 1) for f in file]
        for f, i in zip(file, info):
            print(sebutkan(f, i))
        if o.layar and "lebar" not in info[0]:
            A.berhenti("--layar untuk rekaman layar yang ada gambarnya")
        S.update(file=[str(f) for f in file], info=info, jenis="layar" if o.layar else "rekaman" if "lebar" in info[0] else "suara", potong=o.potong or "", rapat=bool(o.rapat))
        S.pop("lama", None)
        S["fps"] = o.fps or {24: 24, 25: 25, 50: 25}.get(round(info[0].get("fps", 30)), 30)
    elif o.kosong:
        S.update(jenis="kosong", lama=o.kosong, fps=o.fps or S.get("fps", 30), file=[], info=[])
    elif not S:
        A.berhenti("sebutkan videonya, atau --kosong 25 untuk video tanpa rekaman")
    else:
        for n in ("potong", "rapat", "fps"):
            if getattr(o, n) is not None:
                S[n] = getattr(o, n)
    for n in ("jeda", "ekor", "posisi", "vokal", "adegan", "takarir", "tekan"):
        if getattr(o, n) is not None:
            S[n] = getattr(o, n)
    if {k: S.get(k) for k in lama} != lama and any(S.get(k) for k in ("zoom", "wajah", "orang")):
        print("Potongannya berubah, jadi zoom, wajah, dan orang yang lama dihapus. Waktunya sudah tidak cocok.")
        for k in ("zoom", "wajah", "orang"):
            S.pop(k, None)
    for n in ("zoom", "wajah", "orang"):
        if getattr(o, n) is not None:
            S[n] = getattr(o, n)
    S["ukuran"] = list(RASIO[o.rasio]) if o.rasio else S.get("ukuran") or [1080, 1920]
    L, T = S["ukuran"]
    fps = S["fps"]

    baru = buat_proyek(p, S)
    if o.kit:
        A.jalankan("kit", "use", o.kit, "-p", p, "--json")
        f = p / "shared" / "base.css"
        f.write_text(re.sub(r"\n?/\* huruf \*/ .*", "", f.read_text(encoding="utf-8")).rstrip("\n") + "\n/* huruf */ :root { --font-sedang: var(--font-isi); }\n", encoding="utf-8")
    if o.warna:
        pasang_warna(p, o.warna)
    m = A.baca(p / "mosio.json")
    m.update(width=L, height=T, fps=fps)
    if not o.timpa:
        for t in m.get("tracks", []):
            if t["id"] in S.get("sidik", {}) and sidik(t["clips"]) != S["sidik"][t["id"]]:
                A.berhenti(f'jalur "{t["id"]}" di mosio.json sudah diubah tangan (mungkin di Studio). Tambahkan --timpa kalau memang mau disusun ulang, perubahan itu akan hilang.')
    (p / "kerja").mkdir(exist_ok=True)
    klip_lain(p, S, o.klip)
    benda(p, m, o.benda)

    kata, klip, bagian, orang, waktu, muka, n = [], [], [], [], {}, [], 0
    if S["jenis"] == "kosong":
        n = round(S["lama"] * fps)
    else:
        n, kata, klip, bagian, orang, waktu, muka = rekaman(p, S, m)
    bunyi = [{"id": f"s{i:02d}", "src": "assets/media/suara.flac", "start": k["mulai"], "frames": k["n"] + (1 if i < len(klip) and k["sumber"] + k["n"] < k["batas"] else 0), "source_in": f"{k['sumber']}/{fps}"} for i, k in enumerate(klip, 1)]  # satu frame bertumpuk: mosio menyilangkannya, jadi sambungannya tidak berbunyi "tik"
    if bunyi:
        bunyi[-1]["fade_out"] = min(4, bunyi[-1]["frames"])
    A.jalur(m, "suara", {"kind": "audio", "clips": bunyi if (p / "assets/media/suara.flac").exists() and S.get("vokal") != "tanpa" else []})
    A.jalur(m, "rekaman", {"kind": "video", "z": -10, "clips": [klip_mosio(c, i, fps) for i, c in enumerate(bagian, 1)]})
    A.jalur(m, "orang", {"kind": "video", "z": 10, "clips": orang})
    A.jalur(m, "broll", {"kind": "video", "z": -5, "clips": [{"id": f"b-{k}", "src": f"assets/media/{k}.mp4", "start": round(v["di"] * fps), "frames": min(v["n"], n - round(v["di"] * fps)), "source_in": 0, "fit": "cover", "audio": False} for k, v in S.get("klip", {}).items() if v["di"] is not None and v["di"] * fps < n]})
    for a in ("rekaman.mp4", "layar.mp4", "suara.flac", *(k + ".mp4" for k in S.get("klip", {}))):
        if (p / "assets/media" / a).exists():
            A.daftarkan(m, f"assets/media/{a}")
    minta = letak_adegan(S, bagian, n)
    tulis_adegan(p, m, minta, fps, n)
    tulis_kata(p, m, S, kata, minta, waktu, muka, bagian)
    S["sidik"] = {t["id"]: sidik(t["clips"]) for t in m["tracks"] if t["id"] in ("suara", "rekaman", "orang")}
    A.tulis(p / "mosio.json", m, True)
    A.tulis(p / "kerja" / "susun.json", S, True)
    c = A.jalankan("check", p, boleh_gagal=True)
    if c.get("ok") is False:
        print("mosio check: " + str(c.get("error") or [q for r in c.get("reports", []) for q in r.get("errors", [])])[:900])

    print(f"{'Proyek baru' if baru else 'Proyek'}: {p}\n{n / fps:.2f} detik, {fps} fps, {L}x{T}" + (f", {len(klip)} potongan, {len(kata)} kata" if klip else ""))
    if S.get("adegan"):
        print("Adegan: " + ", ".join(f"{s['id']} {a / fps:.2f}-{(a + s['frames']) / fps:.2f}" for s, a in zip(m["scenes"], np.cumsum([0] + [s["frames"] for s in m["scenes"]]))))
    if kata and (file or o.potong is not None or o.rapat):
        print("\n" + tulis_naskah(p, kata, klip, fps))
    elif kata:
        tulis_naskah(p, kata, klip, fps)
    if (p / "suara.json").exists() and (file or o.potong is not None or o.rapat or o.jeda is not None or o.ekor is not None):
        print("Waktunya berubah: jalankan lagi suara.py supaya musik dan bunyinya ikut.")


def rekaman(p, S, m):
    import transkrip as T

    fps, (L, H), file, info = S["fps"], S["ukuran"], [Path(f) for f in S["file"]], S["info"]
    t = A.baca(p / "kerja" / "transkrip.json", {"kata": [], "sumber": []})
    kata = t["kata"] if t["sumber"] == S["file"] else []
    if t["kata"] and not kata:
        print("Transkripnya dari berkas lain, jadi tidak dipakai. Jalankan transkrip.py dengan video yang sama.")
    potong = baca_potong(S.get("potong", ""), info) or [(v, 0.0, i["durasi"]) for v, i in enumerate(info, 1)]
    if S.get("rapat"):
        if not kata:
            A.berhenti("--rapat butuh transkrip. Jalankan dulu: transkrip.py video.mp4 --ke PROYEK")
        semula = sum(z - a for _, a, z in potong)
        potong = [(v, c, d) for v, a, z in potong for c, d in T.rapat(kata, a, z, v, S.get("jeda") or 0.26)] or A.berhenti("tidak ada ucapan di bagian itu")
        print(f"Jeda dibuang: {semula:.1f} -> {sum(z - a for _, a, z in potong):.1f} detik, {len(potong)} potongan")
    if sum(z - a for _, a, z in potong) > 600:
        A.berhenti("lebih dari 10 menit. Pilih bagiannya dengan --potong.")
    ambil, klip, n = rencanakan(potong, info, fps)

    media = p / "assets" / "media"
    cara = S.get("vokal") or ("bersih" if kata else "asli")
    bergambar = S["jenis"] != "suara"
    nama = {"layar": "layar.mp4", "rekaman": "rekaman.mp4"}.get(S["jenis"])
    if bergambar:
        w, h = ukuran_simpan(info[potong[0][0] - 1], L, H)
        kunci = sidik([[kunci_berkas(f) for f in file], ambil, fps, w, h, nama])
    if bergambar and (S.get("media") != kunci or not (media / nama).exists()):
        print(f"Menyalin {sum(r[4] for r in ambil) / fps:.0f} detik rekaman ({w}x{h})")
        buat_gambar(file, info, ambil, fps, w, h, media / nama, p / "kerja", 12 if S["jenis"] == "layar" else 15)
        S["media"] = kunci
        S.pop("amatan", None)
    ks = sidik([[kunci_berkas(f) for f in file], ambil, fps, cara])
    if cara != "tanpa" and (S.get("bunyi") != ks or not (media / "suara.flac").exists()):
        (media / "suara.flac").unlink(missing_ok=True)
        print("Vokal: " + buat_suara(file, info, ambil, fps, cara, media / "suara.flac"))
        S["bunyi"] = ks

    baru = []
    for k in klip:
        for q in kata:
            c = (q["dari"] + q["sampai"]) / 2
            if q["v"] == k["v"] and k["a"] <= c < k["a"] + k["n"] / fps:
                t0 = k["mulai"] / fps
                baru.append({"teks": q["teks"], "dari": max(t0, t0 + q["dari"] - k["a"]), "sampai": min(t0 + k["n"] / fps, t0 + q["sampai"] - k["a"])})
    ekor = round((S.get("ekor") or 0) * fps)
    if S["jenis"] == "layar":
        jalur = " ".join(f"{d:.3f}:{(k['sumber'] + g) / fps:.3f}" for k in klip for g, d in ((0, k["mulai"] / fps), (k["n"] - 1, (k["mulai"] + k["n"] - 1) / fps)))
        print(f'Rekaman layarnya utuh di assets/media/layar.mp4 ({w}x{h}). Pakai di adegan: <video class="klip" src="/assets/media/layar.mp4" data-waktu="layar"> (mengikuti suaranya)')
        print("  detik video = detik klip: " + ", ".join(f"{k['mulai'] / fps:.2f}-{(k['mulai'] + k['n']) / fps:.2f} = {k['sumber'] / fps:.2f}-{(k['sumber'] + k['n']) / fps:.2f}" for k in klip[:16]))
        return n + ekor, baru, klip, [], [], {"layar": jalur}, []
    if not bergambar:
        return n + ekor, baru, klip, [], [], {}, []

    amatan = A.baca(p / "kerja" / "amatan.json", {})
    if amatan.get("media") != kunci:
        amatan = {"media": kunci, **G.amati(media / nama, w, h, sum(r[4] for r in ambil), fps)}
        A.tulis(p / "kerja" / "amatan.json", amatan)
    layar = Layar(L, H, w, h)
    bagian, ringkas = bingkai(S, klip, amatan, n, layar, S.get("posisi") or 0.4)
    if ekor:
        akhir = bagian[-1]
        bagian.append({"sumber": akhir["sumber"] + akhir["n"] - 1, "mulai": n, "n": ekor, "transform": di_saat(akhir, akhir["n"]), "beku": True})
    if not ringkas:
        print("Tidak ada wajah, jadi gambarnya di tengah. Atur sendiri dengan --zoom \"0-3=1.3@0.6;0.4\" kalau perlu.")
    for r in ringkas[:24]:
        x, y, t = r["letak"]
        lain = [v for v in r["orang"] if abs(v - x) > 0.1]
        if lain or t < 0.17:
            print(f"Detik {r['dari'] / fps:.1f}-{r['sampai'] / fps:.1f}: kamera mengikuti wajah di x {x:g}, y {y:g}, tinggi {t:g}" + (". Ada orang lain di x " + ", ".join(f"{v:g}" for v in lain) if lain else "") + (". Wajahnya kecil, jadi pecah kalau dibesarkan jauh" if t < 0.17 else ""))
    if any(abs(v - r["letak"][0]) > 0.1 for r in ringkas for v in r["orang"]):
        print('Kalau yang bicara orang lain: --wajah "dari-sampai=kiri" (atau kanan, tengah, atau titiknya: 0.18;0.6)')
    orang, berkas = potong_orang(p, S, bagian, letak_adegan(S, bagian, n + ekor), layar, fps)
    m["assets"] = [a for a in m["assets"] if not a.startswith("assets/media/orang-")]
    A.daftarkan(m, *berkas)
    for f in media.glob("orang-*.webm"):
        if f"assets/media/{f.name}" not in berkas:
            f.unlink()
    lembar_bingkai(p, bagian, layar, fps)
    return n + ekor, baru, klip, bagian, orang, {}, muka_di_layar(bagian, amatan, layar)


if __name__ == "__main__":
    utama()

# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "opencv-python-headless", "sherpa-onnx", "certifi", "uharfbuzz", "pyyaml"]
#
# [tool.uv]
# exclude-newer = "2026-12-29T00:00:00Z"
# ///
"""Melihat hasilnya: frame gabungan (rekaman + adegan + takarir) sebelum dirender, dan pemeriksaan video yang sudah jadi.

uv run lihat.py PROYEK                      # seluruh video dalam satu lembar
uv run lihat.py PROYEK 3.2 6.5 buka harga+0.3 # di detik atau kata tertentu, dengan garis bantu: merah = tertutup tombol aplikasi, hijau = wajah
uv run lihat.py PROYEK 1.5 4 9 --contoh     # gambar utuh ke out/contoh/, untuk dikirim ke pengguna
uv run lihat.py PROYEK --hasil out/video.mp4 # memeriksa video jadi: ukuran, suara, sinkron, frame hitam atau beku, dan lembar gambarnya"""
from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.dont_write_bytecode = True  # folder skill tetap bersih
import _alat as A
import cv2
import numpy as np

gambar = lambda f: cv2.imdecode(np.fromfile(f, np.uint8), cv2.IMREAD_COLOR)


def ambil(p, m, frame):
    """Frame gabungan sebagai gambar BGR, urut sesuai permintaan."""
    ke = p / "kerja" / "lihat"
    shutil.rmtree(ke, ignore_errors=True)
    ke.mkdir(parents=True)
    unik = sorted(set(frame))
    if m.get("tracks") or m.get("captions"):
        def satu(n):
            d = A.jalankan("media", "frame", p, "--frame", n, "--direct", "-o", ke / f"{n}.png", boleh_gagal=True)
            return d if d.get("ok") is False or d.get("error") else None

        with ThreadPoolExecutor(max(1, min(4, A.INTI - 1))) as t:
            salah = [d for d in t.map(satu, unik) if d]
        if salah:
            A.berhenti("mosio: " + str(salah[0].get("error"))[:900])
    else:
        minta, a, asal = {}, 0, {}
        for s in m["scenes"]:
            for n in unik:
                if a <= n < a + s["frames"]:
                    minta.setdefault(s["id"], []).append(n - a)
                    asal[n] = f"{s['id']}-{n - a:05d}.png"
            a += s["frames"]
        A.jalankan("preview", p, *(x for s, f in minta.items() for x in ("--at", f"{s}={','.join(map(str, f))}")), "--direct", "-o", ke)
        for n, f in asal.items():
            (ke / f).replace(ke / f"{n}.png")
    return {n: ke / f"{n}.png" for n in unik}


def bantu(g):
    """Merah: daerah yang tertutup tombol dan tulisan aplikasi (video tegak). Hijau: wajah yang terlihat."""
    h, w = g.shape[:2]
    s = min(1, 640 / max(h, w))
    q = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    d = cv2.FaceDetectorYN.create("onnx", np.fromfile(A.SKILL / "assets" / "yunet.onnx", np.uint8), np.zeros(0, np.uint8), (q.shape[1], q.shape[0]), 0.75).detect(q)[1]
    if h / w > 1.6:
        merah = g.copy()
        for x0, y0, x1, y1 in ((0, 0, 1, 220 / 1920), (0, 1600 / 1920, 1, 1), (950 / 1080, 960 / 1920, 1, 1600 / 1920)):
            cv2.rectangle(merah, (int(x0 * w), int(y0 * h)), (int(x1 * w), int(y1 * h)), (40, 40, 235), -1)
        g = cv2.addWeighted(merah, 0.26, g, 0.74, 0)
    for v in d if d is not None else ():
        x, y, a, b = (int(k / s) for k in v[:4])
        cv2.ellipse(g, (x + a // 2, y + b // 2), (int(a * 0.55), int(b * 0.55)), 0, 0, 360, (90, 220, 90), max(3, w // 250))
    return g


# ---------- video jadi ----------
def ringkas(n):
    n = [int(x) for x in n]
    out, a = [], n[0]
    for x, y in zip(n, n[1:] + [None]):
        if y != x + 1:
            out.append(str(a) if a == x else f"{a}-{x}")
            a = y
    return ", ".join(out[:8])


def periksa_hasil(p, m, file):
    fps, n = m["fps"], A.panjang(m)
    v, masalah, W, H = A.periksa(file), [], 90, 160
    r = subprocess.run([A.ffmpeg(), "-v", "error", "-i", str(file), "-an", "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    g = np.frombuffer(r, np.uint8)
    g = g[: len(g) // (W * H) * W * H].reshape(-1, H, W).astype(np.float32)
    if abs(len(g) - n) > 1:
        masalah.append(f"jumlah frame {len(g)}, seharusnya {n}")
    dtk = lambda f: f"{f / fps:.2f}"
    kosong = np.nonzero((g.mean((1, 2)) < 4) & (g.std((1, 2)) < 2))[0]
    if len(kosong):
        masalah.append(f"frame hitam di detik {', '.join(dtk(int(k)) for k in kosong[:1])} (frame {ringkas(kosong)})")
    d = np.abs(np.diff(g, axis=0)).mean((1, 2))
    i, diam = 0, d < 0.02
    while i < len(diam):
        j = i
        while j < len(diam) and diam[j]:
            j += 1
        if j - i > 1.8 * fps:
            masalah.append(f"gambar beku {(j - i) / fps:.1f} detik mulai detik {dtk(i)}. Beri gerakan pelan (.hanyut) atau pendekkan")
        i = max(j, i + 1)
    for k in range(1, len(g) - 1):  # satu frame yang beda sendiri biasanya salah gambar
        if d[k - 1] > 14 and d[k] > 14 and np.abs(g[k + 1] - g[k - 1]).mean() < 0.35 * min(d[k - 1], d[k]):
            masalah.append(f"satu frame berkedip di detik {dtk(k)}. Lihat: lihat.py PROYEK {dtk(k - 1)} {dtk(k)} {dtk(k + 1)}")
    terang, balik, arah = g.mean((1, 2)), [], 0  # lebih dari 3 kilatan dalam sedetik bisa memicu kejang pada orang yang peka cahaya
    puncak = terang[0] if len(terang) else 0
    for k, t in enumerate(terang):
        if abs(t - puncak) > 26:
            if np.sign(t - puncak) != arah:
                balik.append(k)
                arah = np.sign(t - puncak)
            puncak = t
        elif (t - puncak) * arah > 0:
            puncak = t
    if any(sum(k <= b < k + fps for b in balik) > 6 for k in balik):
        masalah.append("kilatannya terlalu rapat. Kurangi, ini tidak aman untuk orang yang peka cahaya")
    keras = "tidak ada suara"
    if v["suara"]:
        e = subprocess.run([A.ffmpeg(), "-hide_banner", "-nostats", "-i", str(file), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
        e = e[e.rfind("Summary:") :]
        L, P = (float(q[1]) if (q := re.search(s, e)) else -99 for s in (r"I:\s+(-?[\d.]+) LUFS", r"Peak:\s+(-?[\d.]+) dBFS"))
        keras = f"{L:.1f} LUFS, puncak {P:.1f} dB" if L > -60 else "sunyi"
        if L < -60:
            masalah.append("videonya sunyi, tidak ada bunyi sama sekali. Kalau memang disengaja, abaikan. Kalau tidak: suara.py")
        elif not -16.5 < L < -12.5:
            masalah.append(f"keras suaranya {L:.1f} LUFS (seharusnya sekitar -14)")
        kata = A.baca_kata(p)
        if kata:
            import transkrip as T

            x = T.suara(file)
            mesin, db, dengar = T.model_waktu(A.INTI), T.keras(x), []
            for a, z in T.bagian(db, 0, len(x) / T.SR):
                h = T.dengar(mesin, x[int(a * T.SR) : int(z * T.SR)])
                dengar += [(c, t + a) for c, t in zip(h.tokens, h.timestamps)]
            c = T.cocokkan([k["text"] for k in kata], dengar, "id")
            hilang = [f"{k['text']} ({k['start']:.1f})" for k, q in zip(kata, c) if q is None and len(k["text"]) > 3]
            geser = np.median([q[0] - T.MAJU - k["start"] for k, q in zip(kata, c) if q] or [0])
            keras += f", {100 * sum(q is not None for q in c) / len(c):.0f}% kata terbaca ulang, selisih suara dan teks {abs(geser) * 1000:.0f} milidetik"
            if len(hilang) > 0.2 * len(kata):
                masalah.append("banyak kata tertutup efek atau musik: " + ", ".join(hilang[:8]))
            if abs(geser) > 0.09:
                masalah.append(f"suara dan teksnya selisih {geser:.2f} detik")
    elif any(t["kind"] == "audio" and t["clips"] for t in m.get("tracks", [])):
        masalah.append("videonya tidak ada suaranya")
    print(f"Cek: {v['lebar']}x{v['tinggi']}, {len(g)} frame, {v['durasi']:.1f} detik, {Path(file).stat().st_size / 1e6:.0f} MB, {keras}")
    baca, isi, pilih = cv2.VideoCapture(str(file)), [], {round(i * (len(g) - 1) / 23) for i in range(24)}
    for k in range(len(g)):
        if not baca.grab():
            break
        if k in pilih:
            isi.append((dtk(k), cv2.resize(baca.retrieve()[1], None, fx=0.4, fy=0.4, interpolation=cv2.INTER_AREA)))
    baca.release()
    tegak = v["tinggi"] > v["lebar"]
    print(f"Lihat {A.lembar(isi, p / 'kerja' / 'lembar' / 'hasil.jpg', 8 if tegak else 5, 240 if tegak else 400)}")
    print("PERLU DILIHAT:\n  " + "\n  ".join(masalah) if masalah else "Lolos pemeriksaan otomatis: ukuran, suara, kata, dan frame rusak. Susunan gambarnya tidak bisa dinilai script, jadi lihat lembar tadi.")
    return not masalah


def utama():
    o = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    o.add_argument("proyek")
    o.add_argument("saat", nargs="*", help="detik atau kata")
    o.add_argument("--contoh", action="store_true")
    o.add_argument("--polos", action="store_true", help="tanpa garis bantu")
    o.add_argument("--hasil", metavar="MP4")
    o = o.parse_args()
    p = A.proyek(o.proyek)
    m = A.baca(p / "mosio.json")
    if o.hasil:
        f = Path(o.hasil).expanduser()
        raise SystemExit(0 if periksa_hasil(p, m, f if f.exists() else p / f) else 1)
    fps, n, tegak = m["fps"], A.panjang(m), m["height"] > m["width"]
    if o.saat:
        kata = A.baca_kata(p)
        frame = [min(n - 1, max(0, round(A.saat(s, kata) * fps))) for s in o.saat]
    else:
        k = min(32 if tegak else 25, max(8, round(n / fps * 1.2)))
        frame = sorted({round((i + 0.5) * n / k) for i in range(k)} | {0, n - 1})
    f = ambil(p, m, frame)
    if o.contoh:
        ke = p / "out" / "contoh"
        shutil.rmtree(ke, ignore_errors=True)
        ke.mkdir(parents=True)
        for i, k in enumerate(frame, 1):
            cv2.imencode(".jpg", gambar(f[k]), [cv2.IMWRITE_JPEG_QUALITY, 93])[1].tofile(str(ke / f"{i}-detik-{k / fps:.1f}.jpg"))
            print(ke / f"{i}-detik-{k / fps:.1f}.jpg")
    g = [(f"{k / fps:.2f}", bantu(gambar(f[k])) if o.saat and not (o.polos or o.contoh) else gambar(f[k])) for k in frame]
    if o.saat:
        ke = A.lembar(g, p / "kerja" / "lembar" / "lihat.jpg", (4 if tegak else 2) if len(g) > 1 else 1, (480 if len(g) < 5 else 440) if tegak else 900)
    else:
        ke = A.lembar(g, p / "kerja" / "lembar" / "semua.jpg", 9 if tegak else 5, 215 if tegak else 400)
    shutil.rmtree(p / "kerja" / "lihat", ignore_errors=True)
    print(f"Lihat {ke} (angkanya = detik)")


if __name__ == "__main__":
    utama()

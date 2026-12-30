"""Gambar rekaman: warna HDR ke biasa, pergantian kamera, dan letak wajah."""
from __future__ import annotations

import subprocess
from pathlib import Path

import _alat as A
import cv2
import numpy as np

KECIL = 640  # sisi panjang gambar kecil untuk mencari wajah


def lut_hdr(jenis: str, ke: Path) -> Path:
    """Tabel warna HDR (HLG/PQ, BT.2020) ke SDR biasa (BT.709), supaya video iPhone tidak pucat."""
    n = 33
    g = np.linspace(0, 1, n)
    b, h, r = np.meshgrid(g, g, g, indexing="ij")
    e = np.stack([r, h, b], -1).reshape(-1, 3)
    if jenis == "hlg":
        a = 0.17883277
        c = 1 - 4 * a
        d = 0.5 - a * np.log(4 * a)
        s = np.where(e <= 0.5, e**2 / 3, (np.exp((e - d) / a) + c) / 12)
        y = (s @ [0.2627, 0.678, 0.0593])[:, None]
        lin = 1000 * s * np.maximum(y, 1e-6) ** 0.2
    else:
        m1, m2, c1, c2, c3 = 0.1593017578125, 78.84375, 0.8359375, 18.8515625, 18.6875
        p = e ** (1 / m2)
        lin = 10000 * (np.maximum(p - c1, 0) / (c2 - c3 * p)) ** (1 / m1)
    x = lin / 203  # putih kertas di HDR = 203 nit
    x = x @ np.array([[1.6605, -0.5876, -0.0728], [-0.1246, 1.1329, -0.0083], [-0.0182, -0.1006, 1.1187]]).T
    x = np.maximum(x, 0)
    terang = x.max(1, keepdims=True)
    lutut = 0.72  # di atas ini terangnya ditekan halus, bukan dipotong
    baru = np.where(terang > lutut, lutut + (1 - lutut) * (1 - np.exp(-(terang - lutut) / (1 - lutut))), terang)
    x = np.clip(x * baru / np.maximum(terang, 1e-6), 0, 1)
    v = x ** (1 / 2.2)
    ke.parent.mkdir(parents=True, exist_ok=True)
    ke.write_text(f"LUT_3D_SIZE {n}\n" + "\n".join("%.6f %.6f %.6f" % tuple(q) for q in v) + "\n")
    return ke


def filter_gambar(info, w, h, fps, kerja, penuhi=False):
    """Rangkaian filter ffmpeg: kecepatan tetap, warna BT.709 biasa, ukuran w x h."""
    f, warna = [f"fps={fps}"], "in_color_matrix=bt601:" if info.get("bt601") else ""
    if info["hdr"]:
        lut = str(lut_hdr(info["hdr"], kerja / f"{info['hdr']}.cube")).replace("\\", "/").replace(":", "\\:")
        f += ["scale=in_color_matrix=bt2020:in_range=tv:out_range=pc", "format=gbrp10le", f"lut3d=file='{lut}':interp=tetrahedral"]
    f.append(f"scale={w}:{h}:flags=lanczos:{warna}out_color_matrix=bt709:out_range=tv" + (f":force_original_aspect_ratio=increase,crop={w}:{h}" if penuhi else ""))
    return ",".join(f + ["format=yuv420p", "setsar=1"])


def amati(file, w, h, n, fps):
    """Membaca rekamannya sekali dalam ukuran kecil: frame tempat kameranya berganti, dan semua wajah (kira-kira 10 kali per detik).
    Hasil: {"ganti": [frame], "wajah": {frame: [[x, y, tinggi]]}}, semuanya 0 sampai 1 dari ukuran gambarnya."""
    s = min(1, KECIL / max(w, h))
    lw, lh = max(2, round(w * s / 2) * 2), max(2, round(h * s / 2) * 2)
    p = subprocess.Popen([A.ffmpeg(), "-v", "error", "-i", str(file), "-an", "-vf", f"scale={lw}:{lh}:flags=area", "-pix_fmt", "bgr24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    model = np.fromfile(A.SKILL / "assets" / "yunet.onnx", np.uint8)
    deteksi = cv2.FaceDetectorYN.create("onnx", model, np.zeros(0, np.uint8), (lw, lh), 0.7)
    kecil, beda, wajah, simpan = [], np.zeros(n + 2), {}, {}

    def cari(i, g):
        q = deteksi.detect(g)[1]
        wajah[i] = [] if q is None else [[round(float(x), 4) for x in ((v[0] + v[2] / 2) / lw, (v[1] + v[3] / 2) / lh, v[3] / lh)] for v in q]

    langkah = max(1, round(fps / 10))
    for i in range(n):
        b = p.stdout.read(lw * lh * 3)
        if len(b) < lw * lh * 3:
            break
        g = np.frombuffer(b, np.uint8).reshape(lh, lw, 3)
        k = cv2.resize(cv2.cvtColor(g, cv2.COLOR_BGR2GRAY), (32, 32), interpolation=cv2.INTER_AREA).astype(np.float32)
        if kecil:
            d = np.abs(k - kecil[-1]).mean()
            if d > 6:  # dibanding kontras gambarnya, supaya ruangan gelap juga terbaca
                beda[i] = d / max(6, min(k.std(), kecil[-1].std()))
                simpan[i] = g
        kecil.append(k)
        if i % langkah == 0:
            cari(i, g)
    p.stdout.close()
    p.wait()
    ganti = [i for i in range(1, len(kecil)) if beda[i] > 0.5 and beda[i] > 2.5 * max(beda[i - 1], beda[i + 1])]  # mendadak lain, lalu tenang lagi
    for i in ganti:
        if i not in wajah and i in simpan:
            cari(i, simpan[i])
    return {"ganti": ganti, "wajah": {str(i): wajah[i] for i in sorted(wajah)}}


def jalur_wajah(titik):
    """Mengelompokkan temuan [(frame, wajah)] jadi satu jalur per orang."""
    jalur = []
    for i, w in titik:
        dekat = [j for j in jalur if abs(j[-1][1][0] - w[0]) < 0.12 and abs(j[-1][1][1] - w[1]) < 0.12 and j[-1][0] < i]
        (min(dekat, key=lambda j: abs(j[-1][1][0] - w[0])) if dekat else jalur.append([]) or jalur[-1]).append((i, w))
    return jalur


def ikuti_wajah(d, pilihan=()):
    """Satu wajah per bidikan untuk diikuti kamera: yang besar dan paling sering terlihat, atau yang diminta lewat --wajah.
    pilihan = [(dari, sampai, "kiri" / "kanan" / "tengah" / (x, y))]. Hasil: (x, y, tinggi) tiap frame, dan ringkasan tiap bidikan."""
    n, fps, temuan = d["n"], d["fps"], {int(i): w for i, w in d["temuan"].items()}
    ujung = {b for a, z, _ in pilihan for b in (a, z) if 0 < b < n}
    batas = sorted({0, n, *d["sambungan"], *d["ganti"], *ujung})
    grup = []  # potongan-potongan dari kamera yang sama mengikuti orang yang sama
    for a, z in zip(batas, batas[1:]):
        if grup and a not in d["ganti"] and a not in ujung:
            grup[-1].append((a, z))
        else:
            grup.append([(a, z)])
    utama, ringkas = np.full((n, 3), np.nan), []
    tengah = lambda j: np.median([w for _, w in j], 0)
    for g in grup:
        a0, z0 = g[0][0], g[-1][1]
        orang = []  # [letak, bobot, berapa kali terlihat]
        for j in jalur_wajah([(i, w) for i in sorted(temuan) if a0 <= i < z0 for w in temuan[i]]):
            t, b = tengah(j), sum(w[2] ** 2 for _, w in j)
            sama = next((o for o in orang if abs(o[0][0] - t[0]) < 0.15 and abs(o[0][1] - t[1]) < 0.18), None)
            if sama:  # orang yang sama sesudah sambungan
                sama[0] = (sama[0] * sama[2] + t * len(j)) / (sama[2] + len(j))
                sama[1] += b
                sama[2] += len(j)
            else:
                orang.append([t, b, len(j)])
        kali = sum(a0 <= i < z0 for i in temuan)
        orang = [o for o in orang if o[2] >= max(1, 0.12 * kali)] or orang
        minta = next((c for a, z, c in pilihan if a <= a0 < z), None)
        if isinstance(minta, tuple):
            o = min(orang, key=lambda o: np.hypot(o[0][0] - minta[0], o[0][1] - minta[1]), default=None)
            if o is None or np.hypot(o[0][0] - minta[0], o[0][1] - minta[1]) > 0.12:  # tidak ada wajah di titik itu: kameranya diam di sana
                o = [np.array([*minta, o[0][2] if o else 0.25]), 0, 0]
        elif not orang:
            continue
        elif minta:
            x = [o[0][0] for o in orang]
            o = orang[int(np.argmin(x) if minta == "kiri" else np.argmax(x) if minta == "kanan" else np.argmin(np.abs(np.array(x) - 0.5)))]
        else:
            o = max(orang, key=lambda o: o[1])
        letak = o[0]
        for a, z in g:
            j = [j for j in jalur_wajah([(i, w) for i in sorted(temuan) if a <= i < z for w in temuan[i]]) if abs(tengah(j)[0] - letak[0]) < 0.2 and abs(tengah(j)[1] - letak[1]) < 0.2]
            if not j or not o[2]:
                utama[a:z] = letak
                continue
            j = max(j, key=lambda j: sum(w[2] ** 2 for _, w in j))
            r = max(1, int(fps * 0.55))  # halus, supaya kamera tidak ikut gemetar
            ker = np.hanning(2 * r + 1)
            for k in range(3):
                v = np.interp(np.arange(a, z), [i for i, _ in j], [w[k] for _, w in j])
                utama[a:z, k] = np.convolve(np.pad(v, r, mode="edge"), ker / ker.sum(), "valid")
        ringkas.append({"dari": a0, "sampai": z0, "letak": [round(float(v), 2) for v in letak], "orang": sorted(round(float(o[0][0]), 2) for o in orang)})
    if np.isnan(utama).all():
        return [], ringkas
    for k, isi in enumerate((0.5, 0.42, 0.25)):
        utama[np.isnan(utama[:, k]), k] = isi
    return np.round(utama, 4).tolist(), ringkas

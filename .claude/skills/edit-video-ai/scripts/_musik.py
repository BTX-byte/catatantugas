"""Musik dan bunyi yang dibuat dari rumus, jadi bebas dipakai: musik latar enam gaya, dan bunyi yang tidak ada di paket mosio."""
from __future__ import annotations

import numpy as np
import scipy.signal as sg
from _bunyi import SR, bp, db, hp, lp

acak = np.random.default_rng(3)
T = lambda d: np.arange(int(d * SR)) / SR
norma = lambda x: x / (np.abs(x).max() + 1e-9)
desis = lambda n: acak.normal(size=n)


def pudar(x, a=0.002, b=0.01):
    x = x.copy()
    w, v = np.linspace(0, 1, max(int(a * SR), 1)), np.linspace(1, 0, max(int(b * SR), 1)) ** 2
    if x.ndim == 2:
        w, v = w[:, None], v[:, None]
    x[: len(w)] *= w
    x[-len(v) :] *= v
    return x


stereo = lambda x: x if x.ndim == 2 else np.stack([x, x], 1)


def susun(bagian, total):
    y = np.zeros(int(total * SR))
    for saat, x, g in bagian:
        i = int(saat * SR)
        m = min(len(x), len(y) - i)
        if m > 0:
            y[i : i + m] += x[:m] * g
    return y


# ---------- bunyi tambahan ----------
def sapu(lama=0.7, puncak=0.55, lo=300, hi=5200, q=0.9, tajam=3.0, pan=(-0.5, 0.5), ekor=0.16):
    n = int(lama * SR)
    u = np.linspace(0, 1, n)
    e = np.where(u < puncak, (u / puncak) ** tajam, np.exp(-(u - puncak) * lama / ekor))
    fc = lo * (hi / lo) ** np.where(u < puncak, (u / puncak) ** 1.5, 1 - 0.75 * (np.maximum(u - puncak, 0) / (1 - puncak + 1e-9)) ** 0.6)
    out = []
    for _ in range(2):
        f, tt, Z = sg.stft(desis(n), SR, nperseg=1024, noverlap=768)
        c = np.interp(tt * SR, np.arange(n), fc)
        _, x = sg.istft(Z * np.exp(-0.5 * (np.log2((f[:, None] + 20) / c[None]) / q) ** 2), SR, nperseg=1024, noverlap=768)
        out.append(np.pad(x, (0, max(0, n - len(x))))[:n])
    p = np.linspace(pan[0], pan[1], n)
    return pudar(norma(np.stack(out, 1) * e[:, None] * np.stack([np.sqrt(1 - p), np.sqrt(1 + p)], 1)), 0.01, 0.05)


def nada(f, d, ekor=None, h=(1, 0.0, 0.12)):
    t = T(d)
    x = sum(a * np.sin(2 * np.pi * f * (i + 1) * t) for i, a in enumerate(h))
    return pudar(norma(x * np.exp(-t / ekor) if ekor else x), 0.004, 0.012)


def lonceng(f=1760, d=1.4, ekor=0.5, ks=((1, 1), (2.01, 0.55), (2.98, 0.32), (4.17, 0.22), (5.43, 0.14))):
    t = T(d)
    return pudar(norma(sum(a * np.sin(2 * np.pi * f * k * t + k) * np.exp(-t / (ekor / k**0.7)) for k, a in ks)), 0.001, 0.2)


def ketik(lama=1.0):
    b, saat = [], 0.0
    while saat < lama:
        t = T(0.045)
        x = bp(desis(len(t)), 900, 6000) * np.exp(-t / 0.0035) + 0.5 * np.sin(2 * np.pi * acak.uniform(170, 260) * t) * np.exp(-t / 0.011)
        b.append((saat, norma(x), acak.uniform(0.55, 1)))
        saat += acak.uniform(0.065, 0.14)
    return norma(susun(b, lama + 0.1))


def jepret():
    def bilah(d, f):
        t = T(d)
        return bp(desis(len(t)), f, 8000) * np.exp(-t / 0.006) + 0.4 * np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.012)

    return norma(susun([(0, norma(bilah(0.05, 1200)), 0.8), (0.055, norma(bilah(0.06, 800)), 1), (0.105, norma(bilah(0.05, 1800)), 0.4)], 0.22))


def cap():
    t = T(0.30)
    n = desis(len(t))
    x = 0.9 * np.sin(2 * np.pi * (118 + 130 * np.exp(-t / 0.010)) * t) * np.exp(-t / 0.055) + 1.5 * bp(n, 650, 2800) * np.exp(-t / 0.016) + 0.7 * bp(n, 3000, 9000) * np.exp(-t / 0.005)
    return pudar(norma(np.tanh(1.3 * x)), 0.0006, 0.08)


def kasir():
    p = [(0, cap(), 0.35), (0.045, lonceng(2093, 1.5, 0.42), 0.8), (0.062, lonceng(2637, 1.4, 0.36), 0.6)]
    p += [(0.05 + 0.021 * k + acak.uniform(0, 0.012), lonceng(acak.uniform(4300, 7600), 0.35, 0.07), acak.uniform(0.08, 0.2)) for k in range(9)]
    return norma(susun(p, 1.7))


def salah(lama=0.27):
    t = T(lama)
    s = np.sin(2 * np.pi * 158 * t)
    return pudar(norma(lp(np.sign(s), 620) + 0.25 * bp(desis(len(t)), 1200, 3600) * (s > 0.4)), 0.012, 0.05)


def turun(lama=0.55):
    t = T(lama)
    x = np.sin(2 * np.pi * np.cumsum(38 + 150 * np.exp(-t / 0.10)) / SR) * np.exp(-t / 0.20)
    return pudar(stereo(norma(x)) * 0.9 + sapu(lama, 0.06, 2600, 3200, 1.1, 1.0, (0.2, -0.2), 0.13)[: len(t)] * 0.35, 0.001, 0.12)


alarm = lambda: norma(susun([(0, lp(np.tanh(2.4 * nada(740, 0.17, None, (1, 0.25, 0.3))), 2600), 1), (0.19, lp(np.tanh(2.4 * nada(554, 0.17, None, (1, 0.25, 0.3))), 2600), 0.9)], 0.42))
naik = lambda lama=0.62: sapu(lama, 0.97, 300, 6500, 0.9, 2.6, (-0.2, 0.2), 0.05)

# nama: (pembuat, lama bawaan, jangkar = bagian bunyi yang jatuh tepat di waktunya, keterangan)
TAMBAHAN = {
    "naik": (naik, 0.62, 0.97, "tarikan yang berhenti tepat di waktu itu, dipakai sebelum potongan penting"),
    "turun": (turun, 0.55, 0, "energi jatuh, suasana jadi gelap"),
    "ketik": (ketik, 1.0, 0, "mengetik, panjangnya diatur dengan lama"),
    "jepret": (jepret, None, 0, "kamera, gambar beku"),
    "kasir": (kasir, None, 0, "harga, uang masuk"),
    "cap": (cap, None, 0, "stempel, label ditempel"),
    "salah": (salah, 0.27, 0, "ditolak, jawaban salah"),
    "alarm": (alarm, None, 0, "bahaya, darurat"),
}


def gema(d, lo, hi, benih):
    r = np.random.default_rng(benih)
    t = T(d)
    x = bp(r.normal(size=(len(t), 2)) * np.exp(-t / (d / 5.2))[:, None], lo, hi, 1)
    x[: int(0.012 * SR)] *= 0.1
    return x / np.sqrt((x**2).sum(0))


def petik(f, d=0.55):
    t = T(d)
    x = np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t / 0.028) * np.sin(6 * np.pi * f * t)) * np.exp(-t / 0.15)
    return pudar(norma(x + 0.28 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.06)), 0.0025, 0.12)


# ---------- musik yang ada ketukannya ----------
def tendang():
    t = T(0.36)
    x = np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(49 + 105 * np.exp(-t / 0.026)) / SR) * np.exp(-t / 0.115))
    return pudar(x + 0.3 * bp(desis(len(t)), 1500, 5200) * np.exp(-t / 0.004) + 0.16 * np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.03), 0.0008, 0.05)


def jentik(tepuk=False):
    t = T(0.30)
    e = sum(g * np.where(t >= a, np.exp(-(t - a) / b), 0) for a, b, g in ((0, 0.004, 0.5), (0.009, 0.005, 0.6), (0.019, 0.055 if tepuk else 0.036, 1.0)))
    x = np.stack([bp(desis(len(t)), 950 if tepuk else 1150, 4600 if tepuk else 3600) for _ in range(2)], 1) * e[:, None] * 2.2
    return pudar(np.tanh(1.4 * (x + (0.35 * np.sin(2 * np.pi * (205 if tepuk else 410) * t) * np.exp(-t / 0.02) + 0.2 * np.sin(2 * np.pi * 1720 * t) * np.exp(-t / 0.008))[:, None])), 0.0006, 0.05)


def kocok(lama=0.017):
    t = T(0.05 + 3 * lama)
    return pudar(hp(np.stack([desis(len(t)) for _ in range(2)], 1), 5600) * (np.minimum(t / 0.012, 1) * np.exp(-np.maximum(t - 0.012, 0) / lama))[:, None], 0.001, 0.01)


def piano(f, d):
    t = T(d + 0.3)
    x = np.stack([(np.sin(2 * np.pi * g * t + 0.95 * np.exp(-t / 0.42) * np.sin(2 * np.pi * g * t)) + 0.03 * np.sin(14.02 * np.pi * g * t) * np.exp(-t / 0.05)) * (1 + 0.13 * s * np.sin(4 * np.pi * t)) for s, g in ((-1, f * 0.9991), (1, f * 1.0009))], 1)
    return pudar(x * (np.exp(-t / 1.3) * np.clip((d + 0.3 - t) / 0.3, 0, 1))[:, None], 0.005, 0.02)


def bilah(f):
    t = T(1.0)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.32) + 0.2 * np.sin(2 * np.pi * f * 5.42 * t) * np.exp(-t / 0.035) + 0.1 * np.sin(2 * np.pi * f * 2.004 * t) * np.exp(-t / 0.16)
    return pudar(x + 0.08 * bp(desis(len(t)), 1300, 4200) * np.exp(-t / 0.005), 0.0012, 0.05)


def bas(f, d):
    t = T(d)
    x = np.sin(2 * np.pi * f * t) + 0.36 * np.sin(4 * np.pi * f * t + 0.4) * np.exp(-t / 0.25) + 0.16 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.10)
    return pudar(np.tanh(1.3 * x) * np.exp(-t / 0.9), 0.006, min(0.05, d / 3))


# Empat birama yang berulang. Akor = (bas, nada); angka lain = letak seperenambelasan dalam satu birama. Nada = nomor MIDI, dasarnya D mayor.
POLA = {
    "santai": {
        "tempo": 88, "ayun": 0.16, "akor": [(38, (54, 57, 61, 64)), (35, (50, 54, 57, 61)), (43, (50, 54, 59, 62)), (33, (55, 59, 62, 64))], "pukul": [(0, 7.0, 0.6), (10, 4.0, 0.34)],
        "bas": [(0, 5.0, 0), (7, 1.6, 0), (10, 3.4, 7), (14, 1.6, 0)], "tendang": [(0, 7, 10), (0, 10), (0, 7, 10), (0, 3, 10)], "jentik": (4, 12), "kocok": 2,
        "lagu": [[(0, 78, 1), (3, 81, 0.7), (6, 76, 0.85), (10, 74, 0.8), (14, 76, 0.6)], [(2, 74, 0.8), (6, 78, 0.9), (11, 73, 0.7)], [(0, 71, 0.9), (3, 74, 0.7), (6, 78, 0.9), (10, 81, 0.8), (14, 83, 0.6)], [(2, 81, 0.8), (6, 76, 0.7), (8, 78, 0.8), (12, 73, 0.6)]],
    },
    "semangat": {
        "tempo": 118, "ayun": 0.0, "akor": [(38, (62, 66, 69, 74)), (33, (61, 64, 69, 73)), (35, (62, 66, 71, 74)), (43, (62, 67, 71, 74))], "pukul": [(0, 2.4, 0.5), (3, 2.4, 0.42), (6, 2.4, 0.46), (11, 2.0, 0.36), (14, 1.6, 0.34)],
        "bas": [(2, 1.7, 0), (6, 1.7, 0), (10, 1.7, 0), (14, 1.7, 12)], "tendang": [(0, 4, 8, 12)] * 4, "jentik": (4, 12), "kocok": 1,
        "lagu": [[(0, 78, 0.9), (3, 81, 0.8), (6, 86, 0.9), (10, 81, 0.7), (12, 78, 0.7)], [(0, 76, 0.9), (3, 81, 0.8), (6, 85, 0.9), (10, 81, 0.7), (13, 76, 0.6)], [(0, 78, 0.9), (3, 83, 0.8), (6, 86, 0.9), (10, 83, 0.7), (12, 78, 0.7)], [(0, 79, 0.9), (3, 83, 0.8), (6, 86, 0.9), (10, 88, 0.8), (14, 86, 0.7)]],
    },
}


def berketuk(gaya, lama, tempo=None):
    """Musik dengan drum, bas, piano, dan nada bilah. Ketukan pertamanya tepat di awal."""
    q = POLA[gaya]
    l = 15 / (tempo or q["tempo"])  # panjang satu seperenambelasan
    N = int((lama + 1.5) * SR)
    hz = lambda n: 440 * 2 ** ((n - 69) / 12)
    ingat = {}

    def ambil(buat, *a):
        if (buat, a) not in ingat:
            ingat[buat, a] = stereo(buat(*a))
        return ingat[buat, a]

    def taruh(y, x, birama, langkah, g, pan=0.0):
        i = int((birama * 16 + langkah + (q["ayun"] if int(langkah) % 2 else 0)) * l * SR)
        k = min(len(x), len(y) - i)
        if k > 0:
            y[i : i + k] += x[:k] * [np.sqrt(1 - pan), np.sqrt(1 + pan)] * g

    kunci, nada_, rendah, drum = (np.zeros((N, 2)) for _ in range(4))
    pompa = np.ones(N)  # musiknya mengalah sebentar di tiap tendangan
    for b in range(int(lama / (16 * l)) + 1):
        c, akhir = b % 4, b % 8 == 7
        dasar_, isi = q["akor"][c]
        for s, d, g in q["pukul"]:
            for i, n in enumerate(isi):
                taruh(kunci, ambil(piano, hz(n), round(d * l, 4)), b, s, g * (0.9 + 0.06 * i), 0.13 * (i - 1.5))
        for s, d, naik in q["bas"]:
            taruh(rendah, ambil(bas, hz(dasar_ + naik), round(d * l, 4)), b, s, 0.9)
        for i, (s, n, g) in enumerate(q["lagu"][c]):
            if b % 8 < 4 or i % 2 == 0:  # empat birama kedua lebih lengang
                taruh(nada_, ambil(bilah, hz(n)), b, s, 0.6 * g, 0.3 * (-1) ** i)
        for s in q["tendang"][c]:
            if not (akhir and s >= 8):
                taruh(drum, ambil(tendang), b, s, 1.0 if s % 8 == 0 else 0.66)
                i = int((b * 16 + s) * l * SR)
                k = min(int(0.28 * SR), N - i)
                if k > 0:
                    pompa[i : i + k] = np.minimum(pompa[i : i + k], 1 - 0.36 * np.exp(-np.arange(k) / SR / 0.09))
        for s in (*q["jentik"], *((14, 15) if akhir else ())):
            taruh(drum, ambil(jentik, gaya == "semangat"), b, s, 0.95 if s in q["jentik"] else 0.45)
        for s in range(0, 16, q["kocok"]):
            taruh(drum, ambil(kocok, 0.045 if gaya == "semangat" and s % 4 == 2 else 0.017), b, s, 0.34 * (0.95 if s % 4 == 2 else 0.42 if s % 2 else 0.6), 0.25 if s % 4 else -0.15)
    kunci = lp(kunci, 5600, 1)
    kunci, nada_ = kunci + 1.1 * hp(kunci, 2200, 1), nada_ + 1.2 * hp(nada_, 2400, 1)
    kirim = 0.2 * kunci + 0.42 * nada_ + 0.16 * drum
    basah = sg.fftconvolve(kirim, gema(2.2, 220, 5200, 2), axes=0)[:N] * 0.55
    x = (kunci * 0.40 + basah * 0.85 + rendah * 0.42) * pompa[:, None] + nada_ * 0.46 + drum * 0.95
    return np.tanh(1.1 * (x + 0.35 * hp(x, 3000, 1)))


def buat_musik(gaya, lama, tempo=None, ceria=False):
    """Musik latar sepanjang lama detik, stereo. Ketukan pertamanya tepat di awal."""
    global acak
    acak = np.random.default_rng(3)
    t = T(lama)
    if gaya in POLA:
        x = berketuk(gaya, lama, tempo)[: len(t)]
    elif gaya == "gelap":
        saw = lambda f, d: sg.sawtooth(2 * np.pi * f * (1 + d) * t + acak.uniform(0, 6))
        x = lp(np.stack([sum(g * saw(f, d * s) for f, g, d in ((36.71, 1, 0.002), (73.42, 0.7, -0.003), (110.0, 0.32, 0.0025), (174.61, 0.13, 0.002))) for s in (1, -1)], 1), 330)
        x = norma(x * (0.82 + 0.18 * np.sin(2 * np.pi * 0.21 * t))[:, None] + 0.35 * bp(desis((len(t), 2)), 120, 700, 1))
    elif gaya in ("terang", "hangat"):
        akor = ((146.83, 0.9), (220.0, 0.8), (329.63, 0.55), (440.0, 0.30), (659.26, 0.14)) if gaya == "terang" else ((73.42, 1.0), (146.83, 0.8), (185.0, 0.6), (220.0, 0.6), (329.63, 0.4), (587.33, 0.16))
        x = sum(g * np.stack([np.sin(2 * np.pi * f * (1 + 0.0016 * s) * t + 1.4 * np.sin(2 * np.pi * 0.31 * t + f)) + (0.25 * sg.sawtooth(2 * np.pi * f * (1 - 0.0021 * s) * t, 0.5) if gaya == "terang" else 0) for s in (1, -1)], 1) for f, g in akor)
        x = norma(hp(lp(x, 1900), 130 if gaya == "terang" else 50, 1))
    else:  # petik
        urut = (293.66, 440.0, 739.99, 440.0, 587.33, 440.0, 659.26, 440.0) if ceria else (293.66, 440.0, 587.33, 440.0, 659.26, 440.0, 587.33, 440.0)
        x, jarak = np.zeros((len(t) + SR, 2)), 30 / (tempo or 120)
        for k in range(int(lama / jarak) + 1):
            y = stereo(petik(urut[k % 8])) * (1.0, 0.5, 0.72, 0.46, 0.85, 0.5, 0.7, 0.55)[k % 8]
            q, i = 0.38 * (-1) ** k, int(k * jarak * SR)
            y = y[: len(x) - i]
            x[i : i + len(y)] += y * np.array([np.sqrt(1 - q), np.sqrt(1 + q)])
        x = x + 0.55 * sg.fftconvolve(x, gema(0.9, 220, 7000, 1), axes=0)[: len(x)] + 0.8 * sg.fftconvolve(x, gema(2.8, 180, 6000, 2), axes=0)[: len(x)]
        x = x[: len(t)]
    return x


GAYA = (*POLA, "gelap", "terang", "hangat", "petik")


def buat_bunyi(nama, benih, lama=None):
    global acak
    acak = np.random.default_rng(benih)
    buat, bawaan, jangkar, _ = TAMBAHAN[nama]
    x = stereo(buat(lama or bawaan) if bawaan else buat())
    return x, jangkar * (lama or bawaan or 0)

"""Hitungan suara yang dipakai bersama: filter, merapikan vokal, dan mengukur keras suara."""
from __future__ import annotations

import numpy as np
import scipy.signal as sg
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 48000
db = lambda x: 10 ** (np.asarray(x) / 20)
sos = lambda o, f, j: sg.butter(o, f, j, fs=SR, output="sos")
hp = lambda x, f, o=2: sg.sosfilt(sos(o, f, "highpass"), x, axis=0)
lp = lambda x, f, o=2: sg.sosfilt(sos(o, f, "lowpass"), x, axis=0)
bp = lambda x, a, z, o=2: sg.sosfilt(sos(o, [a, z], "bandpass"), x, axis=0)


def halus(x, f):
    return sg.filtfilt(*sg.butter(1, f, fs=SR), x)


def rapikan_vokal(v):
    """Vokal: buang dengung, ratakan keras-pelannya, jernihkan, kurangi desis. Hasil: (vokal, keaktifan 0-1)."""
    if v.ndim == 2:
        v = v.mean(1)
    r = 20 * np.log10(np.sqrt(np.convolve(v**2, np.ones(1440) / 1440, "same"))[::480] + 1e-7)
    if np.percentile(r, 95) < -50:
        return None, np.zeros(len(v)), "tidak ada vokal"
    dasar, atas = np.percentile(r, 8), np.percentile(r, 92)
    catat = "rekamannya bersih" if atas - dasar > 60 else f"{atas - dasar:.0f} dB di atas derau"
    if atas - dasar < 34:  # rekaman berisik: derau tetapnya ditekan, paling banyak 9 dB supaya suaranya tetap wajar
        f, t, Z = sg.stft(v, SR, nperseg=2048, noverlap=1536)
        m = np.abs(Z)
        d = np.percentile(m, 12, axis=1, keepdims=True) * 1.9
        g = np.clip(1 - (d / np.maximum(m, 1e-9)) ** 1.5, db(-9), 1)
        g = uniform_filter1d(uniform_filter1d(g, 5, axis=1), 5, axis=0)
        v = np.pad(sg.istft(Z * g, SR, nperseg=2048, noverlap=1536)[1], (0, len(v)))[: len(v)]
        catat += ", derau dikurangi"
    v = hp(v, 78, 2)
    v = v - 0.17 * bp(v, 190, 340, 1) + 0.20 * bp(v, 2600, 5200, 1) + 0.10 * hp(v, 9000, 1)
    rms = lambda x, k: np.sqrt(np.mean(x[k] ** 2)) if k.any() else 1e-3
    v = v / rms(v, np.abs(v) > 0.1 * np.abs(v).max()) * db(-15)
    kuat = halus(v**2, 1.1).clip(1e-9)
    ada = halus((np.sqrt(halus(v**2, 12).clip(1e-12)) > db(-40)).astype(float), 1.1).clip(0.08, 1)
    v = v * db(halus(np.clip(-19 - 10 * np.log10(kuat / ada), -5, 8) * 0.85, 2.2))
    a, k = np.exp(-1 / (0.008 * SR)), np.exp(-1 / (0.09 * SR))
    e = np.sqrt(sg.lfilter([1 - a], [1, -a], v**2) + 1e-12)
    e = np.maximum(sg.lfilter([1 - k], [1, -k], e), e)
    L = 20 * np.log10(e + 1e-9)
    v = v * db(np.where(L > -21, (-21 - L) * (1 - 1 / 2.6), 0))
    s = sg.sosfiltfilt(sos(2, [4600, 12000], "bandpass"), v)
    v = v + s * (db(halus(np.clip((-31 - 20 * np.log10(np.sqrt(halus(s**2, 55).clip(1e-12)))) * 0.8, -11, 0), 80)) - 1)
    v = v / rms(v, e > db(-38)) * db(-18.5)
    return v, halus(np.clip((L + 46) / 20, 0, 1), 3.5).clip(0, 1), catat


def telinga(y):
    """Saringan K (ITU-R BS.1770): kerasnya diukur seperti telinga mendengarnya."""
    return sg.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], sg.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], y, axis=0), axis=0)


def keras_puncak(x):
    """Keras bagian paling keras (50 milidetik) dari satu bunyi, x = (n, 2)."""
    w = int(0.05 * SR)
    c = np.cumsum(np.concatenate([[0], (telinga(np.pad(x, ((0, w), (0, 0)))) ** 2).sum(1)]))
    return float(-0.691 + 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-12))


PITA = ((120, 300), (300, 700), (700, 1500), (1500, 3000), (3000, 6000), (6000, 13000))
ORANG = np.array([-24, -22, -30, -35, -40, -48.0])  # tenaga suara orang di tiap pita itu, kalau kerasnya -16 LUFS


def tenaga(y):
    """Tenaga (dB) sepotong bunyi 50 milidetik di tiap PITA."""
    f = np.fft.rfftfreq(8192, 1 / SR)
    q = np.abs(np.fft.rfft(y * np.hanning(len(y)), 8192)) ** 2
    return 10 * np.log10(np.array([q[(f >= a) & (f < z)].sum() for a, z in PITA]) / 8192 / len(y) * 5.3 + 1e-12)


def terkeras(x, w=2400):
    """Letak awal potongan 50 milidetik yang paling bertenaga (bisa negatif kalau bunyinya langsung keras di awal)."""
    return int(np.argmax(np.convolve(np.pad(x.mean(1), w) ** 2, np.hanning(w) ** 2, "same"))) - w - w // 2


def menonjol(x, w=2400):
    """Berapa dB satu bunyi menonjol di atas suara orang, di pita yang paling kentara."""
    i = terkeras(x) + w
    return float((tenaga(np.pad(x.mean(1), w)[max(0, i) : max(0, i) + w]) - ORANG).max())


def keras_lufs(y):
    z = telinga(y)
    n, h = int(0.4 * SR), int(0.1 * SR)
    c = np.cumsum(np.vstack([np.zeros((1, 2)), z**2]), 0)
    m = np.array([(c[i + n] - c[i]).sum() / n for i in range(0, max(1, len(z) - n), h)]) if len(z) > n else np.array([(z**2).sum() / len(z)])
    L = -0.691 + 10 * np.log10(m + 1e-12)
    if not (L > -70).any():
        return -70.0
    r = -0.691 + 10 * np.log10(m[L > -70].mean()) - 10
    return float(-0.691 + 10 * np.log10(m[(L > -70) & (L > r)].mean()))


def samakan(x, target=-16.0, batas=-2.5):
    """Menyamakan kerasnya (LUFS), lalu menahan puncaknya di bawah `batas` dB supaya tidak pecah. x = (n, 2)."""
    g, B = 0.0, 48  # penahannya dihitung per milidetik
    for _ in range(5):
        y = x * db(g)
        puncak = np.abs(sg.resample_poly(y, 4, 1, axis=0)).max(1)
        puncak = np.pad(puncak, (0, -len(puncak) % (4 * B))).reshape(-1, 4 * B).max(1)
        perlu = minimum_filter1d(np.minimum(1, db(batas) / np.maximum(puncak, 1e-9)), 9)
        o, c, lepas = np.empty_like(perlu), 1.0, float(np.exp(-0.001 / 0.07))
        for i, q in enumerate(perlu.tolist()):
            c = min(q, 1 - (1 - c) * lepas)
            o[i] = c
        o = uniform_filter1d(o, 5)
        z = y * np.interp(np.arange(len(y)), (np.arange(len(o)) + 0.5) * B, o)[:, None]
        L = keras_lufs(z)
        if abs(L - target) < 0.05 or L < -60:
            break
        g += float(np.clip(target - L, -20, 20))
    return z, L

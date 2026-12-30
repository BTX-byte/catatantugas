# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy", "scipy", "soundfile", "opencv-python-headless", "sherpa-onnx", "certifi", "uharfbuzz", "pyyaml"]
#
# [tool.uv]
# exclude-newer = "2026-12-29T00:00:00Z"
# ///
"""Memasang musik dan bunyi ke proyek mosio sesuai isi suara.json, lalu memeriksa apakah tiap kata masih jelas.

uv run suara.py PROYEK       # baca PROYEK/suara.json, pasang ke mosio.json. Ulangi tiap kali suara.json atau potongannya berubah
uv run suara.py --daftar     # daftar bunyi dan gaya musik

Isi suara.json (waktunya detik video jadi atau kata yang diucapkan, ditulis seperti data-saat):
{"musik": [{"gaya": "santai", "dari": 0, "sampai": 12.4}, {"file": "lagu.mp3", "mulai": 31.5, "dari": 12.4, "db": -2}],
 "bunyi": [["buka", "impact-short"], ["buka+0.4", "whoosh-tight", -4], [6.2, "ketik", 0, 1.2]]}
musik  gaya: santai, semangat, gelap, terang, hangat, petik. Atau file lagu sendiri, dengan mulai = detik di lagunya.
       Boleh ditambah tempo (ketuk per menit), db (lebih keras atau pelan), masuk dan keluar (detik)
bunyi  [waktu, nama, tambahan db, lama dalam detik]. Dua yang terakhir boleh dikosongkan. lama hanya untuk naik, turun, ketik, salah
Kerasnya sudah disamakan terhadap suara orang, jadi db cukup dipakai untuk menggeser sedikit."""
from __future__ import annotations

import argparse
import difflib
import hashlib
import json
import math
import shutil
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # folder skill tetap bersih
import _alat as A
import _musik as M
import numpy as np
import scipy.signal as sg
import soundfile as sf
from _bunyi import SR, db, keras_lufs, keras_puncak, menonjol, samakan, sos, tenaga, terkeras

# Keras tiap jenis bunyi di bagian terkerasnya (LUFS 50 milidetik) dan berapa dB menonjolnya di atas suara orang (sekitar -16 LUFS)
KERAS = {"ui": (-23, 3), "motion": (-21, 4), "story": (-22, 3), "ending": (-24, 4), "impact": (-17, 6), "land": (-20, 4), "naik": (-21, 4), "turun": (-18, 5), "ketik": (-25, 2), "jepret": (-22, 4), "kasir": (-22, 4), "cap": (-18, 5), "salah": (-22, 4), "alarm": (-23, 4)}
MUSIK = -16  # berkas musiknya disimpan sekeras ini
SELA, SEPI = -8, -2  # tambahan db musiknya: kalau ada orang bicara, dan kalau tidak ada
TUNDUK = {"musik": -9, "bunyi": -3}  # turunnya selama ada yang bicara


def sidik(isi) -> str:
    return hashlib.sha256(json.dumps(isi, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10]


def baca_suara(f):
    x, r = sf.read(f, always_2d=True)
    x = sg.resample_poly(x, SR, r, axis=0) if r != SR else x
    return np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]


def paket():
    d = A.jalankan("media", "sfx", "list", "--json")
    if not d.get("installed"):
        print("Mengunduh paket bunyi mosio (6 MB, sekali saja)")
        A.jalankan("media", "sfx", "fetch")
        d = A.jalankan("media", "sfx", "list", "--json")
    akar = Path(d["root"])
    return akar, {s["id"]: s for s in A.baca(akar / "catalogue.json")["sounds"]}


def daftar():
    _, semua = paket()
    print("Musik: " + ", ".join(M.GAYA) + ", atau file lagu sendiri\n\nBunyi buatan sendiri:")
    for k, v in M.TAMBAHAN.items():
        print(f"  {k:8s} {v[3]}")
    judul = {"ui": "tampilan dan teks", "motion": "gerakan", "story": "benda dan cerita", "ending": "penutup"}
    for r, j in judul.items():
        print(f"\nPaket mosio, {j}:\n  " + ", ".join(s["id"] for s in semua.values() if s["role"] == r))


# ---------- menyiapkan berkas ----------
def siapkan_musik(p, q, lama):
    """Berkas musik sepanjang lama detik di assets/media, kerasnya sudah disamakan."""
    if q.get("file"):
        f = Path(q["file"]).expanduser()
        f = f if f.is_absolute() else p / f
        if not f.exists():
            A.berhenti(f"lagu {f} tidak ada")
        kunci, nama = [str(f), f.stat().st_size, q.get("mulai", 0), lama], "lagu"
    elif q.get("gaya") in M.GAYA:
        kunci, nama = [q["gaya"], q.get("tempo"), q.get("ceria"), lama], q["gaya"]
    else:
        A.berhenti(f'gaya musik "{q.get("gaya")}" tidak ada. Pilihan: {", ".join(M.GAYA)}, atau file')
    ke = p / "assets" / "media" / f"musik-{nama}-{sidik(kunci)}.flac"
    if not ke.exists():
        if q.get("file"):
            d = A.lari([A.ffmpeg(), "-v", "error", "-ss", A.detik(q.get("mulai", 0)), "-i", f, "-t", f"{lama + 0.05:.3f}", "-vn", "-ac", 2, "-ar", SR, "-f", "f32le", "-"], text=False)
            x = np.frombuffer(d.stdout, np.float32).reshape(-1, 2)[: round(lama * SR)].astype(float)
            if len(x) < SR // 2:
                A.berhenti(f"lagunya sudah habis di detik {q.get('mulai', 0)}")
        else:
            x = M.buat_musik(q["gaya"], lama, q.get("tempo"), q.get("ceria"))
        ke.parent.mkdir(parents=True, exist_ok=True)
        sf.write(ke, samakan(x, MUSIK, -2.5)[0], SR, subtype="PCM_16")
    return ke


def siapkan_bunyi(p, akar, semua, nama, ke_berapa, lama):
    """(berkas, detik jangkarnya, jenis kerasnya)"""
    if nama in M.TAMBAHAN:
        ke = p / "assets" / "media" / f"bunyi-{nama}-{sidik([lama, ke_berapa % 3])}.flac"
        x, jangkar = M.buat_bunyi(nama, 11 + ke_berapa % 3, lama)
        if not ke.exists():
            ke.parent.mkdir(parents=True, exist_ok=True)
            sf.write(ke, x * db(-1), SR, subtype="PCM_16")
        return ke, jangkar, nama
    if nama not in semua:
        mirip = difflib.get_close_matches(nama, [*semua, *M.TAMBAHAN], 4, 0.4)
        A.berhenti(f'bunyi "{nama}" tidak ada. ' + (f"Mungkin maksudnya {', '.join(mirip)}. " if mirip else "") + "Daftarnya: suara.py --daftar")
    s = semua[nama]
    t = s["takes"][ke_berapa % len(s["takes"])]  # bunyi yang sama diselang-seling rekamannya
    ke = p / "assets" / "media" / ("bunyi-" + Path(t["file"]).name.replace("_", "-"))
    if not ke.exists():
        ke.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(akar / t["file"], ke)
    return ke, t["lead"], next((j for j in ("impact", "land") if nama.startswith(j)), s["role"])


def keras_pas(x, jenis):
    """Tambahan dB supaya bunyinya pas: menonjol sedikit di atas suara orang, tapi tidak jauh dari bunyi lain sejenisnya."""
    k, lebih = KERAS[jenis]
    q = keras_puncak(x)
    return round(float(np.clip(q + lebih - menonjol(x), k - 3, k + 5)) - q, 1)


# ---------- tiruan pencampur mosio, untuk memeriksa hasilnya ----------
def taruh(m, id_, N, muat):
    """Isi satu jalur suara sebagai gelombang, seperti yang dicampur mosio."""
    y = np.zeros((N, 2))
    for c in next((t["clips"] for t in m["tracks"] if t["id"] == id_), []):
        x = muat(c["src"])
        i = round(pecahan(c.get("source_in", 0)) * SR)
        a, n = round(c["start"] / m["fps"] * SR), round(c["frames"] / m["fps"] * SR)
        x = x[i : i + n] * db(c.get("gain_db", 0))
        w = np.ones(len(x))
        for k, balik in (("fade_in", False), ("fade_out", True)):
            if c.get(k):
                r = np.linspace(0, 1, max(1, round(c[k] / m["fps"] * SR)))
                j = np.arange(n)[: len(x)] if not balik else (n - 1 - np.arange(n))[: len(x)]
                w = np.minimum(w, np.interp(j, np.arange(len(r)), r))
        k = min(len(x), N - a)
        y[a : a + k] += (x * w[:, None])[:k]
    return y


def pecahan(s):
    a, _, b = str(s).partition("/")
    return float(a) / float(b or 1)


def turunan(kunci, d):
    """Naik-turunnya jalur yang tunduk pada suara orang (sama dengan crates/mosio/src/audio_duck.rs)."""
    B, N = SR // 100, len(kunci)
    k = np.pad(kunci, ((0, -N % B), (0, 0))).reshape(-1, B * 2)
    aktif = np.nonzero(np.sqrt((k**2).mean(1)) > db(d["threshold_db"]))[0]
    g = np.zeros(N)
    if not len(aktif):
        return np.ones(N)
    batas = np.nonzero(np.diff(aktif) > 26)[0]
    t = np.arange(N) / SR
    for a, z in zip(aktif[np.r_[0, batas + 1]], aktif[np.r_[batas, len(aktif) - 1]]):
        a, z = a * 0.01, (z + 1) * 0.01
        g = np.minimum(g, d["db"] * np.interp(t, [a - 0.15, a, z, z + 0.4], [0, 1, 1, 0], left=0, right=0))
    return db(g)


def tenggelam(tiap, fx, lain, w=2400):
    """Bunyi yang nyaris tidak terdengar: di puncaknya, tidak ada satu pun daerah nada yang menonjol di atas suara orang dan musik."""
    out = []
    for nama, a, x in tiap:
        i = int(np.clip(a + terkeras(x), 0, len(fx) - w))
        if (tenaga(fx[i : i + w]) - np.maximum(tenaga(lain[i : i + w]), -62)).max() < 0:
            out.append(nama)
    return out


# ---------- alur utama ----------
def utama():
    o = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    o.add_argument("proyek", nargs="?")
    o.add_argument("--daftar", action="store_true")
    o.add_argument("--timpa", action="store_true", help="pasang ulang walaupun jalur musik atau bunyinya sudah diubah tangan di Studio")
    o = o.parse_args()
    if o.daftar or not o.proyek:
        return daftar()
    p = A.proyek(o.proyek)
    if not (p / "suara.json").exists():
        A.berhenti(f"tulis dulu {p / 'suara.json'}, contohnya:\n" + __doc__.split("data-saat):\n")[1].split("musik  gaya")[0])
    try:
        isi = A.baca(p / "suara.json")
    except ValueError as e:
        A.berhenti(f"suara.json salah tulis: {e}")
    m, catatan = A.baca(p / "mosio.json"), A.baca(p / "kerja" / "suara.json", {"sidik": {}, "berkas": []})
    milik = lambda t: t["id"] == "musik" or t["id"].startswith("bunyi")
    if not o.timpa:
        for t in m.get("tracks", []):
            if milik(t) and t["id"] in catatan["sidik"] and sidik(t) != catatan["sidik"][t["id"]]:
                A.berhenti(f'jalur "{t["id"]}" sudah diubah tangan (mungkin di Studio). Tambahkan --timpa kalau memang mau dipasang ulang dari suara.json, perubahan itu akan hilang.')
    m["tracks"] = [t for t in m.get("tracks", []) if not milik(t)]
    fps, n, kata = m["fps"], A.panjang(m), A.baca_kata(p)
    L, N = n / fps, round(n / fps * SR)
    simpan = {}

    def muat(src):
        if src not in simpan:
            simpan[src] = baca_suara(p / src)
        return simpan[src]

    vokal = taruh(m, "suara", N, muat)
    vokal *= db(next((t.get("gain_db", 0) for t in m["tracks"] if t["id"] == "suara"), 0))
    ada = np.abs(vokal).max(initial=0) > 0.01
    ambang = 0
    if ada:
        r = np.sqrt((np.pad(vokal, ((0, -N % 480), (0, 0))).reshape(-1, 960) ** 2).mean(1))
        ambang = int(np.clip(20 * np.log10(np.percentile(r[r > 1e-4], 85)) - 22, -60, -20))

    # musik
    klip, dipakai = [], []
    for q in isi.get("musik", []):
        a = max(0, A.saat(q.get("dari", 0), kata))
        z = min(L, A.saat(q["sampai"], kata) if "sampai" in q else L)
        fa, fz = round(a * fps), min(n, round(z * fps))
        if fz - fa < 0.3 * fps:
            print(f"Musik di detik {a:g} dilewati, terlalu pendek atau di luar video")
            continue
        f = siapkan_musik(p, q, (fz - fa) / fps)
        src = f"assets/media/{f.name}"
        panjang = min(fz - fa, math.floor(len(muat(src)) / SR * fps))
        if panjang < fz - fa - 1:
            print(f"Lagunya habis di detik {(fa + panjang) / fps:.1f}, padahal musiknya diminta sampai {fz / fps:.1f}")
        fade = lambda k, d: min(panjang // 2, round(q.get(k, d) * fps))
        klip.append({"id": f"m{len(klip) + 1}", "src": src, "start": fa, "frames": panjang, "gain_db": round((SELA if ada else SEPI) + q.get("db", 0), 1), "fade_in": fade("masuk", 0.05 if fa == 0 else 0.4), "fade_out": fade("keluar", 0.6), "label": q.get("gaya") or Path(q["file"]).stem[:60]})
        dipakai.append(src)
    tunduk = lambda j: {"duck": {"under": "suara", "db": TUNDUK[j], "threshold_db": ambang}} if ada else {}
    A.jalur(m, "musik", {"kind": "audio", **tunduk("musik"), "clips": klip})

    # bunyi: yang bertumpuk ditaruh di jalur lain, supaya tidak saling menyilang
    jalur, tiap, urut = [], [], {}
    akar, semua = paket() if isi.get("bunyi") else (None, {})
    for b in sorted((list(b) for b in isi.get("bunyi", [])), key=lambda b: A.saat(b[0], kata)):
        saat, nama, tambah, lama = (*b, *(None,) * 4)[:4]
        t = A.saat(saat, kata)
        if not 0 <= t < L:
            print(f"Bunyi {nama} di detik {t:g} dilewati, di luar video")
            continue
        urut[nama] = urut.get(nama, -1) + 1
        f, jangkar, jenis = siapkan_bunyi(p, akar, semua, nama, urut[nama], lama)
        src = f"assets/media/{f.name}"
        x = muat(src)
        mulai = max(0, math.floor((t - jangkar) * fps + 1e-6) + (0 if (t - jangkar) * fps % 1 < 1e-6 else 1))
        masuk = max(0.0, mulai / fps - (t - jangkar))  # sisa di bawah satu frame dipotong dari awal berkasnya, jadi bunyinya tepat di waktunya
        frame = min(n - mulai, math.ceil((len(x) / SR - masuk) * fps))
        c = {"id": "", "src": src, "start": mulai, "frames": frame, "source_in": f"{round(masuk * SR)}/{SR}", "gain_db": round(keras_pas(x, jenis) + (0 if ada else 3) + (tambah or 0), 1), "label": f"{nama} {saat}"[:80]}
        if mulai + frame == n and len(x) / SR - masuk > frame / fps + 0.05:
            c["fade_out"] = min(6, frame)
        for k, isi_ in enumerate(jalur + [[]]):
            if not isi_ or isi_[-1]["start"] + isi_[-1]["frames"] <= mulai:
                if k == len(jalur):
                    jalur.append([])
                c["id"] = f"b{k + 1}-{len(jalur[k]) + 1}"
                jalur[k].append(c)
                break
        dipakai.append(src)
        tiap.append(c)
    nama_jalur = [f"bunyi{k + 1 if k else ''}" for k in range(len(jalur))]
    for id_, isi_ in zip(nama_jalur, jalur):
        A.jalur(m, id_, {"kind": "audio", **tunduk("bunyi"), "clips": isi_})

    # periksa campurannya
    lengkung = {j: turunan(vokal, {"db": TUNDUK[j], "threshold_db": ambang})[:, None] if ada else 1 for j in TUNDUK}
    musik = taruh(m, "musik", N, muat) * lengkung["musik"]
    for _ in range(12):  # hentakan yang puncaknya terlalu tinggi diturunkan, supaya mosio tidak perlu menekan seluruh campurannya
        fx = sum((taruh(m, j, N, muat) for j in nama_jalur), np.zeros((N, 2))) * lengkung["bunyi"]
        semua_ = vokal + musik + fx
        keras = keras_lufs(semua_) if np.abs(semua_).max(initial=0) > 1e-4 else -70
        lebih = np.nonzero(np.abs(semua_).max(1) > db(-2.2 + keras + 14))[0]
        ubah = [c for c in tiap if len(lebih) and ((lebih >= c["start"] / fps * SR) & (lebih < (c["start"] + min(c["frames"], 0.5 * fps)) / fps * SR)).any()]
        if not ubah:
            break
        for c in ubah:
            c["gain_db"] = round(c["gain_db"] - 1, 1)
    A.daftarkan(m, *dipakai)
    for b in set(catatan["berkas"]) - set(dipakai):  # hanya berkas yang dulu dibuat script ini
        (p / b).unlink(missing_ok=True)
        m["assets"] = [a for a in m["assets"] if a != b]
    A.tulis(p / "mosio.json", m, True)
    A.tulis(p / "kerja" / "suara.json", {"sidik": {t["id"]: sidik(t) for t in m["tracks"] if milik(t)}, "berkas": sorted(set(dipakai))}, True)
    c = A.jalankan("check", p, boleh_gagal=True)
    if c.get("ok") is False:
        print("mosio check: " + str(c.get("error") or [q for r in c.get("reports", []) for q in r.get("errors", [])])[:900])
    print(f"{len(klip)} musik dan {len(tiap)} bunyi terpasang. Kerasnya disamakan ke -14 LUFS waktu dirender.")

    if ada and kata:  # suara orang harus jauh di atas yang lain di daerah huruf mati (900-5000 Hz), supaya tiap kata jelas
        s = sos(3, [900, 5000], "bandpass")
        V, F, kurang = sg.sosfiltfilt(s, vokal.mean(1)), sg.sosfiltfilt(s, (fx + musik).mean(1)), []
        for k in kata:
            a, z = round(k["start"] * SR), round(max(k["end"], k["start"] + 0.07) * SR)
            if z <= N:
                r = 10 * np.log10((V[a:z] ** 2).mean() + 1e-12) - 10 * np.log10((F[a:z] ** 2).mean() + 1e-12)
                if r < 12:
                    d = min(tiap, key=lambda c: abs(c["start"] / fps - k["start"]), default=None)
                    kurang.append(f'"{k["text"]}" di {k["start"]:.2f} ({r:.0f} dB' + (f", dekat {d['label']})" if d else ")"))
        print("Kata yang agak tertutup (idealnya 12 dB ke atas). Geser bunyinya 0.1 detik atau turunkan db-nya:\n  " + "\n  ".join(kurang[:12]) if kurang else "Semua kata jelas di atas musik dan bunyi.")
    satu = [(c["label"], round(c["start"] / fps * SR), muat(c["src"])[round(pecahan(c["source_in"]) * SR) :] * db(c["gain_db"])) for c in tiap]
    kalah = tenggelam(satu, fx.mean(1), (vokal + musik).mean(1))
    if kalah:
        print("Bunyi yang nyaris tidak terdengar, tertutup suara orang atau musik: " + ", ".join(kalah[:12]) + ". Kalau penting, geser ke sela kata atau tambah 3 sampai 6 db. Kalau cuma hiasan, biarkan.")


if __name__ == "__main__":
    utama()

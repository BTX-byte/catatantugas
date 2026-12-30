"""Bagian bersama semua script: menemukan mosio dan ffmpeg-nya, membaca video, mengunduh model, dan membaca-tulis berkas proyek."""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import ssl
import subprocess
import sys
import tarfile
import time
import urllib.error
import urllib.request
from pathlib import Path

RUMAH = Path(os.environ.get("EDIT_VIDEO_AI_HOME") or Path.home() / ".edit-video-ai")  # hanya model transkrip
MODEL = RUMAH / "model"
SKILL = Path(__file__).resolve().parent.parent
INTI = max(1, os.cpu_count() or 1)
WINDOWS = os.name == "nt"
os.environ.setdefault("OPENCV_LOG_LEVEL", "ERROR")

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
    except Exception:
        pass


def berhenti(pesan: str):
    print("\nGAGAL: " + pesan, file=sys.stderr)
    raise SystemExit(1)


try:
    import numpy  # noqa: F401
except ImportError:
    berhenti("jalankan script ini dengan `uv run`, bukan python langsung, supaya paketnya terpasang sendiri. Pasang uv: https://docs.astral.sh/uv/getting-started/installation/")


# ---------- mosio dan ffmpeg ----------
def _rumah_mosio() -> list:
    if os.environ.get("MOSIO_HOME"):
        return [Path(os.environ["MOSIO_HOME"])]
    lokal = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
    return [lokal / "mosio" / "home"] if WINDOWS else [Path.home() / ".local" / "share" / "mosio" / "home"]


def mosio() -> str:
    calon = [shutil.which("mosio"), Path.home() / ".local" / "bin" / "mosio", *(h.parent / "kit" / "bin" / "mosio.exe" for h in _rumah_mosio())]
    for c in calon:
        if c and Path(c).is_file():
            return str(c)
    berhenti("mosio belum terpasang. Mac dan Linux: curl -fsSL https://mosio.me/install | sh   Windows (PowerShell): irm https://mosio.me/install.ps1 | iex")


def jalankan(*perintah, boleh_gagal=False) -> dict:
    """Menjalankan mosio dan mengembalikan jawabannya (JSON)."""
    p = subprocess.run([mosio(), *map(str, perintah)], capture_output=True, text=True, encoding="utf-8", errors="replace")
    try:
        d = json.loads(p.stdout)
    except ValueError:
        d = {"ok": p.returncode == 0, "error": (p.stderr or p.stdout).strip()[-900:]}
    if not isinstance(d, dict):
        d = {"ok": p.returncode == 0, "isi": d}
    if (p.returncode or d.get("ok") is False) and not boleh_gagal:
        berhenti("mosio %s: %s" % (" ".join(map(str, perintah[:3])), d.get("error") or p.stderr.strip()[-900:]))
    return d


_FF = None


def ffmpeg() -> str:
    """ffmpeg bawaan mosio, atau yang ada di komputer."""
    global _FF
    calon = [os.environ.get("FFMPEG"), *(h / "ffmpeg" / "bin" / ("ffmpeg.exe" if WINDOWS else "ffmpeg") for h in _rumah_mosio()), shutil.which("ffmpeg")]
    for c in calon if not _FF else ():
        if c and Path(c).is_file() and "libx264" in subprocess.run([str(c), "-hide_banner", "-encoders"], capture_output=True, text=True, errors="replace").stdout:
            _FF = str(c)
            break
    return _FF or berhenti("ffmpeg tidak ketemu. Jalankan `mosio setup`, atau `mosio doctor` untuk melihat apa yang kurang.")


def lari(perintah: list, **k) -> subprocess.CompletedProcess:
    teks = k.pop("text", True)
    p = subprocess.run([str(x) for x in perintah], capture_output=True, text=teks, **({"encoding": "utf-8", "errors": "replace"} if teks else {}), **k)
    if p.returncode:
        e = p.stderr if isinstance(p.stderr, str) else (p.stderr or b"").decode("utf-8", "replace")
        berhenti("perintah %s gagal:\n%s" % (Path(str(perintah[0])).name, "\n".join(e.strip().splitlines()[-8:])))
    return p


def periksa(file, gambar=True) -> dict:
    """Ukuran, fps, durasi, suara, dan jenis warna sebuah video. gambar=False: berkas suara saja juga boleh (tanpa kunci "lebar")."""
    if not Path(file).exists():
        berhenti(f"berkas {file} tidak ada")
    t = subprocess.run([ffmpeg(), "-hide_banner", "-i", str(file)], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    v = next((b for b in t.splitlines() if "Video:" in b and "attached pic" not in b), "")
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", t)
    durasi = int(d[1]) * 3600 + int(d[2]) * 60 + float(d[3]) if d else 0.0
    if not v and not gambar and "Audio:" in t:
        return {"suara": True, "durasi": durasi}
    if not v:
        berhenti("tidak ada gambar video di %s\n%s" % (file, "\n".join(t.strip().splitlines()[-3:])))
    u = re.search(r"[ ,](\d{2,5})x(\d{2,5})[ ,]", v)
    r = re.search(r"rotation of (-?[\d.]+)", t)
    f = re.search(r"([\d.]+) fps", v) or re.search(r"([\d.]+) tbr", v)
    w, h = int(u[1]), int(u[2])
    if r and round(abs(float(r[1]))) % 180 == 90:
        w, h = h, w
    return {
        "lebar": w,
        "tinggi": h,
        "fps": float(f[1]) if f else 30.0,
        "durasi": durasi,
        "suara": "Audio:" in t,
        "hdr": "hlg" if "arib-std-b67" in v else "pq" if "smpte2084" in v else None,
        "bt601": bool(re.search(r"smpte170m|bt470bg", v)),
    }


# ---------- unduhan ----------
def _sertifikat():
    """Python di Mac kadang tidak membawa daftar sertifikat sendiri, jadi pinjam milik certifi kalau ada."""
    c = ssl.create_default_context()
    try:
        import certifi

        c.load_verify_locations(certifi.where())
    except Exception:
        pass
    return c


def unduh(url: str, ke: Path, sidik: str) -> Path:
    """Mengunduh sekali, dicek sidik jarinya (SHA-256), lalu disimpan untuk seterusnya."""
    if ke.exists():
        return ke
    ke.parent.mkdir(parents=True, exist_ok=True)
    tmp = ke.with_suffix(ke.suffix + ".unduh")
    salah = None
    for coba in range(4):
        try:
            mulai = tmp.stat().st_size if tmp.exists() else 0
            minta = urllib.request.Request(url, headers={"User-Agent": "edit-video-ai", **({"Range": f"bytes={mulai}-"} if mulai else {})})
            with urllib.request.urlopen(minta, timeout=60, context=_sertifikat()) as r:
                if mulai and r.status != 206:
                    mulai = 0
                total = mulai + int(r.headers.get("Content-Length") or 0)
                print(f"Mengunduh {ke.name} ({total / 1e6:.0f} MB, sekali saja)")
                lapor = time.time()
                with open(tmp, "ab" if mulai else "wb") as f:
                    while True:
                        b = r.read(1 << 20)
                        if not b:
                            break
                        f.write(b)
                        if time.time() - lapor > 15:
                            lapor = time.time()
                            print(f"  {f.tell() / 1e6:.0f} dari {total / 1e6:.0f} MB")
            break
        except (urllib.error.URLError, OSError) as e:
            salah = e
            if isinstance(e, urllib.error.HTTPError) and e.code == 416:
                break
            time.sleep(2 * (coba + 1))
    else:
        berhenti("tidak bisa mengunduh dari %s (%s). Kalau ini sesi cloud, izinkan host itu di pengaturan jaringan environment-nya." % (url.split("/")[2], salah))
    h = hashlib.sha256()
    with open(tmp, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    if h.hexdigest() != sidik:
        tmp.unlink()
        berhenti(f"berkas {ke.name} tidak sama dengan yang seharusnya, jadi tidak dipakai. Coba jalankan lagi.")
    tmp.replace(ke)
    return ke


def unduh_arsip(url: str, folder: Path, isi: dict, sidik: str) -> Path:
    """Mengambil beberapa berkas dari arsip .tar.bz2. isi = {nama di arsip: nama simpan}."""
    if all((folder / n).exists() for n in isi.values()):
        return folder
    arsip = unduh(url, folder.with_suffix(".tar.bz2"), sidik)
    folder.mkdir(parents=True, exist_ok=True)
    print("Membuka " + arsip.name)
    with tarfile.open(arsip, "r|bz2") as t:
        for m in t:
            nama = isi.get(Path(m.name).name)
            if nama and m.isfile():
                with t.extractfile(m) as a, open(folder / (nama + ".sebagian"), "wb") as b:
                    shutil.copyfileobj(a, b, 1 << 20)
                (folder / (nama + ".sebagian")).replace(folder / nama)
    arsip.unlink()
    return folder


# ---------- berkas proyek ----------
def baca(file, bawaan=None):
    f = Path(file)
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() or bawaan is None else bawaan


def tulis(file, isi, rapi=False):
    Path(file).parent.mkdir(parents=True, exist_ok=True)
    Path(file).write_text(json.dumps(isi, ensure_ascii=False, indent=2 if rapi else None, separators=None if rapi else (",", ":")) + "\n", encoding="utf-8")


def proyek(folder) -> Path:
    p = Path(folder).expanduser().resolve()
    if not (p / "mosio.json").exists():
        berhenti(f"{p} belum jadi proyek. Buat dulu dengan susun.py")
    return p


def daftarkan(m: dict, *berkas):
    """Berkas yang dipakai harus disebut di "assets" mosio.json."""
    m["assets"] = sorted({*m.get("assets", []), *berkas})


def jalur(m: dict, id_: str, isi: dict | None):
    """Mengganti (atau membuang) satu jalur di tracks, tanpa menyentuh jalur lain."""
    t = [x for x in m.get("tracks", []) if x["id"] != id_]
    if isi and isi.get("clips"):
        t.append({"id": id_, **isi})
    m["tracks"] = sorted(t, key=lambda x: (x["kind"] != "video", x.get("z", 0)))


def panjang(m: dict) -> int:
    """Panjang videonya dalam frame: yang paling akhir antara adegan dan klip."""
    a = sum(s["frames"] for s in m.get("scenes", [])) - sum(t["frames"] for t in m.get("transitions", []))
    return max([a, *(c["start"] + c["frames"] for t in m.get("tracks", []) if t["id"] in ("rekaman", "suara") for c in t["clips"])])


def baca_kata(p) -> list:
    """Kata yang diucapkan di video jadi: [{"text", "start", "end"}], dari shared/kata.js."""
    f = Path(p) / "shared" / "kata.js"
    m = re.search(r"words\"?: (\[.*?\n?\])\s*\}", f.read_text(encoding="utf-8"), re.S) if f.exists() else None
    return json.loads(re.sub(r",\s*\]$", "]", m[1])) if m else []


def saat(s, kata) -> float:
    """Detik dari 3.2, "1:02.5", "buka", "harga#2", atau "buka+0.3" (cara menulisnya sama seperti data-saat)."""
    s = str(s).strip()
    if re.fullmatch(r"[\d.:]+", s):
        return detik(s)
    polos = lambda t: re.sub(r"[^\w]", "", t.lower())
    m = re.fullmatch(r"(.+?)(?:#(\d+))?([+-]\d*\.?\d+)?", s)
    k = [q for q in kata if polos(q["text"]) == polos(m[1])]
    n = int(m[2] or 1)
    if len(k) < n:
        berhenti(f'kata "{m[1]}"' + (f" ke-{n}" if n > 1 else "") + " tidak diucapkan di video ini. Lihat kerja/naskah.txt")
    return k[n - 1]["start"] + float(m[3] or 0)

def detik(s: str) -> float:
    """"62.5" atau "1:02.5" -> 62.5"""
    n = 0.0
    try:
        for b in str(s).strip().split(":"):
            n = n * 60 + float(b)
    except ValueError:
        berhenti(f'"{s}" bukan waktu. Tulis detik (62.5) atau menit:detik (1:02.5)')
    return n


def rentang(teks: str) -> list:
    """"12-40,300-420" -> [(12.0, 40.0), (300.0, 420.0)]. Waktu boleh ditulis 1:02.5"""
    out = []
    for b in teks.split(","):
        if b.strip():
            q = re.split(r"\s*[-–]\s*", b.strip(), maxsplit=1)
            if len(q) < 2 or detik(q[1]) <= detik(q[0]):
                berhenti(f'rentang "{b.strip()}" kosong atau terbalik. Contoh: 12.4-18.9')
            out.append((detik(q[0]), detik(q[1])))
    return out


def lembar(gambar: list, ke, kolom: int = 6, lebar: int = 320):
    """Menyusun gambar jadi satu lembar. gambar = [(label, array BGR)]."""
    import cv2
    import numpy as np

    sel = []
    for label, g in gambar:
        g = cv2.resize(g, (lebar, round(g.shape[0] * lebar / g.shape[1])), interpolation=cv2.INTER_AREA)
        g = cv2.copyMakeBorder(g, 30, 4, 2, 2, cv2.BORDER_CONSTANT, value=(32, 26, 22))
        cv2.putText(g, str(label), (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (136, 216, 250), 2, cv2.LINE_AA)
        sel.append(g)
    kolom = min(kolom, len(sel))
    h = max(g.shape[0] for g in sel)
    sel = [cv2.copyMakeBorder(g, 0, h - g.shape[0], 0, 0, cv2.BORDER_CONSTANT, value=(32, 26, 22)) for g in sel]
    while len(sel) % kolom:
        sel.append(np.full_like(sel[0], (32, 26, 22)))
    Path(ke).parent.mkdir(parents=True, exist_ok=True)
    cv2.imencode(".jpg", np.vstack([np.hstack(sel[i : i + kolom]) for i in range(0, len(sel), kolom)]), [cv2.IMWRITE_JPEG_QUALITY, 88])[1].tofile(str(ke))
    return ke

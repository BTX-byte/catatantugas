# Kalau ada masalah

| Gejala | Jalan keluar |
|---|---|
| `mosio` atau `uv` tidak ditemukan padahal baru dipasang | Mac dan Linux: `export PATH="$HOME/.local/bin:$PATH"`. Windows: tutup lalu buka lagi aplikasinya |
| Pemasangan mosio ditolak | Butuh macOS 13.3 ke atas, Windows x64, atau Linux x86-64. Kalau ada Node 22: `npm i -g @usemosio/cli`, lalu `mosio setup` |
| Unduhan ditolak di sesi cloud atau jaringan kantor | Yang dibutuhkan: `mosio.me`, `github.com`, `release-assets.githubusercontent.com`, `astral.sh`, `pypi.org`, `files.pythonhosted.org`, dan `fonts.googleapis.com`, `fonts.gstatic.com` untuk font. Minta pengguna mengizinkannya |
| Transkrip ngawur | Musiknya keras atau bahasanya lain. Coba `--bahasa jv`, `su`, `en`. Lalu betulkan `kerja/transkrip.txt` dan jalankan `--perbaiki` |
| Kamera mengikuti orang yang salah | `susun.py --ke PROYEK --wajah "0-6.6=kiri"` (`kanan`, `tengah`, atau titiknya `0.18;0.6`) |
| Takarir menutup dagu | Wajahnya terlalu besar: kecilkan `--zoom`, atau naikkan wajahnya dengan `--posisi 0.36` |
| Font tidak ketemu | Cek ejaannya di fonts.google.com, atau pakai berkasnya: `huruf=/letak/font.ttf` |
| `E_GERAK` saat dilihat atau dirender | Kata di `data-saat` tidak diucapkan di adegan itu. Lihat `kerja/naskah.txt` |
| `E_CAPTURE` saat render | Render dengan `--capture png` |
| "sudah diubah tangan" | Klipnya pernah digeser di Studio. Tambahkan `--timpa` hanya kalau perubahan itu boleh hilang |
| Tepi potongan orang kasar | Rambut tipis atau tangan cepat. Jangan dipotong: taruh katanya di atas kepala |
| Render lama atau komputer berat | `--draft` untuk mengecek, tutup aplikasi lain, `--orang` hanya di adegan yang perlu. Untuk sebagian: `--start 8 --end 12` |
| Video lebih dari 10 menit | Pilih bagiannya dengan `--potong` |
| Rekaman iPhone pucat | HDR sudah diubah otomatis. Jalankan dari berkas aslinya, bukan yang sudah dikirim lewat WhatsApp |

Kalau script gagal, baca pesannya sampai habis: biasanya sudah menyebut langkah berikutnya.

mosio mengirim data pemakaian anonim secara bawaan. Untuk mematikannya: `MOSIO_TELEMETRY=off`.

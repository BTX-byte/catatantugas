---
name: edit-video-ai
description: >-
  Edit video milik pengguna dari rekaman mentah sampai MP4 siap posting, mengikuti aturan editor: pilih momen, buang jeda, ubah ke 9:16, takarir (caption, subtitle) per frasa, teks animasi, kata di belakang orang, motion graphic, zoom, musik, efek suara. Pakai skill ini setiap kali pengguna mau mengedit, memotong, merapikan, atau memberi takarir pada video: Reels, TikTok, Shorts, klip podcast, bicara ke kamera, tutorial, rekaman layar, jualan, motion graphic tanpa rekaman, atau bilang "kasih subtitle", "potongin video ini", "bikin kayak editor", "mulai sekarang captionku kuning", walaupun nama skill ini tidak disebut. Also use it for English requests: edit my video, cut the silences, add captions, make a reel, motion graphics, turn this podcast into clips. Jalan di komputer sendiri dengan mosio, tanpa API key. Bukan untuk sekadar mengganti format berkas.
---

# Edit video pake AI

Isi skill ini aturan edit, dan script yang menjalankan bagian yang harus tepat: transkrip, waktu tiap kata, letak wajah, pemenggalan takarir, keras suara. Bagianmu yang membuat videonya enak ditonton: momen mana yang dipakai, satu ide gambar per kalimat, dan kapan gambar serta bunyinya kena.

**Bahannya selalu video, topik, warna, dan kata-kata pengguna sendiri.** Contoh di skill ini hanya menunjukkan caranya. Jangan membawa merek, benda, atau angka dari contoh ke video mereka.

Jawab dengan bahasa yang dipakai pengguna. Kebanyakan bukan orang teknis: ceritakan apa yang kamu kerjakan dan apa yang akan mereka lihat, bukan nama berkas dan perintahnya.

| Aturan | Baca |
|---|---|
| Takarir: penggalan, ukuran, letak, kata kunci, empat gaya | [references/takarir.md](references/takarir.md), sebelum memasang takarir |
| Gaya: ide per adegan, dua detik pertama, ritme, huruf, warna, kamera | [references/gaya.md](references/gaya.md), sebelum merencanakan adegan |
| Suara: musik, bunyi, kapan diam | [references/suara.md](references/suara.md), sebelum menulis `suara.json` |
| Bahan adegan grafis | [references/adegan.md](references/adegan.md), daftar komponennya [references/gerak.md](references/gerak.md) |
| Ada yang gagal | [references/masalah-umum.md](references/masalah-umum.md) |

Di bawah ini `$S` = folder `scripts` di samping berkas ini, dan `PROYEK` = folder kerja videonya, misalnya `video-baru` di folder pengguna. Jangan membuat proyek di dalam folder skill.

**Permintaan kecil** ("kasih subtitle aja", "buang jedanya") cukup langkah 1, 3, 5, 9. Jangan menambah hiasan yang tidak diminta.

## 1. Cek alat dan gaya tersimpan

```bash
export PATH="$HOME/.local/bin:$PATH"; mosio --version; uv --version; mosio kit list --json
```

Yang belum ada, beri tahu pengguna lalu pasang (sekali saja, mosio sekitar 200 MB):

| | Mac, Linux | Windows (PowerShell) |
|---|---|---|
| mosio | `curl -fsSL https://mosio.me/install \| sh` | `irm https://mosio.me/install.ps1 \| iex` |
| uv | `curl -LsSf https://astral.sh/uv/install.sh \| sh` | `irm https://astral.sh/uv/install.ps1 \| iex` |

`uv` membawa Python dan paketnya sendiri. Node tidak wajib. Kalau ada yang aneh: `mosio doctor`.

`mosio kit list` memuat **gaya yang pernah disimpan pengguna**. Ada satu: pakai, dan sebutkan. Ada beberapa: tanya yang mana. Baca seluruh `kit.md`-nya (`mosio kit path NAMA`), karena aturan di badannya mengalahkan aturan bawaan skill ini.

## 2. Tangkap maunya

Lihat videonya dulu, baru bertanya:

```bash
uv run "$S/susun.py" video.mp4 --ke PROYEK --lihat      # selembar gambar dengan detiknya
```

Paling banyak tiga pertanyaan sekaligus, dan hanya yang mengubah hasilnya. Yang tidak dijawab pakai bawaan ini, lalu sebutkan dalam satu kalimat:

| Hal | Bawaan |
|---|---|
| Ukuran | 9:16. YouTube 16:9, feed 4:5 |
| Panjang | 20 sampai 60 detik, atau sesuai isinya |
| Isi | potong, takarir, 3 sampai 6 adegan grafis, bunyi |
| Takarir | gaya `sorot` |
| Warna | dari merek pengguna, atau dari warna videonya |
| Ajakan di akhir | tidak ada, kecuali diminta |

Kalau pengguna mengirim contoh, cari tahu **bagian mana** yang mereka suka: susunan, tempo, takarir, atau warnanya. Tiru bagian itu saja, dengan bahan mereka sendiri.

## 3. Transkrip

```bash
uv run "$S/transkrip.py" video.mp4 --ke PROYEK
```

Pertama kali mengunduh model sekitar 860 MB. Sesudah itu 1 menit video butuh setengah sampai satu menit. Video lebih dari 15 menit: `--ringan` dulu untuk mencari momennya, lalu ulangi bagian yang dipilih dengan `--rentang 600-720`. Bahasa lain: `--bahasa en`, `jv`, `su`.

Baca `PROYEK/kerja/transkrip.txt`. Betulkan nama orang, merek, dan istilah yang salah dengar, lalu `transkrip.py --ke PROYEK --perbaiki`. Tanda `[?]` berarti kata itu perlu dicek. Tanyakan ejaan nama kalau ragu, karena salah nama di layar itu memalukan. Video tanpa orang bicara: lewati langkah ini.

## 4. Pilih bagian

Cari satu gagasan yang utuh: orang yang tidak tahu konteksnya tetap paham. Kalimat pembukanya tajam sejak kata pertama. Salam, basa-basi, dan pengulangan dibuang. Urutan boleh ditukar asal maksudnya tidak berubah: jangan menyambung potongan jadi pernyataan yang tidak pernah diucapkan orangnya.

Dari video panjang, usulkan 2 atau 3 momen dengan kutipan pembukanya, dan pilih satu sebagai saranmu.

## 5. Susun proyek

```bash
uv run "$S/susun.py" video.mp4 --ke PROYEK --potong "62.4-78.9, 91.2-104" --rapat --takarir sorot --tekan "kata kunci, angka penting"
```

Script memotong, membuang jeda, membersihkan suara, menengahkan wajah, dan memasang takarir. Sesudah itu cukup sebut yang mau diubah, yang lain tetap: `susun.py --ke PROYEK --takarir besar`. Daftar lengkap isiannya: `susun.py --help`. Yang sering dipakai:

| Butuh | Tulis |
|---|---|
| Ukuran lain | `--rasio 16:9` (`4:5`, `1:1`) |
| Warna pengguna | `--warna "#UTAMA, #AKSEN"` |
| Gaya tersimpan | `--kit NAMA` |
| Kamera ikut orang yang salah | `--wajah "0-6.6=kiri"` |
| Zoom | `--zoom "3.2-5.1=1.5, 8-11=1>1.15"` |
| B-roll penuh layar | `--klip dapur=masak.mp4:3-7@12.5` |
| Waktu untuk ajakan di akhir | `--ekor 1.5` |
| Beberapa video | sebut semua berkasnya, `--potong "1:4-9, 2:0-3.5"` |
| Rekaman layar | `--layar --rapat --jeda 0.5`, lalu [adegan.md](references/adegan.md#7-tutorial-layar) |
| Hanya suara pengisi | berikan berkas suaranya sebagai ganti video |
| Tanpa rekaman | `--kosong 25` (detik) |

Lihat `kerja/lembar/rekaman.jpg`: apakah kameranya mengikuti orang yang sedang bicara? Script tidak tahu siapa yang bicara, jadi cocokkan dengan transkrip. Lalu baca `kerja/naskah.txt` (waktu tiap kalimat di video jadi) dan `kerja/takarir.txt` (penggalan takarirnya).

## 6. Rencana dan gambar contoh

Baca [gaya.md](references/gaya.md). Tulis rencana singkat: warna, dunia yang khas untuk topik **pengguna**, dan daftar adegan dengan waktu serta **satu ide gambar** per kalimat. Baca ulang sebagai penonton: apakah tetap paham tanpa suara? Ada yang cuma mengulang ucapan? Dua adegan berurutan terasa sama?

Kerjakan 2 atau 3 adegan yang paling berbeda, lalu **kirim gambarnya ke pengguna sebelum mengerjakan sisanya**:

```bash
uv run "$S/lihat.py" PROYEK 1.5 6.2 11 --contoh      # gambar utuh di PROYEK/out/contoh/
```

Mengganti arah di sini cuma beberapa menit. Kalau pengguna bilang langsung kerjakan, tunjukkan gambarnya dan terus jalan.

## 7. Bangun adegan

```bash
uv run "$S/susun.py" --ke PROYEK --adegan "buka=0-2.8, angka=9.1-12.4, tutup=18-20.4+takarir" --orang buka
```

Tiap nama jadi satu berkas `scenes/NAMA.html` yang tinggal kamu isi. Waktu tanpa adegan otomatis menampilkan rekamannya. Takarir mati selama adegan, kecuali ditulis `+takarir`. `--orang` memotong orangnya supaya teks bisa ada di belakangnya; pakai seperlunya, karena tiap frame butuh sekitar setengah detik.

Waktu di adegan memakai detik video atau kata yang diucapkan (`data-saat="gratis"`), jadi tetap pas walaupun potongannya berubah. Jangan memakai animasi CSS, `transition`, `setTimeout`, atau `Math.random`, karena rendernya jadi salah. Beri `data-mosio-id` di tiap teks supaya bisa diperiksa.

Selalu lihat hasilnya sebagai gambar. Kode yang benar bisa tetap jelek:

```bash
mosio check PROYEK && mosio inspect PROYEK -o PROYEK/kerja/periksa
uv run "$S/lihat.py" PROYEK 3.2 gratis gratis+0.3     # merah = tertutup tombol aplikasi, hijau = wajah
uv run "$S/lihat.py" PROYEK                           # seluruh video dalam satu lembar
```

Periksa tiap adegan saat kata kuncinya mendarat, di tengah, dan tepat sebelum pindah. Yang dicari: teks menutup wajah atau masuk daerah merah, teks terpotong, dua hal berebut perhatian, layar kosong terlalu lama, kata muncul sebelum diucapkan. Dua atau tiga putaran itu wajar.

Komponen tambahan mosio (sekitar 144) dan 3D: skill `mosio-engine` dan `mosio-3d` di folder `kit/skills` tempat mosio terpasang. Pakai hanya kalau komponen di sini tidak cukup.

## 8. Suara

Tulis `PROYEK/suara.json` menurut [suara.md](references/suara.md), lalu:

```bash
uv run "$S/suara.py" PROYEK
```

Script menyebut kata yang tertutup bunyi: geser atau pelankan sampai tidak ada lagi.

## 9. Render dan serahkan

```bash
mosio render PROYEK --capture png -o PROYEK/out/video.mp4
uv run "$S/lihat.py" PROYEK --hasil PROYEK/out/video.mp4
```

`--capture png` perlu supaya motion blur-nya jalan. Render butuh sekitar dua kali panjang videonya di komputer 4 inti. Tambahkan `--draft` untuk mengecek cepat.

Selesaikan yang disebut `--hasil`, lalu lihat sendiri `kerja/lembar/hasil.jpg`, karena angka yang lolos belum tentu enak dilihat. Sampul: `lihat.py PROYEK 0 --contoh`, atau detik lain yang paling jelas.

Serahkan videonya, sampaikan singkat isinya, dan minta mereka mendengarkan sekali pakai earphone: kamu tidak bisa mendengar. Kalau minta revisi, ubah yang diminta saja.

## 10. Simpan gayanya

Kalau pengguna puas, atau bilang "mulai sekarang captionku kuning" atau "simpan gaya ini", simpan supaya video berikutnya langsung sama. Salin [assets/gaya-saya.md](assets/gaya-saya.md) ke `PROYEK/gaya-saya.md`, isi dengan pilihan mereka, lalu:

```bash
mosio kit init "Nama Gaya" --from PROYEK/gaya-saya.md --force
uv run "$S/susun.py" --ke PROYEK_BERIKUTNYA --kit nama-gaya
```

Mengubah gaya lama: baca `mosio kit path NAMA`, ubah hanya yang diminta, simpan lagi dengan perintah yang sama. Aturan yang tidak punya isian (misalnya "jangan pakai musik") ditulis sebagai kalimat di badannya, dan kamu yang mematuhinya.

## Izin dan orang sungguhan

- Pastikan rekamannya milik pengguna atau mereka punya izin. Untuk klip dari kanal orang lain, sarankan minta izin dan menyebut sumbernya.
- Memotong, memberi teks, dan merapikan warna itu wajar. Jangan mengubah wajah, tubuh, atau ucapan orang sungguhan, dan jangan menaruh mereka di tempat atau kejadian yang tidak pernah terjadi.
- Angka, testimoni, harga, dan klaim hanya dari pengguna. Jangan mengarang.
- Video tetap di komputer pengguna. Jangan mengunggahnya ke layanan lain (termasuk Mosio Cloud) tanpa diminta.
- Lisensi alat dan huruf: [LISENSI.md](LISENSI.md).

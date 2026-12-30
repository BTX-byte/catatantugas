# Aturan gaya: supaya terasa dikerjakan editor

Ini alasan kenapa sebuah edit terasa mahal atau terasa template. Terapkan ke topik dan bahan pengguna.

Isi: [Satu ide per adegan](#satu-ide-per-adegan) · [Dua detik pertama](#dua-detik-pertama) · [Ritme](#ritme) · [Susunan gambar](#susunan-gambar) · [Huruf](#huruf) · [Warna](#warna-dan-dunia) · [Kamera](#kamera) · [Gerak](#gerak) · [Per jenis video](#per-jenis-video) · [Tanda edit murah](#tanda-edit-yang-terlihat-murah)

## Satu ide per adegan

Ambil satu kalimat, tanya: *kalau suaranya dimatikan, gambar apa yang bikin orang tetap paham?* Itulah adegannya. Teks yang cuma mengulang ucapan tidak menambah apa-apa.

| Isi kalimatnya | Cuma mengulang | Ide gambar |
|---|---|---|
| sesuatu hilang atau berhenti | tulisan "BERHENTI" | deretan hal yang sama, satu jatuh dan meninggalkan lubang |
| sebuah harga atau jumlah | tulisan angkanya | angkanya menempel di bendanya, atau batang yang dibandingkan |
| sesuatu kosong atau tidak ada | ikon | kata yang cuma garis tepi, isinya kosong |
| beberapa langkah | tulisan "3 langkah" | layar aslinya, kursor mengeklik, angka 1, 2, 3 menempel |
| dulu dan sekarang | "dulu vs sekarang" | gambar yang sama disapu dari gelap ke terang |

Bentuk ide yang sering berhasil: sesuatu **hilang**, **dibandingkan**, **membesar atau menumpuk**, **ditunjuk** di gambar aslinya, **dicoret**, atau dunianya **berubah**.

**Cari dunia yang cuma cocok untuk video ini.** Benda dan tempat apa yang langsung mengingatkan orang pada topik pengguna? Pakai itu di seluruh video. Satu dunia yang khas lebih diingat daripada sepuluh efek.

Tidak semua kalimat butuh adegan. Biarkan orangnya bicara dengan takarir di antara dua adegan besar, supaya yang besar terasa besar. Untuk 30 detik, 4 sampai 6 adegan sudah penuh.

## Dua detik pertama

- Mulai dari kalimat paling tajam, walaupun letaknya di tengah rekaman. Salam dan perkenalan dibuang.
- Kata pertama terdengar sebelum detik 0,2, dan ada yang bergerak sejak awal.
- Frame 0 harus bisa dibaca sebagai gambar diam. Kata besarnya sudah ada sejak awal: beri `data-saat` sedikit sebelum adegannya mulai, misalnya `data-saat="-0.7"`.
- Gambar pembukanya yang paling tajam dan paling dekat.
- Kalau bisa, tampilkan ujung ceritanya dulu ("dua tahun kemudian aku..."), baru mundur.

## Ritme

- Gambar berganti atau berubah tiap 1,5 sampai 3 detik. Berubah tidak harus potong: zoom, kata besar, atau benda masuk juga dihitung.
- Selang-seling: orang, grafis, orang. Wajah lebih dari 4 detik tanpa perubahan mulai terasa kosong; grafis lebih dari 5 detik mulai terasa presentasi.
- Beri jeda napas sebelum kalimat terpenting: sepertiga sampai setengah detik lebih tenang, musik turun, baru kena.
- Teks yang sudah mendarat **diam** cukup lama untuk dibaca: sekitar 0,3 detik per kata, minimal 1,2 detik.
- Video pendek diputar berulang: samakan gambar terakhir dengan yang pertama.

## Susunan gambar

Dua adegan berurutan tidak boleh punya susunan yang sama. Judul di atas dan benda di tengah itu aman, tapi kalau diulang empat kali jadinya seperti slide.

- Ganti **jarak**: jauh, lalu sangat dekat. Benda boleh keluar dari tepi layar.
- Ganti **letak teks**: atas tengah, lalu rata kiri bawah, lalu di belakang orangnya.
- Ganti **isi**: banyak benda kecil, lalu satu benda besar; penuh, lalu hampir kosong.
- Satu hal jelas paling besar. Isi layar sampai sekitar dua pertiganya.

Daerah aman di 9:16 (1080x1920): isi penting antara y 220 dan 1600, dan x 60 sampai 940 di separuh bawah, karena di kanan ada tombol aplikasi. Untuk grid profil, yang penting antara y 240 dan 1680.

Cara mengecek: `lihat.py PROYEK`, lalu kecilkan mata. Kalau beberapa kotak berurutan terlihat sama, ubah salah satunya.

## Huruf

- Dua ukuran saja dalam satu adegan: kalimat (64 sampai 130 px) dan kata kunci (260 sampai 480 px). Perbandingannya minimal 2,5 kali.
- Satu kata bermakna memakai huruf judul (`.besar`), sisanya huruf biasa. Kalau dua kata sama-sama besar, tidak ada yang penting.
- Teks tidak menutup wajah. Kata besar boleh di belakang kepala, asal tetap terbaca.
- Hindari garis tepi tebal, neon, dan bayangan keras. Kalau susah dibaca, gelapkan latarnya.
- Font merek pengguna selalu menang. Paling banyak dua keluarga huruf.

## Warna dan dunia

- Tiga peran: warna utama (terbaca di latar terang), warna teks, dan aksen (terbaca di latar gelap). Ambil dari merek pengguna atau dari videonya sendiri: `susun.py --warna "#UTAMA, #AKSEN"`. Aksen hanya untuk yang terpenting.
- Biru dan emas bawaan itu cuma pengisi. Ganti sejak awal, supaya hasilnya tidak terlihat seperti template.
- Dua dunia untuk bercerita: **gelap** untuk masalah dan tegang, **terang** untuk jawaban, benda, dan angka. Pindah dunia = pindah babak, jadi jangan bolak-balik tiap kalimat.
- Latar rekaman yang ramai digelapkan (`.redupkan`) sebelum diberi teks besar.

## Kamera

- Hampir tidak ada gambar yang benar-benar diam. Dorong pelan (`--zoom "8-11=1>1.08"`) sudah cukup hidup.
- Zoom mendadak hanya untuk satu kata terpenting: `--zoom "3.2-4.6=1.4"`, mulai tepat di kata itu.
- Potongan di kamera yang sama terasa meloncat, jadi script menyelang-nyeling ukurannya di tiap sambungan.
- Jangan membesarkan lebih dari 1,5 kalau rekamannya 1080p, gambarnya pecah.
- Wajah di sepertiga atas untuk video tegak (`--posisi` 0,38 sampai 0,46). Kalau kata besar ada di atas kepala, turunkan (`--posisi 0.52`).

## Gerak

- Masuk cepat lalu halus, keluar makin cepat. Komponen di `gerak.md` sudah begitu.
- Benda masuk satu per satu, jaraknya sekitar 0,1 detik. Kalau semua masuk bersamaan, mata tidak tahu mulai dari mana.
- Satu adegan, satu arah. Keluar ke kiri, berikutnya masuk dari kanan.
- Pantulan hanya untuk benda kecil. Kalau semuanya memantul, jadinya kartun.
- Potongan langsung biasanya transisi terbaik.

## Per jenis video

**Podcast atau wawancara.** Satu gagasan utuh, 20 sampai 60 detik. Buka dengan kesimpulan atau pertanyaan tajam. Wajah dengan takarir, kata besar di belakang orang, grafis untuk angka dan daftar. Potong ke pendengarnya saat reaksinya bagus.

**Bicara ke kamera.** Buang jeda, ukurannya berganti di tiap sambungan. Beri B-roll atau grafis saat menyebut benda, tempat, atau angka.

**Tutorial dan rekaman layar.** Tunjukkan hasil akhirnya dulu, baru caranya. Bagian yang dibahas dibesarkan, karena teks aplikasi tidak terbaca di HP. Beri nomor tiap langkah. Bagian menunggu dipotong.

**Jualan.** Mulai dari masalah atau hasilnya, bukan logo. Bendanya besar, satu manfaat per adegan, satu ajakan di akhir. Klaim dan harga hanya yang disebut pengguna.

**Memasak, perjalanan, kegiatan (tanpa bicara).** Potong di ketukan lagu (`mosio media beats lagu.mp3 --fps 30`). Teks sedikit: nama tempat, bahan, waktu. Urutannya tetap punya awal, naik, hasil.

**Motion graphic tanpa rekaman.** Tulis naskahnya dulu, satu kalimat satu adegan. Kalau ada suara pengisi, waktunya ikut suara itu. Kalau tidak, beri 0,3 detik per kata untuk membaca.

**Panjang.** 20 sampai 60 detik. Kalau isinya habis di detik 25, selesai di detik 25.

## Tanda edit yang terlihat murah

- Semua kalimat dapat efek yang sama, jadi tidak ada yang menonjol.
- Teks besar persis mengulang takarir, dua-duanya tampil.
- Emoji dan stiker sebagai pengganti ide.
- Kata muncul terlambat dari suaranya.
- Musik terpotong mendadak, atau bunyi lebih keras dari orangnya.
- Benda mengambang tanpa bayangan di latar terang.
- Transisi berputar, membalik, atau membelah di tiap sambungan.

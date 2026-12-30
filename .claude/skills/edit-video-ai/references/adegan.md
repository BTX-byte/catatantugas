# Bahan adegan grafis

Semua contoh di sini bisa ditempel ke `scenes/NAMA.html`, menggantikan isi di antara `<body ...>` dan `<script src="/shared/kata.js">`. Yang di dalam kurung siku diganti dengan isi video pengguna. Angka `data-saat` di contoh dihitung seolah adegannya mulai di detik 0: ganti dengan detik video, atau lebih baik dengan kata yang diucapkan (`data-saat="gratis"`), supaya tetap pas kalau potongannya berubah.

Ambil caranya, bukan urutannya. Pilih 3 sampai 6 yang cocok dengan kalimatnya, lalu ubah susunannya supaya khas untuk video itu. Ukurannya untuk 1080x1920. Daftar komponen dan isiannya: [gerak.md](gerak.md).

| Butuh | Pakai |
|---|---|
| Kalimat pembuka yang nempel | [1. Kata di belakang orang](#1-kata-di-belakang-orang) |
| Sesuatu yang kosong, hilang, atau berat | [2. Ruang gelap](#2-ruang-gelap) |
| Jawaban, kata kunci | [3. Studio terang](#3-studio-terang) |
| Angka, perbandingan | [4. Angka dan batang](#4-angka-dan-batang) |
| Daftar, syarat, manfaat | [5. Daftar tercentang](#5-daftar-tercentang) |
| Sebelum dan sesudah | [6. Sebelum dan sesudah](#6-sebelum-dan-sesudah) |
| Aplikasi atau website | [7. Tutorial layar](#7-tutorial-layar) |
| Barang pengguna dan harganya | [8. Benda dan harga](#8-benda-dan-harga) |
| Pesan masuk, isi HP | [9. HP dan notifikasi](#9-hp-dan-notifikasi) |
| Mengetik, mencari, bertanya ke AI | [10. Mengetik](#10-mengetik) |
| Penutup dan ajakan | [11. Penutup](#11-penutup) |

## 1. Kata di belakang orang

Rekamannya tetap jalan di bawah adegan, dan `--orang NAMA` menaruh potongan orangnya di atas teks. Kepalanya harus menutupi sedikit bagian bawah kata: kalau terlalu banyak, katanya tidak terbaca. Turunkan wajahnya dengan `--posisi 0.52` kalau perlu.

```html
<div class="redupkan"></div>
<p class="kalimat" data-mosio-id="buka/kalimat" data-saat="0.1" style="top:250px">[kalimat pembukanya]</p>
<h1 class="besar" data-mosio-id="buka/kunci" data-saat="0.6" style="top:380px">[kunci]</h1>
```

## 2. Ruang gelap

Kata yang cuma garis tepi terbaca sebagai "tidak ada". Rata kiri, supaya kalimatnya terasa dibangun baris demi baris.

```html
<div class="gelap"></div>
<div class="hanyut" data-saat="0">
  <p class="kalimat kiri" data-mosio-id="gelap/satu" data-saat="0.2" style="top:640px; font-size:92px">[awal kalimat]</p>
  <p class="kosong kiri" data-mosio-id="gelap/kunci" data-saat="0.9" style="top:780px; font-size:260px">[hilang]</p>
</div>
<div class="vinyet"></div>
```

## 3. Studio terang

```html
<div class="studio"></div>
<p class="kalimat tinta" data-mosio-id="terang/satu" data-saat="0.1" style="top:560px">[kalimat penjelasnya]</p>
<h1 class="besar di-terang" data-mosio-id="terang/kunci" data-saat="0.7" style="top:700px">[jawaban]</h1>
<p class="kalimat tinta miring" data-mosio-id="terang/dua" data-saat="1.4" style="top:1180px; font-size:92px">[tambahan pendek]</p>
```

## 4. Angka dan batang

Cukup satu angka yang bergerak dalam satu waktu. Yang penting diberi `class="aksen"`, sisanya abu-abu. Angkanya hanya dari pengguna.

```html
<div class="studio polos"></div>
<p class="kalimat kiri tinta" data-mosio-id="data/judul" data-saat="0.1" style="top:330px; font-size:84px">[apa yang dihitung]</p>
<p class="angka di-terang" data-mosio-id="data/angka" data-saat="0.4" style="left:84px; top:440px">[12] jam</p>
<div class="batang" data-saat="1.1" style="left:110px; top:900px">
  <div data-nilai="12"><span data-mosio-id="data/a">[cara lama]</span><b data-mosio-id="data/an">[12 jam]</b></div>
  <div data-nilai="3" class="aksen"><span data-mosio-id="data/b">[cara baru]</span><b data-mosio-id="data/bn">[3 jam]</b></div>
</div>
```

## 5. Daftar tercentang

Tiap baris muncul saat disebut: beri `data-saat` sendiri di tiap `<li>`.

```html
<div class="studio polos"></div>
<p class="kalimat kiri tinta" data-mosio-id="daftar/judul" data-saat="0.1" style="top:480px; font-size:92px">[judul daftarnya]</p>
<ul class="ceklis" data-saat="0.6" style="left:110px; top:700px">
  <li data-mosio-id="daftar/1">[hal pertama]</li>
  <li data-mosio-id="daftar/2" data-saat="1.3">[hal kedua]</li>
  <li data-mosio-id="daftar/3" data-saat="2">[hal ketiga]</li>
</ul>
```

## 6. Sebelum dan sesudah

Siapkan dua klipnya dulu, panjangnya sama: `susun.py --ke PROYEK --klip mentah=awal.mp4:0-4 --klip jadi=hasil.mp4:0-4`. Beri label yang jelas. Dua panel yang tidak sama besar lebih enak dilihat daripada dibelah persis di tengah.

```html
<div class="gelap"></div>
<div class="bidang" style="left:60px; top:560px; width:330px; height:587px; border-radius:22px"><video class="klip" src="/assets/media/mentah.mp4" data-saat="0" data-dari="0"></video></div>
<div class="bidang" style="left:430px; top:420px; width:560px; height:996px; border-radius:26px"><video class="klip" src="/assets/media/jadi.mp4" data-saat="0" data-dari="0"></video></div>
<p class="sedang" data-mosio-id="banding/a" data-saat="0.1" style="position:absolute; left:60px; top:1170px; margin:0; font-size:44px">Sebelum</p>
<p class="sedang" data-mosio-id="banding/b" data-saat="0.3" style="position:absolute; left:430px; top:1440px; margin:0; font-size:52px">Sesudah</p>
```

Untuk satu gambar yang berubah, pakai `.sapu`: dua lapis isi, yang kedua menyapu yang pertama.

## 7. Tutorial layar

Susun dengan `--layar --rapat --jeda 0.5`. Rekaman layarnya utuh, dan kamu yang membesarkan bagian yang dibahas. `data-waktu="layar"` membuat gambarnya mengikuti ucapannya. `data-jalur` berisi titik `detik x y zoom` (x dan y 0 sampai 1 dari layarnya), dan titik yang sama dua kali berarti diam.

```html
<div class="studio polos"></div>
<div class="langkah" data-mosio-id="layar/no" data-saat="0.1" style="left:90px; top:330px">1</div>
<p class="kalimat kiri tinta" data-mosio-id="layar/judul" data-saat="0.2" style="left:230px; top:345px; font-size:80px">[langkahnya]</p>
<div class="jendela" data-saat="0" data-judul="[nama aplikasinya]" style="left:50px; top:560px; width:980px; height:800px">
  <div class="kamera" data-ukuran="1920x1080" data-jalur="0 .5 .5 1; 1 .5 .5 1; 1.8 .7 .4 2.2">
    <video class="klip" src="/assets/media/layar.mp4" data-waktu="layar"></video>
    <div class="lingkari" data-saat="2" style="left:62%; top:34%; width:16%; height:12%"></div>
  </div>
</div>
```

Isi `data-ukuran` dengan ukuran yang dicetak `susun.py`. Judul langkahnya sudah mengikuti ucapan, jadi takarirnya dimatikan di adegan ini.

## 8. Benda dan harga

`susun.py --ke PROYEK --benda NAMA=foto.jpg` memotong barang pengguna dari fotonya. Satu foto cukup untuk beberapa adegan asal jaraknya berganti: utuh, sangat dekat sampai terpotong tepi layar, lalu miring. Harga dan klaimnya hanya dari pengguna.

```html
<div class="studio"></div>
<figure class="benda" data-saat="0.1" data-sentak="10" data-putar="-6" style="margin:0; left:500px; top:900px; width:560px"><img src="/assets/[NAMA].png" alt=""></figure>
<p class="kalimat tinta" data-mosio-id="benda/manfaat" data-saat="0.6" style="top:300px">[satu manfaat]</p>
<div class="label-harga" data-mosio-id="benda/harga" data-saat="1.2" data-besar="2.2" style="left:800px; top:640px">[harga]</div>
```

## 9. HP dan notifikasi

```html
<div class="studio polos"></div>
<div class="ponsel" data-saat="0" data-tinggi="1200" data-miring="-10" data-putar="3" style="left:540px; top:900px">
  <img class="klip" src="/assets/[tangkapan-layar].png" alt="">
</div>
<div class="notif" data-saat="0.9" style="left:110px; top:420px"><i>[A]</i><b data-mosio-id="hp/judul">[judul pesan]</b><span data-mosio-id="hp/isi">[isi pesan]</span></div>
```

Gambar milik pengguna ditaruh di `PROYEK/assets/`, lalu didaftarkan di bagian `assets` pada `mosio.json`.

## 10. Mengetik

```html
<div class="gelap"></div>
<div class="kartu" data-saat="0" style="left:90px; top:760px; width:900px; min-height:330px">
  <p class="sedang ketik" data-mosio-id="ketik/isi" data-saat="0.3" data-lama="1.6" style="margin:0; font-size:60px">[kalimat yang diketik]</p>
</div>
```

Pasangkan bunyi `["detik mulai", "ketik", 0, 1.6]` dengan lama yang sama.

## 11. Penutup

Beri waktu dengan `--ekor 1.5`. Satu ajakan saja, dan hanya kalau pengguna memintanya. Biarkan diam minimal 2 detik supaya terbaca.

```html
<div class="redupkan"></div>
<p class="kalimat" data-mosio-id="tutup/ajakan" data-saat="0.1" style="top:640px; font-size:92px">[ajakannya]</p>
<h1 class="besar" data-mosio-id="tutup/kunci" data-saat="0.5" style="top:780px">[kata kunci]</h1>
```

## Kalau butuh yang belum ada

Tulis elemen HTML biasa dengan `style`, beri `data-saat` dan `data-masuk`, dan geraknya ikut. Untuk gerak khusus, pakai `gerak.pada((f) => ...)` di `<script>` sesudah `gerak.js` (lihat [gerak.md](gerak.md#gerak-khusus)).

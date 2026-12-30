# Daftar komponen

Semua ini class CSS di `shared/gerak.css` yang digerakkan `shared/gerak.js`. Letak dan ukurannya diatur dengan `style`.

## Waktu dan cara masuk

| Isian | Arti |
|---|---|
| `data-saat` | Kapan muncul: detik video (`6.2`), kata yang diucapkan (`"gratis"`), kata kedua (`"gratis#2"`), atau dengan selisih (`"gratis+0.2"`). Boleh lebih awal dari adegannya, artinya sudah ada sejak awal |
| `data-sampai` | Kapan pergi. Tanpa ini: sampai adegannya habis |
| `data-masuk` | `naik`, `turun`, `kiri`, `kanan`, `atas`, `bawah`, `besar`, `muncul`, `jatuh`, `kartu`, `zoom`, `mundur`, `pudar`, `diam`. Tiap komponen sudah punya bawaan yang cocok |
| `data-putar` | Miringnya dalam derajat. Jangan pakai `rotate` di CSS |
| `data-sentak` | Layar ikut tersentak saat mendarat, 6 sampai 16. Hanya untuk pukulan besar |
| `data-blur="0"` di `<body>` | Mematikan motion blur di adegan itu |

## Lapisan dan latar

| Class | Isi |
|---|---|
| `.redupkan` | Menggelapkan rekaman di bawahnya |
| `.vinyet` | Tepi layar lebih gelap. `--kuat:.5` |
| `.gelap` | Ruang gelap dengan cahaya. `--cahaya`, `--x`, `--y` |
| `.studio` | Dinding terang dengan cahaya jendela. `.polos` tanpa cahaya, `--dinding` untuk warnanya |
| `.lapis` | Lapisan kosong seukuran layar |
| `.hanyut` | Isinya didorong pelan. `data-jauh=".05"` |
| `.bidang` | Kotak yang memotong isinya, untuk panel video |
| `.sapu` | Dua isi, yang kedua menyapu yang pertama. `data-saat`, `data-lama` |
| `.kilat`, `.alarm` | Kilatan putih, lampu merah berdenyut (`data-saat="4.1 4.7"`) |

## Teks

| Class | Isi |
|---|---|
| `.kalimat` | Tiap kata muncul saat diucapkan, dicari sendiri di transkrip. `data-ucap="kata"` = mulai mencari dari kata ini. Tanpa ucapan: `data-saat` dan `data-jeda=".07"`, atau `data-kata="3.3 3.5 3.9"`. `data-samar=".4"` membuat kata yang belum diucapkan terlihat samar |
| `.besar` | Kata kunci besar dengan warna aksen. `.di-terang` untuk latar terang, `.polos` tanpa gradasi. Mengecil sendiri kalau terlalu lebar |
| `.kosong` | Kata yang cuma garis tepi. `data-panas="huruf"` menyalakan sebagian |
| `.angka` | Menghitung naik ke angka yang ditulis. `data-dari`, `data-lama`. `.di-terang`, `.di-gelap` |
| `.ketik` | Diketik huruf demi huruf. `data-lama`, `data-kursor` |
| `.cip`, `.langkah` | Label bulat kecil, nomor langkah |
| Tambahan | `.kiri`, `.kanan`, `.tinta` (huruf gelap), `.sedang`, `.serif`, `.miring`, `.mono`, `.tulisan` |

## Benda

| Class | Isi |
|---|---|
| `.benda` | Gambar dengan bayangan. `left` dan `top` = tengahnya. `data-bayang="0.5"`, `0`, atau `alas` |
| `.kartu` | Kartu putih |
| `.notif` | Notifikasi: `<i>` ikon, `<b>` judul, `<span>` isi |
| `.ceklis` | `<ul>` dengan centang. Tiap `<li>` boleh punya `data-saat` |
| `.batang` | Grafik batang: `<div data-nilai="12">`, yang penting `class="aksen"` |
| `.label-harga` | Label gantung. `left` dan `top` = titik talinya. `data-besar`, `data-kecil="coret"`, `data-kode`, `data-miring` |
| `.ponsel` | HP, layarnya 440x954. `data-tinggi`, `data-miring`, `data-putar` |
| `.jendela` | Jendela aplikasi. `data-judul`, `.malam` |

## Video di dalam adegan

`<video class="klip" src="/assets/media/NAMA.mp4">` dari `susun.py --klip NAMA=...`:

- `data-saat`, `data-dari` (detik di klipnya), `data-cepat`.
- `data-waktu="3.2:0 5.1:1.9 6:1.9"` = di detik 3,2 tampil detik 0, dan seterusnya. Angka yang sama dua kali berarti ditahan.
- `data-waktu="layar"` mengikuti ucapan, untuk rekaman layar.

`.kamera` di dalam `.bidang`, `.jendela`, atau `.ponsel` membesarkan isinya: `data-ukuran="1920x1080" data-jalur="detik x y zoom; ..."`. Tambahkan `lurus` di satu titik untuk gerak yang rata.

## Tanda

| Class | Isi |
|---|---|
| `.kurung` | Empat sudut bidikan. `data-label` |
| `.lingkari`, `.coret` | Lingkaran dan coretan tangan. `--warna`, `--tebal` |
| `.panah` | `data-dari="x y"`, `data-ke="x y"`, `data-lengkung` |
| `.kursor` | `data-jalur="detik x y; ..."`, `data-klik="detik"` |

## Gerak khusus

```html
<script>
gerak.pada((f) => {
  const t = gerak.mendarat(gerak.maju(f, gerak.saat("gratis"), gerak.saat("gratis") + 14));
  document.querySelector("#kotak").style.transform = `translateX(${gerak.antara(-300, 0, t)}px)`;
});
</script>
```

`f` = frame di adegan ini. Tersedia: `saat` (waktu ke frame), `maju`, `antara`, `jepit`, `mendarat` (masuk), `lepas` (keluar), `pindah` (berpindah), `mental`, `denyut`, `ayun`, `FPS`, `L`, `T`. Hasilnya harus sama untuk `f` yang sama, jadi jangan menyimpan keadaan dari frame sebelumnya dan jangan memakai `Math.random`.

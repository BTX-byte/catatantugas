# Aturan takarir

Banyak orang menonton tanpa suara, jadi takarir (caption, subtitle) itu separuh videonya. `susun.py` sudah menjalankan semua aturan di sini. Tugasmu memilih gaya, memilih kata kunci, dan membaca hasilnya.

## Sepuluh aturan

1. **Penggal per frasa, bukan per jumlah kata.** "modal 5 juta itu" tetap bersama. Jangan memisahkan angka dari satuannya, nama orang, atau "di" dan "yang" dari kata sesudahnya.
2. **Sedikit kata.** Dua sampai empat kata sekali tampil untuk video cepat, paling banyak delapan untuk gaya tenang. Paling banyak dua baris.
3. **Muncul bersama suaranya.** Selisih dua frame sudah terasa. Script memulai satu frame lebih awal karena mata lebih lambat dari telinga.
4. **Tidak pernah menutup wajah**, terutama mulut dan mata. Script menggesernya ke bawah dagu, dan memberi tahu kalau tidak muat.
5. **Aman dari tombol aplikasi.** Di 9:16, takarir berada di antara 12% dan 80% tinggi layar, dan tidak menyentuh tepi kanan. Letak bawaannya sekitar 70%.
6. **Letaknya tetap.** Takarir yang loncat-loncat melelahkan. Ia hanya pindah kalau gambarnya berganti dan wajahnya tertutup.
7. **Satu warna kunci.** Tekankan satu kata per frasa, paling banyak dua: angka, hasil, atau kata yang mengejutkan. Kalau semua berwarna, tidak ada yang penting.
8. **Tulis yang diucapkan.** Bunyi isian ("eee", "hmm") dibuang, ejaan nama dibetulkan, maksudnya tidak diubah.
9. **Bayangan lembut, bukan garis tepi tebal.** Kalau tetap susah dibaca, pakai gaya `kotak`, jangan pertebal garisnya.
10. **Mati saat ada teks besar.** Dua teks yang sama berebut perhatian. Di adegan grafis takarir mati sendiri, kecuali kamu menulis `+takarir`.

## Empat gaya

| Gaya | Rasanya | Cocok untuk |
|---|---|---|
| `sorot` (bawaan) | Kata yang sedang diucapkan menyala | Podcast, bicara ke kamera, edukasi |
| `bersih` | Putih, kecil, tenang. Hanya kata kunci berwarna | Wawancara, cerita, merek yang kalem, YouTube 16:9 |
| `besar` | Huruf kapital besar, sedikit kata | Hook, hiburan, olahraga, tempo cepat |
| `kotak` | Di atas kotak putih | Gambar ramai atau terang, vlog, tutorial |

```bash
uv run "$S/susun.py" --ke PROYEK --takarir besar --tekan "modal, 5 juta, tutup#2"
uv run "$S/susun.py" --ke PROYEK --takarir "sorot, aksen=#FFD400, huruf=Poppins, letak=tengah"
uv run "$S/susun.py" --ke PROYEK --takarir mati
```

`tutup#2` = "tutup" yang kedua. Isian yang bisa diubah:

| Isian | Arti |
|---|---|
| `huruf` | Nama font di Google Fonts, atau letak berkas `.ttf`/`.otf` milik pengguna |
| `ukuran` | Tinggi huruf di layar 1080 px. Paling enak 56 sampai 140 |
| `warna`, `aksen` | Warna huruf dan warna kata kunci. Untuk `kotak` ada juga `kotak=#...` |
| `kata`, `baris` | Paling banyak kata sekali tampil, dan 1 atau 2 baris |
| `letak` | `bawah`, `tengah`, `atas` |
| `kapital` | `ya` atau `tidak` |
| `garis` | Tebal garis tepi hurufnya. Bawaannya 0 |

## Menerjemahkan maunya pengguna

| Mereka bilang | Pakai |
|---|---|
| "caption kuning" | `aksen=#FFD400`. Kalau maksudnya semua hurufnya: `warna=#FFD400` |
| "yang satu-satu katanya" | `sorot, kata=1, ukuran=120` |
| "yang kecil aja, elegan" | `bersih` |
| "yang gede kayak video motivasi" | `besar` |
| "ketutupan muka" | cek `lihat.py`, lalu `letak=bawah` atau turunkan zoom-nya |
| "kebaca nggak jelas" | `kotak` |
| "pakai font merekku" | `huruf=/letak/font.ttf` |

## Membaca hasilnya

Buka `kerja/takarir.txt`. Garis miring = ganti baris, bintang = kata kunci:

```
 11.00-12.50  either lo kena *lay* *off,*
 12.50-14.90  atau lo mesti downgrade / ke role yang lain,
```

Baca keras-keras dalam hati. Yang perlu dibetulkan: frasa yang terputus aneh (ubah `kata=`), ejaan (betulkan transkripnya), dan kata kunci yang salah pilih (ubah `--tekan`). Lalu lihat tiga atau empat frame dengan `lihat.py`, termasuk bidikan yang wajahnya paling besar.

Memilih kata kunci: baca frasanya, tanya "kalau cuma satu kata yang diingat penonton, yang mana?". Biasanya angka, hasil, atau kata kerja yang tegas, bukan kata sambung.

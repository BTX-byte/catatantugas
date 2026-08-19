# Penanganan Keluhan

Mencatat dan memantau keluhan agar tidak ada masalah yang terlewat.

## Spesifikasi

### Tujuan
Memudahkan pengguna mencatat dan memantau setiap keluhan beserta status dan tindak lanjutnya agar tidak ada masalah yang terlewat.

### Selesai bila
- Pengguna dapat membuka menu Penanganan Keluhan dan melihat daftar semua keluhan yang pernah dicatat.
- Pengguna dapat mencatat keluhan baru dengan deskripsi dan tanggal kejadian, lalu keluhan muncul di daftar.
- Setiap keluhan menampilkan status yang jelas (baru, diproses, selesai) dan dapat diperbarui.
- Pengguna dapat menambahkan catatan tindak lanjut pada keluhan dan melihat riwayat perubahannya.
- Keluhan lama tetap tersimpan dan mudah dicari/ditelusuri.

## Sub-fitur: Catat Keluhan Baru

Menyimpan keluhan dengan deskripsi dan tanggal kejadian.

### Tujuan
Menyimpan keluhan baru dengan informasi deskripsi dan tanggal kejadian agar tercatat rapi.

### Selesai bila
- Ada formulir untuk mencatat keluhan dengan kolom judul/deskripsi dan tanggal kejadian (default hari ini).
- Setelah disimpan, keluhan muncul di daftar keluhan dengan status "Baru".
- Pengguna mendapat konfirmasi bahwa keluhan berhasil disimpan.

## Sub-fitur: Lihat Status Keluhan

Menampilkan status keluhan seperti baru, diproses, atau selesai.

### Tujuan
Menampilkan status setiap keluhan (baru, diproses, selesai) agar pengguna tahu posisi penanganannya.

### Selesai bila
- Setiap keluhan menampilkan label status yang mudah dikenali, misalnya "Baru", "Diproses", "Selesai" dengan warna berbeda.
- Status tampil di daftar keluhan dan di halaman detail keluhan.
- Pengguna dapat melihat perubahan status dari waktu ke waktu (riwayat status).

## Sub-fitur: Perbarui Tindak Lanjut

Mencatat langkah penanganan yang sudah dilakukan.

### Tujuan
Mencatat langkah penanganan yang sudah dilakukan pada suatu keluhan agar perkembangannya terdokumentasi.

### Selesai bila
- Pada detail keluhan ada tombol/kolom untuk menambahkan catatan tindak lanjut.
- Setiap catatan tersimpan beserta tanggal dan pengguna dapat melihat urutan catatan.
- Pengguna dapat mengubah status keluhan saat menambahkan tindak lanjut (misal dari baru ke diproses).

## Sub-fitur: Riwayat Keluhan

Melihat semua keluhan lama agar mudah ditelusuri.

### Tujuan
Menampilkan semua keluhan lama agar mudah ditelusuri kembali.

### Selesai bila
- Ada daftar atau halaman yang memuat semua keluhan, termasuk yang sudah selesai.
- Pengguna dapat mencari keluhan berdasarkan kata kunci (judul/deskripsi).
- Setiap keluhan bisa dibuka untuk melihat detail dan seluruh riwayat tindak lanjutnya.

## Task

### 1. Buat halaman daftar keluhan dengan data tiruan

### 2. Buat formulir catat keluhan baru

### 3. Tampilkan label status berwarna pada daftar

### 4. Buat halaman detail keluhan lengkap

### 5. Tambah catatan tindak lanjut dan ubah status

### 6. Tambahkan pencarian keluhan pada daftar

### 7. Buat skema database dan migrasi tabel keluhan

### 8. Buat skema dan migrasi tabel catatan tindak lanjut

### 9. Buat endpoint API daftar keluhan dengan pencarian

### 10. Buat endpoint API tambah keluhan baru

### 11. Buat endpoint API detail keluhan beserta riwayat

### 12. Buat endpoint API perbarui status dan tambah catatan

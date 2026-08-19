# Catatan Meeting

Membuat dan menyimpan notulen rapat agar hasil diskusi tidak hilang.

## Spesifikasi

### Tujuan
Memungkinkan pengguna membuat, menyimpan, dan menemukan kembali catatan meeting (notulen) sehingga hasil diskusi dan keputusan rapat tidak hilang.

### Selesai bila
- Pengguna dapat membuat catatan meeting baru berisi judul, tanggal, agenda, poin penting, dan keputusan.
- Semua catatan meeting tersimpan dan muncul dalam satu daftar yang bisa diakses.
- Pengguna dapat mencari catatan berdasarkan judul atau isi.
- Pengguna dapat menautkan tugas tindak lanjut dari meeting ke daftar tugas.

## Sub-fitur: Buat Catatan Baru

Mencatat agenda, poin penting, dan keputusan rapat.

### Tujuan
Memungkinkan pengguna mencatat notulen rapat dengan lengkap agar informasi penting tersimpan rapi.

### Selesai bila
- Tersedia formulir untuk membuat catatan meeting baru dengan kolom judul, tanggal meeting, agenda, poin penting, dan keputusan.
- Setelah menekan tombol "Simpan", catatan tersimpan dan muncul di daftar catatan meeting.
- Jika kolom wajib (misalnya judul) kosong saat disimpan, muncul pesan kesalahan yang jelas.

## Sub-fitur: Daftar Catatan Meeting

Melihat semua catatan rapat dalam satu tempat.

### Tujuan
Menampilkan semua catatan meeting yang pernah dibuat agar mudah diakses dan ditelusuri.

### Selesai bila
- Halaman daftar menampilkan semua catatan meeting pengguna, diurutkan dari tanggal terbaru ke terlama.
- Setiap item daftar menampilkan judul, tanggal meeting, dan ringkasan singkat isi.
- Pengguna dapat mengklik salah satu catatan untuk melihat detail lengkapnya.

## Sub-fitur: Cari Catatan Meeting

Menemukan notulen lama berdasarkan judul atau isi.

### Tujuan
Memungkinkan pengguna mencari catatan meeting lama berdasarkan kata kunci pada judul atau isi.

### Selesai bila
- Tersedia kolom pencarian di halaman daftar catatan meeting.
- Saat pengguna mengetik kata kunci, daftar catatan langsung menyaring yang judul atau isinya mengandung kata kunci tersebut.
- Jika tidak ada hasil yang cocok, muncul pesan "Tidak ada catatan ditemukan".

## Sub-fitur: Tautkan Tindak Lanjut

Menghubungkan tugas tindak lanjut dari rapat ke daftar tugas.

### Tujuan
Memungkinkan pengguna mengubah keputusan rapat menjadi tugas tindak lanjut yang terhubung ke daftar tugas.

### Selesai bila
- Pada halaman detail catatan meeting, tersedia opsi untuk menambahkan tindak lanjut dengan deskripsi dan tanggal jatuh tempo.
- Setelah disimpan, tindak lanjut muncul sebagai tugas di daftar tugas dan tertaut ke catatan meeting tersebut.
- Pada halaman detail catatan meeting, pengguna dapat melihat daftar tindak lanjut yang sudah dibuat beserta statusnya.

## Task

### 1. Buat halaman daftar catatan meeting tiruan

### 2. Buat halaman detail catatan meeting tiruan

### 3. Buat formulir catatan meeting baru tiruan

### 4. Tambahkan pencarian catatan pada daftar tiruan

### 5. Tampilkan dan tambah tindak lanjut pada catatan

### 6. Buat skema migrasi tabel catatan_meeting

### 7. Buat skema migrasi tabel tindak_lanjut

### 8. Buat API CRUD catatan meeting

### 9. Buat API pencarian catatan meeting

### 10. Buat API tindak lanjut catatan meeting

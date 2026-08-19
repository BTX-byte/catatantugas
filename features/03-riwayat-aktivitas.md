# Riwayat Aktivitas

Mencatat semua aktivitas dan perubahan agar mudah ditelusuri kembali.

## Spesifikasi

### Tujuan
Mencatat semua aktivitas dan perubahan secara otomatis agar pengguna dapat menelusuri kembali apa pun yang terjadi pada data mereka.

### Selesai bila
- Setiap aksi penting (tambah, ubah, selesaikan, hapus) pada tugas, meeting, atau keluhan otomatis tercatat dalam riwayat beserta waktu kejadiannya.
- Pengguna dapat membuka halaman "Riwayat Aktivitas" dan melihat daftar aktivitas berurutan dari terbaru ke terlama.
- Daftar aktivitas menampilkan keterangan yang mudah dipahami (misalnya "Tugas 'Beli bahan' selesai") beserta tanggal dan jam.
- Pengguna dapat mencari dan menyaring riwayat sesuai kebutuhan.
- Pengguna dapat mengunduh riwayat untuk disimpan atau dibagikan.

## Sub-fitur: Lihat Riwayat Lengkap

Menampilkan semua catatan aktivitas sesuai urutan waktu.

### Tujuan
Menampilkan semua catatan aktivitas sesuai urutan waktu agar pengguna mudah melihat perkembangan data.

### Selesai bila
- Halaman Riwayat Aktivitas menampilkan semua aktivitas milik pengguna secara berurutan dari yang terbaru di atas.
- Setiap entri riwayat menampilkan aksi, objek terkait (misalnya judul tugas), dan waktu kejadian dalam format yang mudah dibaca.
- Daftar dapat dimuat lebih banyak jika riwayatnya panjang, tanpa kehilangan urutan.

## Sub-fitur: Cari Aktivitas

Mencari catatan lama berdasarkan kata kunci tertentu.

### Tujuan
Membantu pengguna menemukan catatan lama dengan cepat memakai kata kunci.

### Selesai bila
- Tersedia kotak pencarian di halaman Riwayat Aktivitas yang menyaring daftar saat pengguna mengetik kata kunci.
- Pencarian mencakup teks aksi dan objek terkait (misalnya judul tugas, judul meeting, atau judul keluhan).
- Jika tidak ada hasil, muncul pesan jelas seperti "Tidak ada aktivitas yang cocok".

## Sub-fitur: Filter Berdasarkan Tanggal

Menyaring riwayat berdasarkan hari, minggu, atau bulan.

### Tujuan
Menyaring riwayat berdasarkan rentang waktu tertentu agar mudah fokus pada aktivitas hari, minggu, atau bulan tertentu.

### Selesai bila
- Pengguna dapat memilih opsi filter preset: Hari Ini, 7 Hari Terakhir, dan 30 Hari Terakhir.
- Pengguna juga dapat memilih rentang tanggal kustom (tanggal mulai dan selesai) bila diperlukan.
- Filter diterapkan langsung pada daftar riwayat dan indikator filter aktif terlihat jelas.

## Sub-fitur: Ekspor Riwayat

Mengunduh riwayat agar bisa disimpan atau dibagikan.

### Tujuan
Mengunduh riwayat aktivitas sebagai berkas agar bisa disimpan atau dibagikan ke pihak lain.

### Selesai bila
- Terdapat tombol "Ekspor" di halaman Riwayat Aktivitas.
- Saat diklik, sistem mengunduh berkas berisi seluruh riwayat yang sedang ditampilkan (termasuk filter aktif) dalam format umum seperti CSV atau teks.
- Berkas yang diunduh dapat dibuka di aplikasi spreadsheet atau editor teks biasa dan isinya sesuai dengan yang terlihat di aplikasi.

## Task

### 1. Buat halaman Riwayat Aktivitas dengan data tiruan

### 2. Tambahkan fitur muat lebih banyak pada daftar riwayat

### 3. Tambahkan pencarian aktivitas berdasarkan kata kunci

### 4. Tambahkan filter tanggal preset dan kustom

### 5. Tambahkan tombol ekspor riwayat ke CSV

### 6. Buat model dan migrasi tabel aktivitas

### 7. Buat API riwayat dengan pencarian, filter, dan paginasi

### 8. Buat API ekspor riwayat ke CSV

### 9. Catat aktivitas tambah/ubah/selesai/hapus pada modul tugas

### 10. Catat aktivitas tambah/ubah/selesai/hapus pada meeting dan keluhan

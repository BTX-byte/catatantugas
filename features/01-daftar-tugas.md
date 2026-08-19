# Daftar Tugas

Tempat utama mencatat dan melihat semua tugas harian agar tidak ada yang terlewat.

## Spesifikasi

### Tujuan
Tempat utama bagi pengguna untuk mencatat dan melihat semua tugas harian dalam satu aplikasi, sehingga tidak ada tugas yang terlewat.

### Selesai bila
- Pengguna dapat melihat halaman utama berisi daftar tugas hari ini dan semua tugas yang belum selesai.
- Pengguna dapat menambah tugas baru melalui kolom input dan tombol "Tambah".
- Tugas yang selesai dapat ditandai dan langsung terlihat perbedaannya di daftar.
- Ringkasan progres harian menampilkan jumlah tugas selesai dan belum selesai hari ini.
- Pengguna dapat mengedit atau menghapus tugas yang sudah tidak relevan.

## Sub-fitur: Tambah Tugas

Mencatat tugas baru dengan cepat supaya langsung tersimpan rapi.

### Tujuan
Mencatat tugas baru dengan cepat agar langsung tersimpan rapi.

### Selesai bila
- Ada kolom input untuk menulis judul tugas dan tombol "Tambah" di halaman utama.
- Setelah menekan "Tambah", tugas baru muncul di daftar tugas tanpa perlu memuat ulang halaman.
- Tugas baru tersimpan dan muncul dengan status belum selesai.

## Sub-fitur: Tandai Selesai

Menandai tugas yang sudah dikerjakan agar progres terlihat.

### Tujuan
Menandai tugas yang sudah dikerjakan agar progres terlihat jelas.

### Selesai bila
- Setiap tugas memiliki kotak centang atau tombol tandai selesai.
- Saat ditandai, tugas berpindah ke bagian "Selesai" atau tampil dengan coretan/status selesai.
- Jumlah tugas selesai pada ringkasan progres harian bertambah.

## Sub-fitur: Lihat Progres Harian

Menampilkan ringkasan tugas selesai dan belum selesai hari ini.

### Tujuan
Menampilkan ringkasan tugas selesai dan belum selesai hari ini agar pengguna tahu perkembangan harian.

### Selesai bila
- Di bagian atas halaman utama tampil ringkasan seperti "X selesai, Y belum selesai" untuk hari ini.
- Ringkasan diperbarui otomatis saat tugas ditandai selesai atau ditambah.
- Jika semua tugas hari ini selesai, muncul indikator/teks yang menunjukkan pencapaian (misal "Semua tugas hari ini selesai").

## Sub-fitur: Edit dan Hapus Tugas

Mengubah atau menghapus tugas yang sudah tidak relevan.

### Tujuan
Mengubah atau menghapus tugas yang sudah tidak relevan agar daftar tetap akurat.

### Selesai bila
- Setiap tugas memiliki tombol edit dan hapus.
- Edit memungkinkan mengubah judul/deskripsi tugas dan perubahannya langsung tersimpan.
- Hapus memunculkan konfirmasi lalu tugas hilang dari daftar.

## Task

### 1. Bangun layout halaman utama dengan data tiruan

### 2. Buat input dan tombol tambah tugas

### 3. Tambahkan toggle tanda selesai pada tugas

### 4. Buat ringkasan progres harian dengan indikator selesai

### 5. Buat modal edit tugas

### 6. Tambahkan konfirmasi hapus tugas

### 7. Buat skema tabel tugas dan migrasi

### 8. Buat endpoint POST untuk menambah tugas

### 9. Buat endpoint PATCH untuk menandai selesai

### 10. Buat endpoint PUT untuk mengedit tugas

### 11. Buat endpoint DELETE untuk menghapus tugas

### 12. Buat endpoint GET ringkasan progres harian

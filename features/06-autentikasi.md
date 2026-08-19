# Autentikasi

Mengamankan data pribadi dengan akun pengguna, login, dan logout.

## Spesifikasi

### Tujuan
Mengamankan data pribadi pengguna dengan menyediakan pendaftaran akun, masuk, dan keluar yang aman, sehingga setiap orang hanya bisa mengakses datanya sendiri.

### Selesai bila
- Pengguna baru bisa membuat akun, pengguna lama bisa masuk, dan semua pengguna bisa keluar kapan saja.
- Data setiap akun hanya dapat diakses setelah masuk; pengguna yang belum masuk akan dialihkan ke halaman masuk.
- Kata sandi disimpan dan diproses secara aman, tidak pernah ditampilkan sebagai teks biasa.
- Pendaftaran, masuk, dan keluar berjalan tanpa error dan menampilkan pesan yang jelas bila ada kesalahan.

## Sub-fitur: Daftar Akun

Membuat akun baru untuk menyimpan data secara pribadi.

### Tujuan
Memungkinkan pengguna baru membuat akun pribadi dengan mengisi data dasar agar datanya tersimpan aman dan terpisah dari pengguna lain.

### Selesai bila
- Pengguna dapat mengisi formulir nama, email, dan kata sandi, lalu menekan tombol 'Daftar' untuk membuat akun.
- Setelah berhasil mendaftar, pengguna langsung masuk ke aplikasi dan melihat halaman utama.
- Jika email sudah terdaftar, aplikasi menampilkan pesan kesalahan dan tetap di halaman pendaftaran.

## Sub-fitur: Login dan Logout

Masuk dan keluar dari akun dengan aman.

### Tujuan
Memungkinkan pengguna yang sudah memiliki akun untuk masuk kembali ke aplikasi dan keluar dengan aman.

### Selesai bila
- Pengguna dapat masuk menggunakan email dan kata sandi yang benar; jika salah, muncul pesan error yang jelas.
- Setelah masuk, pengguna melihat halaman utama dengan data miliknya; setelah keluar, data tersebut tidak bisa diakses tanpa masuk lagi.
- Tombol keluar mudah ditemukan (misalnya di menu profil) dan langsung mengakhiri sesi.

## Sub-fitur: Atur Ulang Kata Sandi

Memulihkan akun jika lupa kata sandi.

### Tujuan
Memberi cara aman bagi pengguna yang lupa kata sandi untuk memulihkan akun melalui email.

### Selesai bila
- Pengguna dapat meminta pengaturan ulang kata sandi dengan memasukkan email yang terdaftar.
- Sistem mengirim tautan pengaturan ulang ke email tersebut; tautan hanya berlaku untuk sementara dan sekali pakai.
- Pengguna bisa membuat kata sandi baru melalui tautan tersebut, lalu masuk dengan kata sandi baru; tautan yang tidak valid menampilkan pesan error.

## Task

### 1. Bangun halaman login dan layout utama

### 2. Buat halaman daftar akun dengan formulir

### 3. Buat halaman lupa kata sandi dengan email

### 4. Buat halaman reset kata sandi dengan token

### 5. Buat komponen tombol logout di menu profil

### 6. Buat penjaga rute untuk halaman terproteksi

### 7. Buat model pengguna dan migrasi database

### 8. Buat endpoint registrasi untuk membuat akun

### 9. Buat endpoint login untuk validasi sesi

### 10. Buat endpoint logout untuk mengakhiri sesi

### 11. Buat endpoint minta reset kata sandi

### 12. Buat endpoint reset kata sandi dengan token

### 13. Buat middleware autentikasi untuk melindungi endpoint

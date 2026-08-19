# PRD — Project Requirements Document

## 1. Overview

Saat ini banyak orang mengalami masalah catatan yang tersebar di banyak tempat—ada di buku, aplikasi catatan, chat, atau email—sehingga sering tercecer, log aktivitas tidak tersimpan rapi, dan beberapa masalah atau tugas bisa terlewat begitu saja.

Aplikasi ini adalah solusi **satu aplikasi web terpadu** untuk mengelola pekerjaan harian secara lebih rapi. Di dalamnya pengguna bisa:

- Mencatat dan memantau **daftar tugas** harian.
- Mendapat **pengingat otomatis** agar tugas dan janji tidak terlewat.
- Membuat **catatan meeting** beserta tindak lanjutnya.
- Mencatat dan memantau **penanganan keluhan**.
- Melihat **riwayat aktivitas** lengkap untuk penelusuran.

Tujuan utamanya adalah membantu pengguna bekerja lebih teratur, tidak ada hal yang terlewat, dan semua informasi tersimpan rapi di satu tempat.

## 2. Requirements

- Aplikasi berbasis web yang bisa diakses dari browser di komputer maupun ponsel.
- Data setiap pengguna tersimpan secara pribadi dan aman (dengan autentikasi).
- Pengguna dapat mencatat tugas baru dengan cepat dan melihat progres harian.
- Aplikasi mengirimkan pengingat otomatis sesuai waktu yang ditentukan.
- Semua aktivitas dan perubahan tercatat dalam riwayat yang bisa dicari, disaring, dan diekspor.
- Pengguna bisa membuat, mencari, dan mengelola catatan meeting.
- Keluhan dapat dicatat, dipantau statusnya, dan diperbarui tindak lanjutnya.
- Desain antarmuka sederhana, mudah dipahami orang non-teknis, dan nyaman digunakan setiap hari.

## 3. Core Features

### Fase 1 — Daftar Tugas
- **Daftar Tugas** — Tempat utama mencatat dan melihat semua tugas harian agar tidak ada yang terlewat.
  - **Tambah Tugas** — Mencatat tugas baru dengan cepat supaya langsung tersimpan rapi.
  - **Tandai Selesai** — Menandai tugas yang sudah dikerjakan agar progres terlihat.
  - **Lihat Progres Harian** — Menampilkan ringkasan tugas selesai dan belum selesai hari ini.
  - **Edit dan Hapus Tugas** — Mengubah atau menghapus tugas yang sudah tidak relevan.

### Fase 2 — Fitur Pendukung Pengelolaan

#### Pengingat Otomatis
- **Pengingat Otomatis** — Memberi notifikasi otomatis agar tugas dan janji tidak terlewat.
  - **Atur Waktu Pengingat** — Menentukan jam atau tanggal pengingat untuk setiap tugas.
  - **Notifikasi di Aplikasi** — Menerima pemberitahuan di dalam aplikasi saat waktunya tiba.
  - **Ulangi Pengingat** — Mengulang pengingat secara otomatis untuk tugas rutin.

#### Riwayat Aktivitas
- **Riwayat Aktivitas** — Mencatat semua aktivitas dan perubahan agar mudah ditelusuri kembali.
  - **Lihat Riwayat Lengkap** — Menampilkan semua catatan aktivitas sesuai urutan waktu.
  - **Cari Aktivitas** — Mencari catatan lama berdasarkan kata kunci tertentu.
  - **Filter Berdasarkan Tanggal** — Menyaring riwayat berdasarkan hari, minggu, atau bulan.
  - **Ekspor Riwayat** — Mengunduh riwayat agar bisa disimpan atau dibagikan.

#### Catatan Meeting
- **Catatan Meeting** — Membuat dan menyimpan notulen rapat agar hasil diskusi tidak hilang.
  - **Buat Catatan Baru** — Mencatat agenda, poin penting, dan keputusan rapat.
  - **Daftar Catatan Meeting** — Melihat semua catatan rapat dalam satu tempat.
  - **Cari Catatan Meeting** — Menemukan notulen lama berdasarkan judul atau isi.
  - **Tautkan Tindak Lanjut** — Menghubungkan tugas tindak lanjut dari rapat ke daftar tugas.

#### Penanganan Keluhan
- **Penanganan Keluhan** — Mencatat dan memantau keluhan agar tidak ada masalah yang terlewat.
  - **Catat Keluhan Baru** — Menyimpan keluhan dengan deskripsi dan tanggal kejadian.
  - **Lihat Status Keluhan** — Menampilkan status keluhan seperti baru, diproses, atau selesai.
  - **Perbarui Tindak Lanjut** — Mencatat langkah penanganan yang sudah dilakukan.
  - **Riwayat Keluhan** — Melihat semua keluhan lama agar mudah ditelusuri.

### Fase 3 — Autentikasi
- **Autentikasi** — Mengamankan data pribadi dengan akun pengguna, login, dan logout.
  - **Daftar Akun** — Membuat akun baru untuk menyimpan data secara pribadi.
  - **Login dan Logout** — Masuk dan keluar dari akun dengan aman.
  - **Atur Ulang Kata Sandi** — Memulihkan akun jika lupa kata sandi.

### Fase 4 — Pengaturan
- **Pengaturan** — Menyesuaikan preferensi aplikasi sesuai kebutuhan pengguna.
  - **Atur Profil** — Mengubah nama dan informasi dasar akun.
  - **Atur Notifikasi** — Menyalakan atau mematikan jenis pengingat yang diinginkan.
  - **Kelola Data** — Mencadangkan atau menghapus data akun.

## 4. User Flow

Berikut perjalanan pengguna dalam aplikasi:

1. **Pendaftaran & Masuk**  
   Pengguna baru membuat akun, lalu masuk dengan email dan kata sandi. Setelah masuk, pengguna sampai di halaman utama.

2. **Mencatat & Mengelola Tugas Harian**  
   Di halaman utama, pengguna mengetik tugas baru lalu menekan tombol "Tambah". Tugas muncul di daftar. Pengguna bisa mencentang tugas sebagai selesai, mengedit, atau menghapusnya. Ringkasan progres harian otomatis terlihat di bagian atas.

3. **Mengatur Pengingat**  
   Saat membuat atau mengedit tugas, pengguna bisa mengatur waktu pengingat. Saat waktunya tiba, muncul notifikasi di dalam aplikasi. Jika tugas rutin, pengguna bisa mengaktifkan pengingat berulang.

4. **Membuat Catatan Meeting**  
   Pengguna membuka menu "Meeting", menekan "Buat Catatan Baru", lalu mengisi judul, agenda, poin penting, dan keputusan rapat. Jika ada tindak lanjut, pengguna bisa langsung membuat tautan ke daftar tugas.

5. **Mencatat & Memantau Keluhan**  
   Pengguna membuka menu "Keluhan" dan mencatat keluhan baru dengan deskripsi serta tanggal. Status awal adalah "baru". Pengguna bisa mengubah status dan menambahkan catatan perkembangan hingga keluhan selesai.

6. **Melihat Riwayat & Progres**  
   Pengguna bisa membuka "Riwayat Aktivitas" untuk melihat semua perubahan yang pernah terjadi. Riwayat bisa dicari, disaring berdasarkan tanggal, dan diekspor menjadi file untuk disimpan atau dibagikan.

7. **Pengaturan Akun**  
   Pengguna dapat mengubah profil, mengatur preferensi notifikasi, atau menghapus data akun melalui menu Pengaturan.

## 5. Architecture

Aplikasi menggunakan arsitektur **full-stack web sederhana**:

- **Frontend dan Backend** berada dalam satu aplikasi Next.js.
- **Database** menyimpan semua data pengguna.
- **Autentikasi** dikelola dengan Better Auth.
- **Sistem pengingat** berjalan terjadwal di latar belakang dan menampilkan notifikasi di dalam aplikasi saat pengguna membukanya.

Berikut alur kerja sistem secara umum:

```mermaid
flowchart TD
    Pengguna[Pengguna] -->|Buka Aplikasi| Web[Next.js Frontend]
    Web -->|Login / Daftar| Auth[Better Auth]
    Auth --> DB[(Database)]
    Web -->|Simpan / Ambil Data| API[Server Actions / API]
    API --> DB
    API --> Log[Catat ke Riwayat Aktivitas]
    Scheduler[Penjadwal Pengingat] -->|Cek tugas yang waktunya tiba| DB
    Scheduler -->|Kirim notifikasi| Notif[Notifikasi di Aplikasi]
    Notif --> Pengguna
```

Alur ini menjaga setiap data tetap tercatat rapi, dan pengguna selalu melihat informasi yang sama di semua perangkat karena disimpan di satu database.

## 6. Database Schema

Database menyimpan data sebagai berikut:

| Tabel | Kegunaan |
|---|---|
| `users` | Data akun pengguna |
| `tasks` | Daftar tugas pengguna |
| `reminders` | Pengingat untuk tugas |
| `activity_logs` | Riwayat semua aktivitas pengguna |
| `meetings` | Catatan meeting |
| `meeting_action_items` | Tindak lanjut dari meeting |
| `complaints` | Keluhan yang dicatat pengguna |
| `complaint_updates` | Perkembangan penanganan keluhan |

Berikut hubungan antar tabel:

```mermaid
erDiagram
    users ||--o{ tasks : "memiliki"
    users ||--o{ reminders : "memiliki"
    users ||--o{ activity_logs : "menghasilkan"
    users ||--o{ meetings : "membuat"
    users ||--o{ complaints : "mencatat"

    tasks ||--o{ reminders : "memiliki"
    tasks ||--o{ meeting_action_items : "menjadi tindak lanjut"

    meetings ||--o{ meeting_action_items : "memiliki"

    complaints ||--o{ complaint_updates : "memiliki"

    users {
        id integer PK
        name text
        email text
        password_hash text
        created_at timestamp
    }

    tasks {
        id integer PK
        user_id integer FK
        title text
        description text
        status text
        due_date timestamp
        completed_at timestamp
        created_at timestamp
        updated_at timestamp
    }

    reminders {
        id integer PK
        task_id integer FK
        user_id integer FK
        remind_at timestamp
        repeat_interval text
        created_at timestamp
    }

    activity_logs {
        id integer PK
        user_id integer FK
        action text
        entity_type text
        entity_id integer
        metadata text
        created_at timestamp
    }

    meetings {
        id integer PK
        user_id integer FK
        title text
        meeting_date timestamp
        agenda text
        notes text
        decisions text
        created_at timestamp
    }

    meeting_action_items {
        id integer PK
        meeting_id integer FK
        task_id integer FK
        description text
        due_date timestamp
        status text
        created_at timestamp
    }

    complaints {
        id integer PK
        user_id integer FK
        title text
        description text
        status text
        created_at timestamp
        updated_at timestamp
    }

    complaint_updates {
        id integer PK
        complaint_id integer FK
        note text
        status_change text
        created_at timestamp
    }
```

## 7. Tech Stack

Karena teknologi belum ditentukan, berikut rekomendasi default yang sederhana, modern, dan mudah dikembangkan:

- **Frontend & Backend:** Next.js — satu aplikasi untuk tampilan dan logika server.
- **Styling:** Tailwind CSS — memudahkan desain antarmuka yang rapi dan responsif.
- **Komponen UI:** shadcn/ui — komponen siap pakai yang konsisten dan mudah disesuaikan.
- **Database:** SQLite — database ringan yang cocok untuk aplikasi skala kecil hingga menengah.
- **ORM:** Drizzle ORM — memudahkan pengelolaan tabel dan query database.
- **Autentikasi:** Better Auth — menangani pendaftaran, login, logout, dan pemulihan kata sandi.
- **Deployment:** Vercel atau platform Node.js sejenis.
- **Pengingat otomatis:** Penjadwal bawaan (seperti cron job) yang berjalan berkala untuk memeriksa pengingat yang sudah waktunya tiba dan mengirim notifikasi di aplikasi.

Dengan stack ini, aplikasi tetap ringan, cepat dikembangkan, dan mudah dipelihara untuk kebutuhan pengelolaan tugas, keluhan, pengingat, dan catatan meeting dalam satu tempat.
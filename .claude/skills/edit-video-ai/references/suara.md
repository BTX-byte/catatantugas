# Aturan suara

1. **Suara orang selalu menang.** Musik dan bunyi turun sendiri saat ada yang bicara. Kalau `suara.py` menyebut kata yang tertutup, geser bunyinya ke sela kata, baru sesudah itu pelankan.
2. **Bunyi mengikuti gambar.** Tiap benda atau kata besar yang mendarat punya bunyi di detik yang sama. Bunyi tanpa gambar terasa salah tempel.
3. **Pukulan besar jarang.** Tiga sampai enam per 30 detik. Sisanya bunyi kecil.
4. **Musik berganti bersama babaknya**, bukan tiap kalimat.
5. **Diam itu efek.** Musik berhenti setengah detik sebelum kalimat terpenting lebih kuat dari bunyi apa pun.
6. **Lagu tren jangan dicampur ke video.** Lebih aman kalau pengguna memilihnya di Instagram atau TikTok saat memposting. Buat videonya tanpa musik, dan sebutkan detik potongannya.

## Menulis suara.json

Taruh di `PROYEK/suara.json`, lalu `uv run "$S/suara.py" PROYEK`. Waktunya detik video jadi, atau kata yang diucapkan (`"gratis"`, `"gratis#2"`, `"gratis+0.4"`).

```json
{
  "musik": [
    { "gaya": "gelap", "dari": 0, "sampai": 9.1 },
    { "gaya": "terang", "dari": 9.1 }
  ],
  "bunyi": [
    [0, "impact-short"],
    [9.0, "whoosh-tight", -3],
    [12.4, "ketik", 0, 1.2]
  ]
}
```

Tiap bunyi: `[waktu, nama, tambahan dB, lama]`, dua yang terakhir boleh dikosongkan. Kerasnya sudah disamakan terhadap suara orang, jadi mulai tanpa tambahan.

`musik`: `santai`, `semangat`, `gelap`, `terang`, `hangat`, `petik`. Boleh ditambah `tempo`, `db`, `masuk`, dan `keluar` (detik). Lagu milik pengguna: `{ "file": "lagu.mp3", "mulai": 31.5, "dari": 0 }`, `mulai` = detik di lagunya. Tanpa musik: `"musik": []`.

## Memilih bunyi

| Kejadian di layar | Nama |
|---|---|
| Kata kunci mendarat | `impact-short`, `impact-punch`, `impact-deep` |
| Adegan berpindah, kamera menyapu | `whoosh-tight`, `whoosh-short`, `swish-*`, `swipe-*` |
| Tarikan sebelum momen besar | `naik` di detik momennya |
| Dunia jadi gelap | `turun` |
| Benda diletakkan | `land-wood`, `land-phone`, `land-book` |
| Daftar bertambah, kartu muncul | `pop-soft`, `pop-small`, `tick-ui` |
| Klik, tombol, mengetik | `click-soft`, `toggle-*`, `ketik` |
| Notifikasi | `notify-ding`, `notify-tine` |
| Harga, uang | `kasir`, `coins-handful` |
| Stempel, foto | `cap`, `jepret` |
| Salah, bahaya | `salah`, `alarm` |
| Berhasil, penutup | `confirm-*`, `ding-end`, `bell-small` |

Daftar lengkap: `uv run "$S/suara.py" --daftar`.

## Suara orangnya

Dibersihkan otomatis oleh `susun.py`: dengung dibuang, keras pelannya diratakan, derau ditekan. `--vokal asli` untuk membiarkannya, `--vokal tanpa` untuk membuangnya. Video jadi dirender di -14 LUFS, ukuran yang dipakai YouTube, TikTok, dan Instagram.

Kamu tidak bisa mendengar hasilnya, jadi andalkan peringatan kata tertutup dan angka dari `lihat.py --hasil`, lalu minta pengguna mendengarkan sekali pakai earphone.

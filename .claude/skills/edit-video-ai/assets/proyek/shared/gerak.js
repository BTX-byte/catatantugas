/* Komponen gerak untuk adegan mosio. Muat di akhir <body>, sesudah /shared/kata.js.
   Tiap elemen cukup diberi class dan data-saat; waktunya detik video, atau kata yang diucapkan ("buka", "harga#2", "buka+0.2").
   Semua gerak dihitung murni dari waktu, jadi frame mana pun bisa digambar kapan saja dengan hasil yang sama.
   Daftar lengkap: references/gerak.md di folder skill edit-video-ai. */
(() => {
  "use strict";
  const M = window.__mosio;
  const FPS = M.fps;
  const D = FPS / 30; // hitungan di bawah memakai frame 30 fps
  const B = document.body;
  const MULAI = parseFloat(B.dataset.mulai || 0);
  const semua = (s) => [...document.querySelectorAll(s)];
  const id = (el) => el?.closest?.("[data-mosio-id]")?.dataset.mosioId;
  const salah = (pesan, el) => M.fail("E_GERAK", `${pesan}${el ? ` (${el.className || el.tagName})` : ""}`, id(el));
  const buat = (nama, kelas, isi) => Object.assign(document.createElement(nama), { className: kelas || "", innerHTML: isi || "" });

  /* ---------- hitungan gerak ---------- */
  const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const maju = (f, a, b) => jepit((f - a) / (b - a)); // 0 sebelum a, 1 sesudah b
  const antara = (a, b, t) => a + (b - a) * t;
  const mendarat = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)); // yang MASUK: cepat lalu halus
  const lepas = (t) => t ** 3; // yang KELUAR: makin cepat
  const kubus = (t) => 1 - (1 - t) ** 3;
  const mental = (t, s = 1.6) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2; // kelewat sedikit lalu balik
  const denyut = (f, saat, naik = 2 * D, turun = 9 * D) => (f < saat ? 0 : f < saat + naik ? (f - saat) / naik : Math.exp(-(f - saat - naik) / turun));
  const ayun = (f, saat, besar, periode = 22 * D, redam = 20 * D) => (f < saat ? besar : besar * Math.exp(-(f - saat) / redam) * Math.cos(((f - saat) / periode) * Math.PI * 2));
  const pindah = (p) => { // kamera dan benda yang PINDAH: pelan, cepat, pelan (bezier .6, 0, .14, 1)
    if (p <= 0 || p >= 1) return jepit(p);
    let [a, b] = [0, 1];
    for (let i = 0; i < 24; i++) {
      const t = (a + b) / 2;
      if (3 * (1 - t) ** 2 * t * 0.6 + 3 * (1 - t) * t * t * 0.14 + t ** 3 < p) a = t; else b = t;
    }
    const t = (a + b) / 2;
    return 3 * (1 - t) * t * t + t ** 3;
  };
  const utuh = (f) => Math.ceil(f - 1e-4); // satu nilai per frame, juga di dalam motion blur

  /* ---------- waktu ---------- */
  const polos = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");
  const KATA = (window.KATA?.words || window.KATA || []).map((k) => ({ teks: polos(k.text), dari: k.start ?? k.start_s, sampai: k.end ?? k.end_s }));
  const ADA = KATA.filter((k) => k.dari >= MULAI - 0.3);
  /** Detik video dari "4.2", "buka", "harga#2" (yang kedua di adegan ini), atau "buka+0.3". */
  const detikVideo = (v, el) => {
    const s = String(v ?? "").trim();
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return parseFloat(s);
    const m = /^(.+?)(?:#(\d+))?([+-]\d*\.?\d+)?$/.exec(s);
    const k = m && ADA.filter((x) => x.teks === polos(m[1]))[(m[2] || 1) - 1];
    if (!k) { salah(`waktu "${s}": kata itu tidak diucapkan sesudah detik ${MULAI} di shared/kata.js`, el); return MULAI; }
    return k.dari + parseFloat(m[3] || 0);
  };
  /** Frame di dalam adegan ini. */
  const saat = (v, el) => (detikVideo(v, el) - MULAI) * FPS;
  const daftar = (s) => String(s).trim().split(/[\s,]+/);

  /* ---------- daftar yang digambar tiap frame ---------- */
  const TUGAS = [];
  const pada = (fn) => TUGAS.push(fn);
  const BLUR = [];
  /** Minta motion blur di antara dua frame. */
  const blur = (a, b) => BLUR.push([Math.max(0, a) / FPS, Math.max(0, b) / FPS]);
  const SENTAK = [];

  /* ---------- masuk dan keluar ---------- */
  const L = B.clientWidth, T = B.clientHeight;
  const GAYA = {
    naik: { lama: 9, y: 34, kabur: 14 },
    besar: { lama: 9, skala: 1.18, kabur: 18, blur: 4 },
    muncul: { lama: 13, skala: 0.6, blur: 4 },
    jatuh: { lama: 7, skala: 1.75, putar: 14, ease: kubus, blur: 7 },
    kartu: { lama: 14, y: 80, skala: 0.92, blur: 5 },
    turun: { lama: 14, y: -90, skala: 0.92, blur: 5 },
    kiri: { lama: 13, x: -L, blur: 6, buram: 9 },
    kanan: { lama: 13, x: L, blur: 6, buram: 9 },
    atas: { lama: 13, y: -T, blur: 6, buram: 9 },
    bawah: { lama: 13, y: T, blur: 6, buram: 9 },
    zoom: { lama: 13, skala: 1.16, blur: 5, buram: 9 },
    mundur: { lama: 13, skala: 2.6, blur: 6, buram: 9 },
    pudar: { lama: 9 },
    diam: { lama: 0 },
  };
  /** Memasang gerak masuk (dan keluar) ke satu elemen. a = frame kena, z = frame hilang. */
  const pasang = (el, a, z, nama, opsi = {}) => {
    const g = { ...GAYA[nama], ...opsi };
    if (!GAYA[nama]) return salah(`data-masuk="${nama}" tidak dikenal: ${Object.keys(GAYA).join(", ")}`, el);
    const [awal, lama] = [a - 1, (g.lama || 0.01) * D];
    const { x = 0, y = 0, skala = 1, putar = 0, kabur = 0, ease = mendarat, buram = 1.7 } = g;
    const dasar = getComputedStyle(el);
    const putar0 = parseFloat(el.dataset.putar || 0);
    if (dasar.rotate !== "none") salah("pakai data-putar, bukan CSS rotate", el);
    if (g.blur && awal > 0) blur(awal, awal + g.blur * D);
    if (el.dataset.sentak) SENTAK.push([a, parseFloat(el.dataset.sentak)]);
    pada((f) => {
      const ada = f >= awal - 1e-6 && f < z;
      el.style.visibility = ada ? "" : "hidden";
      if (!ada) return;
      const t = nama === "diam" ? 1 : ease(maju(f, awal, awal + lama));
      const q = z === Infinity ? 0 : lepas(maju(f, z - (g.keluar || 6) * D, z));
      const s = 1 - t;
      el.style.opacity = buram >= 9 ? 1 - q : jepit(t * buram) * (1 - q);
      el.style.translate = `${x * s}px ${y * s - 20 * q}px`;
      const besar = antara(skala, 1, t) * (g.susut ? 1 - q : 1) * (g.goyang && f > awal + lama ? 1 + 0.03 * Math.exp(-(f - awal - lama) / 4 / D) * Math.sin(((f - awal - lama) * 1.1) / D) : 1);
      el.style.scale = besar === 1 ? "" : besar;
      el.style.rotate = putar0 || putar ? `${putar0 + putar * s + (g.susut ? q * 30 : 0)}deg` : "";
      const b = kabur * s + (g.susut ? 0 : 12 * q);
      el.style.filter = b > 0.2 ? `blur(${b}px)` : "";
    });
  };
  const akhir = (el) => (el.dataset.sampai === undefined ? Infinity : saat(el.dataset.sampai, el));

  /* ---------- memecah teks ---------- */
  const pecah = (el, pola, kelas) => {
    const hasil = [];
    const jalan = (n) => {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 1) jalan(c);
        if (c.nodeType !== 3) continue;
        const isi = document.createDocumentFragment();
        for (const p of c.data.replace(/\s+/g, " ").split(pola)) {
          if (!p) continue;
          if (p === " ") { isi.append(" "); continue; }
          const s = buat("span", kelas);
          s.textContent = p;
          isi.append(s);
          hasil.push(s);
        }
        c.replaceWith(isi);
      }
    };
    jalan(el);
    return hasil;
  };
  /** Elemen yang hurufnya dipecah tetap terbaca oleh `mosio inspect`: ada teksnya sendiri (kosong, tanpa lebar), dan terhitung tampil sejak kata pertama. */
  const terbaca = (el, a, z) => {
    el.append("\u2060");
    pada((f) => { el.style.visibility = f >= a - 1 && f < z ? "" : "hidden"; });
  };
  /** Mencari kalimatnya di transkrip, lalu mengembalikan detik tiap kata. Kata yang tidak ketemu dibagi rata di antara tetangganya. */
  let terakhir = 0;
  const cariUcapan = (teks, el) => {
    const W = teks.map(polos);
    const minta = el.dataset.ucap ? detikVideo(el.dataset.ucap, el) - 0.05 : -1;
    const awal = minta < 0 ? terakhir : Math.max(0, ADA.findIndex((k) => k.dari >= minta));
    let baik = { n: 0 };
    for (let k = awal; k < Math.min(ADA.length, awal + 90); k++) {
      const pos = [];
      let [j, n] = [k, 0];
      for (const w of W) {
        const q = ADA.slice(j, j + 6).findIndex((x) => x.teks === w);
        if (!pos.length && q !== 0) break;
        if (q >= 0) { pos.push(j + q); j += q + 1; n++; } else pos.push(-1);
      }
      if (n > baik.n) baik = { n, pos, j };
    }
    if (baik.n < Math.max(1, W.length / 2)) { salah(`"${teks.join(" ")}" tidak ditemukan di ucapan. Samakan dengan shared/kata.js, atau pakai data-kata / data-saat`, el); return W.map(() => MULAI); }
    terakhir = baik.j;
    const d = baik.pos.map((p) => (p < 0 ? null : ADA[p].dari));
    return W.map((_, i) => {
      if (d[i] !== null) return d[i];
      let [a, b] = [i, i];
      while (a >= 0 && (d[a] ?? null) === null) a--;
      while (b < d.length && (d[b] ?? null) === null) b++;
      if (b >= d.length) return d[a] + 0.2 * (i - a);
      return antara(d[a], d[b], (i - a) / (b - a));
    });
  };

  for (const el of semua(".kalimat, [data-ucap], [data-kata]")) {
    const kata = pecah(el, /( )/, "kata");
    let w;
    if (el.dataset.kata) {
      w = daftar(el.dataset.kata).map((v) => detikVideo(v, el));
      if (w.length !== kata.length) salah(`data-kata berisi ${w.length} waktu, tapi kalimatnya ${kata.length} kata`, el);
    } else if (el.dataset.saat !== undefined) {
      const a = detikVideo(el.dataset.saat, el);
      w = kata.map((_, i) => a + i * parseFloat(el.dataset.jeda || 0.07));
    } else w = cariUcapan(kata.map((k) => k.textContent), el);
    const z = akhir(el);
    const samar = parseFloat(el.dataset.samar || 0); // sudah terbaca redup sejak awal, lalu menyala saat diucapkan
    terbaca(el, samar ? -99 : (Math.min(...w) - MULAI) * FPS, z);
    kata.forEach((k, i) => {
      const a = ((w[i] ?? w.at(-1)) - MULAI) * FPS;
      if (samar) pada((f) => { k.style.opacity = f >= z ? 0 : antara(samar, 1, mendarat(maju(f, a - 1, a + 8 * D))); });
      else pasang(k, a, z, el.dataset.masuk || "naik", el.dataset.masuk ? {} : { y: 24 });
    });
  }

  /* ---------- teks lain ---------- */
  for (const el of semua(".besar")) {
    if (!el.querySelector("span")) { const s = buat("span"); s.append(...el.childNodes); el.append(s); }
    el.append("\u2060");
  }
  for (const el of semua(".kosong")) {
    const a = saat(el.dataset.saat ?? MULAI, el), z = akhir(el);
    const panas = el.dataset.panas === undefined ? null : daftar(el.dataset.panas).map((v) => saat(v, el));
    const huruf = pecah(el, /(?:)/u, "huruf");
    terbaca(el, a, z);
    huruf.forEach((h, i) => {
      const m = a - 1 + i * 0.7 * D;
      pada((f) => {
        h.style.visibility = f >= a - 1 && f < z ? "" : "hidden";
        const t = mendarat(maju(f, m, m + 9 * D));
        const kedip = f < m + 10 * D && t > 0.05 && Math.floor(utuh(f) / D + i * 1.7) % 3 === 0 ? 0.45 : 1;
        h.style.opacity = jepit(t * 1.4) * kedip;
        h.style.translate = `0 ${(1 - t) * 60}px`;
        h.style.scale = antara(1.14, 1, t);
        if (!panas) return;
        const p = jepit(panas.reduce((n, s) => n + denyut(f, s, 3 * D, 16 * D), 0));
        h.style.color = `rgb(255 58 46 / ${0.16 * p})`;
        h.style.webkitTextStrokeColor = p > 0.04 ? "#FF4A3C" : "";
      });
    });
  }
  const LEBAR = new Map(); // tulisan terpanjang tiap .angka, untuk mengecilkannya di bawah
  for (const el of semua(".angka")) {
    const m = /^([^\d]*)([\d.,]*\d)(.*)$/s.exec(el.textContent.trim());
    if (!m) { salah("isi .angka harus ada angkanya, misalnya 1,5 jam", el); continue; }
    const [, depan, tulis, belakang] = m;
    const desimal = /,(\d+)$/.exec(tulis)?.[1].length || 0;
    const ke = parseFloat(tulis.replace(/\./g, "").replace(",", "."));
    const bentuk = new Intl.NumberFormat("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal, useGrouping: tulis.includes(".") });
    const a = saat(el.dataset.saat ?? MULAI, el), z = akhir(el), lama = parseFloat(el.dataset.lama || 0.87) * FPS, dari = parseFloat(el.dataset.dari || 0);
    el.textContent = depan + tulis + belakang;
    const teks = el.firstChild;
    LEBAR.set(el, [teks, [teks.data, depan + bentuk.format(dari) + belakang].sort((x, y) => y.length - x.length)[0]]);
    pada((f) => {
      el.style.visibility = f >= a - 1 && f < z ? "" : "hidden";
      el.style.opacity = maju(f, a - 1, a + 3 * D);
      const t = maju(utuh(f), a, a + lama);
      teks.data = depan + (t >= 1 ? tulis : bentuk.format(antara(dari, ke, mendarat(t)))) + belakang;
    });
  }
  for (const el of semua(".ketik")) {
    const isi = [...el.textContent], a = saat(el.dataset.saat ?? MULAI, el), lama = parseFloat(el.dataset.lama || isi.length * 0.055) * FPS, z = akhir(el);
    el.textContent = "";
    const [tampil, garis, sisa] = [document.createTextNode(""), buat("i"), buat("span")];
    sisa.style.visibility = "hidden";
    if (el.dataset.kursor === "0") garis.style.display = "none";
    el.append(tampil, garis, sisa);
    pada((f) => {
      const n = utuh(f), k = Math.floor(isi.length * maju(n, a, a + lama));
      el.style.visibility = n < z ? "" : "hidden";
      tampil.data = isi.slice(0, k).join("");
      sisa.textContent = isi.slice(k).join("");
      garis.style.opacity = n >= a - 6 * D && (n < a + lama ? 1 : (n / D) % 20 < 12) ? 1 : 0;
    });
  }

  /* ---------- latar ---------- */
  const dasar = document.querySelector("body > .studio:not([data-saat], [data-sampai]), body > .gelap:not([data-saat], [data-sampai])");
  if (dasar) B.style.backgroundColor = getComputedStyle(dasar).backgroundColor; // `mosio inspect` mengukur kontras teks terhadap warna ini
  else document.documentElement.style.backgroundImage = "linear-gradient(transparent, transparent)"; // di atas video: kontrasnya dilihat sendiri di gambarnya
  for (const el of semua(".studio:not(.polos)")) {
    const s = buat("i", "cahaya"), geser = parseFloat(el.dataset.geser || 0);
    el.prepend(s);
    pada((f) => { const x = (((f / FPS + MULAI) * 30) % 900) * 0.5 - 120 + geser; s.style.translate = `${x}px ${x * 0.3}px`; }); // cahaya jendela bergeser pelan, menyambung antaradegan
  }
  for (const el of semua(".hanyut")) {
    const a = el.dataset.saat === undefined ? 0 : saat(el.dataset.saat, el), jauh = parseFloat(el.dataset.jauh || 0.05);
    pada((f) => { el.style.scale = 1 + jauh * (1 - Math.exp(-Math.max(0, f - a) / 110 / D)); });
  }
  for (const el of semua(".alarm")) {
    const s = daftar(el.dataset.saat).map((v) => saat(v, el));
    pada((f) => { el.style.opacity = jepit(s.reduce((n, a, i) => n + (i ? 0.8 : 1) * denyut(f, a, 3 * D, 16 * D), 0)); });
  }
  for (const el of semua(".kilat")) {
    const s = daftar(el.dataset.saat).map((v) => saat(v, el));
    pada((f) => { el.style.opacity = s.reduce((n, a) => n + (f < a || f > a + 7 * D ? 0 : 0.75 * Math.exp(-(f - a) / 1.8 / D)), 0); });
  }
  for (const el of semua(".sapu")) {
    const [sebelum, sesudah] = el.children, a = saat(el.dataset.saat, el), z = a + parseFloat(el.dataset.lama || 0.7) * FPS;
    if (!sesudah) { salah(".sapu butuh dua anak: sebelum dan sesudah", el); continue; }
    const sinar = el.appendChild(buat("div", "sinar"));
    pada((f) => {
      const t = maju(utuh(f), a, z), x = t * L; // satu langkah per frame, supaya garisnya tetap tajam
      sebelum.style.visibility = t < 1 ? "" : "hidden";
      sesudah.style.clipPath = t < 1 ? `inset(0 ${L - x}px 0 0)` : "";
      sinar.style.visibility = t > 0 && t < 1 ? "" : "hidden";
      sinar.style.translate = `${x - 260}px`;
    });
  }

  /* ---------- benda ---------- */
  const bungkus = (el, kelas) => { const d = buat("div", kelas); d.append(...el.childNodes); return d; };
  for (const el of semua(".benda")) {
    const gambar = el.querySelector("img"), bayang = el.dataset.bayang || "0.5";
    if (!gambar) { salah(".benda butuh <img> di dalamnya", el); continue; }
    if (bayang === "alas") el.prepend(buat("div", "alas"));
    else if (parseFloat(bayang) > 0) {
      const b = gambar.cloneNode();
      b.classList.add("rebah");
      b.removeAttribute("data-mosio-id");
      b.alt = "";
      el.prepend(b);
      const a = saat(el.dataset.saat ?? MULAI - 1, el) - 1, jatuh = (el.dataset.masuk || "jatuh") === "jatuh";
      pada((f) => { // bayangannya merapat saat bendanya mendarat
        const t = jatuh ? kubus(maju(f, a, a + 7 * D)) : 1;
        b.style.opacity = parseFloat(bayang) * antara(0.25, 1, t);
        b.style.translate = `${90 * (1 - t)}px ${150 * (1 - t)}px`;
      });
    }
  }
  for (const el of semua(".ponsel")) {
    const badan = buat("div", "badan");
    badan.append(bungkus(el, "layar"));
    el.append(badan);
    badan.style.transform = `scale(${parseFloat(el.dataset.tinggi || 1200) / 982}) rotateZ(${parseFloat(el.dataset.putar || 0)}deg) rotateY(${parseFloat(el.dataset.miring || 0)}deg)`;
    delete el.dataset.putar;
  }
  for (const el of semua(".jendela")) {
    const isi = bungkus(el, "isi"), palang = buat("div", "palang", "<i></i><i></i><i></i>");
    if (el.dataset.judul) { const s = buat("span"); s.textContent = el.dataset.judul; palang.append(s); }
    el.append(palang, isi);
  }
  for (const el of semua(".label-harga")) {
    const b = buat("b");
    b.append(...el.childNodes);
    const kode = el.dataset.kode !== undefined, kecil = el.dataset.kecil, tali = 90, bw = tali + (kode ? 206 : kecil ? 156 : 132);
    const garis = [["#15171C", 6], ["#F1F2F6", 3.6]].map(([c, w]) => `<path d="M-4 0C-14 ${tali * 0.35} -8 ${tali * 0.8} 0 ${tali + 4}M4 0C16 ${tali * 0.35} 9 ${tali * 0.8} 1 ${tali + 4}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`).join("");
    const batang = kode ? Array.from({ length: 19 }, (_, i) => `<rect x="${-41 + i * 4.4}" y="${tali + 144}" width="${[1.4, 2.8, 1.4, 2][(i * 7) % 4]}" height="36" fill="#15171C"/>`).join("") : "";
    el.innerHTML = `<svg width="220" height="390" viewBox="-110 0 220 390"><path d="M-66 ${tali + 8}L-30 ${tali - 24}H30L66 ${tali + 8}Q74 ${tali + 16} 74 ${tali + 28}V${bw - 16}Q74 ${bw} 58 ${bw}H-58Q-74 ${bw} -74 ${bw - 16}V${tali + 28}Q-74 ${tali + 16} -66 ${tali + 8}Z" fill="${el.dataset.kertas || "#F4F5F8"}"/><circle cy="${tali + 6}" r="9" fill="rgb(20 24 44 / .28)"/>${garis}${batang}</svg>`;
    el.append(b);
    if (kecil) { const s = buat("small"); s.textContent = kecil; el.append(s); }
    const a = saat(el.dataset.saat ?? MULAI - 1, el), z = akhir(el), besar = parseFloat(el.dataset.besar || 1), miring = parseFloat(el.dataset.miring || 3);
    if (el.dataset.sentak) SENTAK.push([a, parseFloat(el.dataset.sentak)]);
    if (a > 1) blur(a - 1, a + 5 * D);
    pada((f) => {
      el.style.visibility = f >= a - 1 && f < z ? "" : "hidden";
      el.style.transform = `translateY(${antara(-520, 0, mental(maju(f, a - 1, a + 8 * D), 1.1))}px) scale(${besar}) rotate(${miring + ayun(f, a + 6 * D, 20, 25 * D, 17 * D)}deg)`;
    });
  }
  for (const el of semua(".ceklis")) {
    const z = akhir(el);
    [...el.children].forEach((li, i) => {
      const teks = bungkus(li, "");
      li.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="currentColor"/><path d="M11 20.8l6.2 6.2L29.4 14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/></svg>';
      li.append(teks);
      const a = li.dataset.saat !== undefined ? saat(li.dataset.saat, li) : saat(el.dataset.saat ?? MULAI, el) + i * 8 * D;
      const [tanda, garis] = [li.firstChild, li.querySelector("path")];
      pada((f) => {
        const t = mendarat(maju(f, a - 1, a + 11 * D));
        li.style.visibility = f >= a - 1 && f < z ? "" : "hidden";
        li.style.opacity = jepit(t * 1.6);
        li.style.translate = `${-46 * (1 - t)}px`;
        tanda.style.scale = Math.max(0, mental(maju(f, a, a + 8 * D), 1.4));
        garis.style.strokeDashoffset = 1 - maju(f, a + 2 * D, a + 8 * D);
      });
    });
  }
  for (const el of semua(".batang")) {
    const baris = [...el.children], nilai = baris.map((b) => parseFloat(String(b.dataset.nilai).replace(",", "."))), besar = Math.max(...nilai);
    const a = saat(el.dataset.saat ?? MULAI, el), z = akhir(el);
    if (nilai.some(Number.isNaN)) { salah("tiap baris .batang butuh data-nilai", el); continue; }
    baris.forEach((b, i) => pada((f) => {
      const t = mendarat(maju(f, a + i * 4 * D, a + (22 + i * 4) * D));
      b.style.visibility = f >= a - 1 && f < z ? "" : "hidden";
      b.style.opacity = jepit(t * 2);
      b.style.setProperty("--isi", (nilai[i] * t) / besar);
    }));
  }

  /* ---------- rekaman di dalam halaman ---------- */
  for (const v of semua("video.klip")) {
    Object.assign(v, { muted: true, playsInline: true, preload: "auto" });
    let jalur;
    if (v.dataset.waktu) jalur = (window.WAKTU?.[v.dataset.waktu.trim()] ?? v.dataset.waktu).trim().split(/\s+/).map((p) => { const [a, b] = p.split(":"); return [saat(a, v), parseFloat(b)]; }); // detik video:detik klip
    else { const a = saat(v.dataset.saat ?? MULAI, v); jalur = [[a, parseFloat(v.dataset.dari || 0)], [a + 1e6, parseFloat(v.dataset.dari || 0) + (1e6 / FPS) * parseFloat(v.dataset.cepat || 1)]]; }
    if (jalur.flat().some(Number.isNaN)) { salah('data-waktu ditulis "detik video:detik klip", misalnya "3.2:0 5.1:1.9", atau "layar" kalau rekamannya disiapkan dengan susun.py --layar', v); continue; }
    v.dataset.start = "0";
    v.dataset.playbackRate = "0.000001"; // mosio menghitung waktunya dari data-media-start, yang diisi tiap frame di bawah
    pada((f) => {
      const n = utuh(f);
      let i = 1;
      while (i < jalur.length - 1 && n >= jalur[i][0]) i++;
      const [p, q] = [jalur[i - 1], jalur[i] ?? jalur[i - 1]];
      v.dataset.mediaStart = Math.max(0, antara(p[1], q[1], p === q ? 0 : maju(n, p[0], q[0])));
    });
  }
  /** .kamera: isi yang digeser dan dibesarkan di dalam .bidang, .jendela, atau .ponsel. Titiknya bagian isi (0-1) yang ditaruh di tengah. */
  const KAMERA = new Map();
  for (const el of semua(".kamera")) {
    const [w, h] = (el.dataset.ukuran || "").split("x").map(Number), rumah = el.parentElement;
    if (!w || !h) { salah('.kamera butuh data-ukuran isinya, misalnya "1920x1080"', el); continue; }
    const [RL, RT] = [rumah.clientWidth, rumah.clientHeight], muat = Math.max(RL / w, RT / h);
    el.style.width = `${w * muat}px`;
    el.style.height = `${h * muat}px`;
    const k = (el.dataset.jalur || `${MULAI} .5 .5 1`).split(";").filter((s) => s.trim()).map((s) => { const [t, x, y, z, cara] = s.trim().split(/[\s,]+/); return { f: saat(t, el), x: +x, y: +y, z: +z, lurus: cara === "lurus" }; });
    if (k.some((p) => !(p.z > 0) || Number.isNaN(p.x + p.y))) { salah('data-jalur .kamera ditulis "detik x y zoom; detik x y zoom lurus"', el); continue; }
    k.forEach((p, i) => { const s = k[i - 1]; if (s && !p.lurus && p.f - s.f < 45 * D && (Math.abs(p.z / s.z - 1) > 0.2 || Math.hypot(p.x - s.x, p.y - s.y) > 0.15)) blur(antara(s.f, p.f, 0.2), antara(s.f, p.f, 0.7)); });
    const tepi = (ruang, isi, t) => (isi <= ruang ? (ruang - isi) / 2 : jepit(ruang / 2 - t * isi, ruang - isi, 0));
    const hitung = (f) => {
      let i = 1;
      while (i < k.length - 1 && f >= k[i].f) i++;
      const [a, b] = [k[i - 1], k[i] ?? k[i - 1]], u = a === b ? 0 : maju(f, a.f, b.f), t = b.lurus ? u : pindah(u);
      const z = a.z * (b.z / a.z) ** t;
      return { z, x: tepi(RL, w * muat * z, antara(a.x, b.x, t)), y: tepi(RT, h * muat * z, antara(a.y, b.y, t)) };
    };
    KAMERA.set(el, hitung);
    pada((f) => { const s = hitung(f); el.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.z})`; el.style.setProperty("--z", s.z); });
  }

  /* ---------- tanda ---------- */
  const gores = (el, d, a, lama) => { // garis yang digambar dari ujung ke ujung
    el.innerHTML = `<svg><path d="${d}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1"/></svg>`;
    const p = el.querySelector("path"), z = akhir(el);
    pada((f) => { el.style.visibility = f > a && f < z ? "" : "hidden"; p.style.strokeDashoffset = 1 - pindah(maju(f, a, a + lama * D)); });
  };
  const persen = (d, w, h) => { let i = 0; return d.replace(/-?\d+/g, (n) => ((n * (i++ % 2 ? h : w)) / 100).toFixed(1)); };
  for (const el of semua(".kurung")) {
    const a = saat(el.dataset.saat ?? MULAI, el), z = akhir(el);
    el.innerHTML = "<i></i><i></i><i></i><i></i>";
    if (el.dataset.label) { const s = buat("span"); s.textContent = el.dataset.label; el.append(s); }
    const sudut = [...el.querySelectorAll("i")], arah = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    pada((f) => {
      el.style.visibility = f >= a && f < z ? "" : "hidden";
      const g = antara(54, 0, mendarat(maju(f, a, a + 8 * D)));
      el.style.opacity = f < a + 4 * D && Math.floor((utuh(f) - a) / D) % 2 ? 0.3 : 1;
      sudut.forEach((s, i) => { s.style.translate = `calc(${arah[i][0] * g}px / var(--z, 1)) calc(${arah[i][1] * g}px / var(--z, 1))`; });
    });
  }
  for (const el of semua(".lingkari")) gores(el, persen("M62 5C28 -3 2 18 3 50C4 84 34 100 60 96C88 92 101 68 97 42C93 16 66 3 36 9", el.offsetWidth * 1.16, el.offsetHeight * 1.28), saat(el.dataset.saat, el), 12);
  for (const el of semua(".coret")) gores(el, persen("M0 62C22 40 46 34 68 42S92 58 100 36", el.offsetWidth, 24), saat(el.dataset.saat, el), 8);
  for (const el of semua(".panah")) {
    const [[x1, y1], [x2, y2]] = [el.dataset.dari, el.dataset.ke].map((s) => daftar(s).map(Number)), k = parseFloat(el.dataset.lengkung || 0.25), a = saat(el.dataset.saat, el);
    const [mx, my] = [(x1 + x2) / 2 - (y2 - y1) * k, (y1 + y2) / 2 + (x2 - x1) * k], arah = Math.atan2(y2 - my, x2 - mx);
    gores(el, `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`, a, 11);
    const ujung = el.firstChild.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
    pada((f) => {
      const u = jepit((pindah(maju(f, a, a + 11 * D)) - 0.72) / 0.28) * 44, s = (b) => `${x2 - u * Math.cos(arah + b)} ${y2 - u * Math.sin(arah + b)}`;
      ujung.setAttribute("d", u > 2 ? `M${s(0.55)}L${x2} ${y2}L${s(-0.55)}` : "M0 0");
    });
  }
  for (const el of semua(".kursor")) {
    const rumah = el.parentElement, k = (el.dataset.jalur || "").split(";").filter((s) => s.trim()).map((s) => { const [t, x, y] = s.trim().split(/[\s,]+/); return [saat(t, el), +x, +y]; });
    if (!k.length || k.flat().some(Number.isNaN)) { salah('data-jalur .kursor ditulis "detik x y; detik x y"', el); continue; }
    const pecahan = k.every(([, x, y]) => Math.abs(x) <= 1 && Math.abs(y) <= 1), klik = el.dataset.klik ? daftar(el.dataset.klik).map((v) => saat(v, el)) : [];
    const [w, h] = pecahan ? [rumah.clientWidth, rumah.clientHeight] : [1, 1];
    el.innerHTML = `${klik.map(() => "<i></i>").join("")}<svg viewBox="0 0 32 38"><path d="M3 2L3 28L10 22L15 34L20.5 31.6L15.6 20L25 19.4Z" fill="#fff" stroke="#111318" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
    const cincin = [...el.querySelectorAll("i")], panah = el.lastChild;
    pada((f) => {
      let i = 1;
      while (i < k.length - 1 && f >= k[i][0]) i++;
      const [p, q] = [k[i - 1], k[i] ?? k[i - 1]], t = p === q ? 0 : pindah(maju(f, p[0], q[0]));
      el.style.transform = `translate(${antara(p[1], q[1], t) * w}px, ${antara(p[2], q[2], t) * h}px) scale(calc(1 / var(--z, 1)))`;
      const tekan = klik.reduce((m, c) => Math.max(m, f >= c - 2 * D && f < c + 4 * D ? 1 - Math.abs(f - c) / 4 / D : 0), 0);
      panah.style.scale = 1 - 0.16 * jepit(tekan);
      cincin.forEach((c, n) => { const u = maju(f, klik[n], klik[n] + 14 * D); c.style.opacity = u > 0 && u < 1 ? 1 - u : 0; c.style.scale = antara(0.2, 1.1, mendarat(u)); });
    });
  }

  /* ---------- sisanya: apa pun yang punya data-saat ---------- */
  const BAWAAN = [[".besar", "besar"], [".benda", "jatuh", { susut: true, goyang: true, buram: 4, keluar: 7 }], [".notif", "turun"], [".kartu", "kartu"], [".langkah", "muncul", { ease: (t) => mental(t, 1.5), lama: 10 }], [".cip", "muncul", { skala: 0.72, lama: 11 }], [".ponsel, .jendela", "kartu", { y: 160 }], [".lapis", "zoom"]];
  const SENDIRI = ".kalimat, [data-ucap], [data-kata], .kosong, .angka, .ketik, .hanyut, .alarm, .kilat, .sapu, .label-harga, .ceklis, .ceklis > li, .batang, video.klip, .kurung, .lingkari, .coret, .panah, .kursor";
  for (const el of semua("[data-saat], [data-sampai]")) {
    if (el === B || el.matches(SENDIRI)) continue;
    const [, nama, opsi] = BAWAAN.find(([s]) => el.matches(s)) || [, "naik"];
    pasang(el, el.dataset.saat === undefined ? -99 : saat(el.dataset.saat, el), akhir(el), el.dataset.masuk || nama, el.dataset.masuk && !el.matches(".benda") ? {} : opsi);
  }
  if (SENTAK.length) pada((f) => { // layar tersentak saat bendanya mendarat
    let [x, y, z] = [0, 0, 0];
    SENTAK.forEach(([a, kuat], i) => {
      const t = (f - a) / D;
      if (t < 0 || t > 16) return;
      const e = kuat * Math.exp(-t / 3.1);
      y += e * Math.cos(t * 2.1);
      x += e * 0.45 * Math.sin(t * 2.6) * (i % 2 ? 1 : -1);
      z += e * 0.0026;
    });
    B.style.translate = z > 0.0002 ? `${x}px ${y}px` : "";
    B.style.scale = z > 0.0002 ? 1 + z : "";
  });

  /* ---------- huruf yang kepanjangan dikecilkan sampai muat ---------- */
  const tahan = M.delayFrame("huruf");
  Promise.all([...document.fonts].map((h) => h.load())).catch(() => {}).then(() => {
    const kecilkan = (el, lebar, isi) => { if (isi > lebar + 1) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * lebar) / isi}px`; };
    for (const el of semua(".besar, .kosong")) kecilkan(el, el.clientWidth - 12, el.classList.contains("kosong") ? el.scrollWidth : el.firstElementChild.offsetWidth);
    for (const el of semua(".kalimat")) kecilkan(el, el.clientWidth, Math.max(0, ...[...el.querySelectorAll(".kata")].map((k) => k.offsetWidth)));
    for (const [el, [teks, isi]] of LEBAR) {
      teks.data = isi;
      if (el.offsetParent === B || el.offsetParent?.matches(".lapis, .hanyut")) kecilkan(el, L - el.offsetLeft - 60, el.offsetWidth);
    }
    for (const el of semua(".ceklis")) kecilkan(el, L * 0.94 - el.offsetLeft, Math.max(...[...el.children].map((li) => li.scrollWidth)));
    for (const el of semua(".label-harga > b")) kecilkan(el, 130, el.scrollWidth);
    for (const el of semua(".label-harga > small")) kecilkan(el, 124, el.scrollWidth);
    tahan.done();
  });

  /* ---------- jalan ---------- */
  M.onSeek((t) => { const f = t * FPS; for (const g of TUGAS) g(f); });
  if (BLUR.length && B.dataset.blur !== "0") {
    const r = BLUR.sort((a, b) => a[0] - b[0]).reduce((h, [a, b]) => { const p = h.at(-1); if (p && a <= p[1]) p[1] = Math.max(p[1], b); else h.push([a, b]); return h; }, []);
    M.motionBlur({ samples: 8, shutter: 0.5, ranges: r });
  }

  /** Untuk adegan yang digambar sendiri: gerak.pada((f) => ...) dijalankan tiap frame, gerak.saat("buka") = frame di adegan ini. */
  window.gerak = {
    FPS, MULAI, L, T, pada, saat, detik: (v) => detikVideo(v) - MULAI, blur, utuh, jepit, maju, antara, mendarat, lepas, pindah, mental, denyut, ayun,
    masuk: (el, v, nama = "naik", opsi = {}) => pasang(el, saat(v, el), akhir(el), nama, opsi),
  };
})();

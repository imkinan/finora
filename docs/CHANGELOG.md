# V9.5 — UI/UX
- Identitas FINORA: monogram asli Nano Banana, wordmark teks dan tagline, favicon, brand sheet tersedia di Pengaturan.
- Nordic quiet luxury: forest #173D35, warm ivory #F8F5EE, muted gold #C6A78D, sand #D5CDBB, charcoal #252825, permukaan lembut, border halus, hierarki visual dan ruang putih.
- Cormorant Garamond untuk heading, Inter untuk angka; body Plus Jakarta Sans jika tersedia pada sistem, dengan Manrope lokal sebagai fallback karena file Plus Jakarta Sans tidak tersedia. Ikon navigasi berupa simbol garis lokal; monogram asli bukan gambar yang digambar ulang.
- Ringkasan finansial dengan informasi utama, quick actions dan progress. Grafik dan empty states berasal dari ledger, bukan data historis buatan.
- Sidebar desktop berkelompok; navigasi bawah mobile, menu Lainnya dan dialog Tambah. Layout tablet/mobile responsif.
- Tema light/dark/system di preferensi lokal terpisah (`finora.theme`); mask nominal sebagai kontrol privasi tampilan. Tidak mengenkripsi data, nama, catatan atau seluruh rasio.
- Keyboard Escape pada dialog, focus trap, fokus terlihat, reduced-motion, search transaksi.
- Semua dependensi dan aset lokal, tidak ada CDN. Favicon dan apple-touch-icon menggunakan gambar WebP asli 1024×1024; tidak ada manifest/service worker maupun audit pemasangan PWA.
- Kunci ledger, skema backup dan perhitungan Phase 1–9 tetap dipertahankan; format angka memakai minimumFractionDigits eksplisit untuk kompatibilitas mesin browser lama.
- V9.0 tidak diubah. Phase 10 tidak dikerjakan.

# V10.0 — reports, backup and PWA
- Monthly/annual reports; actual transaction totals by source/category; transfers/adjustments separated; current net worth, monthly budget and forecast; CSV and print.
- Validated v2 import/startup/write, one local recovery snapshot, stale-tab detection, explicit storage failure, corruption lock and raw recovery.
- PWA manifest, PNG install icons derived from provided monogram, allowlisted service worker with offline shell cache; relative paths for Pages project hosting.
- CSP meta, CSV formula protection, integrity warnings. No cloud database or encryption.

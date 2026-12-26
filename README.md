# FINORA V10.1.0
*Your Money, Your Future.*

Keuangan pribadi local-first, dengan laporan, PWA offline, dan backup JSON. FINORA V10.0.0 tetap kompatibel (ledger skema v2).

## Mulai dan migrasi
1. Buka FINORA V10.0.0 → **Pengaturan → Ekspor backup JSON**. Simpan di tempat pribadi, jangan unggah ke GitHub.
2. Ekstrak paket V10.1.0. Untuk mencoba tanpa hosting, jalankan `python -m http.server 8000` dari folder ini lalu buka `http://localhost:8000/`. File index.html dapat dibuka langsung jika diizinkan browser, tetapi PWA hanya bekerja pada HTTPS/localhost.
3. Buka V10.1.0. Jika data belum muncul, pilih **Pengaturan → Impor backup JSON** dan pilih backup lama. Impor memvalidasi struktur dan hubungan antar catatan, lalu meminta konfirmasi. Sebelum mengganti ledger, satu snapshot data sebelumnya disimpan di browser.
4. Bandingkan saldo akun, aset, liabilitas, transaksi, tujuan, dan P3 dengan V10.0.0. Jangan menghapus backup lama sebelum verifikasi. Jangan edit dua tab/perangkat secara bersamaan. Data tidak tersinkronisasi antar perangkat.

## GitHub Pages (pemula)
Repository tujuan: `imkinan/finora`. Paket ini tidak menyertakan data keuangan aktual pengguna. Bila belum ada deployment, unggah **isi direktori**, bukan ZIP atau direktori pembungkus, ke root repository. Sertakan folder assets/css/js, file tersembunyi .nojekyll, manifest dan sw.js.
1. Buka repository → Settings → Pages.
2. Pilih Deploy from a branch, branch main, folder /(root), lalu Save.
3. Tunggu deployment selesai, buka alamat yang ditampilkan GitHub. Aktifkan Enforce HTTPS jika tersedia.
4. Buka online sekali untuk mengunduh cache PWA. Di Chrome/Edge, gunakan opsi Install jika tersedia; di Safari iOS gunakan Share → Add to Home Screen jika didukung.
5. Untuk uji offline, setelah status cache siap buka kembali, masukkan data percobaan, matikan jaringan, ulangi reload, lalu cek data dan kembali online. Hapus data percobaan hanya setelah menyimpan backup yang diperlukan.

Sumber resmi: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Laporan
Pilih bulan di header, lalu Laporan Bulanan atau Tahunan. Pemasukan, pengeluaran, pokok utang, transfer internal, dan penyesuaian dibedakan. Surplus = pemasukan − pengeluaran − pokok. Transfer internal tidak mengurangi surplus. Tagihan bunga/admin aktual masuk pengeluaran sekali. Forecast dan P3 belum diterima bukan aset. Saldo terkini menggunakan harga manual terakhir; **bukan histori net worth per akhir bulan**. Anggaran dan forecast merujuk pada bulan yang dipilih. CSV berisi ringkasan, akun dan transaksi periode. Gunakan Cetak / PDF untuk menyimpan laporan melalui dialog cetak browser. CSV dinonaktifkan dalam privacy mode.

## Perhatian keamanan
- Repo publik hanya kode; siapa pun dapat membuka aplikasi, bukan otomatis melihat data pengguna. localStorage dan backup tidak terenkripsi. Origin yang sama (mis. beberapa proyek di imkinan.github.io) berbagi area penyimpanan dan dapat mengakses data bila kode lain tidak tepercaya. Sebaiknya gunakan profil browser/dedicated origin tepercaya.
- Tidak ada koneksi bank, akun cloud, telemetry atau sinkronisasi. Simpan backup terpisah dan batasi akses perangkat. Cache PWA hanya berisi aset statis; satu snapshot pemulihan tetap lokal setelah reset/impor.
- Saat browser menghapus data, baik ledger maupun snapshot dapat hilang. Permintaan storage.persist tidak menjamin penyimpanan selamanya.
- Jangan menjadikan aplikasi sebagai satu-satunya catatan keuangan resmi. Rekonsiliasi saldo secara berkala.
- Data asal tetap terkunci bila parsing/validasi gagal; ekspor raw dari Pengaturan sebelum memulihkan backup.
- Untuk update PWA, ubah versi cache di sw.js setiap rilis, unggah semua file bersama, tutup semua tab FINORA dan buka kembali setelah update siap.

Lihat docs/SECURITY-AUDIT.md dan docs/TEST-RESULTS.md untuk cakupan audit dan batasannya.

## V10.1.0 release candidate

Choose System default, Bahasa Indonesia or English in Settings. The language preference is device-local. Changing language reloads the app. Review [release checks, limitations and rollback](docs/V10.1.0.md) before deployment.

Tap Net worth for a breakdown. In Investments choose Simple to track a total in IDR. Leave cost blank if unknown. Choose Advanced to track units, market quotes and exchange rates. Use Update value for later valuations, Buy or Sell for account transfers. Archive hides a holding from the default list while retaining its value. Use the archive filter to restore it.

From the repository root, with Node 22+, Git, Python Playwright, Chromium at /usr/bin/chromium and Playwright WebKit installed, run

```sh
git show 7d1ea10:js/app.js | node tests/regression.cjs
python tests/browser.py
python tests/mobile.py
```

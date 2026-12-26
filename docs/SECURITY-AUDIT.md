# Audit keamanan dan integritas — V10.0
Audit kode dan tes fungsional, bukan pentest independen atau sertifikasi.

| Risiko | Mitigasi |
|---|---|
| Saldo berubah melalui impor rusak | Validasi skema v2, ID unik, angka finite dalam rentang aman, tanggal, rujukan akun/sumber, transfer, pokok utang, reservasi dana, P3, snapshot investasi, alokasi dan total. Backup >4 MiB ditolak. |
| Prototype pollution | Tolak kunci __proto__, constructor, prototype dan struktur terlalu dalam. React/HTM merender teks, tanpa innerHTML dari input. |
| Kehilangan karena kegagalan persist | Perubahan ledger tidak diterapkan jika write gagal. JSON rusak tidak ditimpa diam-diam; bisa unduh raw. Satu snapshot sebelum reset/impor. Snapshot yang ada dapat diganti pada penggantian berikutnya. |
| Tab lain menimpa perubahan | Bandingkan raw terakhir dengan nilai saat menulis. Deteksi konflik best-effort, bukan transaksi database atomik lintas tab. |
| Formula spreadsheet | Escape delimiter/quote; awali sel teks yang menyerupai formula dengan apostrof. CSV disabled saat nominal tersembunyi. |
| XSS / remote content | Content Security Policy meta membatasi JS, font, image dan worker pada aset lokal; style inline diizinkan untuk grafik; tidak ada eval/remote analytics. CSP meta tidak menyediakan seluruh header seperti frame-ancestors. |
| Cache menyimpan data pribadi | Service worker hanya precache allowlist aset statis dan exact URL navigasi. Tidak memproses POST atau menyimpan ledger, backup atau CSV. Cache lama dibersihkan hanya dalam scope FINORA. |
| Salah hitung | Transfer bukan pengeluaran/pemasukan; aset investasi dan dana cadangan tidak diduplikasi; pokok mengurangi kas dan utang, bukan beban; bunga/admin aktual dipisah; forecast bukan aset. 94 regresi Phase 4–9 dan tes tambahan Phase 10. |
| Nilai lama atau overdraft | Peringatan harga manual, modal tidak diketahui, saldo akun negatif, dan referensi preferensi/rutin yang sudah hilang. Saldo rekening eksternal perlu dicek manual. |

## Batasan
Ledger dan snapshot berupa plaintext localStorage. Tidak ada autentikasi, enkripsi saat diam, proteksi terhadap malware, pengguna perangkat yang sama, ekstensi atau JavaScript dari proyek lain pada origin yang sama. GitHub Pages biasa publik; backup tidak boleh ikut commit. Jangan menempatkan credentials atau data aktual dalam source. Mode privasi bukan pengamanan data. 
Perhitungan menggunakan JavaScript number dengan pembulatan uang/kuantitas sesuai modul; bukan akuntansi presisi arbitrar. Tidak menyediakan histori kurs/NAV; tidak mengarang net worth historis. Laporan tidak menggantikan rekening koran atau laporan pajak. Backup valid secara struktur tidak membuktikan asal atau kebenaran isinya. 
React/HTM/font vendor dipertahankan dari V9.5, seluruhnya lokal. Audit ini tidak memeriksa database CVE atau melakukan pentest profesional; periksa dependensi dan lakukan review berkala sebelum penggunaan sensitif.

# Hasil pengujian FINORA V9.5
Tanggal: 26 Desember 2026.

## Regresi logika
Enam suite Node.js menjalankan JavaScript aplikasi V9.5 dengan lingkungan state dan localStorage terkontrol. Seluruh 94 asersi skenario lulus. Suite menguji kalkulasi ledger, kompatibilitas data lama dan rendering komponen, bukan otomatisasi setiap klik UI.

| Suite | Lulus |
|---|---:|
| Phase 4 — goals, sinking funds, akun dan rollover | 14 |
| Phase 5 — RDPU, USD, emas, ETF, basis, FX | 18 |
| Phase 6 — cicilan, biaya, saldo utang | 17 |
| Phase 7 — kalender/klaim uang makan, remun dan forecast | 12 |
| Phase 8 — publikasi, P3, estimasi dan pencairan | 16 |
| Phase 9 — enam simulator dan proyeksi | 17 |
| Total | 94 |

## Browser visual dan interaksi
Browser nyata yang tersedia: QtWebEngine 5.15.2 dengan Chromium 83 tertanam, dirender offscreen. Chromium desktop standar tidak tersedia di lingkungan pengujian. Pengujian menggunakan seed demo buatan aplikasi saja, bukan data finansial aktual; seed tidak tersimpan di ZIP sebagai ledger pengguna.
- Desktop 1440×1000, tablet 768×1024, mobile 390×844.
- 37 pemeriksaan DOM setelah render/aksi navigasi; semua main render, semua elemen gambar yang ada termuat, lebar dokumen tidak melebihi viewport.
- Mobile: navigasi Beranda/Lainnya, akses Akun, Transaksi, Pemasukan, Anggaran, Tujuan keuangan, Sinking fund, Investasi, Cicilan, Uang makan, Remunerasi, Publikasi & P3, Simulator, Pengaturan. Semua halaman terbuka sesuai judul.
- Tombol Tambah membuka dialog aksi cepat; tombol Tutup menutupnya. Posisi overlay dan sheet memenuhi viewport setelah diperbaiki.
- Nominal kekayaan bersih disembunyikan dan kembali ditampilkan dengan kontrol privasi.
- Tema light → dark → light di mobile dan dark desktop diverifikasi berdasarkan DOM dan screenshot; tampilan halaman ringkasan, dialog, investasi, transaksi, kalender dan simulator dirender.
- Tidak ada exception JavaScript tak tertangani yang terdeteksi pada log suite akhir.
- Screenshot diperiksa selama pengujian, tidak dimasukkan ke paket distribusi.
- Tidak mencakup Safari/iOS, Android fisik, browser modern semua vendor, pemeriksaan aksesibilitas menyeluruh, atau semua kombinasi data ekstrem. Data migrasi nyata pengguna tetap perlu dibandingkan sesudah impor.

## Integritas
SHA-256 FINORA V9.0 asli sebelum dan setelah desain ulang:
`49eb29f46fffebd77632fe94b8d78adb6106dd1b510122702db03296fbf3c858`
V9.0 tetap tidak berubah. Phase 10 tidak diimplementasikan.

## Daftar skenario regresi

### Phase 4

- PASS: fresh state and demo data validation
- PASS: create account and first goal from rendered page
- PASS: reserve existing cash and preserve net worth
- PASS: create clothing sinking fund sharing the same account
- PASS: reject double-reservation and spending past funding
- PASS: spend from clothing, expense once, reserve decreases
- PASS: rollover to next month without creating an asset or contribution
- PASS: render goal and sinking card including history
- PASS: protect reserved account money from transaction editing
- PASS: block account removal and archive nonzero reserve
- PASS: delete linked expense atomically in fund history
- PASS: release and archive with history preserved
- PASS: native USD units and FX valuation
- PASS: persistence and backup compatibility

### Phase 5

- PASS: start clean and inspect existing demo without mutation
- PASS: create bank and native RDPU units
- PASS: buy RDPU: cash / qty / costs / fees / net worth
- PASS: second purchase and weighted average
- PASS: price update changes market value not cost, income, or quantity
- PASS: partial redemption uses weighted average, actual proceeds net of selling fee
- PASS: reject over-redemption and too much spending
- PASS: linked goal blocks sale of reserved units
- PASS: ETF fractional shares and USD/IDR price conversion
- PASS: USD savings exchange rate does not create extra income
- PASS: gold grams, actual basis, fractional purchase
- PASS: unknown basis stays unknown rather than using current market price
- PASS: remove linked trade and fee together
- PASS: snapshot preserves historical records and excludes prior trades from new return
- PASS: render all cards, persistence, and no asset double counting
- PASS: older value-only account conversion preserves prior cash and net worth
- PASS: older account with linked fund stays in IDR and cannot be silently converted
- PASS: legacy market valuation adjustment (not income) and basis snapshot

### Phase 6

- PASS: clean state, seed validation, demo UI
- PASS: create bank and record existing debt without phantom income or cash
- PASS: zero interest, 625k monthly, final installment adjusts, dates clamp
- PASS: partial zero-interest payment with admin: ledger principal and expense once
- PASS: complete first installment and pay principal only
- PASS: prevent overpayment of row or debt
- PASS: reject reserved bank funds and insufficient cash
- PASS: early repayment reduces oldest outstanding principal without new expense
- PASS: fee-only payment and delete grouped payment
- PASS: edit due date and charges without changing total outstanding
- PASS: reschedule remainder preserves history and locks previous transactions
- PASS: ordinary debt tx applies FIFO across schedule, and grouped ledger cannot be deleted from transactions
- PASS: final payoff and archive without losing transactions
- PASS: declining interest and flat interest estimates separate actual fees
- PASS: due and late status, archive block, remaining forecasts
- PASS: render UI and persist current debt and payment records
- PASS: V5 backup imported through upgrade retains balances, old payments can be scheduled

### Phase 7

- PASS: clean migration retains legacy forecast and starts new engines disabled
- PASS: December calendar weekday and weekends, leap year
- PASS: holiday, collective leave and four-day leave exclude duplicate days
- PASS: activate meal and apply payment next month, not work month
- PASS: calendar change and remove update forecast
- PASS: manual meal override and clearing
- PASS: salary from generic source and remuneration monthly, skipped January
- PASS: two semester payouts aggregate only in matching month
- PASS: reject conflicting active linked source
- PASS: record actual income matches estimate: no double assets or forecast
- PASS: close underpaid estimate without changing balances; reopen
- PASS: calendar and forecast UI render, settings survive storage

### Phase 8

- PASS: clean migration and historical data stay unchanged
- PASS: add bank, USD and goal accounts
- PASS: manual quartile, projected incentive and wished goal do not change assets
- PASS: invalid forecast without expected date and wrong date rejected
- PASS: partial receipt adds actual cash exactly once and reduces pending
- PASS: two publications and future forecast not reduced by unrelated receipts
- PASS: same-account reservation adds no assets, no transfer, and cannot overallocate
- PASS: cross-account transfer plus reserve and native units use same ledger
- PASS: linked receipt, transfer and contribution resist direct deletion and edits
- PASS: link existing recorded P3 receipt without double counting
- PASS: close final lower actual payment and reopen; rejected estimates excluded
- PASS: undo linked transfer reservation restores balance, no extra cash
- PASS: over-allocation and removing spent actual deposit blocked; unlinked receipt editable
- PASS: new exaggerated receipt can exceed estimation; remaining clamps to zero
- PASS: source conflicts rejected and backup validator catches broken links
- PASS: publication dashboard renders with populated data and persistence

### Phase 9

- PASS: V8 and V9 ledger unchanged; simulator does not create state or transactions
- PASS: baseline routines exclude P3 and semester, classify principal and fees once
- PASS: savings goal with P3 hypothetical lump sum and deadline
- PASS: savings already reached and zero deposit handling
- PASS: emergency fund coverage and time, zero expense rejected
- PASS: income reduction 100%, exact runway, uncovered amount
- PASS: income reduction input bounds and decimal comma
- PASS: cash purchase preserves desired reserve as explicit limit
- PASS: installment affordability includes upfront, existing obligations, planned saving, total cost
- PASS: 0% installment has real admin fees but no interest
- PASS: flat interest calculates on original financed amount
- PASS: declining interest uses remaining principal and adapts final payment
- PASS: quoted contract does not invent interest breakdown, cash option valid
- PASS: net worth projection: principal and transfers are not expenses twice
- PASS: net worth return compounds and negative return reduces assets
- PASS: cash deficit reported, no new liability invented or principal overpayment
- PASS: all six simulator tabs render and editing/reset changes only scenario state

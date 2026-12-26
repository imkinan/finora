# FINORA V10.0 test results (26 Dec 2026)
## Automated regression tests
| Suite | Passed |
|---|---:|
| Phase 4: goals/sinking funds | 14 |
| Phase 5: investment | 18 |
| Phase 6: debts/installments | 17 |
| Phase 7: lecturer forecast | 12 |
| Phase 8: publication/P3 | 16 |
| Phase 9: calculators | 17 |
| Phase 10: reporting, backup, integrity and persistence | 28 |
| Total | 122 |

Node.js test harness executes actual FINORA V10.0 app source with mocked React and localStorage. Phase 5 simulated legacy injection was updated to reload after replacing persisted state (required by conflict detection); underlying calculation expectations unchanged. Source for Phase 10 accompanies ZIP separately from the website directory. 

## Browser checks
QtWebEngine / embedded Chromium 83 actual render on localhost at 1440×1000 and 390×844. All ten DOM checks passed: monthly/annual reporting, privacy toggle masking and disabling CSV, navigation, mobile/dark theme, settings, validation button; document had no horizontal overflow. Screenshots inspected; mobile chart label spacing adjusted. A separate browser run on final source loaded service worker and shell cache; the test HTTP server was intentionally stopped, the page reloaded, seven fictional accounts and net worth remained visible, and the December report opened offline. Service worker controller active. This confirms offline shell and local data retention in the tested engine, not all browsers/OS.
No real account or financial data were inserted; fictional demo only. 
CSV contents/formula protection tested at calculation level, not opening in every spreadsheet program. Print styling implemented, not audited on a physical printer. PWA install banners/OS installation not tested on physical phones. No independent penetration test. See security audit.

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

### Phase 10

- PASS: report month actual, transfer exclusion, adjustment exclusion and principal once
- PASS: period annual and monthly chart totals
- PASS: report positions use actual current balance, goals counted only once, forecast separate
- PASS: report does not mutate ledger
- PASS: CSV numeric negative remains numeric, spreadsheet formula text escaped; quotes and commas escaped
- PASS: legacy v2 round trip preserves data and net worth
- PASS: demo data valid and financial integrity checks run
- PASS: reject duplicate transaction id
- PASS: reject duplicate account id
- PASS: reject orphan transaction account
- PASS: reject invalid transaction type
- PASS: reject invalid date
- PASS: reject negative actual
- PASS: reject missing FX quantity
- PASS: reject self transfer
- PASS: reject missing source
- PASS: reject overpaid principal
- PASS: reject overreserved goal
- PASS: reject bad budget
- PASS: reject overallocated income
- PASS: reject invalid archive
- PASS: prototype keys rejected
- PASS: oversized and malformed backups rejected
- PASS: local persistence round trip
- PASS: restore creates exact previous snapshot
- PASS: corrupt data retained, ordinary writes blocked, explicit restore preserves original bytes
- PASS: stale concurrent tab write rejected
- PASS: quota failure leaves previous ledger intact

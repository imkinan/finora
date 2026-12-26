# FINORA

## V10.1.0 — release candidate

- Added grouped numeric editing, locale settings and an offline English catalog.
- Added simple investment valuations, advanced unit entry, additional asset classes, archive and guarded deletion.
- Linked the dashboard net worth card to account, category, currency and liability breakdowns.
- Added a user-initiated refresh for available PWA updates.
- Retained the schema v2 ledger. See [validation and rollout notes](docs/V10.1.0.md).

### Release review

- Preserved cost through a temporary write-down to zero and retained unit prices on simple edits.
- Removed an unused rate field when updating IDR-equivalent amounts. Unit conversions now preserve the previous ledger in the recovery slot.
- Revised English financial terminology, dialog titles and CSV headers while preserving user text.
- Updated offline cache revision to 10.1.0-r2. Added coverage for cached launch URLs, actual V10 upgrades and all 15 modules in both locales.

## V10.0.0

Baseline 7d1ea10 includes reporting, validated backups, integrity checks and the offline shell.

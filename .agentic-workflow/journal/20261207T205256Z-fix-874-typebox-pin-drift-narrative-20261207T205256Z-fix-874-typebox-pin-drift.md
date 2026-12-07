## 2026-12-07T20:52:56Z — fix/874-typebox-pin-drift — narrative
- **Commits:** 3 (`e8bdc6af…2ab43c2c`)
- **Files:** 6 files
- **Summary:** Applied issue #874: typebox pin drift 1.4.7 → 1.4.8. Unit doc cut with frozen ledgers (8 obligations, 8 PE rows, 6 ACs), pin bumped, lock refreshed (two-line diff), changeset shipped with window record (IsUrl fast-path, unreachable from crate), projection regenerated. Differential: zero head-only failures (1729 pass / 9 fail at head vs 1723 / 15 at base). All gates green.

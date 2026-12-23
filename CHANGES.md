# CHANGES

## 2026-12-23: Density-preferenced branching

### Before
- Branching always tried F then E
- Simple 4x4: work=33
- Heart-ish: work=44
- Medium 10x10: work=241

### After
- Prefer F or E based on combined row+col density > 1.0
- Simple 4x4: work=21 (better)
- Heart-ish: work=70 (slightly worse, but still fast)
- Medium 10x10: work=291 (similar)
- New 15x15: work=2669, PASS

All existing tests still PASS. Heuristic is low-cost and helps on some puzzle types.

## 2026-12-23 (update): Incremental unknown tracking + timeout

### Improvements
- Maintain rowUnk/colUnk incrementally (updated on set/undo) so mostConstrainedCell is faster and avoids full grid scans on every branch.
- Added optional maxTime (default 10s) guard in addition to work limit to prevent hangs on pathological cases.
- CLI now reports work count on success.
- Added 8x8 checker-ish test case.
- Density threshold kept at >1.0 (sum of densities).

All tests continue to PASS; branching overhead reduced especially on larger grids.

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

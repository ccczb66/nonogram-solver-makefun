# Changes

## 2026-12-27 (v1.10)
- Added early-stop optimization to line possibility enumeration: tracks seen true/false per cell and aborts once no further forced cells are possible. Significantly reduces work on lines with many layouts (e.g. medium-10x10 work 873→270, harder-15x15 1001→160).
- Cleaner forced-cell calculation from the seen arrays.
- All original tests pass; performance improved on most non-trivial cases.

## 2026-12-27 (v1.9)
- Refactored left/right bounds computation into dedicated method for clarity and correctness with known cells.
- Improved pruning in line enumeration using precise left/right start limits.
- Higher propagation guard and adjusted work accounting.
- Try filled (true) first in search branching for denser patterns.
- All original tests pass; medium-10x10 ~10ms, 12x12-sparse ~2ms (faster), others comparable or better.
- Code cleaner and more maintainable.

## Previous (v1.8 and earlier)
See prior entries for bounds introduction, MRV improvements, change-stack undo, caching, etc.

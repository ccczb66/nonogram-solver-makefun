# Changes

## 2026-12-27 (v1.9)
- Refactored left/right bounds computation into dedicated method for clarity and correctness with known cells.
- Improved pruning in line enumeration using precise left/right start limits.
- Higher propagation guard and adjusted work accounting.
- Try filled (true) first in search branching for denser patterns.
- All original tests pass; medium-10x10 ~10ms, 12x12-sparse ~2ms (faster), others comparable or better.
- Code cleaner and more maintainable.

## Previous (v1.8 and earlier)
See prior entries for bounds introduction, MRV improvements, change-stack undo, caching, etc.

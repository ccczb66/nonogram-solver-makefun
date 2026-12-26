# Changes

## 2026-12-26 (further improvements)
- Fixed potential mutation bug in line possibility enumeration: proper backtracking with restore after each attempt.
- Optimized _propagateLine with early exit when checking allT/allF and early fully-known check.
- Replaced heavy MRV (which recomputed full line possibles for every unknown cell) with a lightweight heuristic based on number of unknown cells in the row and column. This significantly speeds up search on larger grids.
- Raised propagation iteration limit to 1000 for denser puzzles.
- All test cases still pass; harder-15x15 improved from ~59ms to ~21ms.

## 2026-12-26
- Optimized NonogramSolver:
  - Added line possibility caching (Map) to avoid recomputing identical line states.
  - Implemented MRV heuristic for backtracking: selects the unknown cell with the tightest row+column constraints.
  - Increased propagation guard limit slightly for denser puzzles.
  - Improved overall performance and reduced work units on medium/harder test cases.
- Updated README with optimization notes.
- All original test cases from test.js still pass.

## Previous
- Implemented complete NonogramSolver with line-solving constraint propagation + backtracking.
- Fixed empty main.js / README / package.json.
- All test cases from test.js now pass.
- Added proper documentation and package.json.

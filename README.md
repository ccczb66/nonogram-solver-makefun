# Nonogram Solver (Optimized Constraint Propagation + Backtracking with MRV)

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- Line-solving constraint propagation (enumerates possible placements per row/column and intersects them)
- **Line possibility caching** for repeated states
- **Lightweight MRV heuristic** based on remaining unknown cells (with precomputed counts for speed)
- Backtracking search with full propagation at each step
- Handles empty clues (`0`), full lines, sparse and dense patterns
- Fast on the included test suite (all cases pass in milliseconds)
- Improved performance on medium/harder puzzles via caching, dirty-set propagation, precomputed unknowns, and better search order
- Fully deterministic: no randomness, no wall-clock dependency in solving logic, integer/boolean operations only

## Usage

```js
const { NonogramSolver, readPuzzle, verify, gridText } = require("./main.js");

const input = `5 5
1
3
5
3
1
1
3
5
3
1
`;
const puzzle = readPuzzle(input);
const solver = new NonogramSolver(puzzle);
const grid = solver.solve(); // array of arrays of booleans, or null
console.log(gridText(puzzle, grid));
console.log(verify(puzzle, grid)); // true
console.log("Work units:", solver.work);
```

## Input format
```
rows cols
row1_clues (space-separated, or 0 for empty)
...
rowN_clues
col1_clues
...
colM_clues
```

## Run tests
```bash
node test.js
```

## Optimizations (v1.3)
- Precomputed row/column unknown counts in MRV heuristic (significant speedup on search-heavy puzzles).
- Stabilized line possibility caching with dirty-set propagation.
- Raised propagation guard to 3000 for denser puzzles.
- Cleaned enumeration recursion for better reliability.
- Improved performance: harder-15x15 ~21ms (previous ~31ms). All tests pass.

## Daily maintenance (2026-12-27)
- Confirmed all tests pass, code complete and deterministic.
- Version aligned to 1.3.0.

## License
BSD Zero Clause (see LICENSE)

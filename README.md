# Nonogram Solver (Optimized Constraint Propagation + Backtracking with MRV + Bitmask Acceleration) v1.22

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- Line-solving constraint propagation with refined **left/right placement bounds** for early pruning and forced-cell detection
- **Bitmask-accelerated line solver** for lines ≤50 using BigInt bit operations for faster possibility intersection (Number for ≤31, BigInt for larger)
- **Line possibility caching** with compact keys and size limit + partial eviction
- **Improved MRV heuristic** based on sum of remaining unknown cells in row and column, with early exit on highly constrained cells
- Backtracking search with full propagation at each step (tries filled first)
- **Efficient change-stack undo** — no full grid copies during search
- Prioritized propagation of most-constrained lines
- Handles empty clues (`0`), full lines, sparse and dense patterns
- Fast on the included test suite (all cases pass in milliseconds)
- Fully deterministic: no randomness, no wall-clock dependency in solving logic
- Optional maxWork and maxCache limits for safety on hard puzzles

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

## Optimizations (v1.22)
- Faster line cache key generation (array join instead of repeated string concatenation).
- Raised propagation guard to 100k for extra safety.
- Minor comment improvements.
- All original tests pass; micro-performance gains on cache-heavy instances.

## Optimizations (v1.21)
- Faster line cache key generation (array join instead of repeated string concatenation).
- Slightly higher propagation guard limit for robustness on complex puzzles.
- Minor comment improvements.
- All original tests pass; micro-performance gains on cache-heavy instances.

## Optimizations (v1.20)
- Added simple CLI: pipe puzzle input to `node main.js` (reads stdin, prints solution grid).
- Version bump, comment cleanups.
- All original tests pass; core solver unchanged from v1.19.

## Optimizations (v1.19)
- Added early-stop logic in bitmask line solver to abort enumeration once all cells are forced, reducing work on lines with many possible placements.
- Maintained BigInt support for lines ≤50 and partial cache eviction.
- Maintained partial cache eviction and refined MRV.
- All original tests pass; expected better performance on instances with lines up to 50.

## License
BSD Zero Clause (see LICENSE)

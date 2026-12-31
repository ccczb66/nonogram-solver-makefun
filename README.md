# Nonogram Solver (Improved DP Line Solver + Constraint Propagation + Backtracking with Fast MRV + LRU Line Caching) v1.90

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- **Optimized Dynamic Programming line solver** with early-exit leftmost/rightmost possible starts
- Accurate forced cell detection (filled from block overlaps, empty from uncovered cells)
- Line-solving constraint propagation
- **True LRU line possibility caching** (Map-based, moves hit entries to most-recent, evicts least-recent)
- **Fast MRV heuristic** using precomputed per-row and per-column unknown counts (O(1) score updates)
- Backtracking search with full propagation at each step (tries filled first)
- **Efficient change-stack undo** — no full grid copies during search; unknown counts restored on undo
- Handles empty clues (`0`), full lines, sparse and dense patterns
- Fully deterministic: no randomness, no wall-clock dependency in solving logic
- Optional maxWork (default 50M) and maxCache limits for safety on hard puzzles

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

## Optimizations & Fixes (v1.90)
- Replaced O(rows*cols) unknown counting in MRV with precomputed rowUnknowns/colUnknowns arrays.
- Unknown counts are maintained incrementally on cell assignment (in apply and search) and restored on undo.
- Faster heuristic evaluation especially on larger puzzles.
- All tests pass with equal or better performance.

## Previous (v1.80)
- Replaced partial-eviction cache with true LRU (access moves entry to end; eviction removes oldest).
- Better retention of frequently reused line configurations.
- Code cleanup and documentation update.
- All tests pass with equal or better performance on most cases.

## License
BSD Zero Clause (see LICENSE)

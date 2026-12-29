# Nonogram Solver (Optimized DP Line Solver + Constraint Propagation + Backtracking with MRV + Line Caching) v1.28

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- **Optimized Dynamic Programming line solver** with left/right placement bounds for forced cells (no full enumeration of possibilities)
- Line-solving constraint propagation with refined left/right placement bounds
- **Line possibility caching** with compact keys and size limit + partial eviction
- **Improved MRV heuristic** based on sum of remaining unknown cells in row and column
- Backtracking search with full propagation at each step (tries filled first)
- **Efficient change-stack undo** — no full grid copies during search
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

## Optimizations & Fixes (v1.28)
- Improved line solver to compute forced cells using leftmost/rightmost block placements + DP reachability, avoiding exponential enumeration of all valid line configurations.
- Significantly better scalability for harder lines with many clues.
- All original test cases pass with lower or comparable work units on complex puzzles.
- Retained all previous bugfixes and performance improvements.

## License
BSD Zero Clause (see LICENSE)

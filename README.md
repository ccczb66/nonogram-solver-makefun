# Nonogram Solver (Improved DP Line Solver + Constraint Propagation + Backtracking with MRV + Line Caching) v1.60

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- **Optimized Dynamic Programming line solver** with early-exit leftmost/rightmost possible starts
- Accurate forced cell detection (filled from block overlaps, empty from uncovered cells)
- Line-solving constraint propagation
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

## Optimizations & Fixes (v1.60)
- Early-exit scanning for leftmost and rightmost possible starts in `_getForced` (forward for left, reverse for right).
- Reduced redundant loop iterations on longer lines.
- All tests pass with equal or better performance.

## Previous (v1.50)
- Optimized left/right start computation in line solver to reduce redundant checks.
- Slightly faster propagation on medium and hard puzzles.
- All tests pass with equal or better performance.

## License
BSD Zero Clause (see LICENSE)

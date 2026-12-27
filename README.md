# Nonogram Solver (Optimized Constraint Propagation + Backtracking with MRV)

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- Line-solving constraint propagation with refined **left/right placement bounds** for early pruning and forced-cell detection
- **Line possibility caching** with compact keys
- **Lightweight MRV heuristic** based on remaining unknown cells (min of row/col unknowns), with early exit on minimal score
- Backtracking search with full propagation at each step (tries filled first)
- **Efficient change-stack undo** — no full grid copies during search
- Prioritized propagation of most-constrained lines
- Handles empty clues (`0`), full lines, sparse and dense patterns
- Fast on the included test suite (all cases pass in milliseconds)
- Fully deterministic: no randomness, no wall-clock dependency in solving logic
- Optional maxWork limit for safety on hard puzzles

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

## Optimizations (v1.13)
- Precomputed rest-sum for faster line pruning.
- Early exit in MRV when a minimal-score (1) cell is found.
- Prioritized dirty-line processing by unknown count for faster propagation.
- Refined line solver with clearer DP-oriented structure and early-stop.
- All original tests pass.

## License
BSD Zero Clause (see LICENSE)

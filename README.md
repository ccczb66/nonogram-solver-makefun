# Nonogram Solver (Optimized Constraint Propagation + Backtracking with MRV)

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- Line-solving constraint propagation with **left/right placement bounds** for early pruning and forced-cell detection
- **Line possibility caching** with compact keys
- **Lightweight MRV heuristic** based on remaining unknown cells (min of row/col unknowns)
- Backtracking search with full propagation at each step
- **Efficient change-stack undo** — no full grid copies during search
- Handles empty clues (`0`), full lines, sparse and dense patterns
- Fast on the included test suite (all cases pass in milliseconds, significantly improved on medium/hard puzzles)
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

## Optimizations (v1.8)
- Left/right bounds on clue placements to prune the line enumeration search space and compute forced cells more efficiently.
- Reduced work units and wall time on search-heavy cases (medium-10x10 ~4ms, harder-15x15 ~6ms).
- Higher propagation guard and lighter work accounting.
- All original tests pass faster or equal.

## License
BSD Zero Clause (see LICENSE)

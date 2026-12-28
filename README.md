# Nonogram Solver (Optimized Constraint Propagation + Backtracking with MRV + Bitmask Acceleration)

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- Line-solving constraint propagation with refined **left/right placement bounds** for early pruning and forced-cell detection
- **Bitmask-accelerated line solver** for lines ≤31 using integer bit operations for faster possibility intersection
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

## Optimizations (v1.17)
- Actual bitmask line solver for lines ≤31: placement enumeration + mask intersection/union for forced cells.
- Partial cache eviction (oldest ~20% via Map order) instead of full clear.
- Improved MRV scoring using sum of row and column unknowns.
- Early return on highly constrained cells (score <= 2).
- All original tests pass; expected better performance on medium and harder instances.

## License
BSD Zero Clause (see LICENSE)

# Nonogram Solver (DP Line Solver + Constraint Propagation + Backtracking with MRV + Line Caching) v1.27

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- **Dynamic Programming line solver** for efficient forced-cell detection (replaces pure enumeration)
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

## Optimizations & Fixes (v1.27)
- Upgraded line solver to use Dynamic Programming for reachability and guided placement enumeration.
- Better scalability for puzzles with many possible line configurations.
- Retained all previous bugfixes and performance improvements from v1.26.
- All original test cases pass.

## License
BSD Zero Clause (see LICENSE)

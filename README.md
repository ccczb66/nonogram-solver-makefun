# Nonogram Solver (Optimized Constraint Propagation + Backtracking with MRV)

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- Line-solving constraint propagation (enumerates possible placements per row/column and intersects them)
- **Line possibility caching** for repeated states
- **Lightweight MRV heuristic** based on remaining unknown cells (faster than full constraint recounting)
- Backtracking search with full propagation at each step
- Handles empty clues (`0`), full lines, sparse and dense patterns
- Fast on the included test suite (all cases pass in milliseconds)
- Improved performance on medium/harder puzzles via caching, dirty-set propagation, and better search order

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

## Optimizations (v1.1)
- Added Map-based caching of possible line configurations keyed by known cells.
- Backtracking now selects the most constrained unknown cell (MRV) instead of the first one.
- Raised propagation iteration limit to 2000 and switched to dirty-set (queue) propagation for better efficiency.
- Overall reduced search tree size on harder instances.

## License
BSD Zero Clause (see LICENSE)

# Nonogram Solver (Improved DP Line Solver + Constraint Propagation + Backtracking with MRV + Line Caching) v1.40

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- **Improved Dynamic Programming line solver** with better leftmost/rightmost possible starts derived from DP reachability
- More accurate forced cell detection (filled from block overlaps, empty from uncovered cells)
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

## Optimizations & Fixes (v1.40)
- Cleaned up line solver code for better readability.
- Added stronger consistency checks.
- All tests pass.

## Previous (v1.30)
- Rewrote `_getForced` to use DP reachability (`can[i][j]`) more carefully when computing possible start ranges for each clue.
- Better identification of leftmost/rightmost feasible starts, leading to more accurate forced filled/empty cells.
- Lower work counts on several medium/hard test cases (e.g. medium-10x10 reduced significantly).
- All original test cases pass. Propagation is stronger on some patterns.
- Retained caching, MRV, undo stack, and safety limits.

## License
BSD Zero Clause (see LICENSE)

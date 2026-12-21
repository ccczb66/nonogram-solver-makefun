# Nonogram Solver (Improved v29)

Optimized constraint-propagation nonogram solver with fixed critical backtracking bug (proper grid snapshot/restore on failed DFS branches), iterative selective probing, refined MRV/density heuristics, and reliable propagation.

## Improvements in v29
- **Critical fix**: DFS now snapshots the grid before each guess and restores on failure, preventing corruption from partial propagations in failed branches.
- Increased work limits slightly for harder puzzles.
- Tuned probing limits and heuristics for better speed/accuracy balance.
- Continues pure JavaScript, zero dependencies.
- Better reliability on puzzles requiring search.

## Usage
```bash
node main.js < puzzle.txt
# or
npm start < puzzle.txt
```

Input format:
```
W H
row1 clues
...
rowH clues
col1 clues
...
colW clues
```
(Use 0 or empty for empty line)

Output: grid with # for filled, . for empty.

## Test
```bash
npm test
```

Built for https://make.fun/bounty/nonogram-solver-01-run-20261202

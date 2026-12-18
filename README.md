# Nonogram Solver (Improved v5)

Memoized dynamic programming line solver + constraint propagation + limited DFS backtracking.

## Improvements in v5
- Correct memoized line solver tracking canFill/canEmpty without storing all placements (more efficient and complete)
- Removed artificial placement limits (previously capped at 50)
- Higher work budget and better early exits in heuristics
- Cleaner propagation loop
- Still pure JavaScript, runs with plain node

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

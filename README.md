# Nonogram Solver (Improved v33)

Optimized constraint-propagation nonogram solver with enhanced performance, reduced memory copies in probing/DFS, refined work limits, and better heuristic scoring for larger puzzles.

## Improvements in v33
- Tighter work and iteration limits dynamically scaled to puzzle size for better speed/reliability balance.
- Refined MRV-style scoring with adjusted density, complexity, and edge bonuses.
- Reduced max probe depth and forced count to avoid excessive copies on medium puzzles.
- Early exit optimizations and lower recursion depth cap.
- Pure JavaScript, zero dependencies, high correctness and better speed on standard and medium puzzles.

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

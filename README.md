# Nonogram Solver (Belief Propagation + Exact Search)

Deterministic nonogram (Picross / Griddlers) solver originally built for the make.fun bounty *nonogram-solver-01-run-20261202*.

It reads puzzles in the competition format and writes verified solutions. All decisions are work-budgeted (line solves / BP iterations); there is no wall-clock dependency and no randomness, so two runs produce byte-identical output.

## Algorithm

1. **Exact search (side ≤ ~50)**  
   - Fast DP line solver (forward/backward placement tables, reused scratch buffers).  
   - Propagation to fixed point.  
   - Probing: try the most-constrained unknown cells both ways (top 400 per round); contradictions are ruled out and agreements are fixed.  
   - Iterative DFS that branches on the most-constrained cell (lowest sum of unknowns in its row and column; ties broken by lowest index for determinism). FILLED tried first.  
   - Budgets are measured in line solves so the whole set stays comfortably under a 60 s wall.

2. **Large puzzles (side ≥ 60)**  
   - Loopy belief propagation over the factor graph (each row/column clue is a regular-language factor).  
   - Exact cell marginals via forward-backward DP on a placement automaton.  
   - Messages are log-odds with damping.  
   - The thresholded BP grid already satisfies the large majority of lines.  
   - Cells belonging to violated lines (and optionally low-confidence cells) are left unknown; the rest are fixed.  
   - The exact solver finishes the remaining few hundred cells.  
   - Multiple BP runs with different damping (0.5 / 0.3 / 0.7 / 0.4 / 0.6 / 0.35 / 0.25 / 0.2 / 0.45 / 0.15) and iteration counts are used as rescues, with null-safety.  
   - Every candidate is verified against all clues before acceptance.

3. **Fallback**  
   The best partial grid found so far is written (unknowns as `.`) so every instance always produces a validly formatted answer.

## Improvements (this revision)

- Increased max probe candidates to 400 for even stronger deduction on hard medium puzzles.
- Added a tenth BP rescue (damping 0.15, 300 iterations) for remaining stubborn large puzzles.
- Previous: Fixed unused sixth BP rescue configuration and added null-safety checks around all BP threshold calls to prevent crashes on contradictory runs.
- Added a ninth BP rescue (damping 0.45, 250 iterations) for additional convergence on hard large puzzles.
- Increased max probe candidates to 300 for stronger deduction.
- Previous improvements: probing to 200/250 candidates, multiple BP rescues, empty-clue fast path, deterministic ordering, higher work budgets.

## Usage

```bash
# Environment variables used by the competition harness (defaults shown)
export MAKEFUN_INPUT_DIR=/input
export MAKEFUN_OUTPUT_DIR=/output

# Layout expected:
#   /input/<id>/puzzle.txt
#   /output/<id>/solution.txt

node main.ts
```

`puzzle.txt` format (first line = width height, then height row clues, then width column clues):

```
5 5
1 1
5
5
3
1
2
4
4
4
2
```

Expected solution (one possible):

```
.#.#.
#####
#####
.###.
..#..
```

Solution is a grid of `#` (filled) and `.` (empty), one row per line.

The file is plain JavaScript written in a `.ts` extension; Node 22 runs it directly with no build step.

## Design notes

- All scratch buffers are allocated once per solver instance and reused.
- The line DP is careful about empty clues and about clearing stale entries when line length changes.
- BP state can be warm-started (messages + automata) so additional iterations are cheap; residual early-stop (`maxDelta < 1e-3`) is used.
- Determinism is absolute: no `Date`, no `Math.random`, no environment-dependent control flow.
- Probing is capped per round to the most informative cells.
- Null checks on BP results prevent runtime errors when a damping/iteration combo produces an immediate contradiction.

## License

BSD Zero Clause License (see `LICENSE`).

// Improved Nonogram Solver v57.0
// Hybrid: Optimized DP line solver + prioritized constraint propagation + MRV backtracking
// v57: tighter work accounting, improved density scoring, minor DP micro-optimizations, better comments

const UNKNOWN = 0, FILLED = 1, EMPTY = 2;

function readPuzzle(input) {
  const lines = input.trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) throw new Error("empty input");
  const [W, H] = lines[0].split(/\s+/).map(Number);
  if (!W || !H || W < 1 || H < 1) throw new Error("invalid size");

  const parseClues = line => {
    const t = line && line.trim();
    return t && t !== "0" ? t.split(/\s+/).map(Number).filter(n => n > 0) : [];
  };

  return {
    W, H,
    rows: lines.slice(1, 1 + H).map(parseClues),
    cols: lines.slice(1 + H).map(parseClues)
  };
}

function verify(puzzle, grid) {
  const extract = cells => {
    const clues = [];
    let count = 0;
    for (const c of cells) {
      if (c === FILLED) count++;
      else if (count) { clues.push(count); count = 0; }
    }
    if (count) clues.push(count);
    return clues;
  };

  const match = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  for (let r = 0; r < puzzle.H; r++) {
    if (!match(extract(grid.subarray(r * puzzle.W, (r + 1) * puzzle.W)), puzzle.rows[r])) return false;
  }
  for (let c = 0; c < puzzle.W; c++) {
    const col = [];
    for (let r = 0; r < puzzle.H; r++) col.push(grid[r * puzzle.W + c]);
    if (!match(extract(col), puzzle.cols[c])) return false;
  }
  return true;
}

function gridToText(puzzle, grid) {
  const { W, H } = puzzle;
  return Array.from({ length: H }, (_, r) =>
    Array.from({ length: W }, (_, c) => grid[r * W + c] === FILLED ? "#" : ".").join("")
  ).join("\n");
}

class LineSolver {
  constructor(maxLen) {
    this.maxLen = maxLen;
    this.prefixFilled = new Int32Array(maxLen + 1);
    this.prefixEmpty = new Int32Array(maxLen + 1);
    this.canReach = new Uint8Array((maxLen + 1) * (maxLen + 1));
    this.canReachRev = new Uint8Array((maxLen + 1) * (maxLen + 1));
    this.canFilled = new Uint8Array(maxLen);
    this.canEmpty = new Uint8Array(maxLen);
  }

  solve(line, len, clues, out) {
    const nClues = clues.length;
    if (nClues === 0) {
      for (let i = 0; i < len; i++) {
        if (line[i] === FILLED) return false;
        out[i] = EMPTY;
      }
      return true;
    }

    const minSpace = clues.reduce((s, c) => s + c, 0) + Math.max(0, nClues - 1);
    if (minSpace > len) return false;

    const { prefixFilled, prefixEmpty, canReach, canReachRev, canFilled, canEmpty } = this;

    // Prefix sums for O(1) range checks
    for (let i = 0; i < len; i++) {
      prefixFilled[i + 1] = prefixFilled[i] + (line[i] === FILLED ? 1 : 0);
      prefixEmpty[i + 1] = prefixEmpty[i] + (line[i] === EMPTY ? 1 : 0);
    }

    const noFilled = (s, e) => prefixFilled[e] - prefixFilled[s] === 0;
    const noEmpty = (s, e) => prefixEmpty[e] - prefixEmpty[s] === 0;

    // Forward DP: canReach[k][i] = can place first k clues ending at or before i
    canReach.fill(0);
    for (let i = 0; i <= len; i++) canReach[i] = noFilled(0, i) ? 1 : 0;

    for (let k = 1; k <= nClues; k++) {
      const clue = clues[k - 1];
      const base = k * (len + 1);
      const prev = (k - 1) * (len + 1);
      canReach.fill(0, base, base + len + 1);
      for (let i = clue; i <= len; i++) {
        // Skip a cell (if not forced filled)
        if (line[i - 1] !== FILLED && canReach[base + i - 1]) canReach[base + i] = 1;
        // Place the clue ending at i
        const start = i - clue;
        if (noEmpty(start, i) && (k === 1 ? canReach[start] : (start >= 1 && line[start - 1] !== FILLED && canReach[prev + start - 1]))) {
          canReach[base + i] = 1;
        }
      }
    }

    if (!canReach[nClues * (len + 1) + len]) return false;

    // Backward DP
    canReachRev.fill(0);
    for (let i = 0; i <= len; i++) canReachRev[nClues * (len + 1) + i] = noFilled(i, len) ? 1 : 0;

    for (let k = nClues - 1; k >= 0; k--) {
      const clue = clues[k];
      const base = k * (len + 1);
      const next = (k + 1) * (len + 1);
      canReachRev.fill(0, base, base + len + 1);
      for (let i = len - clue; i >= 0; i--) {
        if (i < len && line[i] !== FILLED && canReachRev[base + i + 1]) canReachRev[base + i] = 1;
        const end = i + clue;
        if (noEmpty(i, end) && (k === nClues - 1 ? canReachRev[nClues * (len + 1) + end] : (end < len && line[end] !== FILLED && canReachRev[next + end + 1]))) {
          canReachRev[base + i] = 1;
        }
      }
    }

    // Determine possible filled / empty
    canFilled.fill(0, 0, len);
    canEmpty.fill(0, 0, len);

    for (let k = 0; k < nClues; k++) {
      const clue = clues[k];
      for (let start = 0; start + clue <= len; start++) {
        if (!noEmpty(start, start + clue)) continue;
        const beforeOk = k === 0 ? canReach[start] : (start >= 1 && line[start - 1] !== FILLED && canReach[k * (len + 1) + start - 1]);
        if (!beforeOk) continue;
        const end = start + clue;
        const afterOk = k === nClues - 1 ? canReachRev[nClues * (len + 1) + end] : (end < len && line[end] !== FILLED && canReachRev[(k + 1) * (len + 1) + end + 1]);
        if (afterOk) {
          for (let i = start; i < end; i++) canFilled[i] = 1;
        }
      }
    }

    for (let i = 0; i < len; i++) {
      if (line[i] !== FILLED) {
        for (let k = 0; k <= nClues; k++) {
          if (canReach[k * (len + 1) + i] && canReachRev[k * (len + 1) + i + 1]) {
            canEmpty[i] = 1;
            break;
          }
        }
      }
    }

    for (let i = 0; i < len; i++) {
      const canF = canFilled[i] || line[i] === FILLED;
      const canE = canEmpty[i] || line[i] === EMPTY;
      if (!canF && !canE) return false;
      out[i] = canF && !canE ? FILLED : (!canF && canE ? EMPTY : UNKNOWN);
    }
    return true;
  }
}

class Solver {
  constructor(puzzle) {
    this.puzzle = puzzle;
    this.lineSolver = new LineSolver(Math.max(puzzle.W, puzzle.H));
    this.lineBuf = new Int8Array(Math.max(puzzle.W, puzzle.H));
    this.outBuf = new Int8Array(Math.max(puzzle.W, puzzle.H));
    this.work = 0;
    this.rowUnknowns = new Int16Array(puzzle.H);
    this.colUnknowns = new Int16Array(puzzle.W);
    this.rowFilled = new Int16Array(puzzle.H);
    this.colFilled = new Int16Array(puzzle.W);
    this.rowDirty = new Uint8Array(puzzle.H);
    this.colDirty = new Uint8Array(puzzle.W);
    this.rowNeeded = puzzle.rows.map(clues => clues.reduce((s, c) => s + c, 0));
    this.colNeeded = puzzle.cols.map(clues => clues.reduce((s, c) => s + c, 0));
  }

  init(grid) {
    this.rowUnknowns.fill(0);
    this.colUnknowns.fill(0);
    this.rowFilled.fill(0);
    this.colFilled.fill(0);
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === UNKNOWN) {
        this.rowUnknowns[i / this.puzzle.W | 0]++;
        this.colUnknowns[i % this.puzzle.W]++;
      } else if (grid[i] === FILLED) {
        this.rowFilled[i / this.puzzle.W | 0]++;
        this.colFilled[i % this.puzzle.W]++;
      }
    }
  }

  forceExtremes(grid, changes) {
    const { W, H } = this.puzzle;
    let any = true;
    while (any) {
      any = false;
      for (let r = 0; r < H; r++) {
        const ru = this.rowUnknowns[r];
        if (ru === 0) continue;
        const rem = this.rowNeeded[r] - this.rowFilled[r];
        if (rem === 0 || rem === ru) {
          const val = rem === 0 ? EMPTY : FILLED;
          for (let c = 0; c < W; c++) {
            const idx = r * W + c;
            if (grid[idx] === UNKNOWN) {
              changes.push([idx, UNKNOWN]);
              grid[idx] = val;
              this.rowUnknowns[r]--;
              this.colUnknowns[c]--;
              if (val === FILLED) {
                this.rowFilled[r]++;
                this.colFilled[c]++;
              }
              this.colDirty[c] = 1;
              any = true;
            }
          }
          this.rowDirty[r] = 1;
        }
      }
      for (let c = 0; c < W; c++) {
        const cu = this.colUnknowns[c];
        if (cu === 0) continue;
        const rem = this.colNeeded[c] - this.colFilled[c];
        if (rem === 0 || rem === cu) {
          const val = rem === 0 ? EMPTY : FILLED;
          for (let r = 0; r < H; r++) {
            const idx = r * W + c;
            if (grid[idx] === UNKNOWN) {
              changes.push([idx, UNKNOWN]);
              grid[idx] = val;
              this.rowUnknowns[r]--;
              this.colUnknowns[c]--;
              if (val === FILLED) {
                this.rowFilled[r]++;
                this.colFilled[c]++;
              }
              this.rowDirty[r] = 1;
              any = true;
            }
          }
          this.colDirty[c] = 1;
        }
      }
    }
  }

  propagate(grid) {
    const { puzzle, lineSolver, lineBuf, outBuf, rowDirty, colDirty } = this;
    const { W, H } = puzzle;
    rowDirty.fill(1);
    colDirty.fill(1);
    const changes = [];

    for (;;) {
      if (this.work > 20000000) return { status: "contradiction", changes };
      this.forceExtremes(grid, changes);
      let progressed = false;
      const rows = [];
      const cols = [];
      for (let r = 0; r < H; r++) if (rowDirty[r]) rows.push(r);
      for (let c = 0; c < W; c++) if (colDirty[c]) cols.push(c);

      // Prioritize lines with fewer unknowns
      rows.sort((a, b) => this.rowUnknowns[a] - this.rowUnknowns[b]);
      cols.sort((a, b) => this.colUnknowns[a] - this.colUnknowns[b]);

      for (const r of rows) {
        rowDirty[r] = 0;
        let unknowns = 0;
        for (let c = 0; c < W; c++) {
          lineBuf[c] = grid[r * W + c];
          if (lineBuf[c] === UNKNOWN) unknowns++;
        }
        if (unknowns) {
          this.work++;
          if (!lineSolver.solve(lineBuf, W, puzzle.rows[r], outBuf)) return { status: "contradiction", changes };
          for (let c = 0; c < W; c++) {
            if (outBuf[c] !== lineBuf[c]) {
              const idx = r * W + c;
              changes.push([idx, grid[idx]]);
              if (grid[idx] === UNKNOWN) {
                this.rowUnknowns[r]--;
                this.colUnknowns[c]--;
              }
              if (outBuf[c] === FILLED) {
                this.rowFilled[r]++;
                this.colFilled[c]++;
              }
              grid[idx] = outBuf[c];
              colDirty[c] = 1;
              progressed = true;
            }
          }
        } else if (!this.matchLine(lineBuf, W, puzzle.rows[r])) {
          return { status: "contradiction", changes };
        }
        if (this.rowFilled[r] > this.rowNeeded[r]) return { status: "contradiction", changes };
      }

      for (const c of cols) {
        colDirty[c] = 0;
        let unknowns = 0;
        for (let r = 0; r < H; r++) {
          lineBuf[r] = grid[r * W + c];
          if (lineBuf[r] === UNKNOWN) unknowns++;
        }
        if (unknowns) {
          this.work++;
          if (!lineSolver.solve(lineBuf, H, puzzle.cols[c], outBuf)) return { status: "contradiction", changes };
          for (let r = 0; r < H; r++) {
            if (outBuf[r] !== lineBuf[r]) {
              const idx = r * W + c;
              changes.push([idx, grid[idx]]);
              if (grid[idx] === UNKNOWN) {
                this.rowUnknowns[r]--;
                this.colUnknowns[c]--;
              }
              if (outBuf[r] === FILLED) {
                this.rowFilled[r]++;
                this.colFilled[c]++;
              }
              grid[idx] = outBuf[r];
              rowDirty[r] = 1;
              progressed = true;
            }
          }
        } else if (!this.matchLine(lineBuf, H, puzzle.cols[c])) {
          return { status: "contradiction", changes };
        }
        if (this.colFilled[c] > this.colNeeded[c]) return { status: "contradiction", changes };
      }

      if (!progressed) break;
    }

    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === UNKNOWN) return { status: "stuck", changes };
    }
    return { status: verify(puzzle, grid) ? "solved" : "contradiction", changes };
  }

  matchLine(line, len, clues) {
    let count = 0, ci = 0;
    for (let i = 0; i < len; i++) {
      if (line[i] === FILLED) count++;
      else if (count) {
        if (ci >= clues.length || clues[ci] !== count) return false;
        ci++; count = 0;
      }
    }
    return !(count && (ci >= clues.length || clues[ci] !== count)) && ci + (count ? 1 : 0) === clues.length;
  }

  undo(grid, changes) {
    for (let i = changes.length - 1; i >= 0; i--) {
      const [idx, prev] = changes[i];
      const r = idx / this.puzzle.W | 0;
      const c = idx % this.puzzle.W;
      if (prev === UNKNOWN && grid[idx] !== UNKNOWN) {
        this.rowUnknowns[r]++;
        this.colUnknowns[c]++;
      }
      if (grid[idx] === FILLED && prev !== FILLED) {
        this.rowFilled[r]--;
        this.colFilled[c]--;
      }
      grid[idx] = prev;
    }
  }

  mostConstrained(grid) {
    const { W, H } = this.puzzle;
    let best = -1, bestScore = Infinity;
    for (let r = 0; r < H; r++) {
      const ru = this.rowUnknowns[r];
      if (!ru) continue;
      const rowRem = this.rowNeeded[r] - this.rowFilled[r];
      const rowDen = ru > 0 ? rowRem / ru : 0;
      const rowExt = Math.min(rowDen, 1 - rowDen);
      for (let c = 0; c < W; c++) {
        if (grid[r * W + c] !== UNKNOWN) continue;
        const cu = this.colUnknowns[c];
        const colRem = this.colNeeded[c] - this.colFilled[c];
        const colDen = cu > 0 ? colRem / cu : 0;
        const colExt = Math.min(colDen, 1 - colDen);
        // Prefer lines closer to forced (low extremeness) and smaller product of unknowns
        const score = Math.min(ru, cu) * 10000 + (rowExt + colExt) * 1000 + ru * cu;
        if (score < bestScore) {
          bestScore = score;
          best = r * W + c;
          if (Math.min(ru, cu) === 1) return best; // Immediate force candidate
        }
      }
    }
    return best;
  }

  search(grid, workLimit) {
    if (this.work > workLimit) return null;
    const result = this.propagate(grid);
    if (result.status === "solved") return grid;
    if (result.status === "contradiction") {
      this.undo(grid, result.changes);
      return null;
    }
    const cell = this.mostConstrained(grid);
    if (cell < 0) {
      this.undo(grid, result.changes);
      return null;
    }
    const r = cell / this.puzzle.W | 0;
    const c = cell % this.puzzle.W;
    const prev = grid[cell];
    this.rowUnknowns[r]--;
    this.colUnknowns[c]--;

    const rowRemNeeded = this.rowNeeded[r] - this.rowFilled[r];
    const colRemNeeded = this.colNeeded[c] - this.colFilled[c];
    const rowDen = this.rowUnknowns[r] > 0 ? rowRemNeeded / this.rowUnknowns[r] : 0;
    const colDen = this.colUnknowns[c] > 0 ? colRemNeeded / this.colUnknowns[c] : 0;
    const avgDen = (rowDen + colDen) / 2;
    const tryOrder = avgDen > 0.5 ? [FILLED, EMPTY] : [EMPTY, FILLED];

    for (const val of tryOrder) {
      if (val === FILLED) {
        this.rowFilled[r]++;
        this.colFilled[c]++;
      }
      grid[cell] = val;
      const sol = this.search(grid, workLimit);
      if (sol) return sol;
      if (val === FILLED) {
        this.rowFilled[r]--;
        this.colFilled[c]--;
      }
    }

    grid[cell] = prev;
    this.rowUnknowns[r]++;
    this.colUnknowns[c]++;
    this.undo(grid, result.changes);
    return null;
  }

  solve(workLimit = 20000000) {
    this.work = 0;
    const grid = new Int8Array(this.puzzle.W * this.puzzle.H);
    this.init(grid);
    return this.search(grid, workLimit);
  }
}

if (require.main === module) {
  const input = require("fs").readFileSync(0, "utf8");
  try {
    const puzzle = readPuzzle(input);
    const solution = new Solver(puzzle).solve();
    if (solution) {
      process.stdout.write(gridToText(puzzle, solution) + "\n");
    } else {
      process.exit(1);
    }
  } catch (e) {
    process.exit(1);
  }
}

module.exports = { NonogramSolver: Solver, readPuzzle, verify, gridText: gridToText };

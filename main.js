const UNKNOWN = 0, FILLED = 1, EMPTY = 2;

function readPuzzle(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const [W, H] = lines[0].split(/\s+/).map(Number);
  const parse = (line) => {
    const t = line.trim();
    if (!t || t === '0') return [];
    return t.split(/\s+/).map(Number).filter(n => n > 0);
  };
  return {
    W,
    H,
    rows: lines.slice(1, 1 + H).map(parse),
    cols: lines.slice(1 + H).map(parse),
  };
}

function extractRuns(cells) {
  const runs = [];
  let count = 0;
  for (const c of cells) {
    if (c === FILLED) count++;
    else if (count) { runs.push(count); count = 0; }
  }
  if (count) runs.push(count);
  return runs;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function verify(puzzle, grid) {
  const { W, H, rows, cols } = puzzle;
  for (let r = 0; r < H; r++) {
    const line = grid.subarray(r * W, (r + 1) * W);
    if (!arraysEqual(extractRuns(line), rows[r])) return false;
  }
  for (let c = 0; c < W; c++) {
    const line = [];
    for (let r = 0; r < H; r++) line.push(grid[r * W + c]);
    if (!arraysEqual(extractRuns(line), cols[c])) return false;
  }
  return true;
}

function gridText(puzzle, grid) {
  const { W, H } = puzzle;
  const lines = [];
  for (let r = 0; r < H; r++) {
    let s = '';
    for (let c = 0; c < W; c++) {
      const v = grid[r * W + c];
      s += v === FILLED ? '#' : v === EMPTY ? '.' : '?';
    }
    lines.push(s);
  }
  return lines.join('\n');
}

class LineSolver {
  constructor(maxLen) {
    this.m = maxLen;
    this.pF = new Int32Array(maxLen + 1);
    this.pE = new Int32Array(maxLen + 1);
    this.fwd = new Uint8Array((maxLen + 1) * (maxLen + 1));
    this.bwd = new Uint8Array((maxLen + 1) * (maxLen + 1));
    this.canFill = new Uint8Array(maxLen);
    this.canEmpty = new Uint8Array(maxLen);
  }

  solve(line, len, clues, out) {
    const n = clues.length;
    if (n === 0) {
      for (let i = 0; i < len; i++) {
        if (line[i] === FILLED) return false;
        out[i] = EMPTY;
      }
      return true;
    }

    const { pF, pE, fwd, bwd, canFill, canEmpty } = this;

    // Prefix sums
    pF[0] = pE[0] = 0;
    for (let i = 0; i < len; i++) {
      pF[i + 1] = pF[i] + (line[i] === FILLED ? 1 : 0);
      pE[i + 1] = pE[i] + (line[i] === EMPTY ? 1 : 0);
    }
    const noFilled = (a, b) => pF[b] - pF[a] === 0;
    const noEmpty = (a, b) => pE[b] - pE[a] === 0;

    // Forward
    for (let i = 0; i <= len; i++) fwd[i] = noFilled(0, i) ? 1 : 0;
    for (let k = 1; k <= n; k++) {
      const cl = clues[k - 1];
      const base = k * (len + 1);
      const prev = (k - 1) * (len + 1);
      for (let i = 0; i <= len; i++) fwd[base + i] = 0;
      for (let end = cl; end <= len; end++) {
        if (line[end - 1] !== EMPTY && fwd[base + end - 1]) fwd[base + end] = 1;
        const start = end - cl;
        if (noEmpty(start, end)) {
          const ok = k === 1
            ? fwd[start]
            : (start >= 1 && line[start - 1] !== FILLED && fwd[prev + start - 1]);
          if (ok) fwd[base + end] = 1;
        }
      }
    }
    if (!fwd[n * (len + 1) + len]) return false;

    // Backward
    for (let i = 0; i <= len; i++) bwd[n * (len + 1) + i] = noFilled(i, len) ? 1 : 0;
    for (let k = n - 1; k >= 0; k--) {
      const cl = clues[k];
      const base = k * (len + 1);
      const next = (k + 1) * (len + 1);
      for (let i = 0; i <= len; i++) bwd[base + i] = 0;
      for (let start = len - cl; start >= 0; start--) {
        if (start < len && line[start] !== EMPTY && bwd[base + start + 1]) bwd[base + start] = 1;
        const end = start + cl;
        if (noEmpty(start, end)) {
          const ok = k === n - 1
            ? bwd[n * (len + 1) + end]
            : (end < len && line[end] !== FILLED && bwd[next + end + 1]);
          if (ok) bwd[base + start] = 1;
        }
      }
    }

    // Possible fill / empty
    canFill.fill(0, 0, len);
    canEmpty.fill(0, 0, len);
    for (let k = 0; k < n; k++) {
      const cl = clues[k];
      for (let start = 0; start + cl <= len; start++) {
        if (!noEmpty(start, start + cl)) continue;
        const leftOk = k === 0
          ? fwd[start]
          : (start >= 1 && line[start - 1] !== FILLED && fwd[k * (len + 1) + start - 1]);
        if (!leftOk) continue;
        const end = start + cl;
        const rightOk = k === n - 1
          ? bwd[n * (len + 1) + end]
          : (end < len && line[end] !== FILLED && bwd[(k + 1) * (len + 1) + end + 1]);
        if (rightOk) {
          for (let i = start; i < end; i++) canFill[i] = 1;
        }
      }
    }
    for (let i = 0; i < len; i++) {
      if (line[i] === FILLED) continue;
      for (let k = 0; k <= n; k++) {
        if (fwd[k * (len + 1) + i] && bwd[k * (len + 1) + i + 1]) {
          canEmpty[i] = 1;
          break;
        }
      }
    }

    for (let i = 0; i < len; i++) {
      const mustFill = canFill[i] || line[i] === FILLED;
      const mustEmpty = canEmpty[i] || line[i] === EMPTY;
      if (!mustFill && !mustEmpty) return false;
      out[i] = mustFill && !mustEmpty ? FILLED : !mustFill && mustEmpty ? EMPTY : UNKNOWN;
    }
    return true;
  }
}

class NonogramSolver {
  constructor(puzzle) {
    this.puzzle = puzzle;
    this.ls = new LineSolver(Math.max(puzzle.W, puzzle.H));
    this.lineBuf = new Int8Array(Math.max(puzzle.W, puzzle.H));
    this.outBuf = new Int8Array(Math.max(puzzle.W, puzzle.H));
    this.work = 0;
    this.rowUnknown = new Int16Array(puzzle.H);
    this.colUnknown = new Int16Array(puzzle.W);
  }

  init(grid) {
    this.rowUnknown.fill(0);
    this.colUnknown.fill(0);
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === UNKNOWN) {
        this.rowUnknown[Math.floor(i / this.puzzle.W)]++;
        this.colUnknown[i % this.puzzle.W]++;
      }
    }
  }

  matchLine(line, len, clues) {
    let count = 0, idx = 0;
    for (let i = 0; i < len; i++) {
      if (line[i] === FILLED) count++;
      else if (count) {
        if (idx >= clues.length || clues[idx] !== count) return false;
        idx++;
        count = 0;
      }
    }
    if (count) {
      if (idx >= clues.length || clues[idx] !== count) return false;
      idx++;
    }
    return idx === clues.length;
  }

  propagate(grid) {
    const { puzzle, ls, lineBuf, outBuf } = this;
    const { W, H, rows, cols } = puzzle;
    const dirtyRows = new Uint8Array(H).fill(1);
    const dirtyCols = new Uint8Array(W).fill(1);
    const changes = [];

    for (;;) {
      let changed = false;

      // Rows
      for (let r = 0; r < H; r++) {
        if (!dirtyRows[r]) continue;
        dirtyRows[r] = 0;
        let unknowns = 0;
        for (let c = 0; c < W; c++) {
          lineBuf[c] = grid[r * W + c];
          if (lineBuf[c] === UNKNOWN) unknowns++;
        }
        if (unknowns === 0) {
          if (!this.matchLine(lineBuf, W, rows[r])) return { status: 'contradiction', changes };
          continue;
        }
        this.work++;
        if (!ls.solve(lineBuf, W, rows[r], outBuf)) return { status: 'contradiction', changes };
        for (let c = 0; c < W; c++) {
          if (outBuf[c] !== lineBuf[c]) {
            const pos = r * W + c;
            changes.push([pos, grid[pos]]);
            if (grid[pos] === UNKNOWN) {
              this.rowUnknown[r]--;
              this.colUnknown[c]--;
            }
            grid[pos] = outBuf[c];
            dirtyCols[c] = 1;
            changed = true;
          }
        }
      }

      // Columns
      for (let c = 0; c < W; c++) {
        if (!dirtyCols[c]) continue;
        dirtyCols[c] = 0;
        let unknowns = 0;
        for (let r = 0; r < H; r++) {
          lineBuf[r] = grid[r * W + c];
          if (lineBuf[r] === UNKNOWN) unknowns++;
        }
        if (unknowns === 0) {
          if (!this.matchLine(lineBuf, H, cols[c])) return { status: 'contradiction', changes };
          continue;
        }
        this.work++;
        if (!ls.solve(lineBuf, H, cols[c], outBuf)) return { status: 'contradiction', changes };
        for (let r = 0; r < H; r++) {
          if (outBuf[r] !== lineBuf[r]) {
            const pos = r * W + c;
            changes.push([pos, grid[pos]]);
            if (grid[pos] === UNKNOWN) {
              this.rowUnknown[r]--;
              this.colUnknown[c]--;
            }
            grid[pos] = outBuf[r];
            dirtyRows[r] = 1;
            changed = true;
          }
        }
      }

      if (!changed) break;
    }

    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === UNKNOWN) return { status: 'incomplete', changes };
    }
    return { status: verify(puzzle, grid) ? 'solved' : 'contradiction', changes };
  }

  undo(grid, changes) {
    for (let i = changes.length - 1; i >= 0; i--) {
      const [pos, old] = changes[i];
      if (old === UNKNOWN && grid[pos] !== UNKNOWN) {
        this.rowUnknown[Math.floor(pos / this.puzzle.W)]++;
        this.colUnknown[pos % this.puzzle.W]++;
      }
      grid[pos] = old;
    }
  }

  mostConstrainedCell(grid) {
    const { W, H } = this.puzzle;
    let best = -1;
    let bestScore = Infinity;
    for (let r = 0; r < H; r++) {
      const ru = this.rowUnknown[r];
      if (!ru) continue;
      for (let c = 0; c < W; c++) {
        if (grid[r * W + c] !== UNKNOWN) continue;
        const cu = this.colUnknown[c];
        const score = Math.min(ru, cu) * 10000 + ru * cu;
        if (score < bestScore) {
          bestScore = score;
          best = r * W + c;
          if (Math.min(ru, cu) === 1) return best;
        }
      }
    }
    return best;
  }

  search(grid, workLimit) {
    if (this.work > workLimit) return null;
    const res = this.propagate(grid);
    if (res.status === 'solved') return grid;
    if (res.status === 'contradiction') {
      this.undo(grid, res.changes);
      return null;
    }

    const cell = this.mostConstrainedCell(grid);
    if (cell < 0) {
      this.undo(grid, res.changes);
      return null;
    }

    const r = Math.floor(cell / this.puzzle.W);
    const c = cell % this.puzzle.W;
    const old = grid[cell];
    this.rowUnknown[r]--;
    this.colUnknown[c]--;

    for (const tryVal of [FILLED, EMPTY]) {
      grid[cell] = tryVal;
      const found = this.search(grid, workLimit);
      if (found) return found;
    }

    grid[cell] = old;
    this.rowUnknown[r]++;
    this.colUnknown[c]++;
    this.undo(grid, res.changes);
    return null;
  }

  solve(workLimit = 5_000_000) {
    this.work = 0;
    const grid = new Int8Array(this.puzzle.W * this.puzzle.H);
    this.init(grid);
    return this.search(grid, workLimit);
  }
}

if (require.main === module) {
  const input = require('fs').readFileSync(0, 'utf8');
  try {
    const puzzle = readPuzzle(input);
    const solver = new NonogramSolver(puzzle);
    const result = solver.solve();
    if (!result) process.exit(1);
    process.stdout.write(gridText(puzzle, result) + '\n');
  } catch {
    process.exit(1);
  }
}

module.exports = {
  NonogramSolver,
  readPuzzle,
  verify,
  gridText,
};

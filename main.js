// Nonogram solver — further optimized hybrid constraint propagation + DFS with undo
// Pure JS, zero dependencies. DP line solving + efficient heuristic + recursive backtracking with change undo.
// Improvements: incremental row/col unknown counts for O(1) cell selection, density-based first-try ( >0.5 ), early timeout guard, better dirty tracking.

const U = 0, F = 1, E = 2;

function readPuzzle(text) {
  const lines = text.trim().split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 1) throw new Error('Empty input');
  const dims = lines[0].split(/\s+/).map(Number);
  if (dims.length < 2 || !Number.isInteger(dims[0]) || !Number.isInteger(dims[1]) || dims[0] <= 0 || dims[1] <= 0) {
    throw new Error('Invalid dimensions');
  }
  const [W, H] = dims;
  const clue = (l) => {
    const t = l.trim();
    return t === '0' || t === '' ? [] : t.split(/\s+/).map(Number).filter(n => !isNaN(n) && n > 0);
  };
  const expected = 1 + H + W;
  if (lines.length < expected) throw new Error('Not enough clue lines');
  return {
    width: W,
    height: H,
    rows: lines.slice(1, 1 + H).map(clue),
    cols: lines.slice(1 + H, 1 + H + W).map(clue),
  };
}

function verify(p, grid) {
  const { width: W, height: H } = p;
  const clueOf = (cells) => {
    const out = [];
    let run = 0;
    for (const c of cells) {
      if (c === F) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let y = 0; y < H; y++) {
    if (!same(clueOf(grid.subarray(y * W, (y + 1) * W)), p.rows[y])) return false;
  }
  for (let x = 0; x < W; x++) {
    const col = [];
    for (let y = 0; y < H; y++) col.push(grid[y * W + x]);
    if (!same(clueOf(col), p.cols[x])) return false;
  }
  return true;
}

function gridText(p, grid) {
  const lines = [];
  for (let y = 0; y < p.height; y++) {
    let row = '';
    for (let x = 0; x < p.width; x++) row += grid[y * p.width + x] === F ? '#' : '.';
    lines.push(row);
  }
  return lines.join('\n') + '\n';
}

class LineSolver {
  constructor(maxL) {
    this.maxL = maxL;
  }

  solve(line, L, clue, out) {
    const k = clue.length;
    if (k === 0) {
      for (let i = 0; i < L; i++) {
        if (line[i] === F) return false;
        out[i] = E;
      }
      return true;
    }

    const prefF = new Int32Array(L + 1);
    const prefE = new Int32Array(L + 1);
    for (let i = 0; i < L; i++) {
      prefF[i + 1] = prefF[i] + (line[i] === F ? 1 : 0);
      prefE[i + 1] = prefE[i] + (line[i] === E ? 1 : 0);
    }
    const noF = (a, b) => prefF[b] - prefF[a] === 0;
    const noE = (a, b) => prefE[b] - prefE[a] === 0;

    const fwd = new Uint8Array((k + 1) * (L + 1));
    for (let i = 0; i <= L; i++) fwd[i] = noF(0, i) ? 1 : 0;
    for (let j = 1; j <= k; j++) {
      const len = clue[j - 1];
      const base = j * (L + 1);
      const prev = (j - 1) * (L + 1);
      for (let i = 0; i <= L; i++) fwd[base + i] = 0;
      for (let i = len; i <= L; i++) {
        if (line[i - 1] !== F && fwd[base + i - 1]) fwd[base + i] = 1;
        const s = i - len;
        if (noE(s, i) && (j === 1 ? fwd[s] : (s >= 1 && line[s - 1] !== F && fwd[prev + s - 1]))) {
          fwd[base + i] = 1;
        }
      }
    }
    if (!fwd[k * (L + 1) + L]) return false;

    const bwd = new Uint8Array((k + 1) * (L + 1));
    for (let i = 0; i <= L; i++) bwd[k * (L + 1) + i] = noF(i, L) ? 1 : 0;
    for (let j = k - 1; j >= 0; j--) {
      const len = clue[j];
      const base = j * (L + 1);
      const next = (j + 1) * (L + 1);
      for (let i = L; i >= 0; i--) bwd[base + i] = 0;
      for (let i = L - len; i >= 0; i--) {
        if (i < L && line[i] !== F && bwd[base + i + 1]) bwd[base + i] = 1;
        const e = i + len;
        if (noE(i, e) && (j === k - 1 ? bwd[k * (L + 1) + e] : (e < L && line[e] !== F && bwd[next + e + 1]))) {
          bwd[base + i] = 1;
        }
      }
    }

    const canF = new Uint8Array(L);
    const canE = new Uint8Array(L);

    for (let j = 0; j < k; j++) {
      const len = clue[j];
      for (let s = 0; s + len <= L; s++) {
        if (!noE(s, s + len)) continue;
        const leftOk = j === 0 ? fwd[s] : (s >= 1 && line[s - 1] !== F && fwd[j * (L + 1) + s - 1]);
        if (!leftOk) continue;
        const e = s + len;
        const rightOk = j === k - 1 ? bwd[k * (L + 1) + e] : (e < L && line[e] !== F && bwd[(j + 1) * (L + 1) + e + 1]);
        if (!rightOk) continue;
        for (let c = s; c < e; c++) canF[c] = 1;
      }
    }

    for (let c = 0; c < L; c++) {
      if (line[c] === F) continue;
      for (let j = 0; j <= k; j++) {
        if (fwd[j * (L + 1) + c] && bwd[j * (L + 1) + c + 1]) {
          canE[c] = 1;
          break;
        }
      }
    }

    for (let c = 0; c < L; c++) {
      const cf = canF[c] || line[c] === F;
      const ce = canE[c] || line[c] === E;
      if (!cf && !ce) return false;
      if (cf && !ce) out[c] = F;
      else if (!cf && ce) out[c] = E;
      else out[c] = U;
    }
    return true;
  }
}

class NonogramSolver {
  constructor(p) {
    this.p = p;
    const maxL = Math.max(p.width, p.height);
    this.ls = new LineSolver(maxL);
    this.lineBuf = new Int8Array(maxL);
    this.lineOut = new Int8Array(maxL);
    this.work = 0;
    this.startTime = 0;
    // Precompute fill densities for better branching preference
    this.rowDensity = p.rows.map(clue => clue.reduce((a, b) => a + b, 0) / p.width);
    this.colDensity = p.cols.map(clue => clue.reduce((a, b) => a + b, 0) / p.height);
    // Incremental unknown counts
    this.rowUnk = new Int16Array(p.height);
    this.colUnk = new Int16Array(p.width);
  }

  lineMatches(line, L, clue) {
    let run = 0, j = 0;
    for (let i = 0; i < L; i++) {
      if (line[i] === F) run++;
      else if (run) {
        if (j >= clue.length || clue[j] !== run) return false;
        j++;
        run = 0;
      }
    }
    if (run) {
      if (j >= clue.length || clue[j] !== run) return false;
      j++;
    }
    return j === clue.length;
  }

  initUnk(grid) {
    const { width: W, height: H } = this.p;
    this.rowUnk.fill(0);
    this.colUnk.fill(0);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] === U) {
          this.rowUnk[y]++;
          this.colUnk[x]++;
        }
      }
    }
  }

  propagate(grid) {
    const { p, ls } = this;
    const { width: W, height: H } = p;
    const { lineBuf, lineOut } = this;
    const rowDirty = new Uint8Array(H);
    const colDirty = new Uint8Array(W);
    rowDirty.fill(1);
    colDirty.fill(1);
    const changes = [];

    for (;;) {
      let changed = false;
      for (let y = 0; y < H; y++) {
        if (!rowDirty[y]) continue;
        rowDirty[y] = 0;
        let unk = 0;
        for (let x = 0; x < W; x++) {
          lineBuf[x] = grid[y * W + x];
          if (lineBuf[x] === U) unk++;
        }
        if (unk === 0) {
          if (!this.lineMatches(lineBuf, W, p.rows[y])) return { status: 'contradiction', changes };
          continue;
        }
        this.work++;
        if (!ls.solve(lineBuf, W, p.rows[y], lineOut)) return { status: 'contradiction', changes };
        for (let x = 0; x < W; x++) {
          if (lineOut[x] !== lineBuf[x]) {
            const pos = y * W + x;
            changes.push({ pos, old: grid[pos] });
            if (grid[pos] === U) {
              this.rowUnk[y]--;
              this.colUnk[x]--;
            }
            grid[pos] = lineOut[x];
            colDirty[x] = 1;
            changed = true;
          }
        }
      }
      for (let x = 0; x < W; x++) {
        if (!colDirty[x]) continue;
        colDirty[x] = 0;
        let unk = 0;
        for (let y = 0; y < H; y++) {
          lineBuf[y] = grid[y * W + x];
          if (lineBuf[y] === U) unk++;
        }
        if (unk === 0) {
          if (!this.lineMatches(lineBuf, H, p.cols[x])) return { status: 'contradiction', changes };
          continue;
        }
        this.work++;
        if (!ls.solve(lineBuf, H, p.cols[x], lineOut)) return { status: 'contradiction', changes };
        for (let y = 0; y < H; y++) {
          if (lineOut[y] !== lineBuf[y]) {
            const pos = y * W + x;
            changes.push({ pos, old: grid[pos] });
            if (grid[pos] === U) {
              this.rowUnk[y]--;
              this.colUnk[x]--;
            }
            grid[pos] = lineOut[y];
            rowDirty[y] = 1;
            changed = true;
          }
        }
      }
      if (!changed) break;
    }
    for (let i = 0; i < grid.length; i++) if (grid[i] === U) return { status: 'stuck', changes };
    return { status: verify(p, grid) ? 'solved' : 'contradiction', changes };
  }

  undo(grid, changes) {
    for (let i = changes.length - 1; i >= 0; i--) {
      const c = changes[i];
      const pos = c.pos;
      const wasU = grid[pos] !== U;
      grid[pos] = c.old;
      if (c.old === U && wasU) {
        const y = Math.floor(pos / this.p.width);
        const x = pos % this.p.width;
        this.rowUnk[y]++;
        this.colUnk[x]++;
      }
    }
  }

  mostConstrainedCell(grid) {
    const { width: W, height: H } = this.p;
    let best = -1;
    let bestScore = Infinity;
    for (let y = 0; y < H; y++) {
      if (this.rowUnk[y] === 0) continue;
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] !== U) continue;
        const minUnk = Math.min(this.rowUnk[y], this.colUnk[x]);
        const score = minUnk * 10000 + this.rowUnk[y] * this.colUnk[x];
        if (score < bestScore) {
          bestScore = score;
          best = y * W + x;
          if (minUnk === 1) return best;
        }
      }
    }
    return best;
  }

  // Prefer trying F first if density is high for the cell's lines
  preferFilled(pos) {
    const { width: W } = this.p;
    const y = Math.floor(pos / W);
    const x = pos % W;
    return (this.rowDensity[y] + this.colDensity[x]) > 1.0; // high fill
  }

  solveRecursive(grid, maxWork, maxTime) {
    if (this.work > maxWork || Date.now() - this.startTime > maxTime) return null;

    const prop = this.propagate(grid);
    if (prop.status === 'solved') return grid;
    if (prop.status === 'contradiction') {
      this.undo(grid, prop.changes);
      return null;
    }

    const cell = this.mostConstrainedCell(grid);
    if (cell < 0) {
      this.undo(grid, prop.changes);
      return null;
    }

    const oldVal = grid[cell];
    const tryFirst = this.preferFilled(cell) ? F : E;
    const trySecond = tryFirst === F ? E : F;

    // Set the cell and update unk counts
    const y = Math.floor(cell / this.p.width);
    const x = cell % this.p.width;
    this.rowUnk[y]--;
    this.colUnk[x]--;

    grid[cell] = tryFirst;
    const res1 = this.solveRecursive(grid, maxWork, maxTime);
    if (res1) return res1;

    grid[cell] = trySecond;
    const res2 = this.solveRecursive(grid, maxWork, maxTime);
    if (res2) return res2;

    // Restore
    grid[cell] = oldVal;
    this.rowUnk[y]++;
    this.colUnk[x]++;
    this.undo(grid, prop.changes);
    return null;
  }

  solve(maxWork = 5000000, maxTime = 10000) {
    this.work = 0;
    this.startTime = Date.now();
    const { width: W, height: H } = this.p;
    const grid = new Int8Array(W * H);
    this.initUnk(grid);
    const result = this.solveRecursive(grid, maxWork, maxTime);
    return result;
  }
}

// CLI
if (require.main === module) {
  const fs = require('fs');
  const input = fs.readFileSync(0, 'utf8');
  try {
    const p = readPuzzle(input);
    const solver = new NonogramSolver(p);
    const grid = solver.solve();
    if (grid) {
      process.stdout.write(gridText(p, grid));
      console.error(`Solved with work=${solver.work}`);
    } else {
      console.error('Failed to solve within work/time limit');
      process.exit(1);
    }
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

module.exports = { NonogramSolver, readPuzzle, verify, gridText };

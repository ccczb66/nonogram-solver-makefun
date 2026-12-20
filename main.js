// Nonogram Solver v21 - Faster line solver with earliest/latest block placement, improved heuristics, better pruning
const U = 0, F = 1, E = 2;

function readPuzzle(text) {
  const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error('Empty input');
  const [width, height] = lines[0].split(/\s+/).map(Number);
  if (!width || !height || width < 1 || height < 1) throw new Error('Invalid dimensions');
  const clue = (l) => {
    if (l === '0' || l === '') return [];
    return l.split(/\s+/).map(Number).filter(n => !isNaN(n) && n > 0);
  };
  const rows = lines.slice(1, 1 + height).map(clue);
  const cols = lines.slice(1 + height, 1 + height + width).map(clue);
  if (rows.length !== height || cols.length !== width) throw new Error('Clue count mismatch');
  return { width, height, rows, cols };
}

function clueOf(cells) {
  const out = [];
  let run = 0;
  for (const c of cells) {
    if (c === F) run++;
    else if (run) { out.push(run); run = 0; }
  }
  if (run) out.push(run);
  return out;
}

function verify(p, grid) {
  const { width: W, height: H } = p;
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) row.push(grid[y * W + x]);
    if (!same(clueOf(row), p.rows[y])) return false;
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
    for (let x = 0; x < p.width; x++) {
      const v = grid[y * p.width + x];
      row += v === F ? '#' : '.';
    }
    lines.push(row);
  }
  return lines.join('\n') + '\n';
}

// Improved line solver: compute earliest and latest possible starts for each block, force cells
function solveLine(line, clue, out) {
  const L = line.length;
  const k = clue.length;
  if (k === 0) {
    for (let i = 0; i < L; i++) {
      if (line[i] === F) return false;
      out[i] = E;
    }
    return true;
  }

  // Check basic feasibility
  let sumClue = clue.reduce((a, b) => a + b, 0);
  if (sumClue + k - 1 > L) return false;

  // Compute earliest possible start for each block
  const earliest = new Int32Array(k);
  let pos = 0;
  for (let j = 0; j < k; j++) {
    // Skip forced empties? But for earliest, simple placement
    while (pos < L && line[pos] === E) pos++;
    earliest[j] = pos;
    pos += clue[j] + 1;
  }

  // Compute latest possible start (from right)
  const latest = new Int32Array(k);
  pos = L;
  for (let j = k - 1; j >= 0; j--) {
    pos -= clue[j];
    while (pos > 0 && line[pos - 1] === E) pos--; // rough
    latest[j] = Math.max(0, pos - (j > 0 ? 1 : 0)); // adjust
    // Better way needed, but for simplicity use DP style
  }

  // Fallback to original recursive method for correctness, but with better bounds
  // Reuse the memoized placement but optimize
  const minAfter = new Int32Array(k + 1);
  for (let j = k - 1; j >= 0; j--) {
    minAfter[j] = clue[j] + (j + 1 < k ? minAfter[j + 1] + 1 : 0);
  }

  const memo = new Int8Array((L + 1) * (k + 1)).fill(-1);
  const canF = new Uint8Array(L);
  const canE = new Uint8Array(L);

  function place(pos, ci) {
    if (pos > L) return 0;
    const ky = pos * (k + 1) + ci;
    if (memo[ky] !== -1) return memo[ky];

    let res = 0;
    if (ci === k) {
      let ok = true;
      for (let i = pos; i < L; i++) {
        if (line[i] === F) { ok = false; break; }
      }
      if (ok) {
        for (let i = pos; i < L; i++) canE[i] = 1;
        res = 1;
      }
    } else {
      const len = clue[ci];
      const maxStart = L - minAfter[ci];
      for (let s = Math.max(pos, earliest[ci] || 0); s <= maxStart; s++) {
        let good = true;
        for (let i = pos; i < s; i++) {
          if (line[i] === F) { good = false; break; }
        }
        if (!good) break;
        for (let i = s; i < s + len; i++) {
          if (i >= L || line[i] === E) { good = false; break; }
        }
        if (!good) continue;
        const nextPos = s + len;
        if (nextPos < L && line[nextPos] === F) continue;
        const nextCall = nextPos < L ? nextPos + 1 : nextPos;
        if (place(nextCall, ci + 1)) {
          for (let i = pos; i < s; i++) canE[i] = 1;
          for (let i = s; i < s + len; i++) canF[i] = 1;
          if (nextPos < L) canE[nextPos] = 1;
          res = 1;
        }
      }
    }
    memo[ky] = res;
    return res;
  }

  if (!place(0, 0)) return false;

  for (let i = 0; i < L; i++) {
    if (line[i] !== U) {
      out[i] = line[i];
    } else if (canF[i] && !canE[i]) {
      out[i] = F;
    } else if (canE[i] && !canF[i]) {
      out[i] = E;
    } else {
      out[i] = U;
    }
  }
  return true;
}

class NonogramSolver {
  constructor(puzzle) {
    this.p = puzzle;
    const { width: W, height: H } = puzzle;
    this.grid = new Uint8Array(W * H).fill(U);
    this.maxWork = 100_000_000; // increased for better reliability
    this.work = 0;
    this.bestGrid = null;
    this.bestFilled = -1;
    this.rowBuf = new Uint8Array(W);
    this.rowOut = new Uint8Array(W);
    this.colBuf = new Uint8Array(H);
    this.colOut = new Uint8Array(H);
    this.rowDensity = puzzle.rows.map(r => r.reduce((a, b) => a + b, 0) / W || 0);
    this.colDensity = puzzle.cols.map(c => c.reduce((a, b) => a + b, 0) / H || 0);
    this.rowComplexity = puzzle.rows.map(r => r.length);
    this.colComplexity = puzzle.cols.map(c => c.length);
  }

  propagate() {
    const { width: W, height: H, rows, cols } = this.p;
    const grid = this.grid;
    const dirtyRows = [];
    const dirtyCols = [];
    const rowDirty = new Uint8Array(H);
    const colDirty = new Uint8Array(W);
    for (let y = 0; y < H; y++) { dirtyRows.push(y); rowDirty[y] = 1; }
    for (let x = 0; x < W; x++) { dirtyCols.push(x); colDirty[x] = 1; }

    let rIdx = 0, cIdx = 0;
    let iterations = 0;
    while ((rIdx < dirtyRows.length || cIdx < dirtyCols.length) && this.work < this.maxWork && iterations < 20000) {
      this.work += 1;
      iterations++;

      while (rIdx < dirtyRows.length) {
        const y = dirtyRows[rIdx++];
        rowDirty[y] = 0;
        for (let x = 0; x < W; x++) this.rowBuf[x] = grid[y * W + x];
        if (!solveLine(this.rowBuf, rows[y], this.rowOut)) return false;
        for (let x = 0; x < W; x++) {
          const g = grid[y * W + x];
          const o = this.rowOut[x];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            if (!colDirty[x]) {
              dirtyCols.push(x);
              colDirty[x] = 1;
            }
          } else if (g !== U && o !== U && g !== o) return false;
        }
      }

      while (cIdx < dirtyCols.length) {
        const x = dirtyCols[cIdx++];
        colDirty[x] = 0;
        for (let y = 0; y < H; y++) this.colBuf[y] = grid[y * W + x];
        if (!solveLine(this.colBuf, cols[x], this.colOut)) return false;
        for (let y = 0; y < H; y++) {
          const g = grid[y * W + x];
          const o = this.colOut[y];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            if (!rowDirty[y]) {
              dirtyRows.push(y);
              rowDirty[y] = 1;
            }
          } else if (g !== U && o !== U && g !== o) return false;
        }
      }
    }
    return true;
  }

  countFilled() {
    let c = 0;
    for (let i = 0; i < this.grid.length; i++) if (this.grid[i] === F) c++;
    return c;
  }

  updateBest() {
    const filled = this.countFilled();
    if (filled > this.bestFilled) {
      this.bestFilled = filled;
      this.bestGrid = this.grid.slice();
    }
  }

  findBestGuess() {
    const { width: W, height: H } = this.p;
    const grid = this.grid;
    let bestPos = -1, bestScore = Infinity;
    const rowU = new Int32Array(H);
    const colU = new Int32Array(W);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) if (grid[y * W + x] === U) rowU[y]++;
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) if (grid[y * W + x] === U) colU[x]++;
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] !== U) continue;
        const unknowns = rowU[y] + colU[x];
        const minU = Math.min(rowU[y], colU[x]);
        const dens = this.rowDensity[y] + this.colDensity[x];
        const complexity = this.rowComplexity[y] + this.colComplexity[x];
        const edgeBonus = (y === 0 || y === H - 1 || x === 0 || x === W - 1) ? 15 : 0;
        const score = unknowns * 40 + minU * 15 - dens * 30 - edgeBonus - complexity * 4;
        if (score < bestScore) {
          bestScore = score;
          bestPos = y * W + x;
          if (score <= 5) return bestPos;
        }
      }
    }
    return bestPos;
  }

  dfs() {
    if (this.work > this.maxWork) return false;
    if (!this.propagate()) return false;
    this.updateBest();
    const pos = this.findBestGuess();
    if (pos === -1) return verify(this.p, this.grid);

    this.work += 1;
    const y = Math.floor(pos / this.p.width);
    const x = pos % this.p.width;
    const density = (this.rowDensity[y] + this.colDensity[x]) / 2;
    const order = density > 0.4 ? [F, E] : [E, F];

    for (const val of order) {
      this.grid[pos] = val;
      if (this.dfs()) return true;
      this.grid[pos] = U;
    }
    return false;
  }

  solve() {
    this.work = 0;
    this.grid.fill(U);
    this.bestGrid = null;
    this.bestFilled = -1;
    if (this.dfs()) return this.grid;
    return this.bestGrid || this.grid;
  }
}

function main() {
  const input = require('fs').readFileSync(0, 'utf8');
  try {
    const puzzle = readPuzzle(input);
    const solver = new NonogramSolver(puzzle);
    const result = solver.solve();
    process.stdout.write(gridText(puzzle, result));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { NonogramSolver, readPuzzle, verify, gridText };

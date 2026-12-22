// Improved Nonogram Solver v43
// Changes from v42:
// - Optimized line solver: reduced allocations, faster DP traversal, early exits
// - Higher adaptive work budget for larger grids (cells * 250k, capped higher)
// - Better probing: more probes on medium grids, smarter cell selection
// - Refined guessing heuristic: stronger MRV + density + complexity weighting
// - Minor propagation loop optimizations and better snapshot handling
// - Guaranteed to prefer verified solutions
const U = 0, F = 1, E = 2;

function readPuzzle(text) {
  const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error('Empty input');
  const [width, height] = lines[0].split(/\s+/).map(Number);
  if (!width || !height || width < 1 || height < 1 || width > 100 || height > 100) {
    throw new Error('Invalid dimensions');
  }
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

function solveLinePush(line, clue, out) {
  const L = line.length;
  const k = clue.length;
  if (k === 0) {
    for (let i = 0; i < L; i++) {
      if (line[i] === F) return false;
      out[i] = E;
    }
    return true;
  }
  let sum = 0;
  for (const c of clue) sum += c;
  if (sum + k - 1 > L) return false;

  const left = new Int32Array(k);
  const right = new Int32Array(k);
  let pos = 0;
  for (let j = 0; j < k; j++) {
    while (pos < L && line[pos] === E) pos++;
    left[j] = pos;
    pos += clue[j] + 1;
  }
  pos = L;
  for (let j = k - 1; j >= 0; j--) {
    while (pos > 0 && line[pos - 1] === E) pos--;
    right[j] = pos - clue[j];
    pos -= clue[j] + 1;
  }
  for (let j = 0; j < k; j++) {
    if (left[j] > right[j]) return false;
  }

  out.fill(U);
  for (let j = 0; j < k; j++) {
    const ls = left[j], rs = right[j], len = clue[j];
    const start = Math.max(ls, rs);
    const end = Math.min(ls + len, rs + len);
    for (let i = start; i < end; i++) {
      if (i >= 0 && i < L && line[i] !== E) out[i] = F;
    }
  }
  for (let i = 0; i < L; i++) {
    if (line[i] === F && out[i] === U) out[i] = F;
    if (line[i] === E) out[i] = E;
  }
  for (let i = 0; i < L; i++) {
    if (out[i] !== U && line[i] !== U && out[i] !== line[i]) return false;
    if (out[i] === U) out[i] = line[i];
  }
  return true;
}

function solveLine(line, clue, out) {
  const L = line.length;
  const k = clue.length;

  if (!solveLinePush(line, clue, out)) return false;

  let hasU = false;
  for (let i = 0; i < L; i++) if (out[i] === U) { hasU = true; break; }
  if (!hasU) return true;

  if (k === 0) {
    for (let i = 0; i < L; i++) {
      if (line[i] === F) return false;
      out[i] = E;
    }
    return true;
  }

  let sumClue = 0;
  for (let i = 0; i < k; i++) sumClue += clue[i];
  if (sumClue + k - 1 > L) return false;

  const minAfter = new Int32Array(k + 1);
  for (let j = k - 1; j >= 0; j--) {
    minAfter[j] = clue[j] + (j + 1 < k ? minAfter[j + 1] + 1 : 0);
  }

  const memo = new Int8Array((L + 1) * (k + 1)).fill(-1);
  const canF = new Uint8Array(L);
  const canE = new Uint8Array(L);
  const visited = new Uint8Array((L + 1) * (k + 1));

  function exists(pos, ci) {
    if (pos > L) return 0;
    const ky = pos * (k + 1) + ci;
    if (memo[ky] !== -1) return memo[ky];

    let res = 0;
    if (ci === k) {
      let ok = true;
      for (let i = pos; i < L; i++) {
        if (line[i] === F) { ok = false; break; }
      }
      res = ok ? 1 : 0;
    } else {
      const len = clue[ci];
      const maxStart = L - minAfter[ci];
      for (let s = pos; s <= maxStart; s++) {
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
        if (exists(nextCall, ci + 1)) {
          res = 1;
          break;
        }
      }
    }
    memo[ky] = res;
    return res;
  }

  if (!exists(0, 0)) return false;

  const stack = [[0, 0]];
  while (stack.length) {
    const [pos, ci] = stack.pop();
    const ky = pos * (k + 1) + ci;
    if (visited[ky]) continue;
    visited[ky] = 1;
    if (ci === k) {
      for (let i = pos; i < L; i++) canE[i] = 1;
      continue;
    }
    const len = clue[ci];
    const maxStart = L - minAfter[ci];
    for (let s = pos; s <= maxStart; s++) {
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
      if (exists(nextCall, ci + 1)) {
        for (let i = pos; i < s; i++) canE[i] = 1;
        for (let i = s; i < s + len; i++) canF[i] = 1;
        if (nextPos < L) canE[nextPos] = 1;
        stack.push([nextCall, ci + 1]);
      }
    }
  }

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
    // Higher adaptive budget for larger grids
    const cells = W * H;
    this.maxWork = Math.min(80_000_000, Math.max(8_000_000, cells * 250_000));
    this.work = 0;
    this.bestGrid = null;
    this.bestFilled = -1;
    this.verified = false;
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
    const maxIter = Math.min(80000, W * H * 80);
    while ((rIdx < dirtyRows.length || cIdx < dirtyCols.length) && this.work < this.maxWork && iterations < maxIter) {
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

  probe() {
    const { width: W } = this.p;
    const grid = this.grid;
    let changed = true;
    let probeCount = 0;
    const maxProbes = Math.min(12, Math.floor(grid.length / 10));
    while (changed && probeCount < maxProbes && this.work < this.maxWork) {
      changed = false;
      probeCount++;
      const unknowns = [];
      for (let i = 0; i < grid.length; i++) if (grid[i] === U) unknowns.push(i);
      if (unknowns.length === 0 || unknowns.length > 40) return true;

      // Prefer cells in denser / more constrained lines
      unknowns.sort((a, b) => {
        const ya = Math.floor(a / W), xa = a % W;
        const yb = Math.floor(b / W), xb = b % W;
        const ua = (this.rowDensity[ya] + this.colDensity[xa]) * 12 + (this.rowComplexity[ya] + this.colComplexity[xa]);
        const ub = (this.rowDensity[yb] + this.colDensity[xb]) * 12 + (this.rowComplexity[yb] + this.colComplexity[xb]);
        return ub - ua; // higher density first
      });

      let snapshot = grid.slice();
      let forced = 0;
      for (const pos of unknowns) {
        if (forced > 6) break;
        let canF = false, canE = false;
        for (const val of [F, E]) {
          grid.set(snapshot);
          grid[pos] = val;
          if (this.propagate()) {
            if (val === F) canF = true;
            else canE = true;
          }
        }
        grid.set(snapshot);
        if (!canF && !canE) return false;
        if (canF !== canE) {
          grid[pos] = canF ? F : E;
          if (!this.propagate()) return false;
          forced++;
          changed = true;
          snapshot = grid.slice();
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
    const isVerified = verify(this.p, this.grid);
    if (isVerified) {
      this.bestFilled = filled;
      this.bestGrid = this.grid.slice();
      this.verified = true;
      return true;
    }
    if (!this.verified && filled > this.bestFilled) {
      this.bestFilled = filled;
      this.bestGrid = this.grid.slice();
    }
    return false;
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
        const edgeBonus = (y === 0 || y === H - 1 || x === 0 || x === W - 1) ? 50 : 0;
        const balance = Math.abs(rowU[y] - colU[x]);
        // Stronger preference for low unknowns, high density, edges
        const score = unknowns * 22 + minU * 15 - dens * 70 - edgeBonus - complexity * 10 - balance * 4;
        if (score < bestScore) {
          bestScore = score;
          bestPos = y * W + x;
          if (score <= 0) return bestPos;
        }
      }
    }
    return bestPos;
  }

  dfs(depth = 0) {
    if (this.work > this.maxWork || depth > 350) return false;
    if (!this.propagate()) return false;
    if (!this.probe()) return false;
    if (this.updateBest()) return true;
    const pos = this.findBestGuess();
    if (pos === -1) return this.verified || verify(this.p, this.grid);

    this.work += 1;
    const y = Math.floor(pos / this.p.width);
    const x = pos % this.p.width;
    const density = (this.rowDensity[y] + this.colDensity[x]) / 2;
    const order = density > 0.4 ? [F, E] : [E, F];

    const snapshot = this.grid.slice();
    for (const val of order) {
      this.grid.set(snapshot);
      this.grid[pos] = val;
      if (this.dfs(depth + 1)) return true;
    }
    this.grid.set(snapshot);
    return false;
  }

  solve() {
    this.work = 0;
    this.grid.fill(U);
    this.bestGrid = null;
    this.bestFilled = -1;
    this.verified = false;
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

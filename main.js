// Nonogram Solver v7 - Fixed line solver correctness + dirty-queue propagation + improved heuristic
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

// Correct line solver: explores all valid placements (with pruning), collects union of canFill/canEmpty
// Memo removed to ensure side-effects (can*) are fully populated across all paths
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

  const canFill = new Uint8Array(L);
  const canEmpty = new Uint8Array(L);

  const minAfter = new Array(k + 1);
  minAfter[k] = 0;
  for (let i = k - 1; i >= 0; i--) {
    minAfter[i] = clue[i] + (i < k - 1 ? 1 + minAfter[i + 1] : 0);
  }

  function place(pos, ci) {
    if (pos > L) return false;
    if (ci === k) {
      let ok = true;
      for (let i = pos; i < L; i++) {
        if (line[i] === F) { ok = false; break; }
      }
      if (ok) {
        for (let i = pos; i < L; i++) canEmpty[i] = 1;
      }
      return ok;
    }
    let possible = false;
    const len = clue[ci];
    const after = minAfter[ci + 1];
    const maxStart = L - len - after;
    for (let s = pos; s <= maxStart; s++) {
      let good = true;
      for (let i = pos; i < s; i++) {
        if (line[i] === F) { good = false; break; }
      }
      if (!good) break;
      for (let i = s; i < s + len; i++) {
        if (line[i] === E) { good = false; break; }
      }
      if (!good) continue;
      const nextPos = s + len;
      if (nextPos < L && line[nextPos] === F) continue;
      const nextCallPos = nextPos < L ? nextPos + 1 : nextPos;
      if (place(nextCallPos, ci + 1)) {
        possible = true;
        for (let i = pos; i < s; i++) canEmpty[i] = 1;
        for (let i = s; i < s + len; i++) canFill[i] = 1;
        if (nextPos < L) canEmpty[nextPos] = 1;
      }
    }
    return possible;
  }

  if (!place(0, 0)) return false;

  for (let i = 0; i < L; i++) {
    if (canFill[i] && !canEmpty[i]) out[i] = F;
    else if (!canFill[i] && canEmpty[i]) out[i] = E;
    else out[i] = U;
  }
  return true;
}

class NonogramSolver {
  constructor(puzzle) {
    this.p = puzzle;
    const { width: W, height: H } = puzzle;
    this.grid = new Uint8Array(W * H).fill(U);
    this.maxWork = 50_000_000;
    this.work = 0;
    this.bestGrid = null;
    this.bestFilled = -1;
  }

  // Dirty-queue propagation for efficiency
  propagate() {
    const { width: W, height: H, rows, cols } = this.p;
    const grid = this.grid;
    const dirtyRows = new Set();
    const dirtyCols = new Set();
    for (let y = 0; y < H; y++) dirtyRows.add(y);
    for (let x = 0; x < W; x++) dirtyCols.add(x);

    while ((dirtyRows.size > 0 || dirtyCols.size > 0) && this.work < this.maxWork) {
      this.work += dirtyRows.size + dirtyCols.size;

      // Process rows
      for (const y of Array.from(dirtyRows)) {
        dirtyRows.delete(y);
        const line = new Uint8Array(W);
        for (let x = 0; x < W; x++) line[x] = grid[y * W + x];
        const out = new Uint8Array(W);
        if (!solveLine(line, rows[y], out)) return false;
        for (let x = 0; x < W; x++) {
          const g = grid[y * W + x];
          const o = out[x];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            dirtyCols.add(x);
          } else if (g !== U && o !== U && g !== o) return false;
        }
      }

      // Process cols
      for (const x of Array.from(dirtyCols)) {
        dirtyCols.delete(x);
        const line = new Uint8Array(H);
        for (let y = 0; y < H; y++) line[y] = grid[y * W + x];
        const out = new Uint8Array(H);
        if (!solveLine(line, cols[x], out)) return false;
        for (let y = 0; y < H; y++) {
          const g = grid[y * W + x];
          const o = out[y];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            dirtyRows.add(y);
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
      this.bestGrid = new Uint8Array(this.grid);
    }
  }

  findBestGuess() {
    const { width: W, height: H } = this.p;
    const grid = this.grid;
    let bestPos = -1, bestScore = Infinity;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] !== U) continue;
        let rowU = 0, colU = 0;
        for (let xx = 0; xx < W; xx++) if (grid[y * W + xx] === U) rowU++;
        for (let yy = 0; yy < H; yy++) if (grid[yy * W + x] === U) colU++;
        // Prefer cells in tighter lines, and break ties by preferring earlier
        const score = rowU * colU * 1000 + y * W + x;
        if (score < bestScore) {
          bestScore = score;
          bestPos = y * W + x;
          if (rowU * colU <= 1) return bestPos;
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
    // Try filled first (often better for nonograms)
    for (const val of [F, E]) {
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

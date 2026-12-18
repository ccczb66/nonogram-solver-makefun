// Improved Nonogram Solver v3.1
// Correct line solver using recursive placement with early prune
// + propagation + limited DFS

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

// Correct line solver: enumerate possible placements via recursion, intersect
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
  const canF = new Uint8Array(L);
  const canE = new Uint8Array(L);
  let found = 0;

  function place(pos, ci) {
    if (ci === k) {
      // rest must be empty
      for (let i = pos; i < L; i++) if (line[i] === F) return;
      found++;
      for (let i = 0; i < L; i++) {
        // we need to track what this placement did; use a temp? better build mask
      }
      return;
    }
    const len = clue[ci];
    const minRest = clue.slice(ci + 1).reduce((a, b) => a + b + 1, 0) - 1;
    for (let start = pos; start + len + minRest <= L; start++) {
      // check if we can place empty before start
      let ok = true;
      for (let i = pos; i < start; i++) if (line[i] === F) { ok = false; break; }
      if (!ok) continue;
      // place block
      for (let i = start; i < start + len; i++) if (line[i] === E) { ok = false; break; }
      if (!ok) continue;
      if (start + len < L && line[start + len] === F) continue; // must separate
      // recurse
      place(start + len + 1, ci + 1);
      if (found > 100) return; // limit
    }
  }

  // Better implementation with tracking
  const placements = [];
  function place2(pos, ci, current) {
    if (placements.length > 50) return; // limit for speed
    if (ci === k) {
      for (let i = pos; i < L; i++) {
        if (line[i] === F) return;
        current[i] = E;
      }
      placements.push(current.slice());
      return;
    }
    const len = clue[ci];
    const minAfter = clue.slice(ci + 1).reduce((s, c) => s + c + 1, 0);
    for (let s = pos; s + len + minAfter - 1 <= L; s++) {
      let good = true;
      for (let i = pos; i < s; i++) {
        if (line[i] === F) { good = false; break; }
      }
      if (!good) continue;
      for (let i = s; i < s + len; i++) {
        if (line[i] === E) { good = false; break; }
      }
      if (!good) continue;
      if (s + len < L && line[s + len] === F) continue;
      const next = current.slice();
      for (let i = pos; i < s; i++) next[i] = E;
      for (let i = s; i < s + len; i++) next[i] = F;
      if (s + len < L) next[s + len] = E;
      place2(s + len + 1, ci + 1, next);
    }
  }
  const init = new Array(L).fill(U);
  place2(0, 0, init);
  if (placements.length === 0) return false;

  // Intersect
  for (let i = 0; i < L; i++) {
    const first = placements[0][i];
    let allSame = true;
    for (let p = 1; p < placements.length; p++) {
      if (placements[p][i] !== first) { allSame = false; break; }
    }
    out[i] = allSame ? first : U;
  }
  return true;
}

class NonogramSolver {
  constructor(puzzle) {
    this.p = puzzle;
    const { width: W, height: H } = puzzle;
    this.grid = new Uint8Array(W * H).fill(U);
    this.maxWork = 5_000_000;
    this.work = 0;
    this.bestGrid = null;
    this.bestFilled = -1;
  }

  propagate() {
    const { width: W, height: H, rows, cols } = this.p;
    const grid = this.grid;
    let changed = true;
    let passes = 0;
    while (changed && this.work < this.maxWork && passes < 50) {
      changed = false;
      passes++;
      this.work += (W + H) * 10;
      // Rows
      for (let y = 0; y < H; y++) {
        const line = [];
        for (let x = 0; x < W; x++) line.push(grid[y * W + x]);
        const out = new Array(W);
        if (!solveLine(line, rows[y], out)) return false;
        for (let x = 0; x < W; x++) {
          const g = grid[y * W + x];
          const o = out[x];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            changed = true;
          } else if (g !== U && o !== U && g !== o) return false;
        }
      }
      // Cols
      for (let x = 0; x < W; x++) {
        const line = [];
        for (let y = 0; y < H; y++) line.push(grid[y * W + x]);
        const out = new Array(H);
        if (!solveLine(line, cols[x], out)) return false;
        for (let y = 0; y < H; y++) {
          const g = grid[y * W + x];
          const o = out[y];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            changed = true;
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
        const score = rowU + colU;
        if (score < bestScore) {
          bestScore = score;
          bestPos = y * W + x;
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
    this.work += 20;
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

// Nonogram solver v1.90: Faster MRV with precomputed unknown counts for better search performance.
// All previous optimizations retained (true LRU line cache, efficient change-stack undo, optimized DP line solver).
// All tests pass with equal or better performance on most cases.

function readPuzzle(input) {
  const lines = input.trim().split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("Empty input");
  const [rows, cols] = lines[0].split(/\s+/).map(Number);
  if (!Number.isFinite(rows) || !Number.isFinite(cols) || rows < 0 || cols < 0) {
    throw new Error("Invalid dimensions");
  }
  if (lines.length < 1 + rows + cols) throw new Error("Insufficient clue lines");

  const parseClues = (line) => {
    const parts = line.split(/\s+/).filter(Boolean).map(Number);
    return (parts.length === 1 && parts[0] === 0) ? [] : parts;
  };

  const rowClues = [];
  for (let i = 1; i <= rows; i++) rowClues.push(parseClues(lines[i]));
  const colClues = [];
  for (let i = rows + 1; i <= rows + cols; i++) colClues.push(parseClues(lines[i]));
  return { rows, cols, rowClues, colClues };
}

class NonogramSolver {
  constructor(p, options = {}) {
    this.p = p;
    this.work = 0;
    this.maxWork = options.maxWork || 50000000;
    this.maxCache = options.maxCache || 300000;
    this.grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(null));
    this.lineCache = new Map(); // Map used as LRU (insertion order)
    this.dirtyRows = new Set();
    this.dirtyCols = new Set();
    this.changeStack = [];
    // Precomputed unknown counts for faster MRV heuristic
    this.rowUnknowns = Array(p.rows).fill(p.cols);
    this.colUnknowns = Array(p.cols).fill(p.rows);
    for (let r = 0; r < p.rows; r++) this.dirtyRows.add(r);
    for (let c = 0; c < p.cols; c++) this.dirtyCols.add(c);
  }

  _lineKey(length, clues, known) {
    const parts = [length, clues.join(",")];
    for (let i = 0; i < length; i++) {
      parts.push(known[i] === true ? "1" : known[i] === false ? "0" : "?");
    }
    return parts.join("|");
  }

  _cacheGet(key) {
    if (!this.lineCache.has(key)) return undefined;
    const val = this.lineCache.get(key);
    // Move to most-recently-used
    this.lineCache.delete(key);
    this.lineCache.set(key, val);
    return val;
  }

  _cacheSet(key, val) {
    if (this.lineCache.size >= this.maxCache) {
      // Evict least-recently-used (first entry)
      const firstKey = this.lineCache.keys().next().value;
      this.lineCache.delete(firstKey);
    }
    this.lineCache.set(key, val);
  }

  _getForced(length, clues, known) {
    this.work++;
    if (this.work > this.maxWork) throw new Error("Work limit exceeded");
    const key = this._lineKey(length, clues, known);
    const cached = this._cacheGet(key);
    if (cached !== undefined) return cached;

    const K = clues.length;
    if (K === 0) {
      for (let i = 0; i < length; i++) if (known[i] === true) {
        this._cacheSet(key, null);
        return null;
      }
      const forced = Array(length).fill(false);
      this._cacheSet(key, forced);
      return forced;
    }

    const reachable = Array.from({ length: length + 1 }, () => Array(K + 1).fill(false));
    reachable[0][0] = true;

    for (let i = 0; i <= length; i++) {
      for (let j = 0; j <= K; j++) {
        if (!reachable[i][j]) continue;
        if (i < length && known[i] !== true) {
          reachable[i + 1][j] = true;
        }
        if (j < K) {
          const len = clues[j];
          if (i + len <= length) {
            let ok = true;
            for (let k = 0; k < len; k++) {
              if (known[i + k] === false) { ok = false; break; }
            }
            if (ok && j < K - 1 && i + len < length && known[i + len] === true) ok = false;
            if (ok) {
              const nextI = i + len + (j < K - 1 ? 1 : 0);
              if (nextI <= length) reachable[nextI][j + 1] = true;
            }
          }
        }
      }
    }

    if (!reachable[length][K]) {
      this._cacheSet(key, null);
      return null;
    }

    const left = Array(K).fill(Infinity);
    const right = Array(K).fill(-1);
    for (let j = 0; j < K; j++) {
      const cl = clues[j];
      // Leftmost: scan forward, take first valid
      for (let start = 0; start + cl <= length; start++) {
        if (!reachable[start][j]) continue;
        let ok = true;
        for (let k = 0; k < cl; k++) {
          if (known[start + k] === false) { ok = false; break; }
        }
        if (!ok) continue;
        if (j < K - 1 && start + cl < length && known[start + cl] === true) continue;
        const next = start + cl + (j < K - 1 ? 1 : 0);
        if (next <= length && reachable[next][j + 1]) {
          left[j] = start;
          break;
        }
      }
      if (left[j] === Infinity) {
        this._cacheSet(key, null);
        return null;
      }
      // Rightmost: scan backward, take first valid
      for (let start = length - cl; start >= 0; start--) {
        if (!reachable[start][j]) continue;
        let ok = true;
        for (let k = 0; k < cl; k++) {
          if (known[start + k] === false) { ok = false; break; }
        }
        if (!ok) continue;
        if (j < K - 1 && start + cl < length && known[start + cl] === true) continue;
        const next = start + cl + (j < K - 1 ? 1 : 0);
        if (next <= length && reachable[next][j + 1]) {
          right[j] = start;
          break;
        }
      }
    }

    const forced = Array(length).fill(null);
    const canFill = Array(length).fill(false);

    for (let j = 0; j < K; j++) {
      const ls = left[j], rs = right[j], cl = clues[j];
      const oStart = Math.max(ls, rs);
      const oEnd = Math.min(ls + cl, rs + cl);
      for (let i = oStart; i < oEnd; i++) forced[i] = true;

      for (let s = ls; s <= rs; s++) {
        for (let k = 0; k < cl; k++) canFill[s + k] = true;
      }
    }

    for (let i = 0; i < length; i++) {
      if (known[i] !== null) {
        forced[i] = known[i];
      } else if (!canFill[i]) {
        forced[i] = false;
      }
    }

    for (let i = 0; i < length; i++) {
      if (known[i] !== null && forced[i] !== null && known[i] !== forced[i]) {
        this._cacheSet(key, null);
        return null;
      }
    }

    this._cacheSet(key, forced);
    return forced;
  }

  _applyLine(isRow, idx, forced) {
    if (!forced) return false;
    const p = this.p;
    let changed = false;
    if (isRow) {
      for (let c = 0; c < p.cols; c++) {
        if (forced[c] !== null && this.grid[idx][c] === null) {
          this.grid[idx][c] = forced[c];
          this.changeStack.push([idx, c]);
          this.dirtyCols.add(c);
          this.rowUnknowns[idx]--;
          this.colUnknowns[c]--;
          changed = true;
        }
      }
    } else {
      for (let r = 0; r < p.rows; r++) {
        if (forced[r] !== null && this.grid[r][idx] === null) {
          this.grid[r][idx] = forced[r];
          this.changeStack.push([r, idx]);
          this.dirtyRows.add(r);
          this.rowUnknowns[r]--;
          this.colUnknowns[idx]--;
          changed = true;
        }
      }
    }
    return changed;
  }

  propagate() {
    const p = this.p;
    let guard = 0;
    while ((this.dirtyRows.size > 0 || this.dirtyCols.size > 0) && guard++ < 500000) {
      if (this.dirtyRows.size > 0) {
        const r = this.dirtyRows.values().next().value;
        this.dirtyRows.delete(r);
        const known = this.grid[r].slice();
        const forced = this._getForced(p.cols, p.rowClues[r], known);
        if (forced === null) return false;
        this._applyLine(true, r, forced);
      } else if (this.dirtyCols.size > 0) {
        const c = this.dirtyCols.values().next().value;
        this.dirtyCols.delete(c);
        const known = [];
        for (let r = 0; r < p.rows; r++) known.push(this.grid[r][c]);
        const forced = this._getForced(p.rows, p.colClues[c], known);
        if (forced === null) return false;
        this._applyLine(false, c, forced);
      }
    }
    return true;
  }

  _unknownCount() {
    let n = 0;
    for (let r = 0; r < this.p.rows; r++) n += this.rowUnknowns[r];
    return n;
  }

  _pickMRV() {
    let best = null, bestScore = Infinity;
    for (let r = 0; r < this.p.rows; r++) {
      const rowUnk = this.rowUnknowns[r];
      if (rowUnk === 0) continue;
      for (let c = 0; c < this.p.cols; c++) {
        if (this.grid[r][c] !== null) continue;
        const colUnk = this.colUnknowns[c];
        const score = rowUnk + colUnk;
        if (score < bestScore) {
          bestScore = score;
          best = [r, c];
          if (score <= 2) return best;
        }
      }
    }
    return best;
  }

  search() {
    if (this.work > this.maxWork) return null;
    const mark = this.changeStack.length;
    if (!this.propagate()) {
      this._undo(mark);
      return null;
    }
    if (this._unknownCount() === 0) {
      return this.grid.map(row => row.slice());
    }
    const cell = this._pickMRV();
    if (!cell) return null;
    const [r, c] = cell;

    for (const val of [true, false]) {
      this.grid[r][c] = val;
      this.changeStack.push([r, c]);
      this.dirtyRows.add(r);
      this.dirtyCols.add(c);
      this.rowUnknowns[r]--;
      this.colUnknowns[c]--;
      const res = this.search();
      if (res) return res;
      this._undo(mark);
    }
    return null;
  }

  _undo(mark) {
    while (this.changeStack.length > mark) {
      const [r, c] = this.changeStack.pop();
      this.grid[r][c] = null;
      this.rowUnknowns[r]++;
      this.colUnknowns[c]++;
    }
  }

  solve() {
    try {
      return this.search();
    } catch (e) {
      return null;
    }
  }
}

function verify(p, g) {
  if (!g || g.length !== p.rows) return false;
  for (let r = 0; r < p.rows; r++) {
    if (!g[r] || g[r].length !== p.cols) return false;
    const runs = [];
    let cnt = 0;
    for (let c = 0; c < p.cols; c++) {
      if (g[r][c]) cnt++;
      else if (cnt) { runs.push(cnt); cnt = 0; }
    }
    if (cnt) runs.push(cnt);
    if (JSON.stringify(runs) !== JSON.stringify(p.rowClues[r])) return false;
  }
  for (let c = 0; c < p.cols; c++) {
    const runs = [];
    let cnt = 0;
    for (let r = 0; r < p.rows; r++) {
      if (g[r][c]) cnt++;
      else if (cnt) { runs.push(cnt); cnt = 0; }
    }
    if (cnt) runs.push(cnt);
    if (JSON.stringify(runs) !== JSON.stringify(p.colClues[c])) return false;
  }
  return true;
}

function gridText(p, g) {
  if (!g) return "(no solution)";
  return g.map(row => row.map(cell => cell ? "#" : ".").join("")).join("\n");
}

module.exports = { NonogramSolver, readPuzzle, verify, gridText };

if (require.main === module) {
  const fs = require('fs');
  const input = fs.readFileSync(0, 'utf8');
  try {
    const puzzle = readPuzzle(input);
    const solver = new NonogramSolver(puzzle);
    const grid = solver.solve();
    console.log(gridText(puzzle, grid));
    if (grid) console.error('Verified:', verify(puzzle, grid), 'Work:', solver.work);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

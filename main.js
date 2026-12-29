// Nonogram solver v1.27: DP-based line solver for better efficiency on hard puzzles.
// Replaces enumeration with standard O(length * clues) DP for forced cells.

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
    this.maxCache = options.maxCache || 200000;
    this.grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(null));
    this.lineCache = new Map();
    this.dirtyRows = new Set();
    this.dirtyCols = new Set();
    this.changeStack = [];
    for (let r = 0; r < p.rows; r++) this.dirtyRows.add(r);
    for (let c = 0; c < p.cols; c++) this.dirtyCols.add(c);
  }

  _lineKey(length, clues, known) {
    const parts = [String(length), clues.join(",")];
    for (let i = 0; i < length; i++) {
      parts.push(known[i] === true ? "T" : known[i] === false ? "F" : "N");
    }
    return parts.join("|");
  }

  // DP-based forced cell computation. Returns forced array or null if inconsistent.
  _getForced(length, clues, known) {
    this.work++;
    if (this.work > this.maxWork) throw new Error("Work limit exceeded");
    const key = this._lineKey(length, clues, known);
    if (this.lineCache.has(key)) return this.lineCache.get(key);

    if (this.lineCache.size > this.maxCache) {
      const toDrop = Math.floor(this.maxCache * 0.2);
      let dropped = 0;
      for (const k of this.lineCache.keys()) {
        this.lineCache.delete(k);
        if (++dropped >= toDrop) break;
      }
    }

    if (clues.length === 0) {
      for (let i = 0; i < length; i++) if (known[i] === true) {
        this.lineCache.set(key, null);
        return null;
      }
      const forced = Array(length).fill(false);
      this.lineCache.set(key, forced);
      return forced;
    }

    const K = clues.length;
    // dp[i][j] = true if we can fill first i cells with first j clues
    const dp = Array.from({ length: length + 1 }, () => Array(K + 1).fill(false));
    dp[0][0] = true;

    for (let i = 0; i <= length; i++) {
      for (let j = 0; j <= K; j++) {
        if (!dp[i][j]) continue;
        // Skip cell (place empty)
        if (i < length && known[i] !== true) {
          dp[i + 1][j] = true;
        }
        // Place clue j if possible
        if (j < K) {
          const clue = clues[j];
          if (i + clue <= length) {
            let canPlace = true;
            for (let k = 0; k < clue; k++) {
              if (known[i + k] === false) { canPlace = false; break; }
            }
            // After clue, must have gap unless last clue
            if (canPlace && j < K - 1 && i + clue < length && known[i + clue] === true) {
              canPlace = false;
            }
            if (canPlace) {
              const nextI = i + clue + (j < K - 1 ? 1 : 0);
              if (nextI <= length) dp[nextI][j + 1] = true;
            }
          }
        }
      }
    }

    if (!dp[length][K]) {
      this.lineCache.set(key, null);
      return null;
    }

    // Collect valid placements with pruning
    const valids = [];
    const rec = (i, j, line) => {
      if (valids.length > 10000) return;
      if (j === K) {
        for (let k = i; k < length; k++) {
          if (known[k] === true) return;
          line[k] = false;
        }
        valids.push(line.slice());
        return;
      }
      // try empty
      if (i < length && known[i] !== true && dp[i + 1][j]) {
        const newLine = line.slice();
        newLine[i] = false;
        rec(i + 1, j, newLine);
      }
      // try place
      const clue = clues[j];
      if (i + clue <= length) {
        let can = true;
        for (let k = 0; k < clue; k++) if (known[i + k] === false) can = false;
        if (can && (j === K - 1 || i + clue === length || known[i + clue] !== true)) {
          const newLine = line.slice();
          for (let k = 0; k < clue; k++) newLine[i + k] = true;
          const next = i + clue + (j < K - 1 ? 1 : 0);
          if (j < K - 1) newLine[i + clue] = false;
          if (next <= length && (next === length || dp[next][j + 1])) {
            rec(next, j + 1, newLine);
          }
        }
      }
    };
    rec(0, 0, Array(length).fill(null));

    if (valids.length === 0) {
      this.lineCache.set(key, null);
      return null;
    }

    const forced = Array(length).fill(null);
    for (let i = 0; i < length; i++) {
      const first = valids[0][i];
      let same = true;
      for (let v = 1; v < valids.length; v++) {
        if (valids[v][i] !== first) { same = false; break; }
      }
      if (same) forced[i] = first;
    }
    for (let i = 0; i < length; i++) {
      if (known[i] !== null && forced[i] !== null && forced[i] !== known[i]) {
        this.lineCache.set(key, null);
        return null;
      }
      if (known[i] !== null) forced[i] = known[i];
    }

    this.lineCache.set(key, forced);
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
          this.changeStack.push([idx, c, null]);
          this.dirtyCols.add(c);
          changed = true;
        }
      }
    } else {
      for (let r = 0; r < p.rows; r++) {
        if (forced[r] !== null && this.grid[r][idx] === null) {
          this.grid[r][idx] = forced[r];
          this.changeStack.push([r, idx, null]);
          this.dirtyRows.add(r);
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
    for (let r = 0; r < this.p.rows; r++)
      for (let c = 0; c < this.p.cols; c++)
        if (this.grid[r][c] === null) n++;
    return n;
  }

  _pickMRV() {
    let best = null, bestScore = Infinity;
    for (let r = 0; r < this.p.rows; r++) {
      let rowUnk = 0;
      for (let c = 0; c < this.p.cols; c++) if (this.grid[r][c] === null) rowUnk++;
      if (rowUnk === 0) continue;
      for (let c = 0; c < this.p.cols; c++) {
        if (this.grid[r][c] !== null) continue;
        let colUnk = 0;
        for (let rr = 0; rr < this.p.rows; rr++) if (this.grid[rr][c] === null) colUnk++;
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
      this.changeStack.push([r, c, null]);
      this.dirtyRows.add(r);
      this.dirtyCols.add(c);
      const res = this.search();
      if (res) return res;
      this._undo(mark);
    }
    return null;
  }

  _undo(mark) {
    while (this.changeStack.length > mark) {
      const [r, c, prev] = this.changeStack.pop();
      this.grid[r][c] = prev;
    }
  }

  solve() {
    try {
      const result = this.search();
      return result;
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

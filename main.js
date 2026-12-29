// Nonogram solver v1.30: Correct DP-based line solver for forced cells.
// Uses DP to determine which cells are forced filled or empty by checking possibility.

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
    this.lineCache = new Map();
    this.dirtyRows = new Set();
    this.dirtyCols = new Set();
    this.changeStack = [];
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

  // Correct forced cell detection using DP reachability and cell possibility marking.
  _getForced(length, clues, known) {
    this.work++;
    if (this.work > this.maxWork) throw new Error("Work limit exceeded");
    const key = this._lineKey(length, clues, known);
    if (this.lineCache.has(key)) return this.lineCache.get(key);

    if (this.lineCache.size > this.maxCache) {
      let dropped = 0;
      const toDrop = Math.floor(this.maxCache * 0.2);
      for (const k of this.lineCache.keys()) {
        this.lineCache.delete(k);
        if (++dropped >= toDrop) break;
      }
    }

    const K = clues.length;
    if (K === 0) {
      for (let i = 0; i < length; i++) if (known[i] === true) {
        this.lineCache.set(key, null);
        return null;
      }
      const forced = Array(length).fill(false);
      this.lineCache.set(key, forced);
      return forced;
    }

    // DP: can[i][j] = can place first j clues in first i cells
    const can = Array.from({ length: length + 1 }, () => Array(K + 1).fill(false));
    can[0][0] = true;

    for (let i = 0; i <= length; i++) {
      for (let j = 0; j <= K; j++) {
        if (!can[i][j]) continue;
        // Skip cell (place empty)
        if (i < length && known[i] !== true) {
          can[i + 1][j] = true;
        }
        // Place next clue
        if (j < K) {
          const clue = clues[j];
          if (i + clue <= length) {
            let ok = true;
            for (let k = 0; k < clue; k++) {
              if (known[i + k] === false) { ok = false; break; }
            }
            if (ok && j < K - 1 && i + clue < length && known[i + clue] === true) ok = false;
            if (ok) {
              const next = i + clue + (j < K - 1 ? 1 : 0);
              if (next <= length) can[next][j + 1] = true;
            }
          }
        }
      }
    }

    if (!can[length][K]) {
      this.lineCache.set(key, null);
      return null;
    }

    const leftStart = Array(K).fill(Infinity);
    const rightStart = Array(K).fill(-1);

    for (let j = 0; j < K; j++) {
      for (let start = 0; start + clues[j] <= length; start++) {
        if (can[start][j]) {
          let ok = true;
          for (let k = 0; k < clues[j]; k++) {
            if (known[start + k] === false) { ok = false; break; }
          }
          if (ok && j < K - 1 && start + clues[j] < length && known[start + clues[j]] === true) ok = false;
          if (ok) {
            const nextPos = start + clues[j] + (j < K - 1 ? 1 : 0);
            if (nextPos <= length && (j === K - 1 || can[nextPos][j + 1])) {
              if (leftStart[j] === Infinity) leftStart[j] = start;
              rightStart[j] = Math.max(rightStart[j], start);
            }
          }
        }
      }
      if (leftStart[j] === Infinity) {
        this.lineCache.set(key, null);
        return null;
      }
    }

    const forced = Array(length).fill(null);
    const canBeFilled = Array(length).fill(false);

    for (let j = 0; j < K; j++) {
      const ls = leftStart[j];
      const rs = rightStart[j];
      const clue = clues[j];
      if (ls > rs) {
        this.lineCache.set(key, null);
        return null;
      }
      const oS = Math.max(ls, rs);
      const oE = Math.min(ls + clue, rs + clue);
      for (let i = oS; i < oE; i++) forced[i] = true;

      for (let s = ls; s <= rs; s++) {
        for (let k = 0; k < clue; k++) canBeFilled[s + k] = true;
      }
    }

    for (let i = 0; i < length; i++) {
      if (known[i] !== null) {
        forced[i] = known[i];
      } else if (!canBeFilled[i]) {
        forced[i] = false;
      }
    }

    for (let i = 0; i < length; i++) {
      if (known[i] !== null && forced[i] !== null && known[i] !== forced[i]) {
        this.lineCache.set(key, null);
        return null;
      }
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
          this.changeStack.push([idx, c]);
          this.dirtyCols.add(c);
          changed = true;
        }
      }
    } else {
      for (let r = 0; r < p.rows; r++) {
        if (forced[r] !== null && this.grid[r][idx] === null) {
          this.grid[r][idx] = forced[r];
          this.changeStack.push([r, idx]);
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
      this.changeStack.push([r, c]);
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
      const [r, c] = this.changeStack.pop();
      this.grid[r][c] = null;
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

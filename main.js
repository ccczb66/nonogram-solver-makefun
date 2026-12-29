// Nonogram solver v1.28: Optimized DP line solver without full enumeration for forced cells.
// Uses left/right placement bounds + DP reachability for O(N*K) forced cell detection.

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

  // Efficient DP-based forced cell computation.
  // Returns forced array (true/false/null) or null if inconsistent.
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
    // dp[i][j] : can place first j clues in first i cells
    const dp = Array.from({ length: length + 1 }, () => Array(K + 1).fill(false));
    dp[0][0] = true;

    for (let i = 0; i <= length; i++) {
      for (let j = 0; j <= K; j++) {
        if (!dp[i][j]) continue;
        // Place empty
        if (i < length && known[i] !== true) {
          dp[i + 1][j] = true;
        }
        // Place clue
        if (j < K) {
          const clue = clues[j];
          if (i + clue <= length) {
            let canPlace = true;
            for (let k = 0; k < clue; k++) {
              if (known[i + k] === false) { canPlace = false; break; }
            }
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

    // Now find forced cells by computing possible ranges without full enum.
    // Use leftmost and rightmost possible positions for each clue.
    const leftStart = Array(K).fill(0);
    const rightStart = Array(K).fill(0);

    // Compute leftmost starts
    let pos = 0;
    for (let j = 0; j < K; j++) {
      while (pos < length) {
        let can = true;
        if (pos + clues[j] > length) { can = false; }
        else {
          for (let k = 0; k < clues[j]; k++) if (known[pos + k] === false) { can = false; break; }
          if (can && j < K - 1 && pos + clues[j] < length && known[pos + clues[j]] === true) can = false;
        }
        if (can && dp[pos][j]) break;
        pos++;
      }
      if (pos + clues[j] > length) {
        this.lineCache.set(key, null);
        return null;
      }
      leftStart[j] = pos;
      pos += clues[j] + (j < K - 1 ? 1 : 0);
    }

    // Compute rightmost starts (from the end)
    pos = length;
    for (let j = K - 1; j >= 0; j--) {
      while (pos > 0) {
        const start = pos - clues[j];
        if (start < 0) break;
        let can = true;
        for (let k = 0; k < clues[j]; k++) if (known[start + k] === false) { can = false; break; }
        if (can && j < K - 1 && start + clues[j] < length && known[start + clues[j]] === true) can = false;
        // Check if reachable from left somehow - simplified
        if (can) break;
        pos--;
      }
      const start = pos - clues[j];
      if (start < 0) {
        this.lineCache.set(key, null);
        return null;
      }
      rightStart[j] = start;
      pos = start - (j > 0 ? 1 : 0);
    }

    // Mark forced based on overlapping ranges of blocks
    const forced = Array(length).fill(null);
    const isFilled = Array(length).fill(false);
    const isEmpty = Array(length).fill(false);

    for (let j = 0; j < K; j++) {
      const ls = leftStart[j];
      const rs = rightStart[j];
      const clue = clues[j];
      // The overlapping part is forced filled
      const overlapStart = Math.max(ls, rs);
      const overlapEnd = Math.min(ls + clue, rs + clue);
      for (let i = overlapStart; i < overlapEnd; i++) {
        isFilled[i] = true;
      }
    }

    // Cells that cannot be filled by any block are empty
    // More precise: use DP to mark possible filled cells
    const canBeFilled = Array(length).fill(false);
    // Simple pass: any cell that is in some possible block placement
    // For efficiency, re-use the fact that if a cell is never covered in possible, empty
    for (let j = 0; j < K; j++) {
      const ls = leftStart[j];
      const rs = rightStart[j];
      const clue = clues[j];
      for (let s = ls; s <= rs; s++) {
        for (let k = 0; k < clue; k++) {
          if (s + k < length) canBeFilled[s + k] = true;
        }
      }
    }

    for (let i = 0; i < length; i++) {
      if (known[i] === true) forced[i] = true;
      else if (known[i] === false) forced[i] = false;
      else if (isFilled[i]) forced[i] = true;
      else if (!canBeFilled[i]) forced[i] = false;
      // else null (unknown)
    }

    // Consistency check
    for (let i = 0; i < length; i++) {
      if (known[i] !== null && forced[i] !== null && forced[i] !== known[i]) {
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

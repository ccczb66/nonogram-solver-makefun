// Nonogram solver: optimized constraint propagation via line solving + backtracking with MRV.
// Interface: NonogramSolver, readPuzzle, verify, gridText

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
  constructor(p) {
    this.p = p;
    this.work = 0;
    this.grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(null));
    this.lineCache = new Map(); // cache for possible lines: key -> results
  }

  // Cache key for a line given known cells
  _lineKey(length, clues, known) {
    return `${length}|${clues.join(',')}|${known.map(v => v === true ? 'T' : v === false ? 'F' : 'N').join('')}`;
  }

  // Enumerate all valid placements of clues that respect known cells.
  // Uses recursion but with early exit and caching.
  _possibleLines(length, clues, known) {
    const key = this._lineKey(length, clues, known);
    if (this.lineCache.has(key)) return this.lineCache.get(key);

    const results = [];
    if (clues.length === 0) {
      for (let i = 0; i < length; i++) if (known[i] === true) {
        this.lineCache.set(key, null);
        return null;
      }
      const empty = [Array(length).fill(false)];
      this.lineCache.set(key, empty);
      return empty;
    }

    const recurse = (clueIdx, pos, current) => {
      if (clueIdx === clues.length) {
        for (let i = pos; i < length; i++) {
          if (known[i] === true) return;
          current[i] = false;
        }
        for (let i = 0; i < length; i++) {
          if (known[i] !== null && known[i] !== current[i]) return;
        }
        results.push(current.slice());
        return;
      }
      const clue = clues[clueIdx];
      const minRest = clues.slice(clueIdx).reduce((a, b) => a + b, 0) + (clues.length - clueIdx - 1);
      for (let s = pos; s <= length - minRest; s++) {
        let ok = true;
        for (let i = pos; i < s; i++) {
          if (known[i] === true) { ok = false; break; }
          current[i] = false;
        }
        if (!ok) continue;
        for (let i = 0; i < clue; i++) {
          const p = s + i;
          if (p >= length || known[p] === false) { ok = false; break; }
          current[p] = true;
        }
        if (!ok) continue;
        let nextPos = s + clue;
        if (clueIdx < clues.length - 1) {
          if (nextPos >= length || known[nextPos] === true) continue;
          current[nextPos] = false;
          nextPos++;
        }
        recurse(clueIdx + 1, nextPos, current);
      }
    };

    recurse(0, 0, Array(length).fill(null));
    this.work += Math.max(1, results.length);
    const final = results.length > 0 ? results : null;
    this.lineCache.set(key, final);
    return final;
  }

  // Returns {changed: bool, ok: bool}
  _propagateLine(isRow, index) {
    const length = isRow ? this.p.cols : this.p.rows;
    const clues = isRow ? this.p.rowClues[index] : this.p.colClues[index];
    const known = [];
    for (let i = 0; i < length; i++) {
      known.push(isRow ? this.grid[index][i] : this.grid[i][index]);
    }
    const possibles = this._possibleLines(length, clues, known);
    if (possibles === null) return { changed: false, ok: false };

    let changed = false;
    for (let i = 0; i < length; i++) {
      let allT = true, allF = true;
      for (const poss of possibles) {
        if (!poss[i]) allT = false;
        if (poss[i]) allF = false;
      }
      const newVal = allT ? true : allF ? false : null;
      const cur = isRow ? this.grid[index][i] : this.grid[i][index];
      if (newVal !== null && newVal !== cur) {
        if (isRow) this.grid[index][i] = newVal;
        else this.grid[i][index] = newVal;
        changed = true;
      }
    }
    return { changed, ok: true };
  }

  _propagate() {
    let changed = true;
    let guard = 0;
    while (changed && guard++ < 500) {
      changed = false;
      for (let r = 0; r < this.p.rows; r++) {
        const res = this._propagateLine(true, r);
        if (!res.ok) return false;
        if (res.changed) changed = true;
      }
      for (let c = 0; c < this.p.cols; c++) {
        const res = this._propagateLine(false, c);
        if (!res.ok) return false;
        if (res.changed) changed = true;
      }
    }
    return true;
  }

  _isComplete() {
    for (const row of this.grid) for (const cell of row) if (cell === null) return false;
    return true;
  }

  // Minimum Remaining Values: pick the unknown cell that has the fewest possible options
  // based on current line constraints (approximate).
  _findNextUnknown() {
    let best = null;
    let bestScore = Infinity;
    for (let r = 0; r < this.p.rows; r++) {
      for (let c = 0; c < this.p.cols; c++) {
        if (this.grid[r][c] !== null) continue;
        // Simple score: prefer cells in lines with fewer remaining possibilities
        let score = 0;
        // Row constraint tightness
        const rowKnown = this.grid[r].slice();
        const rowPoss = this._possibleLines(this.p.cols, this.p.rowClues[r], rowKnown);
        score += rowPoss ? rowPoss.length : 1000;
        // Col constraint tightness
        const colKnown = [];
        for (let i = 0; i < this.p.rows; i++) colKnown.push(this.grid[i][c]);
        const colPoss = this._possibleLines(this.p.rows, this.p.colClues[c], colKnown);
        score += colPoss ? colPoss.length : 1000;
        if (score < bestScore) {
          bestScore = score;
          best = [r, c];
        }
      }
    }
    return best;
  }

  _solve() {
    if (!this._propagate()) return false;
    if (this._isComplete()) return true;
    const next = this._findNextUnknown();
    if (!next) return true;
    const [r, c] = next;
    // Try true first (often better for nonograms), then false
    for (const val of [true, false]) {
      const saved = this.grid.map(row => row.slice());
      this.grid[r][c] = val;
      this.work++;
      if (this._solve()) return true;
      this.grid = saved;
    }
    return false;
  }

  solve() {
    if (this.p.rows === 0 || this.p.cols === 0) {
      return Array.from({ length: this.p.rows }, () => Array(this.p.cols).fill(false));
    }
    this.lineCache.clear();
    const ok = this._solve();
    if (!ok) return null;
    return this.grid.map(row => row.map(cell => !!cell));
  }
}

function verify(p, g) {
  if (!g || g.length !== p.rows) return false;
  if (p.rows > 0 && g[0].length !== p.cols) return false;

  const checkLine = (cells, clues) => {
    const runs = [];
    let cnt = 0;
    for (const cell of cells) {
      if (cell) cnt++;
      else if (cnt) { runs.push(cnt); cnt = 0; }
    }
    if (cnt) runs.push(cnt);
    if (runs.length !== clues.length) return false;
    return runs.every((v, i) => v === clues[i]);
  };

  for (let r = 0; r < p.rows; r++) {
    if (!checkLine(g[r], p.rowClues[r])) return false;
  }
  for (let c = 0; c < p.cols; c++) {
    const col = [];
    for (let r = 0; r < p.rows; r++) col.push(g[r][c]);
    if (!checkLine(col, p.colClues[c])) return false;
  }
  return true;
}

function gridText(p, g) {
  if (!g) return "(no solution)";
  return g.map(row => row.map(cell => cell ? "#" : ".").join("")).join("\n");
}

module.exports = { NonogramSolver, readPuzzle, verify, gridText };

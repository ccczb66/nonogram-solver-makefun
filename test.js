#!/usr/bin/env node
// Simple local test runner for the nonogram solver.
// Usage: node test.js
// Expects the solver in main.ts (plain JS that Node can execute).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const samples = [
  {
    id: 'arrow5',
    puzzle: `5 5
1 1
5
5
3
1
2
4
4
4
2
`,
  },
  {
    id: 'heart',
    puzzle: `10 10
2 2
4 4
1 1 1 1
1 6 1
1 6 1
1 6 1
1 1 1 1
4 4
2 2
0
2
2 2
2 2
4 4
4 4
4 4
2 2
2 2
2
`,
  },
];

const tmpIn = '/tmp/nonogram-test-in';
const tmpOut = '/tmp/nonogram-test-out';
mkdirSync(tmpIn, { recursive: true });
mkdirSync(tmpOut, { recursive: true });

for (const s of samples) {
  const dir = join(tmpIn, s.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'puzzle.txt'), s.puzzle);
}

// Run the solver
const env = { ...process.env, MAKEFUN_INPUT_DIR: tmpIn, MAKEFUN_OUTPUT_DIR: tmpOut };
const res = spawnSync('node', ['main.ts'], { env, stdio: 'inherit' });
if (res.status !== 0) {
  console.error('Solver failed to run');
  process.exit(1);
}

function verify(puzzleText, solText) {
  const lines = puzzleText.trim().split('\n');
  const [W, H] = lines[0].split(' ').map(Number);
  const clue = (l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number));
  const rows = lines.slice(1, 1 + H).map(clue);
  const cols = lines.slice(1 + H).map(clue);
  const grid = solText.trim().split('\n').map((r) => r.split('').map((c) => (c === '#' ? 1 : 0)));
  const clueOf = (cells) => {
    const out = []; let run = 0;
    for (const c of cells) { if (c) run++; else if (run) { out.push(run); run = 0; } }
    if (run) out.push(run);
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let y = 0; y < H; y++) if (!same(clueOf(grid[y]), rows[y])) return false;
  for (let x = 0; x < W; x++) {
    const col = []; for (let y = 0; y < H; y++) col.push(grid[y][x]);
    if (!same(clueOf(col), cols[x])) return false;
  }
  // Also check no unknowns
  return grid.every((row) => row.every((c) => c === 0 || c === 1));
}

let allOk = true;
for (const s of samples) {
  const sol = readFileSync(join(tmpOut, s.id, 'solution.txt'), 'utf8');
  const ok = verify(s.puzzle, sol);
  console.log(s.id, ok ? 'PASS' : 'FAIL');
  if (!ok) allOk = false;
}
process.exit(allOk ? 0 : 1);

const { NonogramSolver, readPuzzle, verify, gridText } = require('./main.js');

const cases = [
  { name: 'diamond', input: `5 5\n1\n3\n5\n3\n1\n1\n3\n5\n3\n1\n` },
  { name: 'empty', input: `3 2\n0\n0\n0\n0\n0\n0\n` },
  { name: 'full', input: `3 3\n3\n3\n3\n3\n3\n3\n` },
  { name: 'simple', input: `4 4\n1 1\n2\n2\n1 1\n1 1\n2\n2\n1 1\n` },
  { name: 'heart-ish', input: `5 5\n1 1\n1 1\n3\n1\n1\n1 1\n1 1\n3\n1\n1\n` },
  { name: 'cross', input: `5 5\n1\n1\n5\n1\n1\n1\n1\n5\n1\n1\n` },
  { name: 'bigger-cross', input: `7 7\n1\n1\n1\n7\n1\n1\n1\n1\n1\n1\n7\n1\n1\n1\n` },
  { name: 'medium-10x10', input: `10 10\n2 2\n1 3\n1 1 1\n3 1\n1 1\n2 1\n1 2\n1 1\n2 2\n3\n2 2\n1 3\n1 1 1\n3 1\n1 1\n2 1\n1 2\n1 1\n2 2\n3\n` },
  { name: 'harder-15x15', input: `15 15\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n1 1\n` },
  { name: 'checker-ish-8x8', input: `8 8\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n1 1 1 1\n` },
  { name: 'single-cell', input: `1 1\n1\n1\n` },
  { name: 'all-empty-1x1', input: `1 1\n0\n0\n` },
  { name: '12x12-sparse', input: `12 12\n2\n1 1\n3\n1 1 1\n2 2\n1\n4\n1 2\n3 1\n1 1\n2\n1 1\n2\n1 1\n3\n1 1 1\n2 2\n1\n4\n1 2\n3 1\n1 1\n2\n1 1\n` },
  { name: 'no-solution', input: `2 2\n1\n1\n1 1\n1\n` }
];

for (const c of cases) {
  try {
    const start = Date.now();
    const p = readPuzzle(c.input);
    const s = new NonogramSolver(p);
    const g = s.solve();
    const ok = (c.name === 'no-solution') ? (g === null) : (g && verify(p, g));
    const ms = Date.now() - start;
    console.log(c.name + ':', ok ? 'PASS' : 'FAIL', `(${ms}ms, work=${s.work})`);
    if (!ok && g) console.log(gridText(p, g));
  } catch (e) {
    console.log(c.name + ': ERROR ' + e.message);
  }
}
console.log('All tests finished');

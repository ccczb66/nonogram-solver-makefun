"""Tests for the checkers engine. Run against engine.py (readable) and
main.py (golfed entry) — both expose the same core API:
  initial(), gen(s, side), apply_move(s, side, mv), evaluate(s),
  fmt_move(mv), parse_move(text, s, side), parse_board(text),
  Searcher(budget).best_move(s, side) -> (move, score, nodes, depth)
The game driver and the random/greedy opponents live here in the test
script (main.py ships no driver: it is only the engine + CLI).

Usage:  python3 test_checkers.py [module] [--games N] [--budget N]
  module defaults to engine.py in this directory; pass main.py to test it.
  --games controls the match counts (default 10 vs random + 10 vs greedy,
  split across colours). --quick runs rules+determinism+speed only.
"""
import importlib.util
import random
import sys
import time

HERE = __file__.rsplit('/', 1)[0] or '.'


def load(path):
    spec = importlib.util.spec_from_file_location('chk_mod', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def sq(mod, name):
    """Algebraic square -> 32-index, e.g. sq('d3'). Dark squares only."""
    f, r = name[0], int(name[1])
    c = ord(f) - 97
    assert (r - 1 + c) % 2 == 1, 'light square in test: %s' % name
    return (r - 1) * 4 + c // 2


def board(mod, pieces):
    """pieces: dict algebraic -> char in 'wWbB'. Returns state tuple."""
    chars = ['.'] * 32
    for name, ch in pieces.items():
        chars[sq(mod, name)] = ch
    return mod.parse_board(''.join(chars))


def fmtset(mod, moves):
    return sorted(mod.fmt_move(m) for m in moves)


# --- generic driver / opponents (work against either module) ---
def make_engine(mod, budget):
    sr = mod.Searcher(budget)
    return lambda s, side: sr.best_move(s, side)[0]


def make_random(mod, rng):
    def fn(s, side):
        ms = mod.gen(s, side)
        return rng.choice(ms) if ms else None
    return fn


def make_greedy(mod):
    def fn(s, side):
        ms = mod.gen(s, side)
        if not ms:
            return None
        best, best_sc = ms[0], None
        for mv in ms:
            ns = mod.apply_move(s, side, mv)
            sc = mod.evaluate(ns) if side == 0 else -mod.evaluate(ns)
            sc += 10 * len(mv[1])
            if best_sc is None or sc > best_sc:
                best, best_sc = mv, sc
        return best
    return fn


def drive(mod, white_fn, black_fn, max_plies=400, start=None, side0=0):
    """Play one game. Returns (result, plies, moves): +1 white wins,
    -1 black wins, 0 draw. No legal move loses; 40 quiet plies or
    400 plies total draws; an illegal move loses."""
    s = start if start is not None else mod.initial()
    side = side0
    quiet = 0
    moves = []
    for ply in range(max_plies):
        legal = mod.gen(s, side)
        if not legal:
            return (-1 if side == 0 else 1), ply, moves
        fn = white_fn if side == 0 else black_fn
        mv = fn(s, side)
        if mv is None or mv not in legal:
            return (-1 if side == 0 else 1), ply, moves
        moves.append(mod.fmt_move(mv))
        quiet = 0 if mv[1] else quiet + 1
        if quiet >= 40:
            return 0, ply + 1, moves
        s = mod.apply_move(s, side, mv)
        side = 1 - side
    return 0, max_plies, moves


def run_rules(mod):
    ok = 0

    def check(label, cond, extra=''):
        nonlocal ok
        assert cond, 'FAIL %s %s' % (label, extra)
        ok += 1
        print('  ok', label, extra)

    print('rules:')
    s = mod.initial()
    check('start white has 7 moves', len(mod.gen(s, 0)) == 7,
          str(fmtset(mod, mod.gen(s, 0))))
    check('start black has 7 moves', len(mod.gen(s, 1)) == 7)
    check('start eval symmetric', mod.evaluate(s) == 0)
    check('start fmt d3c4 legal',
          mod.parse_move('d3c4', s, 0) is not None)
    check('start fmt roundtrip',
          mod.fmt_move(mod.parse_move('d3c4', s, 0)) == 'd3c4')

    # mandatory capture: only the jump is legal, quiet moves excluded
    s = board(mod, {'d3': 'w', 'e4': 'b', 'b3': 'w'})
    check('mandatory capture only', fmtset(mod, mod.gen(s, 0)) == ['d3f5'])
    # multi-jump chains, whole chain is one move
    s = board(mod, {'d3': 'w', 'e4': 'b', 'g6': 'b'})
    check('multi-jump', fmtset(mod, mod.gen(s, 0)) == ['d3f5h7'])
    mv = mod.gen(s, 0)[0]
    s2 = mod.apply_move(s, 0, mv)
    check('multi-jump removes both',
          mod.evaluate(s2) > mod.evaluate(s) and
          sum(bin(x).count('1') for x in s2[2:]) == 0)
    # kinging ends the move even if a king-jump would follow
    # (c6xe8 over d7; from e8 a king could jump f7->g6, but must stop)
    s = board(mod, {'c6': 'w', 'd7': 'b', 'f7': 'b'})
    check('crowning ends move', fmtset(mod, mod.gen(s, 0)) == ['c6e8'])
    mv = mod.gen(s, 0)[0]
    s2 = mod.apply_move(s, 0, mv)
    check('crowned piece is a king', (s2[1] >> sq(mod, 'e8')) & 1 == 1)
    check('king left behind not captured', (s2[2] >> sq(mod, 'f7')) & 1 == 1)
    # quiet step onto king row crowns
    s = board(mod, {'f7': 'w'})
    check('quiet crowning', fmtset(mod, mod.gen(s, 0)) == ['f7e8', 'f7g8'])
    s2 = mod.apply_move(s, 0, mod.gen(s, 0)[0])
    check('quiet crown is king', (s2[1] >> sq(mod, 'e8')) & 1 == 1)
    # men do NOT capture backwards (American/WCDF + OpenSpiel)
    s = board(mod, {'d3': 'w', 'c2': 'b'})
    got = fmtset(mod, mod.gen(s, 0))
    check('man no backward capture', 'd3b1' not in got, str(got))
    check('man quiet moves forward only', got == ['d3c4', 'd3e4'], str(got))
    # kings capture backwards
    s = board(mod, {'e4': 'W', 'd3': 'b'})
    check('king backward capture', fmtset(mod, mod.gen(s, 0)) == ['e4c2'])
    # king steps all 4 ways
    s = board(mod, {'e4': 'W'})
    check('king 4 steps',
          fmtset(mod, mod.gen(s, 0)) == ['e4d3', 'e4d5', 'e4f3', 'e4f5'])
    # no legal move = loss (blocked king in corner)
    s = board(mod, {'b1': 'W', 'a2': 'b', 'c2': 'b', 'd3': 'b'})
    check('blocked side has no moves', mod.gen(s, 0) == [])
    res, plies, _ = drive(mod, lambda s, d: None, lambda s, d: None,
                          start=s, side0=0)
    check('blocked side loses', res == -1, 'res=%s' % res)
    # capture removes the jumped piece, own piece lands beyond
    s = board(mod, {'d3': 'w', 'e4': 'b'})
    s2 = mod.apply_move(s, 0, mod.gen(s, 0)[0])
    check('capture landing', (s2[0] >> sq(mod, 'f5')) & 1 == 1 and
          (s2[2] >> sq(mod, 'e4')) & 1 == 0)
    # material: losing a man hurts
    check('material eval', mod.evaluate(board(mod, {'d3': 'w'})) >
          mod.evaluate(board(mod, {'d3': 'w', 'e4': 'b'})))
    # illegal / light-square parses rejected
    check('parse rejects light square', mod.parse_move('a1b2', s, 0) is None)
    check('parse rejects bad text', mod.parse_move('zz', s, 0) is None)
    print('rules: %d checks passed' % ok)
    return ok


def run_determinism(mod, budget):
    print('determinism:')
    s = mod.initial()
    outs = []
    for _ in range(2):
        sr = mod.Searcher(budget)
        mv, sc, nodes, depth = sr.best_move(s, 0)
        outs.append((mod.fmt_move(mv), sc, nodes, depth))
    assert outs[0] == outs[1], 'nondeterministic: %s' % (outs,)
    print('  ok same move twice:', outs[0])
    # a tactical midgame position, twice
    s = board(mod, {'d3': 'w', 'f3': 'w', 'h3': 'w', 'c4': 'w', 'e4': 'b',
                    'g4': 'b', 'd5': 'b', 'f5': 'W', 'b7': 'b', 'g6': 'b'})
    outs = []
    for _ in range(2):
        sr = mod.Searcher(budget)
        mv, sc, nodes, depth = sr.best_move(s, 0)
        outs.append((mod.fmt_move(mv) if mv else None, sc, nodes, depth))
    assert outs[0] == outs[1], 'nondeterministic midgame: %s' % (outs,)
    print('  ok midgame same move twice:', outs[0])
    return outs


def run_speed(mod, budget):
    print('speed:')
    s = mod.initial()
    t0 = time.time()
    sr = mod.Searcher(budget)
    mv, sc, nodes, depth = sr.best_move(s, 0)
    dt = time.time() - t0
    print('  start: move %s score %d nodes %d depth %d in %.2fs -> %.0f nps'
          % (mod.fmt_move(mv), sc, nodes, depth, dt, nodes / dt))
    return nodes / dt


def run_matches(mod, budget, games, verbose=False):
    print('matches (budget=%d, %d games per pairing, split colours):'
          % (budget, games))
    results = {}
    for label, opp_fn, opp_name in (
            ('vs random', None, 'random'),
            ('vs greedy', None, 'greedy')):
        wins = draws = losses = 0
        secs = 0.0
        for g in range(games):
            rng = random.Random(1000 + g)
            if opp_name == 'random':
                opp = make_random(mod, rng)
            else:
                opp = make_greedy(mod)
            t0 = time.time()
            if g % 2 == 0:
                res, plies, _ = drive(mod, make_engine(mod, budget), opp)
                # res +1 = white(engine) wins
                r = res
            else:
                res, plies, _ = drive(mod, opp, make_engine(mod, budget))
                r = -res  # flip: engine is black
            secs += time.time() - t0
            if r == 1:
                wins += 1
            elif r == 0:
                draws += 1
            else:
                losses += 1
            if verbose:
                print('   game %d: %s plies %d' %
                      (g, {1: 'W', 0: 'D', -1: 'L'}[r], plies))
        results[label] = (wins, draws, losses)
        print('  %s: W %d D %d L %d  (%.1fs total, %.1fs/game)'
              % (label, wins, draws, losses, secs, secs / games))
    return results


def main():
    args = sys.argv[1:]
    path = HERE + '/engine.py'
    budget = 12000
    games = 10
    quick = False
    i = 0
    while i < len(args):
        a = args[i]
        if a.endswith('.py'):
            path = a if '/' in a else HERE + '/' + a
        elif a == '--budget':
            i += 1
            budget = int(args[i])
        elif a == '--games':
            i += 1
            games = int(args[i])
        elif a == '--quick':
            quick = True
        i += 1
    mod = load(path)
    print('testing', path, 'budget', budget)
    run_rules(mod)
    run_determinism(mod, budget)
    nps = run_speed(mod, budget)
    if not quick:
        run_matches(mod, budget, games)
    print('ALL TESTS PASSED for', path, '(%.0f nps)' % nps)


if __name__ == '__main__':
    main()

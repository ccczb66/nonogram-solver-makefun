"""Dev-readable checkers engine (English/American draughts, OpenSpiel rules).

NOT part of the submission. The submitted entry is main.py (golfed, same
algorithms, same board representation). This file is the readable reference
used by test_checkers.py; keep the two in sync by hand and re-run the tests
against both modules.

Rules implemented (WCDF / American checkers, as used by OpenSpiel):
  * 8x8, dark squares only, 12 men per side. White (ranks 1-3) moves first,
    forward = toward rank 8. Black (ranks 6-8) forward = toward rank 1.
  * Men step 1 square diagonally FORWARD only; kings step 1 square any
    diagonal direction. Men CAPTURE forward only; kings capture any way.
  * Captures are mandatory; if any capture exists, quiet moves are illegal.
    Multi-jumps chain with the same piece until no further jump exists.
  * A man reaching the far row is crowned and the move ENDS there, even
    mid-jump (it does not continue jumping as a king).
  * No majority rule: any capture chain may be chosen.
  * Side with no legal move loses (blocked = loss, not draw).
  * Draw: 40 plies with no capture, or 400 plies total (game driver only;
    the search itself does not track draw counters).

Board: 32 dark squares, index i = row*4 + col//2, row 0 = rank 1 (White's
home row), row 7 = rank 8. State S = (wm, wk, bm, bk): four 32-bit ints,
bit i set = a piece of that type on square i. Side: 0 = White, 1 = Black.
A move is (path, caps): path = tuple of square indices visited
(start, ..., end), caps = tuple of captured square indices.

Search: negamax alpha-beta + transposition table + capture-only
quiescence, iterative deepening to a FIXED node budget (never the clock,
never unseeded randomness) so results are deterministic.
"""
import os
import sys

# ---------------------------------------------------------------- board
# neighbour[i][d]: square one step from i in direction d, or -1.
# d: 0=NW (-1,-1) 1=NE (-1,+1) 2=SW (+1,-1) 3=SE (+1,+1); row 0 = rank 1.
def _rc(i):
    r = i // 4
    return r, 2 * (i & 3) + (0 if r & 1 else 1)

def _neighbours():
    out = []
    for i in range(32):
        r, c = _rc(i)
        row = []
        for dr, dc in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            nr, nc = r + dr, c + dc
            row.append(nr * 4 + nc // 2 if 0 <= nr < 8 and 0 <= nc < 8 else -1)
        out.append(tuple(row))
    return tuple(out)

NBR = _neighbours()
ROW = tuple(i // 4 for i in range(32))
COL = tuple(_rc(i)[1] for i in range(32))
# king row for each side: white crowns on row 7, black on row 0.
KROW = (7, 0)
# forward directions for a man of each side: white (0): SW,SE = 2,3;
# black (1): NW,NE = 0,1.
FWD = ((2, 3), (0, 1))

def initial():
    """Start position: white men on squares 0..11, black men on 20..31."""
    wm = sum(1 << i for i in range(12))
    bm = sum(1 << i for i in range(20, 32))
    return (wm, 0, bm, 0)

def occupied(s):
    return s[0] | s[1] | s[2] | s[3]

def _bits(x):
    while x:
        b = x & -x
        yield b.bit_length() - 1
        x ^= b

# ------------------------------------------------------------ move gen
def _captures(s, side, sq, king, occ, path, caps, out):
    """Recursive multi-jump search for the piece currently on sq.
    s is the board with the jumping piece already moved to sq and the
    captured pieces removed; path/caps are the chain so far."""
    dirs = (0, 1, 2, 3) if king else FWD[side]
    mine = s[0] | s[1] if side == 0 else s[2] | s[3]
    foe = s[2] | s[3] if side == 0 else s[0] | s[1]
    found = False
    for d in dirs:
        mid = NBR[sq][d]
        if mid < 0 or not (foe >> mid) & 1:
            continue
        land = NBR[mid][d]
        if land < 0 or (occ >> land) & 1:
            continue
        found = True
        # move piece sq -> land, remove captured piece at mid
        ns = list(s)
        if side == 0:
            if king:
                ns[1] = (ns[1] ^ (1 << sq)) | (1 << land)
            else:
                ns[0] = (ns[0] ^ (1 << sq)) | (1 << land)
            ns[2] &= ~(1 << mid)
            ns[3] &= ~(1 << mid)
        else:
            if king:
                ns[3] = (ns[3] ^ (1 << sq)) | (1 << land)
            else:
                ns[2] = (ns[2] ^ (1 << sq)) | (1 << land)
            ns[0] &= ~(1 << mid)
            ns[1] &= ~(1 << mid)
        ns = tuple(ns)
        nocc = occupied(ns)
        # crowning ends the move: a man landing on its king row stops.
        if not king and ROW[land] == KROW[side]:
            out.append((path + (land,), caps + (mid,)))
        else:
            _captures(ns, side, land, king, nocc, path + (land,),
                      caps + (mid,), out)
    if not found and caps:
        out.append((path, caps))

def gen(s, side):
    """All legal moves for `side`. Captures if any exist, else quiet steps.
    Returns list of (path, caps); caps empty for quiet moves."""
    occ = occupied(s)
    caps, steps = [], []
    if side == 0:
        men, kings = s[0], s[1]
    else:
        men, kings = s[2], s[3]
    for sq in _bits(men):
        _captures(s, side, sq, False, occ, (sq,), (), caps)
        if not caps:
            for d in FWD[side]:
                t = NBR[sq][d]
                if t >= 0 and not (occ >> t) & 1:
                    steps.append(((sq, t), ()))
    for sq in _bits(kings):
        _captures(s, side, sq, True, occ, (sq,), (), caps)
    if caps:
        return caps
    for sq in _bits(kings):
        for d in range(4):
            t = NBR[sq][d]
            if t >= 0 and not (occ >> t) & 1:
                steps.append(((sq, t), ()))
    return steps

def apply_move(s, side, mv):
    """Apply (path, caps); returns new state. Crowns a man that ends on
    its king row."""
    path, caps = mv
    ns = list(s)
    start, end = path[0], path[-1]
    if side == 0:
        foe = (2, 3)
        if (ns[1] >> start) & 1:
            ns[1] = (ns[1] ^ (1 << start)) | (1 << end)
        else:
            ns[0] ^= 1 << start
            if ROW[end] == 7:
                ns[1] |= 1 << end
            else:
                ns[0] |= 1 << end
        for c in caps:
            ns[2] &= ~(1 << c)
            ns[3] &= ~(1 << c)
    else:
        if (ns[3] >> start) & 1:
            ns[3] = (ns[3] ^ (1 << start)) | (1 << end)
        else:
            ns[2] ^= 1 << start
            if ROW[end] == 0:
                ns[3] |= 1 << end
            else:
                ns[2] |= 1 << end
        for c in caps:
            ns[0] &= ~(1 << c)
            ns[1] &= ~(1 << c)
    return tuple(ns)

# ---------------------------------------------------------------- eval
# Piece-square values for men (White perspective, indexed by square).
# Advancement is the main term; centre squares a little extra.
def _pst():
    t = []
    for i in range(32):
        r, c = ROW[i], COL[i]
        centre = 4 - abs(c - 3.5)  # 0.5..3.5
        t.append(int(6 * r + centre))
    return tuple(t)

PST = _pst()
MIR = tuple((7 - ROW[i]) * 4 + COL[i] // 2 for i in range(32))
MAN, KING = 100, 300
# King centralisation: bonus by closeness to centre (0..12).
KPST = tuple(int(12 - (abs(ROW[i] - 3.5) + abs(COL[i] - 3.5)) * 2)
             for i in range(32))

def evaluate(s):
    """Score from White's point of view (positive = good for White)."""
    wm, wk, bm, bk = s
    sc = 0
    for sq in _bits(wm):
        sc += MAN + PST[sq]
        if ROW[sq] == 0:
            sc += 6  # back-rank guard
    for sq in _bits(wk):
        sc += KING + KPST[sq]
    for sq in _bits(bm):
        sc -= MAN + PST[MIR[sq]]  # mirror: black advances toward row 0
        if ROW[sq] == 7:
            sc -= 6
    for sq in _bits(bk):
        sc -= KING + KPST[sq]
    return sc

# --------------------------------------------------------------- search
MATE = 100000
NODES = 12000  # fixed node budget per move (determinism: never clock)

class _Abort(Exception):
    pass

class Searcher:
    def __init__(self, budget=NODES):
        self.budget = budget
        self.nodes = 0
        self.tt = {}

    def _order(self, moves, tt_move):
        def key(mv):
            sc = 0
            if mv == tt_move:
                sc += 10000
            sc += 100 * len(mv[1])  # captures first, longer chains first
            if mv[1]:
                sc += 50
            return -sc
        return sorted(moves, key=key)

    def quiesce(self, s, side, alpha, beta):
        self.nodes += 1
        if self.nodes >= self.budget:
            raise _Abort
        stand = evaluate(s) if side == 0 else -evaluate(s)
        if stand >= beta:
            return beta
        if stand > alpha:
            alpha = stand
        moves = [m for m in gen(s, side) if m[1]]
        if not moves:
            return alpha
        for mv in self._order(moves, None):
            sc = -self.quiesce(apply_move(s, side, mv), 1 - side,
                               -beta, -alpha)
            if sc >= beta:
                return beta
            if sc > alpha:
                alpha = sc
        return alpha

    def search(self, s, side, depth, alpha, beta, ply=0):
        self.nodes += 1
        if self.nodes >= self.budget:
            raise _Abort
        if depth <= 0:
            return self.quiesce(s, side, alpha, beta)
        key = (s, side)
        tt_move = None
        ent = self.tt.get(key)
        if ent and ent[0] >= depth:
            _, flag, val, tt_move = ent
            if flag == 0:
                return val
            if flag == 1 and val >= beta:
                return val
            if flag == 2 and val <= alpha:
                return val
        moves = gen(s, side)
        if not moves:
            return -MATE + ply  # no legal move: side to move loses
        moves = self._order(moves, tt_move)
        best, a0 = -MATE, alpha
        best_mv = moves[0]
        for mv in moves:
            sc = -self.search(apply_move(s, side, mv), 1 - side,
                              depth - 1, -beta, -alpha, ply + 1)
            if sc > best:
                best, best_mv = sc, mv
            if sc > alpha:
                alpha = sc
            if alpha >= beta:
                break
        flag = 2 if best <= a0 else (1 if best >= beta else 0)
        # flag: 0 exact, 1 lower-bound (best>=beta), 2 upper-bound
        # (best<=a0: alpha never moved, so best is an upper bound)
        self.tt[key] = (depth, flag, best, best_mv)
        return best

    def best_move(self, s, side):
        """Iterative deepening to the fixed node budget. Returns
        (move, score, nodes_used, depth_reached). The transposition
        table persists across moves of a game (keyed by full position,
        so it stays correct); the node counter resets per move."""
        self.nodes = 0
        moves = gen(s, side)
        if not moves:
            return None, -MATE, 0, 0
        best_mv, best_sc, depth = moves[0], 0, 0
        # order root moves: captures first (gen already does), then try
        # each depth; an aborted depth keeps the previous depth's move.
        try:
            for d in range(1, 33):
                alpha, beta = -MATE, MATE
                cur_best, cur_sc = None, -MATE
                for mv in self._order(moves, best_mv):
                    sc = -self.search(apply_move(s, side, mv), 1 - side,
                                      d - 1, -beta, -alpha)
                    if sc > cur_sc:
                        cur_sc, cur_best = sc, mv
                    if sc > alpha:
                        alpha = sc
                best_mv, best_sc, depth = cur_best, cur_sc, d
        except _Abort:
            pass
        return best_mv, best_sc, self.nodes, depth

# ------------------------------------------------------- move notation
def sq_name(i):
    return chr(ord('a') + COL[i]) + str(ROW[i] + 1)

def fmt_move(mv):
    return ''.join(sq_name(i) for i in mv[0])

def parse_move(text, s, side):
    """Parse 'c3d4' / 'a3c5e7' against the legal moves of the position.
    Returns the matching move or None."""
    text = text.strip().lower()
    if len(text) < 4 or len(text) % 2:
        return None
    try:
        path = []
        for k in range(0, len(text), 2):
            f, r = text[k], int(text[k + 1])
            if not ('a' <= f <= 'h' and 1 <= r <= 8):
                return None
            c = ord(f) - 97
            if (r - 1 + c) % 2 == 0:
                return None  # light square: not a checkers square
            path.append((r - 1) * 4 + c // 2)
    except ValueError:
        return None
    for mv in gen(s, side):
        if list(mv[0]) == path:
            return mv
    return None

def parse_board(text):
    """32 chars: '.' empty, 'w'/'W' white man/king, 'b'/'B' black.
    Index order = square index 0..31."""
    if len(text) != 32:
        raise ValueError('board string must be 32 chars')
    wm = wk = bm = bk = 0
    for i, ch in enumerate(text):
        if ch == 'w':
            wm |= 1 << i
        elif ch == 'W':
            wk |= 1 << i
        elif ch == 'b':
            bm |= 1 << i
        elif ch == 'B':
            bk |= 1 << i
        elif ch != '.':
            raise ValueError('bad char %r' % ch)
    return (wm, wk, bm, bk)

def board_str(s):
    out = []
    for r in range(7, -1, -1):
        row = ''
        for c in range(8):
            if (r + c) % 2 == 0:
                row += ' '
            else:
                i = r * 4 + c // 2
                ch = '.'
                if (s[0] >> i) & 1:
                    ch = 'w'
                elif (s[1] >> i) & 1:
                    ch = 'W'
                elif (s[2] >> i) & 1:
                    ch = 'b'
                elif (s[3] >> i) & 1:
                    ch = 'B'
                row += ch
        out.append('%d %s' % (r + 1, row))
    out.append('  abcdefgh')
    return '\n'.join(out)

# ------------------------------------------------------------- driver
def play_game(white_fn, black_fn, max_plies=400, start=None, side0=0,
              verbose=False):
    """Play one game. *_fn(s, side) -> move or None. Returns
    (result, plies, moves): result +1 white wins, -1 black wins, 0 draw."""
    s = start if start is not None else initial()
    side = side0
    quiet = 0
    moves = []
    for ply in range(max_plies):
        legal = gen(s, side)
        if not legal:
            return (-1 if side == 0 else 1), ply, moves
        fn = white_fn if side == 0 else black_fn
        mv = fn(s, side)
        if mv is None or mv not in legal:
            return (-1 if side == 0 else 1), ply, moves  # illegal = loss
        moves.append(fmt_move(mv))
        if verbose:
            print(board_str(s))
            print(('White' if side == 0 else 'Black'), fmt_move(mv))
        quiet = 0 if mv[1] else quiet + 1
        if quiet >= 40:
            return 0, ply + 1, moves
        s = apply_move(s, side, mv)
        side = 1 - side
    return 0, max_plies, moves

def engine_move(budget=NODES):
    sr = Searcher(budget)  # one searcher per game: TT persists

    def fn(s, side):
        mv, _, _, _ = sr.best_move(s, side)
        return mv
    return fn

def random_move(rng):
    def fn(s, side):
        ms = gen(s, side)
        return rng.choice(ms) if ms else None
    return fn

def greedy_move(s, side):
    """1-ply greedy: maximise immediate material swing (own eval)."""
    ms = gen(s, side)
    if not ms:
        return None
    best, best_sc = ms[0], None
    for mv in ms:
        ns = apply_move(s, side, mv)
        sc = evaluate(ns) if side == 0 else -evaluate(ns)
        sc += 10 * len(mv[1])
        if best_sc is None or sc > best_sc:
            best, best_sc = mv, sc
    return best

if __name__ == '__main__':
    import random
    import time
    if len(sys.argv) >= 2:
        s = parse_board(sys.argv[1])
        side = 0 if len(sys.argv) < 3 or sys.argv[2] == 'w' else 1
        t0 = time.time()
        sr = Searcher()
        mv, sc, nodes, depth = sr.best_move(s, side)
        print(fmt_move(mv) if mv else 'none',
              'score', sc, 'nodes', nodes, 'depth', depth,
              'secs %.2f' % (time.time() - t0))
    else:
        rng = random.Random(12345)
        t0 = time.time()
        res, plies, moves = play_game(engine_move(), random_move(rng),
                                      verbose=False)
        print('engine(white) vs random(black):',
              {1: 'white wins', -1: 'black wins', 0: 'draw'}[res],
              'plies', plies, 'secs %.1f' % (time.time() - t0))
        print(' '.join(moves))

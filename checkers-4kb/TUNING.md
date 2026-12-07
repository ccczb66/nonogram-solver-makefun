# Checkers 4KB — v2 tuning notes (2026-12-04 evening)

## v2 candidate: `main-v2.py` — king value 312 → 200

One-line change in `E(s)`: the king positional term `312 - |2R-7| - |2C-7|`
becomes `200 - |2R-7| - |2C-7|` (both king lines). Same 8,000-node budget,
same search, same size: **4,002 / 4,096 bytes**, 23/23 rules pass.
Nothing else changed. Do NOT copy into `submission/`; not committed, not bundled.

## Measured improvement (vs the same depth-4 house, 911 Elo)

| match | v1 | v2 (k200) |
|---|---|---|
| Harness, 40 games vs fixed house-d4 (20 ballots × 2 colours) | W14 D18 L8, est. Elo **976** | W17 D21 L2, est. Elo **1071** |
| Real env trial-0 (official server, adaptive schedule) | W6 D9 L9, Elo **863** | W4 D12 L8, Elo **1010** |

v1's real trial faced mostly depth-4/depth-2; v2's faced depth-6 in 21/24
games (the schedule moved it up after it drew depth-8 in game 1) — the
opposition was much stronger, yet v2 still scored higher Elo (+147 real,
+95 harness). v2 vs depth-6 in the real trial: W3 D11 L7 (40.5% vs 1087).

## What was tried (all vs fixed house-d4, 20 games unless noted)

| variant | result (20 games) | verdict |
|---|---|---|
| v1 (king 312, 8k nodes) | W8 D9 L3, 1023 | baseline |
| n16k (16k nodes) | W5 D14 L1, 986 | no gain |
| n20k (20k nodes) | W6 D11 L3, 972 | no gain, 2.5× slower |
| k250 | W5 D15 L0, 1003 | worse than k200 |
| **k200** | **W9 D11 L0, 1100** → confirmed 1071 on 40 games | **winner** |
| k180 | W9 D10 L1, 1084 → confirmed 1054 on 40 games | close 2nd |
| k150 | W6 D10 L4, 949 | worse |
| k130 | W2 D16 L2, 903 | worse |
| n20k-k200 | W8 D12 L0, 1074 | no gain over k200, slower |
| n20k-k150 | W10 D10 L0, 1127 → confirmed 1041 on 40 games | screen was noise; slower, clock-risky |

King value peaks flat around 180–200. Node budget does not help: deeper
search with the same eval adds nothing, and n20k would use ~240s of the
360s trial clock (v1/k200 use ~100s). n32k is over the clock, not tried.

## Harness bug found and fixed (important for future tuning)

The original sparring replica had the house eval's PST indices swapped:
the engine's colours are swapped vs the kit (`parse_board` maps b↔w), so
engine-white (kit-Black) pieces take `MAN_PST[PHI(q)]` and engine-black
(kit-White) pieces take `MAN_PST[31-PHI(q)]` — the replica had them
backwards. With the bug, v1 scored a bogus 74% (est. 1104) vs the replica
while scoring ~33–47% vs the real house. Fixed `house_eval_black` and
`House2.eval_black` in `tuning/match.py`; verified the fixed eval against
the JS `evaluateMasks` exactly (game-9 position: −8 both; PST tables
identical; test position 150; initial 0). Replica move agreement with the
real house's recorded moves rose 56% → 75% (rest is the house's per-game
±4 PST jitter + shuffled ties, modelled by `House2`). After the fix,
v1 calibrates at 976 (harness) vs ~880–950 (real env) — consistent.

Also verified by replay: v1's moves in the real trial reproduce exactly
through the adapter (all 24 games, ~1200 moves), and the real house's
depth-4 is a true depth-4 minimax (brute-force check). The gap was the
eval bug, not the adapter or the search.

## Status vs the prize

v2 at ~1010–1071 is still below the ~1150 house baseline, so it is not
expected to win a paid place — but it is clearly and measurably stronger
than v1 (+95 harness, +147 real) with identical clock usage and size, so
it is worth submitting as v2 after the Dec 5 08:00 quota reset. The next
lever, if any, is the eval's advance/centre terms, not more nodes.

## v3 — generation change (built + SUBMITTED 2026-12-07 01:00 CST)

Design (from TARGET-CARD.md): house PST eval — man table (advance/centre/
back-rank/edge) and king table (centralisation) as byte strings, decoded
`ord(c)-98` / `ord(c)-104`; king 130; trade term `int(m*(24-n)/96)` on
material only; PVS (null-window) + 2 killers per ply; same fixed 8,000
nodes/move, same move gen / adapter / determinism. main-v3.py 4,093/4,096
bytes, 23/23 rules pass, ~60k nps, depth 7 at start (v2: 6). Bug fixed in
verification: env adapter's request lambda `P` shadowed the man-PST bytes
`P` — renamed to `W`, rules still 23/23.

Screen (10 ballots, 20 games vs fixed house-d4): k130 W14 D6 L0 0.850 Elo
1254; k175 W13 D7 L0 0.825 1218; k200 W13 D7 L0 0.825 1218; k150 W13 D7 L0
0.825 1218; k130-12k W14 D6 L0 0.850 1254 (no gain for 1.5× clock).
v2 on the same ballots: W8 D12 L0 0.700 1074.

Confirm (20 ballots, 40 games, k130): W26 D14 L0, score 0.825, Elo 1218.
Real official trial-0 (env server, fresh house seed): W6 D14 L4, score
0.542, Elo 1185 (v2 recomputed same way: W4 D12 L8, 1010). Trial faced
depth-8 in 15/24 games. Vs depth-6: W2 D1 L1, 62.5% (v2: 40.5%).

Gate (all met): harness 1218 ≥ 1180 ✓; trial 1185 ≥ 1150 ✓; vs d6 62.5%
≥ 55% ✓. Submitted as v3: 01a24c4c-f8fa-740f-b6b2-bdec7ef4c454, claim
AF-VQNDJ-ZNX38-R84ZW-ZCPYD, commit 752bfeff, stage checked round 3.
v3 is the first version above the ~1150 house baseline on both measures
— a real shot at a paid place. Quota after submit: 2 of 5 total left.

## Files

- `main-v2.py` — the v2 candidate (copy of `tuning/v-k200.py`).
- `tuning/` — `match.py` (fixed harness + faithful `House2` replica),
  `screen.py`, `screen-results.txt`, `confirm-results.txt`, variant files
  `v-*.py`, real-trial exports `envstate-t0-v1/` (v1) and
  `envstate-t0-k200/` (v2), `env_driver.py`, `house_key.json`.

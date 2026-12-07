# Checkers 4KB — TARGET CARD (v3 generation change)

Date: 2026-12-06 ~23:57 CST. Competition: tiny-checkers-01-run-20261201, $250, 10 places.
Deadline: 2026-12-08 12:00 CST. v3 must submit NO LATER than Dec 8 11:00 CST.
Quota: 3 of 5 submissions left. v2 stays live unless v3 is CLEARLY stronger.

## 1. Ranking metric (from kit RULES.txt / competition.yaml)

- Score = mean Elo over 7 scored instances, BayesElo vs the house ladder
  (draw_elo 197, white +16, prior 2 virtual draws per 312 games).
- Contenders = top 46 by practice rating (first trial-0 Elo + top-ups near the
  line). Only contenders play the 7 scored instances.
- A paid place ALSO requires beating the house baseline (checkers-lite port)
  with the 90% paired t-interval of the per-instance lead above 0.
- Prizes: 1st $60, 2nd $40, 3rd $30, 4th $25, 5th $20, 6th–10th $15.
- Tie-break: exact Elo tie → more plies to spare → earlier receipt.

## 2. House ladder (calibrated ratings, from RULES.txt)

| level | rating |
|---|---|
| random | 0 |
| depth-1 | 594 |
| depth-2 | 697 |
| depth-4 | 911 |
| depth-6 | 1087 |
| depth-8 | 1235 |
| nodes-32k | 1285 |
| nodes-125k | 1385 |
| nodes-32k+1 / +2 | 1586 / 1886 |
| nodes-125k+1 / +2 | 1691 / 2022 |

House eval: man 100, king 130, piece-square tables for men/kings, plus a
material-progressive term (side ahead gets more ahead as pieces come off).
Search: alpha-beta, TT + capture quiescence, ordering by TT move, captures,
crowning, killer moves, history table. Per-game PST jitter ±4, ties reshuffled.

## 3. Baseline (the gate) and the field

- Baseline = checkers-lite port (ljiang9, MIT): fixed depth-7 alpha-beta,
  eval man 100 / king 300 + bonus per rank, random tie-break (seeded),
  3,192 bytes. Its practice Elo is ESTIMATED ~1150 (prior agents' estimate;
  not verified from the live board — the board is JS-rendered, not readable
  via text fetch). This is the gate: a reward needs mean Elo ABOVE it.
- Public competitor anchors (Dec 6 web): @matpos "Bitboard Negamax 12K"
  practice 1,102; a YouTube builder's Engine v7 practice 1,125 (3W 13D 8L).
  Decent entries sit ~1100–1130.
- Top-46 contender line: UNKNOWN from text fetch (board JS-rendered).
  Estimate ~1050–1100 from the public anchors. v2 (1010) is at/below it.

## 4. Our current values

| version | harness (40 games vs fixed house-d4, 911) | real official trial-0 (adaptive) |
|---|---|---|
| v1 (king 312) | W14 D18 L8, Elo 976 | W6 D9 L9, Elo 863 |
| v2 (king 200) | W17 D21 L2, Elo 1071 (+95) | W4 D12 L8, Elo 1010 (+147) |

v2 vs depth-6 in the real trial: W3 D11 L7 (40.5% vs 1087).
Node budget does NOT help (n16k 986, n20k 972, n20k-k200 1074 — no gain,
slower, clock-risky). King value peaks flat at 180–200. Parameter tuning
is DONE — v2 topped out.

## 5. The gap

- To the baseline gate (~1150): v2 trial is ~140 Elo short.
- To a realistic paid-place level (~1200): ~190 short.
- In harness terms (vs fixed d4): v2 scores 68.75%. Elo 1180 needs ~82%.

## 6. NUMERIC TARGET for v3 (submit only if ALL are met)

- Harness, 40 games vs fixed house-d4 (same harness as v1/v2): Elo ≥ 1180
  (score ≥ ~82%, e.g. W≥20 D≥14 L≤4). v2 = 1071.
- Real official trial-0 (adaptive schedule, same as v1/v2): Elo ≥ 1150.
  v2 = 1010. (40-game Elo noise σ ≈ 40–50, so the +110/+140 margins are
  beyond noise; a +30 "improvement" is NOT enough.)
- vs depth-6 specifically: ≥ 55% score (v2 = 40.5%).
- Constraints: main.py ≤ 4,096 bytes (v2 is 4,002 — only ~94 bytes headroom,
  so v3 is a REWRITE, not an edit), total repo ≤ 8,192, 23/23 rules pass,
  deterministic (fixed node budget, no clock, no unseeded randomness),
  no model calls, ~100 s/trial clock usage like v2 (limit 360 s).

## 7. v3 design — generation change (NOT parameter tuning)

Why: the node budget didn't help, so search depth is NOT the constraint —
the EVAL is. v2's eval is ad-hoc arithmetic (man 100 + rank/centre terms,
king 200 positional); the house and the baseline both use structured evals.

v3 (design, to be built and measured after approval):
- Eval: proper piece-square tables for men (advance + centre + back-rank +
  edge penalties) and kings (centralisation), king value ~175 (house 130,
  checkers-lite 300, published self-play 175 — tune 150–200), plus the
  material-progressive endgame term (side ahead more ahead as pieces come
  off) and a small mobility term. Drop v2's ad-hoc rank/centre arithmetic.
- Search: add killer moves (1–2 per ply) + history heuristic to move
  ordering, and principal-variation search (null-window on non-first moves)
  — typically +1 ply effective depth at the same node budget. Keep TT,
  capture quiescence, iterative deepening, 8k node cap.
- Keep unchanged: move generator, adapter/protocol code (POST /game,
  /move, /resign; 32-char board; colour flip), determinism, clock usage.
- Byte budget forces terse code: PSTs as compact strings decoded at load;
  if the rewrite doesn't fit 4,096 bytes, cut the history table first,
  then the mobility term — never the PSTs or PVS.

## 8. Verification plan (after approval)

1. Rules: 23/23 pass, size ≤ 4,096.
2. Harness 40 games vs fixed house-d4 (tuning/match.py, fixed harness).
3. Real official trial-0 via the kit env driver (same adaptive schedule
   as v1/v2). Compare W/D/L + Elo against v2's 1071 / 1010.
4. Submit ONLY if the §6 targets are met. If not: save candidate +
   measurements, do NOT submit, v2 stays live.

## 9. Blocker (2026-12-06 ~23:57)

A system execution-risk check flagged the checkers workspace: its content
can run code during ordinary processing. Until Chris explicitly approves
the named steps in plain words, I must NOT: run/test/import/build the
engine, kit or harness code; edit or write main.py; copy files into
submission/; run git inside submission/; run kit bundle/submit. The v1
(16:15 Dec 4) and v2 (10:33 Dec 5) approvals covered only their own submit
steps, not this new build/verify work. Parent agent to ask Chris.

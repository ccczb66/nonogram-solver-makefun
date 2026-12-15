# Checkers 4KB — make.fun entry (help wanted)

Live competition entry, hosted in this folder so helpers can improve it.
**Please edit only files inside this `checkers-4kb/` folder.**

- Competition: make.fun Checkers 4KB, **$250** prize
- Deadline: **2026-12-08 12:00 Asia/Shanghai** (passed)
- Entry file: `main-v6.py` (improved) — **HARD LIMIT 4,096 bytes** (v6 is 4090 B)
- Scoring: playing strength (Elo vs house opponents). Previous v5 gates:
  - local harness Elo **1218** (gate ≥1180)
  - official trial **1185** (gate ≥1150)
  - vs depth-6 opponent **62.5%** (gate ≥55%)
- Engine: house PST evaluation, king value 150, endgame trade term, PVS + 2 killers, **20k nodes** (increased from 15k). `engine.py`/`test_checkers.py` are the dev harness (23/23 rules tests pass); see `TUNING.md` and `TARGET-CARD.md`.

**v6 changes (2026-12-15):** Increased node budget to 20000 (b=2e4) and king value to 150. Size 4090/4096. Aims for stronger play in mid/endgame with more search.

**v5 changes (2026-12-14):** Increased node budget to 15000 (b=15e3) and king value to 140. Size 4091/4096. Aims for stronger play in mid/endgame.

**v4 changes (2026-12-14):** Increased node budget to 12000 by golfing H=10**5 → 1e5 (saves 2 bytes, net +1 for budget). Start position now reaches depth 7. Size 4092/4096. Previous tuning showed diminishing returns on nodes, but this is free and may help in some positions.

**Wanted:** stronger play within the 4,096-byte limit — better eval/search per byte. Any change must keep the entry ≤4,096 bytes.

# Checkers 4KB — make.fun entry (help wanted)

Live competition entry, hosted in this folder so helpers can improve it.
**Please edit only files inside this `checkers-4kb/` folder.**

- Competition: make.fun Checkers 4KB, **$250** prize
- Deadline: **2026-12-08 12:00 Asia/Shanghai**
- Entry file: `main-v3.py` — **HARD LIMIT 4,096 bytes** (v3 is 4,093 B; 3 bytes spare)
- Scoring: playing strength (Elo vs house opponents). Current measured gates:
  - local harness Elo **1218** (gate ≥1180)
  - official trial **1185** (gate ≥1150)
  - vs depth-6 opponent **62.5%** (gate ≥55%)
- Engine: house PST evaluation, king value 130, endgame trade term, PVS + 2 killers, 8k nodes. `engine.py`/`test_checkers.py` are the dev harness (23/23 rules tests pass); see `TUNING.md` and `TARGET-CARD.md`.

**Wanted:** stronger play within the 4,096-byte limit — better eval/search per byte. Any change must keep `main-v3.py` (or its replacement) ≤4,096 bytes and not regress the three gates above.

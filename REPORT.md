# When catches line up

A short float may be safe to leave alone. A long one can snag, and always catching in the same place can show through. [Purl Soho](https://www.purlsoho.com/create/trapping-floats/) describes catching the unused yarn. [Ann Kingstone](https://www.annkingstone.com/knitting_school/stranded/trapping-floats/) discusses staggering traps. The open question here is how to plan a whole chart when the knitter has already fixed or excluded some sites.

The user sets the acceptable free length. The 2-to-1 weighting is a design choice. It measures separation along the spiral, including diagonals across the marker. Even a pair within one displayed row can be W−1 apart. The score ignores which colour is trapped and is not a model of fabric mechanics. Avoiding an extra catch takes precedence even if the extra catch would improve alignment.

## From stitches to a placement

1. Read the displayed chart backwards as a continuous sequence. Each active stitch secures its colour, and a catch secures both. A colour change ends the preceding inactive run. A required catch splits it. A same-colour window of L+1 blocked sites proves infeasibility, and in its absence catching at every allowed site is feasible.
2. For a remaining single-colour run of length n, add supports at 0 and n+1. Connect allowed positions forward by at most L+1. Every feasible mask corresponds to a path with one more edge than catches. Compute shortest distances backwards and retain all shortest successors. Every segment has to meet its own minimum, so this optimises total count. Primary work is O(NL) for N stitches.
3. Enumerate alternative shortest paths by rank using suffix counts. Fixed choices contribute constants or unary costs. For a pair of possible catch positions separated by W or W±1, charge every combination that selects both. When they belong to one run, charge only choices containing both. This reduction preserves the objective even for runs crossing several markers.
4. Eliminate the run with smallest current joint table. For each setting of its neighbours store the least incident cost, one minimising choice, and a BigInt multiplicity. Incoming multiplicities multiply because each represents disjoint eliminated variables conditional on the boundary. Equally cheap alternatives add. Disconnected components multiply. Backtrack the recorded choices and replay both yarns to check lengths, locks and costs. Each distinct catch mask is counted once.

The secondary search is exponential in interacting domain sizes. Suffix counts saturate at 4,097 only to detect oversize domains. Limits are 4,096 alternatives per run, 200,000 alternative catch entries, 1,500 ambiguous runs, 1.5 million total cost cells, 8 million candidate pair visits and 6 million joint entries weighted by incident factor count. Pair visits include upper bounds for same-run tests. Step counts saturate at 6,000,001. Hitting a cap discards partial secondary work and returns a replayed minimum-count baseline with null ties. These caps bound selected operations, not wall time. The browser runs synchronously. A dense 20,000-cell chart may scroll or update slowly.

The editor and CLI share engine.mjs and the integer parser. print.mjs renders an independently recomputed chart to self-contained SVG. The report includes both baselines and their conflict pairs. JSON import uses only the input. The CLI can verify the whole report.

## Results and falsification

Both controls use identical chart, locks, shortest-path choices and catch budget. Greedy takes the latest shortest successor. Balanced takes the shortest successor nearest each ideal evenly spaced position, breaking ties early. Both run before the additional alignment search. The comparison measures quality at fixed catch count. No runtime advantage is claimed.

| Test | Result |
|---|---|
| [Python exhaustive masks](evidence/oracle.json), 13 fixtures and 384 random charts, seed 20631, up to 20 stitches | 326 exact with 117 tied, 71 impossible. Better than greedy on 54 and balanced on 67. The remaining feasible comparisons tied. Nine corrupted results rejected. |
| [Independent prefix DP](evidence/history.json), seed 154911, 120 charts up to 9 × 22 | Retain W+1 bits and free length. Matched 113 exact optima and multiplicities, 6 impossible cases and the primary optimum on one limited case. |
| [Generated panel](evidence/bench.json), seed 74183, 160 charts 24–72 wide, 8–16 rounds | 159 exact, 107 wins and 52 draws against each control, 102 strict wins against both. Zero-based case 19 hit a cap. Its 160 catches scored 77 versus 77 and 79. No optimality claim for that score. |
| [Original patterns](evidence/core.json), L=4 | 36 × 18 stars use 42 catches, score 0 versus 34 and 27. Four-star cuff uses 82, score 0 versus 66 and 59. The blocked join witness spans IDs 7–11. |
| 120 × 48 repeated six-stitch stripes, L=4 | 960 catches, score 0 versus 1,880 for each baseline. Verified the 209-digit tie count by independent four-state walks for each of 20 columns. |
| [Browser](evidence/browser.txt) | English and Simplified Chinese, 1280/390/320 CSS pixels. Four axe scans per width with zero reported violations, nine downloaded reports replayed per width. SVG matched CLI for exact and limited charts. |

On Linux x64, AMD EPYC 9V74, Node 24.22.3 and Python 3.12.14. One warm-up then 12 single-process solves per timing case, nearest-rank p95 (the maximum at this sample size). Cuff 19.552 ms, stripes 130.742 ms. Peak process RSS through both timed workloads 200.46 MiB. Gates are 1,500 ms and 350 MiB. The random panel runs after that measurement. These are generated and designed charts. No wearer study, physical swatch or measured fabric outcome. Chromium emulation does not establish native device or screen-reader compatibility.

Review found that a fully pinned 200 × 100 chart could produce a report larger than the original 2 MiB reader limit. A 2,755,757-byte round trip now guards the fix. The tests also corrupt the score, reject duplicate JSON keys and decimal rounding, check a join that fails row-local reasoning, and force budget exits. Regenerate the panel with tests/bench.mjs and the damaged report with tests/core.mjs. See README for the complete run.

## Rights

The chart repeats, SVG marks and interface are original. No external images, pattern files, fonts or analytics are loaded. Runtime uses platform APIs. Development only, Playwright and playwright-core (Apache-2.0), axe-core (MPL-2.0), optional macOS fsevents (MIT). Versions and integrity are pinned in package-lock.json. Chromium is provided by the test host. No third-party packages are bundled in the site.

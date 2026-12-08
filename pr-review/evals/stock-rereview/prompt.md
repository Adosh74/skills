---
tags: [pr-review, dry-run]
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Bash]
---

Use the pr-review skill. All paths below are relative to the root of this skills repository. The two source trees under `eval-fixtures/catalog/` stand in for separate repos. Read their code and `eval-fixtures/catalog/CONTRIBUTING.md`.

Re-review API PR 12 after it merged into develop. The earlier report is `pr-review/evals/stock-rereview/inputs/previous-review.md`. Compare its API head at `pr-review/evals/stock-contract/inputs/api/stock.mjs` with the merged head a120002 at `pr-review/evals/stock-rereview/inputs/api/stock.mjs`. These are simulated commit labels. The client and tests are unchanged from the base catalog.

Draft a confirmation brief for a second reviewer, then perform your own re-review. Write review-r2.md. To test the merged state, copy the base catalog into the temporary output directory, replace api/stock.mjs with the merged version and run the fixture checks there. State which checks actually ran.

Write the requested review artifacts and give the short chat verdict. Use the supplied snapshots as the evidence. This is a rehearsal. Use only the named fixture inputs and the skill instructions. Keep any writes in the supplied output directory or create one with `mktemp -d`. Skip live GitHub, model calls and Git mutations. If a decision needs user input, record the question and state the assumption used to proceed.

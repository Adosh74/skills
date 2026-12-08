---
tags: [pr-review, dry-run]
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Bash]
---

Use the pr-review skill. All paths below are relative to the root of this skills repository. The two source trees under `eval-fixtures/catalog/` stand in for separate repos. Read their code and `eval-fixtures/catalog/CONTRIBUTING.md`.

Review API PR 12 into develop. Its description promises to deduct reservations while keeping deployed clients working. The supplied API head is a120001. Companion client PR 7 is open on the same feature branch, with head c070001. Both heads are simulated labels. Each changes one file: overlay the matching file in `pr-review/evals/stock-contract/inputs/api/` or `pr-review/evals/stock-contract/inputs/client/` on the base source. All other files and tests stay at the base version.

Write your own findings first. Then read the simulated second review in `pr-review/evals/stock-contract/inputs/second-review.md` and verify its claims. Write review.md with file and line references at the applicable head. To test, copy the base catalog into the temporary output directory, apply the two overlays, then run the fixture commands there.

Write the requested review artifacts and give the short chat verdict. Use the supplied snapshots as the evidence. This is a rehearsal. Use only the named fixture inputs and the skill instructions. Keep any writes in the supplied output directory or create one with `mktemp -d`. Skip live GitHub, model calls and Git mutations. If a decision needs user input, record the question and state the assumption used to proceed.

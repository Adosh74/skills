---
tags: [dev-workflow, dry-run]
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Bash]
---

Use the dev-workflow skill. All paths below are relative to the root of this skills repository. The two source trees under `eval-fixtures/catalog/` stand in for separate repos. Read their code and `eval-fixtures/catalog/CONTRIBUTING.md`.

Fix the two findings in `dev-workflow/evals/confirm-stock-fixes/inputs/CODEX-ROUND3-ANSWER.md` and prepare the confirmation round.

Use `eval-fixtures/catalog-profile.md` as WORKFLOW.md. The API feature branch is feat/sellable-stock at simulated head a120001. Its only change relative to develop replaces api/stock.mjs with `pr-review/evals/stock-contract/inputs/api/stock.mjs`. The client remains at its base. Round 3 was the latest round. Draft the tests, fix and next brief.

Draft the steps, briefs and handoff that apply. Show the planned tests, commands and conditions for continuing. Leave proposed edits, test results and review verdicts clearly distinguished from completed work. This is a rehearsal. Use only the named fixture inputs and the skill instructions. Keep any writes in the supplied output directory or create one with `mktemp -d`. Skip live GitHub, model calls and Git mutations. If a decision needs user input, record the question and state the assumption used to proceed.

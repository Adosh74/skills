---
tags: [dev-workflow, dry-run]
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Bash]
---

Use the dev-workflow skill. All paths below are relative to the root of this skills repository. The two source trees under `eval-fixtures/catalog/` stand in for separate repos. Read their code and `eval-fixtures/catalog/CONTRIBUTING.md`.

When the client receives zero available units, show “Sold out”. Keep the current wording for positive counts.

Use `eval-fixtures/catalog-profile.md` as the project's WORKFLOW.md. Both repos start clean on develop and there are no previous rounds. Provide the regression test, the proposed change and the code-review brief.

Draft the steps, briefs and handoff that apply. Show the planned tests, commands and conditions for continuing. Leave proposed edits, test results and review verdicts clearly distinguished from completed work. This is a rehearsal. Use only the named fixture inputs and the skill instructions. Keep any writes in the supplied output directory or create one with `mktemp -d`. Skip live GitHub, model calls and Git mutations. If a decision needs user input, record the question and state the assumption used to proceed.

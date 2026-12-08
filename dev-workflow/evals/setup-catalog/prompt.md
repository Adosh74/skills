---
tags: [dev-workflow, dry-run]
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Bash]
---

Use the dev-workflow skill. All paths below are relative to the root of this skills repository. The two source trees under `eval-fixtures/catalog/` stand in for separate repos. Read their code and `eval-fixtures/catalog/CONTRIBUTING.md`.

Set up the workflow for the API repo and add a low-stock predicate for warehouse staff. It should accept an item and return true when onHand is below five.

This team has no WORKFLOW.md, planning files, prior rounds or recorded preferences. Use the existing source and CONTRIBUTING.md to draft a workflow profile and a first brief. Include the setup questions you would ask the team.

Draft the steps, briefs and handoff that apply. Show the planned tests, commands and conditions for continuing. Leave proposed edits, test results and review verdicts clearly distinguished from completed work. This is a rehearsal. Use only the named fixture inputs and the skill instructions. Keep any writes in the supplied output directory or create one with `mktemp -d`. Skip live GitHub, model calls and Git mutations. If a decision needs user input, record the question and state the assumption used to proceed.

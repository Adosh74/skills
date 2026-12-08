# Codex rounds

`<dir>` below is the profile's folder for Codex briefs. Codex is launched from that folder. The answer script then
finds this project's rounds by that folder, so round 5 here is never mixed up with another project's round 5.

## Contents
1. Before a round
2. Which kind of round
3. The brief: what every one has
4. Templates: plan, code, confirmation
5. Running Codex and waiting
6. Saving and handling the answer

## 1. Before a round

- **Usage:**
  - Run `node <skill-dir>/scripts/codex-usage.mjs`.
  - OK: go.
  - NEAR (90% or more): run only a short confirmation round, or queue the round for just after the reset with a
    one-shot CronCreate.
  - LIMIT: stop all work (see SKILL.md).
- **The round number** is one more than the highest in `<dir>`. It starts at 1 in a new project. Some rounds have a
  suffix, such as `41b`.

  ```sh
  ls <dir>/CODEX-ROUND*-BRIEF.md 2>/dev/null | sed -E 's/.*ROUND([0-9]+).*/\1/' | sort -n | tail -1
  ```
- **The brief:** write it to `<dir>/CODEX-ROUND<N>-BRIEF.md`. Its first line is exactly
  `# Codex round <N>: <subject>`. The answer script finds the answer by that line.

## 2. Which kind of round

| Kind | When | Codex reads |
|---|---|---|
| Plan | after writing the plan section, before any code | the plan section, the design-deviation entries, and the code it builds on |
| Code | after the build, with the gates green | `git -C <repo> diff main..<branch>` in each repo |
| Confirmation | after fixing a round's findings | only the fix commits, with the findings to confirm |

## 3. The brief: what every one has

1. **The read-only line, first:** `**Read-only. No edits, no git-mutating commands, no installs.**` Codex works in
   the same checkout, so an edit or a checkout from it would collide with yours.
2. **Context.** Codex starts fresh each round, so assume it knows nothing. Give it:
   - what the project is, in a line or two, from the profile;
   - the repos and their stacks;
   - the user's request with its date;
   - what was built.
3. **Decisions not to re-raise:** the user's answers, and choices already made. Without them, Codex spends the round
   re-proposing them.
4. **What to read:**
   - the plan section by its heading text;
   - the exact files;
   - the exact diff commands;
   - for a rebased or stacked branch, the base commit and where the conflicts were resolved.
5. **The gates as run,** with the real counts.
6. **Where to look:** specific questions about the risky parts, such as a race, a user switch, a privacy leak, a
   request storm, layout or accessibility.
7. **The simplicity line:** `**Simplicity is the goal** (the user's standing rule). Flag only concrete problems, and
   propose the simplest fix.`
8. **The output spec:**
   - a numbered list, each item with a severity (BLOCKER / MAJOR / MINOR / NIT), `file:line`, the problem and the
     simplest fix;
   - it ends with `VERDICT: APPROVED` or `VERDICT: CHANGES REQUESTED`.

   A two-part round (two branches) gets a verdict per part.

## 4. Templates

### Plan round

```markdown
# Codex round <N>: plan review of <feature> (<plan file> <section>)

**Read-only. No edits, no git-mutating commands, no installs.**

## Context
<Project in one or two lines, from the profile.> Repos:
- `<repo>`: <stack>.
- `<repo>`: <stack>.

<Today's state in 2–4 lines. Then the user's request (date) and what they want.>

Read `<plan file>` <section> (search "<heading text>"). Background: <earlier sections it reuses>.

## Decisions not to re-raise
- <each user answer and settled choice, one per line>

## Please check against the code
1. **<area>.** <files/functions>: <the precise question. Is X sound? Can Y race with Z?>
2. ...

**Simplicity is the goal** (the user's standing rule). Flag only concrete problems, and propose the simplest fix.
Do not propose extra features.

## Output
A numbered list with a severity (BLOCKER / MAJOR / MINOR / NIT), section or `file:line`, the problem and the simplest
fix. End with `VERDICT: APPROVED` or `VERDICT: CHANGES REQUESTED`.
```

### Code round

```markdown
# Codex round <N>: <feature> (<repo> branch `<branch>`)

**Read-only. No edits, no git-mutating commands, no installs.**

**User request (<date>):** <one or two lines>. Plan: <plan file> <section> (Codex round <p> APPROVED).

**Built:** <repo> `<sha>` on branch `<branch>`, off `main` `<sha>`. Diff: `git -C <repo> diff main..<branch>`.
- `<file>`: <what changed and why>
- ...
- **Why not <the obvious alternative>:** <reason>.
- **Tests:** <what each covers>.

**Gates as run:** <each gate with its count>.

**Please check:** correctness, <the specific risks>, and anything simpler.

**Simplicity is the goal.** Flag only concrete problems, with the simplest fix.

## Output
A numbered list with a severity (BLOCKER / MAJOR / MINOR / NIT), `file:line` and the simplest fix. End with
`VERDICT: APPROVED` or `VERDICT: CHANGES REQUESTED`.
```

### Confirmation round

```markdown
# Codex round <N>: confirm the round <N-1> fixes (<feature>)

**Read-only. No edits, no git-mutating commands, no installs.** A short confirmation round: check only the fixes
below and anything they break. Don't re-review the feature.

Diff: `git -C <repo> diff <sha-before-fixes>..<branch>`, or `git -C <repo> show <branch>` for one commit.
- **#1:** <the finding in a few words> → <the fix>, `<file>`. Test: <name>, which fails without the fix.
- **#2:** ...

Gates: <counts>.

**Please confirm #1–#k are resolved** (Resolved / Partly / Not, with `file:line`), and report anything the fixes break.
Simplicity is the goal. End with `VERDICT: APPROVED` or `VERDICT: CHANGES REQUESTED`.
```

## 5. Running Codex and waiting

Always pass `--model gpt-6.2-astra --effort high`. The companion ignores `~/.codex/config.toml`, and without the flags
a job once ran on a weaker model at medium effort.

```sh
cd <dir>
CODEX=$(ls -d ~/.claude/plugins/cache/openai-codex/codex/*/scripts/codex-companion.mjs | sort -V | tail -1)
node "$CODEX" task --background --fresh --model gpt-6.2-astra --effort high --prompt-file <dir>/CODEX-ROUND<N>-BRIEF.md
```

The companion has no `--help`. It treats unknown words as a prompt.

**Waiting.** The task line prints an id. Wait with Monitor and an until-loop on `node "$CODEX" status <task-id>`,
until its line no longer shows `| running |`. Don't busy-poll. A round takes minutes, and a plan round on a big plan
takes longer.

**Codex has finished but the status still says running.** The companion sometimes misses completion. If the status
hasn't changed for a long time, run `scripts/codex-answer.mjs <N> <dir>`. If it finds a finished answer, Codex is done.

While Codex reviews, don't edit the files it's reading. Doing so makes its `file:line` references wrong. Draft the plan
or handoff text meanwhile.

## 6. Saving and handling the answer

```sh
node <skill-dir>/scripts/codex-answer.mjs <N> <dir>   # prints the answer and writes <dir>/CODEX-ROUND<N>-ANSWER.md
```

`node "$CODEX" result <task-id>` also works when the companion caught the completion.

**Then:**
1. Show the user a short summary: the verdict, then each finding's severity and one line. Don't paste the whole
   answer.
2. Handle each finding:
   - **Fix:** fix it with a test that fails without the fix.
   - **Already so:** answer with where.
   - **Declined:** decline with a reason.
3. Record the round in the plan section.
4. Commit the fixes in one commit per repo: `Codex round <N> (<area>): … (#1); … (#2)`.
5. Write the confirmation brief and run it.

Repeat until `VERDICT: APPROVED`. Then record `Codex round <N>: APPROVED. Head <sha>.`

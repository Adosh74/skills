# Codex: briefs, launch, wait, fetch

## Contents
1. First-review brief
2. Re-review (confirmation) brief
3. Launching
4. Waiting
5. Fetching the answer

Codex starts with no context, so the brief is everything it knows. Give it facts and code locations, not your
suspicions: a reviewer handed a hypothesis tends to come back with it confirmed.

## 1. First-review brief

Write to `<review-dir>/codex-brief.md`:

```markdown
# Codex PR review: <owner>/<repo>#<N> (<title>)

**Read-only. No edits, no commits, no branch switches, no installs, no GitHub comments or reviews.**
The checkout may be on another branch: read the PR's code with `git show <head-sha>:<path>`.

## The PR
- <url>: `<head-branch>` → `<base-branch>`, head `<head-sha>`, merge base `<merge-base>`.
- Diff: `git diff <merge-base> <head-sha>` (a copy without lockfiles is at `<review-dir>/diff.patch`).
- Stack: <language, framework, datastore, queues>, in one line.
- What the code does: <one or two lines on the domain, e.g. "billing service: clients pay invoices through
  providers' own payment gateways">.
- Related repos you may read (read-only): <sibling repo paths, and companion branches such as
  `<repo>@origin/<branch>`>.

## What the PR claims (verify, don't trust)
- <each concrete claim from the description, one per line>

## Focus, in priority order
1. <the riskiest area for this PR, from references/checklist.md, made concrete: "money correctness: double
   crediting, webhook vs redirect races, partial multi-document writes, amount/currency checks">
2. <next area: security/authz on new routes, secrets, webhook authenticity …>
3. <contracts with consumers, removed env/code still referenced, rollout and in-flight data>
4. Test quality: do the tests exercise the claimed guarantees?

Read surrounding unchanged code where needed. Run the tests only if they work without installing anything.

## Output
A ranked list. Each item has:
- a severity: BLOCKER / MAJOR / MINOR / NIT;
- `file:line`;
- a concrete failure scenario (inputs/state → wrong outcome);
- the simplest fix.

Mark anything you couldn't confirm "unverified". Then give a short list of what you checked and found correct. End
with `VERDICT: APPROVE` or `VERDICT: REQUEST CHANGES`.
```

Fill the focus list from the PR's actual risk areas. Generic focus gets generic findings.

## 2. Re-review (confirmation) brief

Write to `<review-dir>/codex-brief-r<N>.md`:

```markdown
# Codex PR re-review r<N>: <owner>/<repo>#<N>

**Read-only. No edits, no commits, no branch switches, no installs, no GitHub comments or reviews.**

Earlier review at head `<previous-head>`; the author pushed `<new-head>`.
Fix diff: `git diff <previous-head> <new-head>`. If that fails after a force-push, use
`git range-diff <merge-base> <previous-head> <new-head>`.

## Earlier findings to confirm
- **#1** <finding in a few words>, at `<file:line>` then.
- **#2** …

For each, answer Resolved / Partly / Not, with `file:line` and one line of why. Then list anything the fixes broke, or
any new problem in the fix diff, with a severity, `file:line`, a scenario and a fix. Don't re-review the untouched parts
of the PR. End with `VERDICT: APPROVE` or `VERDICT: REQUEST CHANGES`.
```

## 3. Launching

Check usage first:

```sh
node <skill-dir>/scripts/codex-usage.mjs
```

- **OK:** go.
- **NEAR (90% or more):** ask the user before a first review. A re-review is small and usually fine.
- **LIMIT:** don't launch. Review alone and say so in the report.

Launch from the repo directory. Codex's workspace is the current directory, and from there it can also read sibling
repos.

```sh
cd <repo-dir>
CODEX=$(ls -d ~/.claude/plugins/cache/openai-codex/codex/*/scripts/codex-companion.mjs | sort -V | tail -1)
node "$CODEX" task --background --fresh --model gpt-6.2-astra --effort high --prompt-file <review-dir>/codex-brief.md
```

- Always pass the model and effort flags. The companion ignores `~/.codex/config.toml`, and without them a job can run
  on a weaker model.
- The companion has no `--help`, and it treats unknown words as part of the prompt.
- It prints a task id. Save the id in `<review-dir>/codex-task.txt`.

If the companion isn't installed, review alone and say so in the report.

## 4. Waiting

Wait with Monitor and an until-loop on `node "$CODEX" status <task-id>`, until its line no longer shows `| running |`.
Don't busy-poll. A first review takes about 5–15 minutes, depending on the size of the PR.

Meanwhile, do your own pass, which is step 4 of SKILL.md. Don't edit anything Codex is reading.

If the status stays at "running" long after the log stops moving, `status` prints the log path. Read the end of the log
to see whether Codex finished.

## 5. Fetching the answer

```sh
node "$CODEX" result <task-id> > <review-dir>/codex-answer.md
```

Read it only after `claude-notes.md` is written. Then verify each finding as SKILL.md step 5 says.

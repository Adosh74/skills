---
name: pr-review
description: Deep review of a GitHub pull request by Claude and Codex together, in any project. Codex and Claude review independently and in parallel. Claude checks every Codex claim against the code, and the merged, ranked findings (blockers, deploy steps, major, minor, tests, what's good) go into a markdown report, each with file:line, a concrete failure scenario and a fix. Use it whenever the user asks to review a PR or pull request by number, URL or branch, for example "review PR 26", "there's a PR from feat/x to develop, review it", "review it you and codex deeply", "act as team lead and review this PR", or a github.com/.../pull/N link. Also use it to re-review a PR after the author pushes fixes. It never posts to GitHub. Not for reviewing your own uncommitted work or a branch you are building; the project's dev workflow or /code-review covers that.
---

# PR review: Claude and Codex, independently, then merged

The point is two independent deep reads of someone else's PR. Each reviewer catches different things: in practice
Codex finds subtle state and race bugs, while Claude is better at rollout, cross-repo contracts and what the PR
description promised but didn't deliver. The value comes from three things:
- keeping the two reads independent;
- checking each claim against the code before it reaches the report;
- writing findings the author can act on.

**What you deliver:**
- a markdown report in the review folder;
- a short summary in chat: the verdict, one line per blocker, and the report's absolute path.

## Standing rules

- **Read-only on the user's checkout.**
  - Never check out, switch branches, stash, reset or install in it.
  - Read the PR's code at its head commit with `git show <sha>:<path>`.
  - Tests run in a throwaway export; see step 4.
  - The only git write allowed is `git fetch`.
- **Never post to GitHub.** That means no `gh pr review`, no comments, no labels and no approvals. The user posts by hand.
  If they paste the report somewhere, they decide about @mentions. Don't write a bare `@login` in the report.
- **Codex runs at `--model gpt-6.2-astra --effort high`,** and always in the background. Its brief says read-only.
- **Privacy:**
  - The user's name and email never go into a brief or a report.
  - The report stays out of any git repo; the review folder is chosen so that it does.
- **Answer briefly.** The user knows their stack. The chat summary is short; the detail belongs in the report.

If the project has a `WORKFLOW.md` (the dev-workflow profile), read it first. It names:
- the repos and their stacks;
- the gate and test commands;
- the settled decisions not to re-raise;
- a reviews folder, if it has one.

The profile wins where it differs from this skill.

## 1. Snapshot the PR

```sh
bash <skill-dir>/scripts/pr-snapshot.sh <repo-dir> <pr-number|url|branch> [review-dir]
```

The script:
- fetches the PR head and the base branch, touching no branch or working tree;
- computes the merge base;
- writes into the review folder:
  - `meta.md`: title, body, commits, files, CI checks, existing reviews and comments;
  - `pr.json`;
  - `diff.patch`, with lockfiles excluded;
  - `diffstat.txt`;
  - `shas.env`.
- prints `REVIEW_DIR=`.

When no review folder is given, the script picks one:
- `<project>/reviews/<repo>-PR<N>/` when the repo sits inside a project folder that is not itself a git repo;
- otherwise `${PR_REVIEW_HOME:-~/dev/reviews}/<owner>-<repo>/PR<N>/`.

If the user named a place, pass it as the third argument.

If the user gave a branch name, the script finds the PR for it. If there are several, or none, ask which one.

Then read `meta.md`, and list the PR description's concrete claims, such as "credited once", "always verifies" or
"URLs unchanged". Each claim is something to verify, not to trust. Note what CI says, and what earlier reviewers
already raised, so you don't repeat it as if it were new.

## 2. Size the review

| PR | Review |
|---|---|
| Docs, config or copy only; no behaviour change | Claude alone, a light pass. Say Codex was skipped and why. |
| Ordinary feature or fix | Claude + Codex, steps 3–6. |
| Touches money, auth, accounts, personal data, concurrency, a contract between services or apps, a migration, or deploy/env changes | Claude + Codex, with the full checklist. Codex's brief names the risky areas explicitly. |

For a very large diff (thousands of lines), review the riskiest areas first. Say in the report which parts got only a
light pass: honest coverage beats implied coverage.

## 3. Start Codex first

Codex takes minutes, so start it before your own pass and let it run meanwhile.
1. Check usage with `node <skill-dir>/scripts/codex-usage.mjs`.
   - **NEAR:** ask the user whether to spend it.
   - **LIMIT:** do a Claude-only review and say so in the report.
2. Write `<review-dir>/codex-brief.md` from the template in `references/codex-brief.md`. Give Codex the code and the
   PR's claims. Don't give it your suspicions: if it's handed a hypothesis, it tends to confirm it.
3. Launch it from the repo directory, so it can read the repo and its sibling repos. The exact command is in the
   reference.
4. Use Monitor to wait for it, then move straight on to step 4.

**Don't read Codex's answer until your own pass is written down.** Reading it first anchors you on its findings, and
the review loses its second opinion.

## 4. Your own pass

Work through `references/checklist.md`. The core of it:

1. **Read every changed file in full at the PR head,** not just the hunks. Bugs live in the unchanged code a hunk
   relies on.
2. **Compare with the base.** Use `git show <merge-base>:<path>` to see what the old code did. Every behaviour that
   disappears without the description mentioning it is a finding or a question. Example: an old fallback that served
   every customer.
3. **Follow the contract outward.** For each changed route, schema, event, env var or response shape:
   - grep the repo for consumers;
   - grep the sibling repos in the project folder for consumers;
   - look for companion branches and PRs: `git -C <sibling> branch -r`, then
     `gh pr list --head <branch> --state all` there;
   - check whether the companion side actually forwards what this PR needs.

   A companion that exists on a branch with no PR is a blocker, because the merge order is undefined.
4. **Walk the rollout.** Ask what exists at the moment of deploy:
   - old rows missing the new fields;
   - operations in flight across the deploy;
   - env vars removed or added;
   - customers whose behaviour changes;
   - whether a rollback is possible.
5. **Run the tests** in a throwaway export, in the background:

   ```sh
   bash <skill-dir>/scripts/pr-tests.sh <repo-dir> <head-sha> <review-dir> [-- <test command>]
   ```

   It detects npm, yarn, pnpm, bun, go and cargo. For anything else, pass the command after `--` (from the profile, CI
   config or README). If you set env vars to make the tests run, the report says which. Compare the counts with what the
   PR claims, and list the gaps: guarantees the PR claims that no test exercises.
6. Write your findings to `<review-dir>/claude-notes.md` before you open Codex's answer.

## 5. Merge, verify, rank

1. Fetch Codex's answer into `<review-dir>/codex-answer.md` (see the reference).
2. **Verify each Codex finding in the code yourself:**
   - read the cited lines;
   - trace the scenario;
   - mark it **verified**, **unverified** (plausible, but you couldn't confirm it) or **rejected** (with the reason).

   Rejected findings stay out of the report body. List them in one line at the end, so the user sees they were
   weighed.
3. **Merge duplicates,** and tag each finding's source: `[Claude]`, `[Codex]` or `[Claude+Codex]`. Where both found
   the same thing from different angles, keep the stronger failure scenario.
4. **Separate defects from decisions.** If the PR description openly states a choice, it isn't a code defect, even if
   it hurts. An example is "providers without X can no longer do Y". It goes under *Deploy steps / product sign-off*,
   phrased as a required action or a question. Mixing the two invites the author to argue the decision and miss the
   real bug.
5. **Hedge what comes from memory.** Vendor API rules, library semantics and limits that you recall but didn't read in
   the code or docs are marked "unverified, check the docs". You can also drop them if they're minor.
6. **Rank** each finding:
   - **Blocker:** money or data lost or corrupted, a security hole, a broken deploy, or a missing companion change.
   - **Major:** a real bug in a realistic path.
   - **Minor:** hardening, edge cases or inconsistencies.
   - Pre-existing bugs the PR touches are tagged "pre-existing", not blamed on the PR.

## 6. Write the report

Use `references/report-template.md`, and write it to `<review-dir>/review.md`.

Each finding gets:
- `file:line` at the PR head;
- a concrete failure scenario (inputs or state → wrong outcome);
- the simplest fix.

The report ends with what's good: the author should know what to keep. It also states:
- the PR head it reviewed (short sha);
- whether Codex ran;
- the test result.

Before you finish, check the report:
- Does every blocker have a scenario that someone could reproduce?
- Did you confirm any "missing companion" claim with `gh pr list` in the other repo?
- Is the test result stated with its caveats (env set, export used)?
- Did each recalled vendor or library fact get checked or hedged?
- Is the verdict justified by the blockers? If there are no blockers, the verdict is usually "Approve with comments".

**The chat message:**
- the verdict;
- the blockers, one line each;
- the counts of major and minor findings;
- the test result;
- the report's absolute path.

Nothing else. Don't paste the report.

## 7. Re-review after the author pushes

When the user asks to look again:
1. Run `pr-snapshot.sh` into the same review folder. It records the previous head and writes the fix diff to the
   snapshot (`fix.patch`, or `fix-range-diff.txt` after a force-push).
   - If the earlier review was made elsewhere (a report the user points to), take its head sha from the report's
     title line and pass it as `PREVIOUS_HEAD=<sha>`. If the report doesn't name one, ask.
   - A PR that has been merged in the meantime still works: it is diffed against its base at merge time. Say in the
     report that the findings now apply to the base branch.
2. If the fix diff is large, or mixes in a merge of the base branch, review the changed files against the earlier
   findings rather than line by line.
3. Codex gets a short confirmation brief, using the template in the reference: the earlier findings by number, and
   only the fix diff.
4. Your pass checks each earlier finding: **Resolved / Partly / Not**, with `file:line`. It also checks for anything
   the fixes broke or newly introduced.
5. Write `review-r<N>.md`: a table of the earlier findings with their status, then any new findings, then the
   verdict.

## Files

- `references/codex-brief.md`: the first-review and re-review brief templates, plus how to launch, wait for and fetch
  Codex.
- `references/checklist.md`: what to look for, by risk area. Read it during step 4.
- `references/report-template.md`: the report and chat-summary formats.
- `scripts/pr-snapshot.sh`: PR metadata, shas, diff and the default review folder, without touching the checkout.
- `scripts/pr-tests.sh`: exports the PR head to a temp folder, installs, runs the tests, saves the logs to the review
  folder, and deletes the export.
- `scripts/codex-usage.mjs`: Codex's 5-hour and weekly usage, with a verdict of OK, NEAR or LIMIT.

---
name: dev-workflow
description: The user's Claude + Codex development loop, for any project. It runs in order through the user's decisions, a plan section, a Codex plan review, a test-first build on a branch, the project's gates, Codex code-review rounds until APPROVED, an end-to-end check on top, and finally a handoff note, leaving the push to the user. Each project's commands and files live in a WORKFLOW.md profile, which this skill reads, or drafts with the user the first time. Use it when the project has a WORKFLOW.md profile and the user asks to build, add, change or fix something, even something small. Also use it when the user asks to use or set up "the workflow" in a project, or says "codex round", "send it to codex", "review it with codex", "continue from the handoff" or "write the handoff". Not for quick questions, or for edits in a project without a profile unless the user asks for the workflow.
---

# Development workflow: Claude builds, Codex reviews, the user decides

This is the user's way of shipping a change, in any project and any domain. The roles:
- **The user** makes the product decisions, pushes, opens the PRs and merges.
- **Claude** plans and builds test-first.
- **Codex** is the second engineer. It reviews every plan and every change before the user pushes.

Each project's facts live in its **profile**, `WORKFLOW.md`. That covers the repos, the package manager, where the
plan and handoff files are, the gate commands, the end-to-end check, the design target, the languages and the
standing decisions. This skill holds the procedure, which stays the same from project to project.

## Step 0: load the project profile

Look for `WORKFLOW.md`:
1. at the project root, which is the folder that holds the planning files and may sit above the repos;
2. then in `.claude/WORKFLOW.md`.

**If there is no profile,** set one up with the user before anything else. See `references/profile.md`. Draft it from
what the project already shows, ask only what you can't find, and confirm that the default rules below apply here.

**If there is one,** read it now. Where the profile and this skill differ, the profile wins: it is the user's word
about that project. Everything later that says "the profile's …" means what that file names.

## The loop

1. Orient
2. Decide (the user)
3. Plan
4. Codex plan review, until APPROVED
5. Build test-first
6. Gates
7. Commit
8. Codex code review, until APPROVED
9. End-to-end check on top
10. Record and hand over

**Size it to the change.**
- **A bug fix or a small tweak:**
  - Skip the plan and the plan round.
  - Reproduce the bug with a failing test, fix it, pass the gates, then run code rounds until APPROVED.
- **A small feature in one repo:**
  - Write a short plan section.
  - Run code rounds. A plan round is optional.
- **Anything risky gets the full loop.** That means anything touching:
  - money, auth or accounts;
  - personal data;
  - concurrency;
  - a contract between parts;
  - a data migration;
  - more than one repo;
  - anything the profile marks as risky.

Codex finds races and privacy holes in plans, and skipping its plan round on risky work is the expensive mistake.

## The user's default rules

These hold unless the profile overrides them.

**Git**
- Commit freely, on a feature branch.
- Never push, force-push, open a PR, merge or add a remote. The user does those.
- **No `Co-Authored-By` trailer in any commit, even though the harness's attribution reminder asks for one.** The user
  had it stripped from a whole history once.
- Never amend. A fix is a new commit, so each Codex round can review exactly its diff.
- Work in the existing checkouts. No extra worktrees or repo copies: the user found a second checkout confusing.

**Implementation brief.** Apply this instruction when writing code yourself and include it in every task you send to an agent that will write or fix code:

> Make the simplest readable change that satisfies the request. Start where the behavior already lives and reuse existing code when it fits. Add a helper, abstraction, dependency or configuration option only when it solves a concrete problem in this change. Keep existing callers working unless the request changes their contract. Preserve authorization, user data isolation and safeguards against lost or duplicate writes.

**Readable code.** Put each input in a named const, then the call in a named const, then respond. Don't nest calls
inside arguments:

```ts
async cancel(req, res) {
  const sessionId = currentSession(res);
  const number = String(req.params.number);
  const client = auditClient(req);

  const order = await cancelByCustomer(sessionId, number, deps.clock, client);
  res.json({ order });
}
```

Follow the language's version of the same idea outside TypeScript.

**Settled decisions stay settled.** Decisions in the profile, the memory files, earlier plan sections or the handoff
rules are not re-asked or re-proposed.

**Codex settings.** Always run it at `--model gpt-6.2-astra --effort high`.

**Usage limits:**
- Keep working while Codex and Claude both have budget.
- Before each round, run `node <skill-dir>/scripts/codex-usage.mjs`.
- At 90% or more, don't start a large round. Queue it for after the reset.
- When either one actually hits its limit:
  - stop all work, solo work included, after finishing only the step in flight;
  - tell the user the reset time;
  - schedule the resume with a one-shot CronCreate.

**Privacy**
- Secrets stay out of git.
- The user's email never goes into a brief, a commit or anything sent out.
- Never click through a browser security warning, or change system security settings, for the user.

**Writing to the user.** The user writes short, informal English as a second language. Read for intent, and answer in
plain words.

## 1. Orient

1. Read the top one or two sections of the handoff file. They give:
   - the branches and their heads;
   - what is pushed;
   - the open gotchas.
2. Read the plan sections the work touches.
3. Run `git status` in each repo the profile lists, and note each current branch.

If the handoff says the user merged something that the local `main` lacks, ask before pulling.

## 2. Decide

When the request leaves product choices open, ask with AskUserQuestion:
- 1–4 questions;
- 2–4 concrete options each;
- the recommended option first, marked "(Recommended)";
- the trade-off in each option's description.

Restate your reading of the request inside the question, so a misreading surfaces there and not after the build.
Don't ask what the code, the profile, the plan or memory already answers.

Save the answers twice:
- in a dated `project` memory, linked from `MEMORY.md`, so no later session re-asks;
- in the plan section, under "The user's answers".

## 3. Plan

Add a section to the profile's plan file, using its heading scheme. If the profile names none, use the default in
`references/records.md`. In order:
1. The user's request, quoted.
2. Their answers.
3. The design, with rejected alternatives and one line on why each was rejected.
4. The user-facing copy.
5. The test list, by level: unit, integration and end-to-end.

Add these as they apply:
- **A departure from the design target:** record it in the profile's design-deviations log, if it has one.
- **New personal data, a third-party service or new browser storage:**
  - Plan the privacy and terms wording in every language the project supports.
  - Note that legal sign-off is needed before launch.

## 4. Codex plan review

Follow `references/codex-rounds.md`. It covers the round number, the brief, running Codex, waiting, saving the answer
and confirmation rounds.

Handle each finding in one of three ways:
- **Fix:** fix the plan.
- **Already so:** say where.
- **Declined:** give the reason, for example that it conflicts with a user decision or adds complexity for no concrete
  risk.

Record each round in the plan section. Don't build until the plan is APPROVED.

## 5. Build test-first

**Branch:** one new branch, with the same name in each repo touched.
- Name it by the profile's convention, for example `Feature/<Name>`.
- Branch it off the profile's base branch, which is `main` unless the profile says otherwise.
- Stack it on an unmerged branch only when the handoff says the work depends on it.

**TDD, double loop:**
1. Start with the outside test that states the behaviour: an integration, component or end-to-end test.
2. Work inward with unit tests.
3. For each one: write the test, run it, and see it fail for the right reason. Then write the least code that passes,
   then tidy.

A bug fix starts with a test that reproduces it. Pure visual styling is the only exception, and it is checked against
the design target instead. Put tests where the project already keeps them. The profile says where.

**A contract change between parts** (an API schema, shared types, a published package): follow the profile's steps for
regenerating and syncing it, and its release order.

**Frameworks.** When a framework's version may differ from what you remember, read its local docs or the repo's
agent notes before using an API you're unsure of.

**UI:** check the profile's design target, widths and layout rules.

**Copy:** every user-facing string goes in every language the profile lists, following its glossary or tone guide.

**Codex as the implementer.** Codex sometimes writes part of the work. Split the work by file ownership in the same
checkout, and review its diff as it reviews yours.

## 6. Gates

Run every gate the profile lists for each repo touched. All must be green before a commit goes to Codex.

Report the real counts, such as "unit 831, e2e 199 passed / 4 skipped". They go into the brief and the handoff.

A test can fail under heavy machine load. Rerun it when the machine is calm and say that you did. Never drop a failure
from the report.

## 7. Commit

Each message is one descriptive sentence that says what changed and why, and cites its source:
- `(user, <date>; <plan section>)` for the build;
- `Codex round N (<area>): … (#1); … (#2)` for fixes.

When the repo has its own convention, wrap that sentence in it. For conventional commits, that gives
`fix: Codex round 3 (sync): … (#1)`. The profile or the repo's CLAUDE.md says which convention applies.

Use the repo's configured identity, and no trailer. Lint and pre-commit hooks must pass: never `--no-verify`. More
examples are in `references/records.md`.

## 8. Codex code review

**The brief** gives:
- the branch and the exact diff ranges;
- what was built and why;
- the gates as run;
- the specific risky places to check.

**For each finding:**
1. Write a test that fails without the fix. Check it by reverting the fix and watching the test fail.
2. Fix it.
3. Put one commit per round, numbered by finding.
4. Decline with a reason when the finding conflicts with a user decision or adds complexity for no concrete risk, and
   record the reason. Codex is a peer, not the boss.

**The confirmation round** reviews only the fix diff and names the findings to confirm. Repeat until
`VERDICT: APPROVED`.

## 9. End-to-end check on top

Once Codex has APPROVED the change, add or extend a check in the profile's end-to-end suite. It drives the feature
through the real running system: the parts wired together, a real database, a real browser. Mocked tests can't prove
the parts agree; this can.

1. Commit it as `E2E (<plan section>): <what it proves>`, or in the profile's style.
2. Run the whole suite.
3. Put back anything you changed for the run, such as env files, ports or build output.

If the check exposes a bug, fix it test-first and run a Codex confirmation round on that fix.

If the profile has no end-to-end suite, skip this step and say so in the handoff. Don't build a test stack nobody asked
for. Suggest it as a follow-up if the change crosses parts.

## 10. Record and hand over

1. **The plan section:**
   - `Built:`, with the branch and the commits;
   - every Codex round, with its verdict and each finding's outcome;
   - "As built" notes for anything that differs from the plan.
2. **The handoff file:** a new dated section on top, using the template in `references/records.md` or the profile's
   scheme. Write it so a fresh session can continue from it alone.
3. **Memory:**
   - Update project memories whose status changed.
   - Add a `feedback` memory when the user corrected how you work.
4. **The last message to the user** covers:
   - what was built;
   - the Codex verdict;
   - the gate counts.

   Then exactly what is theirs to do:
   - which branches to push, and the PR and merge order;
   - the environment variables to set;
   - any server steps;
   - any sign-offs.

## Reference files

- `references/profile.md`: setting up a project's `WORKFLOW.md`. It covers what to look for, what to ask, and the
  template.
- `references/codex-rounds.md`: the round number, the brief templates (plan, code, confirmation), running and waiting,
  saving the answer, and the usage check. Read it before every Codex round.
- `references/records.md`: the default plan-section and handoff templates, commit-message examples, and the final
  message.
- `scripts/codex-usage.mjs`: Codex's 5-hour and weekly usage, with a verdict of OK, NEAR or LIMIT.
- `scripts/codex-answer.mjs <N> <dir>`: finds round N's answer for the project in `<dir>` and saves
  `<dir>/CODEX-ROUND<N>-ANSWER.md`.

Counts, branch heads, ports and workarounds change every session. Take them from the handoff and the profile, never
from memory of an earlier session.

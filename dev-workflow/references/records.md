# Records: plan section, handoff, commits, final message

These records are how the next session, and the user, pick up the work. Write them for a reader who remembers
nothing of this conversation. Name the branches, the shas and the counts, and say what is the user's to do.

If the profile gives its own heading scheme or style, use that. Otherwise use these defaults.

## Plan section (default)

Each feature gets one section in the plan file. Number the sections in order, and add each new one after the last.

```markdown
### <n>. <title> (user, <yyyy-mm-dd>)

**User request (<date>):** "<their words, quoted>".

**The user's answers (<date>):**
- **<question>:** <choice>. Not <rejected option> (<why>).
- ...

**Design (<which repos>, <contract change or none>):**
- **Data:** <where it comes from, and the contract change and version if any>.
  - Rejected: <the alternative>. <one-line reason>.
- **<component or module>:** <the behaviour, guards and edge cases: unknown user, logout, another tab, failure,
  slow read, retry, concurrency>.
- **Copy:** <new strings, in every language the project supports>.
- **Privacy and terms:** <the changes, and their sign-off>. Include this only when data handling changes.
- **Tests (TDD):**
  - Units for <…>.
  - Integration for <…>.
  - End-to-end for <…>.

**Codex round <p> (plan, <date>): CHANGES REQUESTED, <x> MAJOR and <y> MINOR.**
- **#1 (fixed):** <finding> → <change>.
- **#2 (already so):** <where>.
- **#3 (declined):** <reason>.

**Built:** <repo> branch `<branch>`, `<sha>`.

**Codex round <q> (code): CHANGES REQUESTED, <counts>, all fixed:**
- **#1:** <finding> → <fix>.

**Codex round <r>: APPROVED.** Head `<sha>`.
```

**A departure from the design target** gets an entry in the profile's design-deviations log, and the plan section
cites it. An entry gives:
- what the design shows;
- what is built;
- why.

## Commit messages

Each one is a single descriptive sentence. It can be long. Use the subject line only, with no trailer. Say what
changed and why, and cite the source.

- **Feature:** `Account order history and a current-order strip under the header (user, 2026-12-05; PLAN.md §6)`
- **Codex fixes:** `Codex round 67 (order tracking): the strip shows only orders carrying the shown customer's phone, so a read landing just after another tab switched accounts can't show the other account's orders (#1); after a failed read the strip keeps the order without a status that may be stale (#2)`
- **A two-repo round:** put the area first, as in `Codex round 60 (API, slice C): …` and `Codex round 60 (web, slice C): …`.
- **End-to-end:** `E2E (PLAN.md §6): after the kitchen accepts a real order, the account page lists it under In progress`
- **Contract sync:** `API pin: synced from <repo> <branch> (<version>, <hash prefix>…)`

## Handoff section (default)

Add a new section at the top of the handoff file, under its intro.

```markdown
## <yyyy-mm-dd>: <title> (<plan section>)

The user asked for <the request, in one sentence>.
- **Their picks:** <their answers>.
- **Built:** <which repos>, branch `<branch>` off `main`. Commits `<sha>`, `<sha>`, plus <the e2e commit>.
  <The contract change and version, or "No contract change">.
- **Codex:** round <p> (plan) through round <r>. **Round <r> APPROVED.** Every finding and its fix is in
  <plan section>.
- **Gates:** <each gate with its count>. E2E <n>/<n>, including the new check: <what it proves>.
- **Machine state:** <what's running, what was restored, and what build output is there>.
- **Gotchas:** <anything a fresh session would trip on>.
- **Next (the user):**
  - push `<branch>` in <repos>;
  - open the PR(s);
  - merge <in this order>;
  - <the env vars to set, and where>;
  - <the server steps>;
  - <the sign-offs>.
- **Not pushed:** <other unpushed branches and their state>.
```

## Final message to the user

Keep it short and in plain words:
1. What was built, in one or two lines.
2. Codex: the rounds and the final verdict.
3. The gates: the counts.
4. **What you need to do:**
   - the exact branches to push;
   - the PR and merge order;
   - the env vars;
   - the server steps;
   - the sign-offs.
5. Anything left open or declined, and why.

# Report template

Write it to `<review-dir>/review.md`, using these sections in this order. Drop a section that would be empty, except
**Tests** and **Good**.

```markdown
# Review: <repo> PR #<N> (<title>) (`<head-branch>` → `<base-branch>`) @ <short-head-sha>

**Verdict: <Request changes | Approve with comments | Approve>.** <Two or three sentences: what's right about the
direction, and the one or two things that decide the verdict.>

Reviewed by <Claude + Codex (gpt-6.2-astra, high) | Claude only: <why>>. Codex findings were checked against the code;
each finding is tagged with its source.

## Blockers
1. **<Short claim of what goes wrong>** [<Claude|Codex|Claude+Codex>, <verified|unverified>]: `path/file.js:123-140`, `other.js:55`
   <The failure scenario: the state or inputs, what happens, the wrong outcome.>
   **Fix:** <the simplest fix that closes it>.

## Deploy steps / product sign-off
- <A documented decision that needs a runbook step or an answer, phrased as an action or a question.>

## Major
<same shape as Blockers, numbered on from them>

## Minor
<one or two lines each: `file:line`, the problem, the fix>

## Tests
<command and environment (temp export of <sha>; env vars set, if any)>: **<suites/tests passed/failed>**, <matches or
contradicts the PR's claim>.
Gaps: <claimed guarantees and risky paths with no test>.

## Good
- <what to keep, specifically>

## Asks before re-review
<The blockers by number, the runbook items, and the open questions for the author or the product owner.>

<!-- Codex findings rejected after checking: #k (<why>), … -->
```

## Rules

- Numbering runs on through Blockers → Major → Minor, so that a re-review can refer to "#7".
- Paths are repo-relative, and lines are at the reviewed head.
- Pre-existing bugs that the PR touches get "(pre-existing)" in the title.
- No bare `@login` mentions. Use backticks for code like `@types/node`.

## Chat summary

```
Verdict: <verdict>. <One sentence on why.>

Blockers:
1. <one line>
2. <one line>

<n> major, <n> minor. Tests: <result>. Codex: <ran | skipped: why>.
Report: <absolute path to review.md>
```

## Re-review report (`review-r<N>.md`)

```markdown
# Re-review r<N>: <repo> PR #<N> @ <new-short-sha> (previous <old-short-sha>)

**Verdict: …**

| # | Finding | Status | Where / why |
|---|---|---|---|
| 1 | <short> | Resolved / Partly / Not | `file:line`: <one line> |

## New in the fix diff
<numbered on from the previous report, same shape as Blockers and Major>

## Tests
<as above>
```

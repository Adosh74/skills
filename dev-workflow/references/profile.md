# The project profile (`WORKFLOW.md`)

The profile holds everything about one project that the loop needs. The skill stays the same across projects, so a
new project costs one short file, not a new skill.

## Where it lives

`WORKFLOW.md` goes at the project root, in the folder that holds the planning files:
- **Several repos side by side:** the folder above the repos.
- **A single repo:** the repo root, or `.claude/WORKFLOW.md`.

When the profile sits inside a git repo, ask whether to commit it or keep it local. Keeping it local means listing it
in `.git/info/exclude`.

## Setting one up (first use in a project)

1. **Look before asking.** Read what the project already says:
   - `CLAUDE.md` and `AGENTS.md`;
   - the README;
   - `package.json` scripts, `pyproject.toml`, a `Makefile`, `go.mod` and so on;
   - CI workflows (`.github/workflows/*`), which are the most honest list of the gates;
   - the lockfiles, which give the package manager. Prefer what CLAUDE.md or the README says over a stray lockfile;
   - how tests are laid out and named;
   - existing plan, handoff or design docs;
   - the git remotes and branches;
   - the memory files for this project.
2. **Draft the profile** from the template below. Fill in what you found, and mark each guess `(guess)`.
3. **Ask the rest in one AskUserQuestion round,** with up to 4 questions and the recommended option first. Typical
   unknowns:
   - **Planning files:** where the plan and handoff should live, and whether to create `PLAN.md` and `HANDOFF.md` there.
   - **End-to-end:** whether the project has a real-system check, or whether the step is skipped for now.
   - **The default rules:** whether they apply here as they are. Name them in the question:
     - the user pushes;
     - no co-author trailer;
     - no amend;
     - Codex at astra/high reviews plans and code;
     - test-first;
     - simple, readable code.
     Where the repo's own practice contradicts a default, name the conflict in the question so the user can choose.
     Two examples: its history already carries `Co-Authored-By` trailers, or its CLAUDE.md says Claude opens PRs.
   - **Design target and languages:** only when the project has a UI.
4. **Write the profile** and show the user a short summary of it. Then continue with the task they asked for.

Keep the profile short and factual. Write procedure in the skill and facts in the profile. Facts that change every
session, such as counts, heads and ports, belong in the handoff, not in the profile.

## Template

```markdown
# Workflow profile: <project name>

## Project
<One or two lines: what it is, for whom, in which domain.>
- **Repos:** `<path>`: <stack>; `<path>`: <stack>.
- **Package manager:** <the tool the project uses>. <Any rule about it.>
- **Base branch and branch names:** <e.g. `main`, `<feature-name>`; or `develop`, `Feature/<Name>`>.
- **Commit style:** <e.g. "one descriptive sentence"; or "conventional commits (`feat:`, `fix:`)">.
- **Where tests live:** <e.g. `__tests__/` per module; or `*.test.ts` next to the file>.
- **Risky areas** (always the full loop): <e.g. payments, auth, the sync job, migrations>.

## Planning files (in `<folder>`)
- **Plan:** `<file>`, one section per feature. Heading: `<scheme, e.g. "### <n>. <title> (user, <date>)">`, placed
  <where>.
- **Handoff:** `<file>`, newest section on top. Heading: `<scheme, e.g. "## <date>: <title>">`.
- **Codex briefs and answers:** `<folder>/CODEX-ROUND<N>-BRIEF.md` and `-ANSWER.md`. Codex is launched from this
  folder.
- **Design-deviations log:** <file and section, or "none">.

## Gates (all green before a commit goes to Codex)
- `<repo>`: `<command>` (<what it runs>); `<command>`.
- <the TDD watch command, if any>

## End-to-end check
<The command and its set-up (services, seed data, env), what to restore afterwards. Or: "none yet; skip step 9".>

## Contract between parts
<How to regenerate and sync it (schema, types, pins), the breaking-change check, and the release order. Or: "none".>

## UI and design target
<The design source, the widths to check, layout rules and traps, and the touch-target size. Or: "no UI".>

## Copy and languages
<The languages, a glossary or tone guide, and who signs off legal text. Or: "English only".>

## Settled decisions
<Where they live: memory files, plan sections, the handoff's rules section. Plus the big ones in a line each.>

## Overrides of the default rules
<e.g. "Claude may push feature branches". Or: "none".>

## Gotchas
<Stable traps a fresh session would hit.>
```

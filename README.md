# Claude Code development skills

Three skills for Claude Code. In dev-workflow and pr-review, Claude leads the session and uses OpenAI’s Codex companion for a second review. express-backend holds the house style for Node/Express backends and needs no Codex.

| Skill | Example request in Claude Code |
| --- | --- |
| [dev-workflow](dev-workflow/SKILL.md) plans a change, builds it test-first and sends it to Codex for review. It reads or helps create a project-specific `WORKFLOW.md`. | `/dev-workflow Add a low-stock filter to the catalog API` |
| [pr-review](pr-review/SKILL.md) reviews a GitHub pull request by number, URL, or source branch and saves a local report. It reads the PR’s target branch from GitHub and can re-review fixes. | `/pr-review <PR number, URL, or source branch>` |
| [express-backend](express-backend/SKILL.md) builds Node/Express services in one style: a service template and scaffold script, gateway, queue and Socket.IO patterns, and the docs, commit, Postman and README habits around them. | `Add an orders service behind the gateway` |

## Install

For live reviews, use Claude Code with the Codex companion plugin, an authenticated Codex CLI with access to `gpt-6.2-astra`, Node.js, Bash and Git. PR review also uses an authenticated GitHub CLI (`gh`) with read access to the target repo. Its test helper executes PR code with local permissions. For untrusted PRs, use CI results or a disposable environment.

From the root of this clone, link the skills into your personal Claude Code skills directory. Keep the clone in place while the links are installed. [Claude Code skill locations](https://code.claude.com/docs/en/skills)

```sh
mkdir -p ~/.claude/skills
ln -s "$PWD/dev-workflow" "$PWD/pr-review" "$PWD/express-backend" ~/.claude/skills/
```

Open Claude Code in the project you want to work on. Run `/codex:setup` to check the companion, then try an example above with your own change or PR number.

## Try an eval

The [development cases](dev-workflow/evals) and [PR cases](pr-review/evals) use a [sample inventory API and client](eval-fixtures/catalog). From the clone root, start a fresh session and ask: “Read `pr-review/evals/stock-contract/prompt.md` and follow it.” The exercise uses bundled PR snapshots and a simulated second review. Afterward, compare the output with the case’s `graders/` criteria. Each case can run independently.

The [express-backend cases](express-backend/evals) bring their own fixtures. From `express-backend/`, `claude plugin eval . --scaffold --allow-tools Write Edit Bash` runs each case with and without the skill.

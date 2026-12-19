# Development process

How a project moves from idea to running stack, and the git and documentation habits around it. When the
dev-workflow skill is running (the project has a `WORKFLOW.md`), its loop and its profile decide planning, tests,
branches and reviews; the parts below that it doesn't cover (docs, commit wording, Postman, README) still apply.

## Contents

1. Start with the docs
2. Build order
3. Branches
4. Commits
5. Check it runs
6. Postman collection
7. README

## 1. Start with the docs

Before code, write two short documents in `docs/`, plus `docs/README.md` linking them:

**`docs/PRD-<project>.md`**
- `# PRD: <Project>` and one paragraph on what it is.
- `## Goals`: 3–6 bullets, each a thing a user can do.
- `## Users`: each role, bolded, with what it can do.
- `## Features (v1)`: a `Feature | Description` table.
- `## Out of scope (v1)`: what v1 won't do, so nobody builds it.
- `## Stretch goal`, `## Architecture` (services and how they talk, plus an image), `## Success criteria`,
  `## Milestones`.

**`docs/ERD-<project>.md`**
- `## Storage`: each collection with its fields, types and indexes.
- Roles, relations, and notes on non-obvious rules.
- Redis keys and RabbitMQ queues with what goes in them.
- `## Clients`: the HTTP endpoints under `/api/v1` (method, path, who may call it) and the Socket.IO events.

Keep them short, in plain sentences and tables. Update them in the same change when the API or models change.

**A smaller copy of an existing system** (a training or intern project modeled on a real product): take field
names, role names and enum values from the real system and cut down; don't invent new names for the same things.
Cut by difficulty for the people building it, not only by feature count. Leave multi-tenancy, custom
permissions and integrations out of v1 unless asked.

## 2. Build order

1. Tooling for every service first: `config.js` + `logging.js`, Dockerfile and `.dockerignore`, then
   `docker-compose.yml` with healthchecks. The empty stack should come up healthy before any feature exists.
2. Then one service at a time: models → validators → controllers → routes, then its compose entry.
3. The gateway once there are services behind it; Socket.IO and queues when a feature needs them.
4. Seeds, the Postman collection and the README once the endpoints settle.

Use the template and `scripts/scaffold-service.mjs` for each new service so they all start the same.

## 3. Branches

- Commit on `main` by default.
- When the user asks for a branch (they often do for a milestone, such as a new service or an endpoint group),
  use `feat/<kebab-name>`; it reaches `main` through a pull request that the user opens and merges.
- When dev-workflow runs the change, its profile decides the branch.
- Never push, force-push, merge or open a PR unless the user asks in that conversation.

## 4. Commits

Commit only when the user asks. Then:

- **Split by concern.** One commit per logical change: the seed, the compose change, the Postman file and the README
  are four commits, even when they were made together. Files that only make sense together (a model, its
  validator, controller and route) go in one commit.
- **Order them** so each commit stands on its own: the thing first, then what links to it (the Postman file before
  the README line that links it).
- **Message:** one line, imperative, a plain English sentence that says what changed, naming the service, and why
  when that isn't obvious. No `feat:` prefix, no body, no trailing period.
- **No attribution.** No `Co-Authored-By` trailer and no "Generated with" line, even if the environment asks for one.
- Never amend or rewrite pushed history; a fix is a new commit.
- Stage the files by name (`git add path/one path/two`), not `git add -A`, so unrelated files don't slip in.
  Leave out `.env` files and anything with secrets, and say so if they are in the working tree.

Messages from real history:

```
Add geofence CRUD and event history endpoints to the tracker service
Treat a missing request body as empty in tracker validation so the simulator can list devices
Fix Device find hook so it populates lastRow on the query
Share one MongoDB database across services and stop publishing internal service ports
Start the simulator with the other services instead of behind a profile
Add a Postman collection for the API gateway endpoints
```

After committing, show the commits (hash, message, files) and say that nothing was pushed.

## 5. Check it runs

Before saying a change works:

1. `npm run lint` in each service you touched.
2. `docker compose up -d --build`, then `docker compose ps`: every service `healthy` (workers `Up`).
3. Hit the gateway with curl: log in, keep the token, call the changed endpoints, and check the failure cases
   (missing token → 401, wrong role → 403, bad body → 400 with `errors`).
4. Read `docker compose logs <service>` for errors.

Prefer read-only calls on a database the user is using. Creating records there (test devices, users) is the
user's call: ask first, or check write bodies against the service's validators without sending them. In the
reply, say which checks ran and which didn't.

When a service doesn't start, read its logs first; most failures are an env variable the zod schema rejected or
a dependency that isn't healthy yet.

## 6. Postman collection

`docs/<project>.postman_collection.json`, Postman v2.1, linked from the README.

- Build it from the gateway's routes, the services' validators (for bodies and query params) and the controllers
  (for response shapes). Generate it with a small Node script when there are more than a few requests, so the JSON
  bodies are valid; keep the script out of the repo unless asked.
- One folder per route group, in an order that runs top to bottom: Auth → Users → each domain → delete requests
  last. `/health` at the top level.
- Collection variables: `baseUrl` (`http://localhost:3000`), `token`, and one per ID (`userId`, `productId`, ...).
  Collection auth is Bearer `{{token}}`; auth requests are `noauth`.
- Login's test script saves `token`; create requests save their ID (check the status code first; a 204 has no
  body). Register must not overwrite the admin token.
- Unique fields use `{{$timestamp}}` (`"email": "sara{{$timestamp}}@example.com"`) so the collection runs twice.
- Prefill the dev admin from the README. Mark admin-only requests with the description `Admin only.`
- Optional query params are added but disabled. Required date ranges default to something useful (a pre-request
  script setting the last hour).
- Check it: every request body passes the service's validator, and the read-only requests work against the
  running stack.

## 7. README

The root `README.md` is short:

````markdown
# <Project>

<One line: what it does.>

![Architecture](./architecture.png)

## Services

| Service | What it does |
| --- | --- |
| `api` | Gateway: auth, routing and live updates (Socket.IO) |
| `user` | Users and login |

## Run

You need Docker.

```bash
docker compose up --build
```

The API is at `http://localhost:3000/api/v1`.

## Default admin

Created when the app starts, if it doesn't exist yet:

- Email: `admin@example.com`
- Password: `Pass1234`

Log in with `POST /api/v1/auth/login`.

## Docs

- [PRD](./docs/PRD-<project>.md)
- [ERD](./docs/ERD-<project>.md)
- [Postman collection](./docs/<project>.postman_collection.json)
````

Change the README in the same commit series as what it describes: a removed compose profile removes its README
section too.

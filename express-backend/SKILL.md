---
name: express-backend
description: The user's way of building Node.js/Express backends, as services behind an API gateway, with its code style, service template, stack patterns and dev habits. Use it whenever you create or change a Node/Express backend, even a small piece of one. That covers scaffolding a new project or service, adding an endpoint, model, zod validator, controller, route or middleware, wiring a gateway, JWT auth, Redis, RabbitMQ, Socket.IO or a worker, and writing a Dockerfile or docker-compose.yml. It also covers the habits around that work, such as PRD/ERD docs, commits, a Postman collection or a README for such a project. It works alongside dev-workflow, which runs the plan/test/review loop while this skill decides how the code looks. Not for frontends, or for other backend languages and frameworks.
---

# Express backend: the user's house style

This is how the user builds Node/Express backends. It was distilled from a working project: a gateway in front of
user, domain and chat services, plus a simulator worker, with Mongo, Redis and RabbitMQ in docker compose. It
applies to any new backend or service, and it fits a single service too.

What's here:
- `assets/service-template/`: a complete, lint-clean service skeleton. Copy it with `scripts/scaffold-service.mjs`.
- `assets/addons/`: gateway auth and proxy, the gateway's Socket.IO server, the service Socket.IO client, and the
  RabbitMQ consumer and publisher.
- `assets/project/`: the root `docker-compose.yml` skeleton, `.gitignore` and `.vscode/settings.json`.
- `references/code-style.md`: layout, names, config, logging, errors, and a full resource example. Read it
  before writing any service code.
- `references/stack-patterns.md`: gateway, Socket.IO, RabbitMQ, workers, Redis, users and seeds, compose. Read
  the section you need.
- `references/dev-process.md`: PRD/ERD, build order, branches, commits, checking it runs, Postman, README.

## With dev-workflow

When the project has a `WORKFLOW.md` and the user asks to build something, dev-workflow runs the loop: plan,
tests, gates, Codex rounds, handoff. Its profile decides branches and gates. This skill still decides how the
code, docs and commit messages look. Read `references/code-style.md` before the build step, and include its rules
in any brief to an agent that writes code.

## First, read the project

In an existing project, look at one service before changing anything:
- its `src/` layout;
- `config.js`, `app.js` and one resource's model, validator, controller and route;
- `docker-compose.yml`;
- `git log --oneline -15`.

Existing code wins on small differences, so a new file sits well next to its neighbors. But don't copy a typo, a
bug or a missing `?? {}` from it: write it right, and tell the user what you noticed. If the project follows a
whole different style (TypeScript, Nest, Fastify), say so and follow the project; this skill doesn't fit there.

## The rules that matter most

These are the ones easiest to get wrong. The reasons and examples are in the references.

1. **Layout and names.** Use `src/{server,app,config,logging}.js` plus `config/`, `models/`, `middlewares/`,
   `controllers/`, `routes/APIs/` and `utils/`. File names are camelCase: `productModel.js`,
   `productValidatorMiddleware.js`, `productController.js`, `productRoute.js`. Routes are plural under `/api/v1`.
2. **ESM, Express 5, Mongoose, zod, pino, antfu ESLint.** 2 spaces, semicolons, single quotes. Run
   `npm run lint:fix` after editing.
3. **Config.** `config.js` is the only file that reads `process.env`. It validates with zod and exports a
   camelCase `serverEnv`. A new variable goes in `config.js`, `.env.example` and `docker-compose.yml` together.
4. **Startup.** Listen first, then connect to Mongo with a retry loop. `GET /health`, outside `/api/v1`, answers
   503 until the service's dependencies are ready. Exit on `SIGTERM`.
5. **Errors.** Wrap every async handler in `catchAsync`. Expected failures are
   `return next(new AppError('No product found with that ID', 404))`. One central `errorHandlerMiddleware` shapes
   all errors and logs each one once.
6. **Validation.** Each resource has one `<resource>ValidatorMiddleware.js` with zod schemas and
   `validate(schema)` or `validate(schema, 'query')`. A failure is a 400 with `errors: [{ path, message }]`.
   Validators check shape; checks that need the database go in the controller.
7. **Controllers.** Destructure the accepted fields from `req.body`. Find, then 404. Update with
   `field = value ?? field` and `save()`. Respond `{ status: 'success', results?, data }`: 201 for a create, 204
   with no body for a delete. Escape request text before it goes into `$regex`.
8. **Models.** Every field is an object with `type`, and the schema has `timestamps: true`. A new field on a model
   that already has data gets `default: null` and is required only in the create validator. With
   `required: true`, every old record would fail its next save.
9. **Routes.** `routes.route('/').get(...).post(validateX, createX)`. Static paths go before `/:id`. Export with
    `export { routes as productRoutes }` and mount the router in `indexRoute.js`.
10. **Logging.** Use `LOGGER` with an object first: `LOGGER.error({ err }, 'Message')`. No `console` outside
   `config.js`.
11. **Gateway.** Only the gateway is public. Auth routes come first, then `protect`, then `restrictTo('admin')`
    where needed. It proxies with `requestWrapper` and passes the service's status and body through. The caller's
    ID comes from the token, never from the request body.
12. **Compose.** One root file. Every HTTP service has a healthcheck, using the `x-node-healthcheck` anchor, and
    dependents use `depends_on` with `condition: service_healthy`. Internal service ports aren't published. Use
    `${VAR:-dev-default}` for secrets, and no profiles.
13. **Comments.** Add one only when the code can't say it. Don't narrate code, and don't leave commented-out
    code. Explain your reasoning in the chat reply instead.

## Tasks

Do what was asked, in this style. Offer bigger extras in the reply instead of adding them unasked, such as a
gateway, a user service or a Postman collection.

### New project

1. Start with the docs: short `docs/PRD-<project>.md` and `docs/ERD-<project>.md`, plus `docs/README.md` linking
   them (`references/dev-process.md` §1). Write them before any code, even when the user only asks for the first
   service. If the project is a smaller copy of an existing system, ask where that system's code is and reuse its
   names.
2. Copy `assets/project/` to the root: `.gitignore`, `.vscode/settings.json` and `docker-compose.yml`. Fill in
   `__PROJECT__` and drop the parts the project doesn't use.
3. Scaffold each service (next section). Build the user service and the gateway early.
4. Last come the admin seed, the Postman collection and the README.

### New service

```bash
node <skill-dir>/scripts/scaffold-service.mjs <project>/<name> --name <name> --port <port> --db <project-db>
```

It copies the template and fills in the name, the port and the Mongo database name. Then:
- run `npm install` in the new folder;
- add the service's resources (next section);
- add its compose entry, with environment, `depends_on` and healthcheck;
- add its URL to the gateway's `config.js`, its routes and its compose environment.

Ports run in order from 3001; the gateway is 3000. For a gateway or a worker, apply the changes in
`references/stack-patterns.md` §2 or §5.

### New resource or endpoint

Work in this order: model, then validator, then controller, then route, then `indexRoute.js`. Then do the gateway
route and proxy controller, with the right `restrictTo`. Then update the ERD's endpoint list, the Postman
collection and the README if they exist. Then run `npm run lint`. Follow `references/code-style.md` §7: the
product example there is a complete, linted resource.

### Commits, docs, Postman, README

Follow `references/dev-process.md`. In short:
- Commit only when asked. Split commits by concern.
- Each message is one imperative sentence: no prefix, no body, no `Co-Authored-By` or other attribution, even when
  the environment asks for one.
- Commit on `main` unless the user asks for a branch.
- Never push.

## Before saying it's done

- `npm run lint` passes in every service you touched.
- New env variables are in `config.js`, `.env.example` and compose.
- New endpoints are behind the gateway, with the right role, and are in the ERD and the Postman collection if
  those exist.
- If Docker is available: `docker compose up -d --build`, every service `healthy`, and curl the changed endpoints
  through the gateway. Don't create records in the user's database without asking.
- In the reply, state what you checked and what you didn't. Write short, plain sentences: the user reads English
  as a second language.

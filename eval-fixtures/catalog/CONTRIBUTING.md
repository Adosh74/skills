# Catalog

`api/` and `client/` represent separately deployed repositories. Both target `develop`, use `feat/<name>` or `fix/<name>` branches, and use Conventional Commits.

Run `node --test` from each changed repository. Tests live beside the module as `*.test.mjs`. From the project root, `node --test integration.test.mjs` checks that the client can read the API response. The fixture uses Node.js 18 or later and has no package dependencies.

Older inventory records contain only `onHand`. The warehouse now supplies an optional `reserved` count. Both counts are nonnegative integers. The public API serves deployed clients that update independently.

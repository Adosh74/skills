# What to look for

Not every area applies to every PR. Pick the ones the diff touches and go deep there, rather than skimming them all.
Each item below is a question to answer with code, not a box to tick.

## Contents
1. The PR's own claims
2. State, money and concurrency
3. Security and tenancy
4. Contracts and cross-repo
5. Rollout and existing data
6. Error paths
7. External calls
8. Tests
9. Data model and ops

## 1. The PR's own claims

- List every concrete claim in the description, such as "X happens once", "Y is always verified", "Z is unchanged" or
  "N tests pass". For each, find the code or test that makes it true, or the path where it isn't.
- "Fixes from the review" sections deserve a check that each fix covers every path, not just the one that was reported.
  For example, a retry check that only handles the "already paid" outcome, but not "still pending".

## 2. State, money and concurrency

- **Commit before side effects.** If a status flips to done before the work it represents (crediting, provisioning,
  sending), find out what a crash or exception in between leaves behind. Find out whether every retry path then skips
  the work because the status says done. That combination means work is lost for good.
- **Idempotency.** Can the side effect run twice, from a webhook and a redirect, two webhooks, a retry, or a manual
  replay? Look for a unique index or a conditional update, not just an "if exists" read.
- **Partial multi-step writes.** For A then B then C across documents or tables, ask what state a failure after A
  leaves, and whether re-running is safe. Look for a transaction, an outbox, or per-step idempotency.
- **Read-modify-write on shared balances.** Do two different operations (not two copies of one) read the same counter,
  balance or allocation list, then write? Check for versioning or locking, and remember an ORM may have it turned off.
- **Records reused across attempts.** When a row is reused for a retry or reissue, are the per-attempt fields reset:
  session ids, converted amounts, gateway responses? Can the old attempt still complete, and what does it settle
  against?
- **Amounts.** Is rounding done to the currency's minor units in one place? Do the charge, the verification and the
  ledger use the same number? Check zero- and three-decimal currencies, the source of any FX rate, its timeout and a
  sanity bound.
- **Mismatches mapped to "failed".** If money was taken but a check fails (amount or currency differs), it needs a
  status that someone reviews and an alert, not a silent "failed".
- **Stuck states.** What moves a "pending" record forward if the notice never comes? Look for a reconciliation job.
- **Default and flag invariants.** Can two records both become "default" or "primary" under concurrent requests?

## 3. Security and tenancy

- **New routes:** who can call them? Does the service trust ids from the body or query (provider, user, tenant)
  without an authenticated binding? Check how the service is reached (gateway only? port published?), and treat
  "internal only" as a claim.
- **IDOR:** lookups by a bare id, without scoping to the caller's tenant.
- **Webhooks:** is the signature verified, or is the body only a hint followed by a fetch from the source? Either can
  be fine. But anything the webhook writes before verification (health flags, timestamps, cancellations) can be
  spoofed.
- **Public endpoints that change state** with only an id: cancel, retry, resend.
- **Secrets:**
  - how they're stored (cipher, IV or nonce reuse, key source, key rotation);
  - whether they're excluded from default queries;
  - whether a serializer controls the response;
  - whether they appear in logs or error messages.
- **Outbound URLs** built from user input (SSRF). Outbound calls with no timeout.
- **Test or sandbox modes** that could be active in production.

## 4. Contracts and cross-repo

- For every changed route, schema, event payload, queue name, env var or response shape, find the consumers: other
  services, the API gateway, mobile and web apps, cron jobs, scripts. Grep the sibling repos.
- **Companion changes:**
  - Does the other side exist?
  - Is it on its main branch, on a branch with a PR, or only on a branch?
  - Does it forward what this PR needs (headers, raw body, query params)?
  - Do the two sides agree? For example, a proxy that keeps a signature header "so the service can verify it", while
    the service never verifies it.
- **Removed things:** env vars, exports, files, collections, fields. Is anything, anywhere, still reading them?
- **Comments in companion code** that describe the old behaviour.

## 5. Rollout and existing data

- **Rows that exist at deploy time** and lack the new fields. Which code paths assume the fields are there?
- **Operations in flight across the deploy:** started under the old code, finished under the new one.
- **Behaviour change for existing customers.** For example, a fallback removed, so everyone without new setup loses a
  feature. If the PR states it, it goes in the deploy steps and needs product sign-off; it isn't a code defect.
- **Required new env vars** and secrets. What happens if one is missing? Does it fail at startup or at first use?
- **Seeds or migrations** needed at cutover. Their order relative to the companion deploys.
- **Rollback:** can the old code read the data the new code writes?
- **Hard deletes** that strand records still referencing the deleted row.

## 6. Error paths

- A record created before a step that can fail. Is it left orphaned in a misleading state?
- Errors swallowed or only logged, where someone needs to act.
- An unknown or timed-out result shown to the user as success.
- Error → status mapping: does the caller retry when it should, and stop when it should?

## 7. External calls

- Timeouts on every HTTP or SDK call.
- What a 429 or 5xx means at each call site. For example, a credential probe that treats a 503 as "keys valid".
- Rate-limit amplification: can a public endpoint make the service call a third party with a customer's credentials?
- Vendor rules you only remember (currency support, minor units, event names, status enums). Verify them in the docs,
  or mark them unverified.

## 8. Tests

- Run them (`scripts/pr-tests.sh`), and compare the counts with the PR's claims.
- For each claimed guarantee, is there a test that would fail if it broke? Concurrency tests should really run things
  concurrently.
- List the gaps: the risky paths from the sections above that no test exercises.
- Mocks that hide the bug. For example, a fake gateway that always returns the stored amount.

## 9. Data model and ops

- Indexes for the new query patterns, unique indexes for invariants, sparse or partial index correctness.
- Fields that should be immutable but are writable.
- Log noise on normal paths, and missing logs on the paths someone will debug.
- Dependency additions: maintenance, size, and the license if relevant.

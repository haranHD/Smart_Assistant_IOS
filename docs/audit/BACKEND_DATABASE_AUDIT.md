# Express, speech boundary and PostgreSQL

[Health and live API inventory](evidence/health.txt) • [API packages](evidence/api-packages.txt) • [Schema and integration check output](evidence/checks.txt)

Express liveness, PostgreSQL readiness, Node voice readiness and both Python probes returned 200. The observed database was local PostgreSQL on 55432. Prisma validation passed. Three migrations were current. No migration was applied. All three public foreign keys reported validated. No direct orphan scan across every owner or EXPLAIN load profile was performed.

The shared controller validates UUID parameters, body shapes and pagination. Normal tasks and notes use owner-scoped keys. Repetitive removal records deleted_at and deletes links transactionally while preserving occurrences. The compound recurringTaskId and occurrenceKey unique key and ordered parent locks support rollover. The normal task and repeat paths are distinct. Task and reminder updates lack explicit client revision preconditions. Simultaneous editor conflict requirements need confirmation before classifying last-writer behavior.

## Access and logging

Nonproduction planner and voice routers share an address guard in apps/api/src/routes/index.ts. The development owner is shared. This is a release boundary. Production authentication, TLS and a verified account isolation policy are prerequisites. Face ID and NLP were excluded. CORS checks allowed origins. Logging truncates query strings, redacts authorization and cookie headers and uses request IDs. No transcript logging was found on the reviewed path. No penetration testing was performed.

Node permits two concurrent voice requests, a separate configurable upload rate and bounded multipart memory. It restricts the provider to loopback and rejects redirects. FastAPI independently enforces byte and duration limits, checks actual container decoding and runs one inference at a time. The loopback process must remain private. A direct untrusted network deployment has not been validated.

## Integrity boundary

The first source and config hashes match before and after initial execution. Counts at that time were one task, seven rules, seven occurrences, one note, no reminders and one preferences row. One existing task digest differed with the same count. Its update timestamp was 11:15:57 IST, after the API suite starting at 11:14:56 and lasting 8.24 seconds. On resumption the counts and source fingerprint had also moved. See before.txt, after.txt and resume.txt. Another QA log appeared in docs/testing. No attribution is established. This audit targeted only generated fixtures, and the browser intercepted data calls. No restoration attempted. Do not infer database corruption or an unchanged shared database from these results.

### API-001 • P2 • Readiness competes with CRUD

OPEN • apps/api/src/app.ts line 69. Global 1000 per 900000 ms locally includes probes and voice, voice also 10 per minute. 429 may obscure database health.

Recommended check or change • Keep global abuse protection and allocate independent bounded budgets. Exhaust simulated CRUD budget then check health separately.

### API-002 • P2 • Database failures collapse into availability errors

OPEN • apps/api/src/common/middleware/error-handler.ts line 56. All mapped Prisma codes except P2025, P2002 and P2003 become 503. Clients may retry nonrecoverable writes.

Recommended check or change • Map known data errors explicitly and test fallbacks. Simulate constraint, validation and unavailable database separately.

### DB-001 • P2 • Search locks unrelated schedules

OPEN • apps/api/src/modules/planner/todo.service.ts line 11. All active owner rules locked before search, even limit 1. Independent reads and writes serialize.

Recommended check or change • Narrow locked candidates while preserving lock order and uniqueness. Run parallel disjoint searches and repeat rollover tests.

### SEC-001 • P2 • Privacy page omits voice processing

OPEN • apps/mobile/src/features/settings/screens/Info.tsx line 37. Four topics omit temporary audio, API transfer, local voice settings. Users cannot assess recording flow.

Recommended check or change • Add bilingual disclosure before collecting sensitive audio. Compare disclosure to actual network and storage paths.

### API-003 • P3 • Voice contract missing from API docs

OPEN • apps/api/src/config/openapi.ts line 24. 19 path templates omit both working voice endpoints. Client integrators lack error and upload schema.

Recommended check or change • Register development voice request and response schemas. Assert both paths in development specification.

### API-004 • P3 • Unsupported filters advertised

OPEN • apps/api/src/modules/planner/controller.ts line 25. GET lists document search and status uniformly, notes ignores status and occurrence history ignores search. Consumers may believe results were filtered.

Recommended check or change • Define supported parameter lists per resource. Contract test each documented filter.

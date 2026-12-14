# Express + MongoDB CRUD Lab

An Express 5 practice API for following a user record from an HTTP request to MongoDB. It is intended for local learning, not deployment.

## Start on your machine

1. Install Node.js 20.19 or newer and make a disposable MongoDB database available.
2. Run `npm ci` in the repository root.
3. Copy [`.env.example`](.env.example) to `.env`: use `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in Bash. Set `MONGODB_URI` and `DB_NAME` for the disposable database. Keep the real `.env` out of Git.
4. Run `npm start` for the lab (or `npm run dev` for automatic restart with Node's built-in watch mode). It listens at `http://127.0.0.1:8002` only after the initial MongoDB connection succeeds. It exits the server process if settings are missing or the database is unavailable.
5. Run `curl http://127.0.0.1:8002/` (or `curl.exe` in PowerShell) and expect `server is running`. This confirms HTTP startup, not ongoing database health.

Stop the lab with Ctrl+C. On a handled SIGINT or SIGTERM, it stops accepting
HTTP requests and lets active requests finish before disconnecting MongoDB.
If startup is still connecting to MongoDB, the HTTP listener never starts.
If cleanup exceeds five seconds, the process exits with a nonzero status.
System-level force termination does not run this cleanup.

## Request flow

```mermaid
flowchart LR
    Client["Local client"] --> App["Express app"]
    App --> Parser["JSON / form parsing"]
    Parser -->|valid or no body| Router["/db router"]
    Parser -->|invalid body| Error["JSON error response"]
    Router --> Guard["Demo request guard"]
    Guard --> Controller["User controller"]
    Controller --> Model["Mongoose User model"]
    Model --> Database["Disposable MongoDB"]
```

| Method and path | Behavior |
| --- | --- |
| `GET /` | Returns a plain-text HTTP smoke check. |
| `POST /db` | Accepts one nonempty user object, creates a user, and returns the record with HTTP 201. Missing, empty, or array bodies return HTTP 400. |
| `GET /db/:id` | Finds a user by the record's `id` field, not MongoDB's `_id`. Returns 404 when not found. |
| `PUT /db/:id` | Updates a matching user with schema validation. Returns HTTP 200 with the saved user, or HTTP 404 when not found. |
| `DELETE /db/:id` | Returns MongoDB's deletion result; inspect `deletedCount` to see whether anything matched. |

Start with the [route definitions](routes/dbRoute.js), then follow the [controller](controllers/userController.js) into the [user model](models/User.js). The [server](server.js) loads configuration and mounts the router; the [database module](db.connect.js) manages the MongoDB connection.

## Demo boundaries

Read, create, and update return only the record ID, username, email, and
document metadata. Delete still returns the deletion result, not a user
record. No endpoint returns the sample password or raw database errors.
Usernames need at least three characters, including at least one non-whitespace
character. Accepted names are not trimmed. Validation errors return `400`, duplicate IDs or usernames return `409`,
and unexpected datastore failures return a generic `500`. Before routing, body
parsers return JSON with `400` for invalid bodies, `413` when the size or form
parameter limit is exceeded, and `415` for unsupported encodings. After the
database router, an unmatched request under `/db` returns `404` with
`{"error":"Database API route not found"}`. That response is distinct from a
valid lookup whose user record does not exist. The plain-text root status and
the router's automatic `OPTIONS` response are unchanged.

The sample password remains a teaching fixture, not a secure credential store.

The [request guard](middleware/auth.js) uses a fixed demo token. Do not expose this app on the internet, reuse production credentials, or store real user data.

## Regression checks

CI also checks the committed npm lockfile and fails on new high or critical
advisories. To check it locally without running dependency scripts, use
`npm audit --package-lock-only --audit-level=high`. This threshold does not
clear lower-severity findings or make the teaching API production-ready.

Run `npm test` to verify that updates return HTTP 200 with the saved user and
that updating a missing ID returns HTTP 404. These tests stub the database. Startup tests cover database gating and the real local status route. CLI tests also use a real loopback HTTP listener and a synthetic MongoDB connection to verify signal handling and shutdown. CI also starts a dedicated MongoDB container on a non-default port and checks real HTTP CRUD, persistence, duplicate handling, and redaction against a fresh random database.

### Replay the disposable database contract

The [HTTP contract test](test/mongodb-integration.test.js) starts its own
Express listener. No separate `npm start` process or demo token setup is
needed. Without `MONGODB_TEST_PORT`, the test is skipped, not passed.

With a **dedicated, disposable** MongoDB instance already listening only on
loopback port `45233`, run the following from the repository root:

```bash
MONGODB_TEST_PORT=45233 node --test test/mongodb-integration.test.js
```

```powershell
$previousPort = $env:MONGODB_TEST_PORT
$env:MONGODB_TEST_PORT = '45233'
try { node --test test/mongodb-integration.test.js }
finally { $env:MONGODB_TEST_PORT = $previousPort }
```

The test constructs its own loopback URL and rejects the standard port
`27017`; it does not use your lab's `MONGODB_URI` or `DB_NAME`. It creates
a randomly named fixture database and disconnects **without dropping that
database**. Discard the dedicated instance and its storage when finished.
Never point the test at a shared or non-disposable service.

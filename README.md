# Express + MongoDB CRUD Lab

An Express 5 practice API for following a user record from an HTTP request to MongoDB. It is intended for local learning, not deployment.

## Start on your machine

1. Install Node.js 20.19 or newer and make a disposable MongoDB database available.
2. Run `npm ci` in the repository root.
3. Copy [`.env.example`](.env.example) to `.env`: use `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in Bash. Set `MONGODB_URI` and `DB_NAME` for the disposable database. Keep the real `.env` out of Git.
4. Run `npm start`. This starts Nodemon and listens on `http://localhost:8002`.
5. Run `curl http://localhost:8002/` (or `curl.exe` in PowerShell). Expect `server is running`. This checks the HTTP process, not MongoDB readiness. Verify the MongoDB connection in the server log before trying CRUD.

## Request flow

```mermaid
flowchart LR
    Client["Local client"] --> App["Express app"]
    App --> Router["/db router"]
    Router --> Guard["Demo request guard"]
    Guard --> Controller["User controller"]
    Controller --> Model["Mongoose User model"]
    Model --> Database["Disposable MongoDB"]
```

| Method and path | Behavior |
| --- | --- |
| `GET /` | Returns a plain-text HTTP smoke check. |
| `POST /db` | Creates a user and returns the record with HTTP 201. |
| `GET /db/:id` | Finds a user by the record's `id` field, not MongoDB's `_id`. Returns 404 when not found. |
| `PUT /db/:id` | Updates a matching user with schema validation. The current demo returns HTTP 300 on success, which is a known nonstandard response for an update. |
| `DELETE /db/:id` | Returns MongoDB's deletion result; inspect `deletedCount` to see whether anything matched. |

Start with the [route definitions](routes/dbRoute.js), then follow the [controller](controllers/userController.js) into the [user model](models/User.js). The [server](server.js) loads configuration and mounts the router; the [database module](db.connect.js) manages the MongoDB connection.

## Demo boundaries

The [request guard](middleware/auth.js) uses a fixed demo token. Do not expose this app on the internet, reuse production credentials, or store real user data. The project does not include an automated test script.

## Regression checks

Run `npm test` to verify that updates return HTTP 200 with the saved user and
that updating a missing ID returns HTTP 404. These tests stub the database.
For a smoke test with a disposable MongoDB database, exercise the running
`PUT /db/:id` route with a synthetic user and confirm its update via GET.

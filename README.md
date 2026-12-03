# Express Practice API

A small practice REST API built with **Express 5**, **MongoDB/Mongoose**, and **EJS**, used to learn routing, middleware, and MongoDB CRUD operations.

## Tech Stack
- Node.js / Express 5
- MongoDB with Mongoose (and the native `mongodb` driver)
- EJS view engine
- dotenv for configuration

## Project Structure
```
server.js            # app entry point
db.connect.js         # MongoDB connection setup
routes/dbRoute.js      # /db/* CRUD routes
controllers/userController.js
middleware/auth.js     # simple header-based auth guard (demo only)
models/User.js         # Mongoose user schema
views/                  # EJS templates
public/                 # static assets
```

## Request flow

```mermaid
flowchart LR
    Client[HTTP client] --> Express[Express app]
    Express --> Router[DB router]
    Router --> Guard[Demo authorization middleware]
    Guard --> Controller[User controller]
    Controller --> Model[Mongoose user model]
    Model --> Mongo[(MongoDB)]
```

`GET /` is a server smoke check. The `/db` routes pass through a demo header check before calling the user controller. This is a local practice application, not an API to expose publicly.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your own MongoDB connection string:
   ```bash
   cp .env.example .env
   ```
3. Run the server:
   ```bash
   npm start
   ```
   Server runs on `http://localhost:8002`.

## API Routes
| Method | Route      | Description          |
|--------|------------|-----------------------|
| GET    | `/db/:id`  | Get user by id         |
| POST   | `/db`      | Create user            |
| PUT    | `/db/:id`  | Update user (HTTP 200) |
| DELETE | `/db/:id`  | Delete user            |

> ⚠️ **Note:** `middleware/auth.js` uses a hardcoded header token for demo purposes only — not production-grade auth.

## Verification

```bash
npm test
```

The controller tests use a stub model and do not require MongoDB. To exercise the running server after connecting MongoDB, check `GET http://localhost:8002/`.

## Environment Variables
See `.env.example`. Never commit a real `.env` file — it is git-ignored.

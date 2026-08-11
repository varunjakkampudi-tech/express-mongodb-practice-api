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
| PUT    | `/db/:id`  | Update user            |
| DELETE | `/db/:id`  | Delete user            |

> ⚠️ **Note:** `middleware/auth.js` uses a hardcoded header token for demo purposes only — not production-grade auth.

## Environment Variables
See `.env.example`. Never commit a real `.env` file — it is git-ignored.

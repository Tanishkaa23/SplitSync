# SplitSync

SplitSync is a MERN application for managing shared expenses with friends, roommates and travel groups. It calculates who owes whom and keeps track of repayments.

## Features

- Register, log in and log out using JWT authentication.
- Create groups and manage members with admin/member permissions.
- Add, edit and delete expenses with equal, exact, percentage or share-based splits.
- View individual and group balances, simplified debts and partial settlements.
- View dashboard charts, monthly spending and category summaries.
- Search, filter, sort and paginate expense records.
- Responsive interface, request validation and centralized error handling.
- Redis caching with invalidation, database indexes and Docker support.

Settlements record payments made outside the application; SplitSync does not transfer money. Amounts are stored as integer paise to avoid floating-point rounding errors.

## Tech Stack

React, Vite, CSS, Lucide React, Node.js, Express, MongoDB, Mongoose, Redis, JWT, bcryptjs, Zod, Helmet and Docker Compose.

## Getting Started

Download or clone the repository and open the project root in a terminal. Choose either Docker or local development.

### Option 1: Docker (recommended)

Requirements: Docker Desktop with Docker Compose.

From the project root (Windows PowerShell):

```powershell
Copy-Item server/.env.example server/.env
```

On macOS/Linux, use `cp server/.env.example server/.env` instead. If the file already exists, edit it rather than overwriting your settings.

Set `JWT_SECRET` in `server/.env` to a random secret of at least 32 characters. You can generate one with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start all four services from the project root:

```bash
docker compose --env-file server/.env up --build
```

- Frontend: `http://localhost:8080`
- Backend: `http://localhost:5000/api`
- Health check: `http://localhost:5000/api/health`

MongoDB and Redis start automatically. Compose supplies the internal database addresses and frontend origin.

Useful commands (run from the root):

```bash
docker compose --env-file server/.env ps
docker compose --env-file server/.env logs -f server
docker compose --env-file server/.env down
```

MongoDB data is retained in a named volume when containers stop. The Docker setup uses Vite Preview and is intended for local evaluation.

### Option 2: Local development

Requirements: Node.js 22, npm, a running MongoDB instance (local or Atlas), and optionally Redis.

**Terminal 1 — Backend**

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Use `cp .env.example .env` on macOS/Linux. If `.env` already exists, edit it instead. Configure the following values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/splitsync
REDIS_URL=redis://127.0.0.1:6379
JWT_SECRET=replace_with_a_random_secret_at_least_32_characters
CLIENT_ORIGIN=http://localhost:5173
COOKIE_SECURE=false
```

Replace the JWT secret and use your Atlas connection string if applicable. Start MongoDB before starting the backend. Redis is optional for functionality; without it, reads fall back to MongoDB.

```bash
npm run dev
```

**Terminal 2 — Frontend** (from the project root)

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to port 5000. If the backend address changes, set `VITE_API_TARGET` in `client/.env`.

To build the frontend, run `npm run build` inside `client`.

## Project Structure

```text
client/
  src/
    components/     Reusable UI components
    pages/          Application screens
    hooks/          Data loading hooks
    api.js          API requests
server/
  src/
    config/         MongoDB and Redis connections
    controllers/    Request handling
    middlewares/    Auth, validation, caching and errors
    models/         User, Group, Expense and Settlement
    routes/         API endpoints
    services/       Splitting, balances, settlements and caching
    validators/     Request schemas
    utils/          Helper functions
  server.js         Backend entry point
docker-compose.yml
```

## API Overview

Base URL: `http://localhost:5000/api`. Protected routes use the JWT cookie returned by login or registration.

| Method             | Endpoint                                        | Purpose                      |
| ------------------ | ----------------------------------------------- | ---------------------------- |
| GET                | `/health`                                       | Backend/database health      |
| POST               | `/auth/register`, `/auth/login`, `/auth/logout` | Authentication               |
| GET                | `/auth/me`                                      | Current user                 |
| GET, POST          | `/groups`                                       | List or create groups        |
| GET, PATCH, DELETE | `/groups/:groupId`                              | Group details and management |
| GET, POST          | `/groups/:groupId/members`                      | List or add members          |
| DELETE             | `/groups/:groupId/members/:userId`              | Remove member                |
| GET, POST          | `/groups/:groupId/expenses`                     | List or create expenses      |
| GET, PATCH, DELETE | `/groups/:groupId/expenses/:expenseId`          | Expense management           |
| GET                | `/expenses`                                     | Personal expenses            |
| GET                | `/groups/:groupId/balances`                     | Group balances               |
| GET                | `/groups/:groupId/balances/simplified`          | Suggested repayments         |
| GET                | `/balances/me`                                  | Personal balances            |
| GET, POST          | `/groups/:groupId/settlements`                  | List or record payments      |
| DELETE             | `/groups/:groupId/settlements/:settlementId`    | Delete payment record        |
| GET                | `/settlements/me`                               | Personal payment history     |
| GET                | `/dashboard`, `/groups/:groupId/summary`        | Analytics                    |

## How It Works

1. Register at least two users, create a group and add members by their registered email addresses.
2. Record an expense, choose its payer and participants, and select a split method.
3. View the calculated balances and suggested repayments.
4. Record a settlement after a member makes a payment. Balances are recalculated after financial changes.

Net balance = amount paid − expense share + settlements sent − settlements received. A positive balance means the member should receive money; a negative balance means they owe money.

Redis caches selected dashboard and balance responses for 60 seconds. Relevant entries are invalidated after changes. Security includes HTTP-only cookies, group-level permissions, password hashing, input validation, rate limiting and origin checks.

## Verification

Check `/api/health`, then follow the workflow above. Try invalid splits, unauthorized group access, partial payments and expense edits/deletions. With Redis running, repeated balance requests can be checked for `X-Cache: MISS` and `X-Cache: HIT` headers.

The server has an `npm test` script, but this archive does not contain the unit test files. Add or restore them before relying on that command for financial test coverage.

## Notes

Do not commit `.env` files, credentials or `node_modules`. Use HTTPS and secure cookies for public deployment. The local Docker setup is not a hardened production configuration.

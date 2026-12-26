# Sweety — Blood Glucose Tracker

Sweety is a full-stack web application that allows users to record, manage and analyze their daily blood glucose readings.

Built as a technical assignment for Kenpath's Junior Full Stack Developer – JavaScript & AI position.

## Live Demo

- **Frontend:** https://sweety-uttambarve.vercel.app/
- **Backend:** https://sweety-api-2bpt.onrender.com
- **API Health Check:** https://sweety-api-2bpt.onrender.com/api/health
- **GitHub:** https://github.com/UttamBarve/sweety

### Demo Credentials

| Field | Value |
| --- | --- |
| Email | demo@sweety.example |
| Password | SweetyDemo123 |

The live demo contains fictional glucose readings.

The backend is hosted on Render's free tier, so the first request
after inactivity may take longer than usual.

## Screenshots

### Login

![Login](screenshots/Login.png)

### Dashboard

![Dashboard](screenshots/Dashboard.png)

### Reading History

![Reading History](screenshots/Reading%20History.png)

### Reports

![Report 1](screenshots/Report_1.png)

![Report 2](screenshots/Report_2.png)

## Features

- User registration and JWT-based authentication.
- Add, view, edit and delete glucose readings.
- Maximum four readings per day.
- Duplicate time-slot prevention.
- Date and date-range filtering.
- Daily, month-to-date and previous-month reports.
- Highest, lowest, average and total reading statistics.
- Responsive user interface.
- User-specific data isolation.
- Frontend and backend validation.

### Bonus Features

- Interactive glucose trend charts.
- Server-side pagination.
- Frontend component testing.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Charts | Recharts |
| Testing | Vitest, Supertest, React Testing Library |

## Project Structure

```text
sweety/
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       ├── routes/
│       ├── tests/
│       └── utils/
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   └── tests/
├── .gitignore
├── PROGRESS.md
└── README.md
```

## Prerequisites

- Node.js 22
- npm
- PostgreSQL
- Git

## Local Setup

Clone or download the repository and open its root directory.

### 1. Install Backend Dependencies

```bash
cd server
npm ci
```

### 2. Configure PostgreSQL

Create two separate PostgreSQL databases:

- `sweety` — development database
- `sweety_test` — testing database

### 3. Configure Backend Environment

Copy `server/.env.example` to `server/.env`.

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
APP_TIMEZONE=Asia/Kolkata

DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/sweety
TEST_DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/sweety_test

JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=8h
```

Replace the database credentials and port with your PostgreSQL configuration.

The development environment may use port 5433 instead of the default 5432.

Generate a secure JWT secret using:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

### 4. Apply Database Migrations

From the `server` directory:

```bash
npx prisma generate
npx prisma migrate deploy
```

The test database must also have the same migrations applied.

For Windows PowerShell, run from the `server` directory:

```powershell
$env:DATABASE_URL = (Get-Content .env | Where-Object { $_ -match '^TEST_DATABASE_URL=' }) -replace '^TEST_DATABASE_URL=', ''
npx prisma migrate deploy
Remove-Item Env:DATABASE_URL
```

Always use a separate database for testing because integration tests clean up test data.

### 5. Seed Demo Data

```bash
npm run seed
```

The seed script creates a demo user and fictional glucose readings for the current and previous months.

It is idempotent and prevents duplicate users and readings.

For safety, seeding is restricted to the local `sweety` development database.

### Demo Credentials

| Field | Value |
| --- | --- |
| Email | demo@sweety.example |
| Password | SweetyDemo123 |

### 6. Start Backend

```bash
npm run dev
```

Backend: http://localhost:5000

### 7. Configure Frontend

Open a separate terminal from the project root.

```bash
cd client
npm ci
```

Copy `client/.env.example` to `client/.env`.

```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_TIMEZONE=Asia/Kolkata
```

Start the frontend:

```bash
npm run dev
```

Frontend: http://localhost:5173

## API Documentation

Base URL: `http://localhost:5000/api`

Protected endpoints require:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Authentication

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /auth/me | Protected |

### Glucose Readings

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /readings | Create a reading |
| GET | /readings | List readings |
| GET | /readings/:id | Get a specific reading |
| PUT | /readings/:id | Update a reading |
| DELETE | /readings/:id | Delete a reading |

Example reading request:

```json
{
  "date": "2026-12-24",
  "slot": "MORNING",
  "value": 110
}
```

Supported time slots:

- MORNING
- AFTER_BREAKFAST
- AFTER_LUNCH
- AFTER_DINNER

### Filtering and Pagination

```http
GET /readings?date=2026-12-24
GET /readings?startDate=2026-12-01&endDate=2026-12-24
GET /readings?page=1&limit=20
```

Single-date and date-range filters cannot be combined.

The default page size is 20, with a maximum of 100.

### Reports

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /reports/daily?date=YYYY-MM-DD | Selected-day report |
| GET | /reports/mtd?date=YYYY-MM-DD | Month-to-date report |
| GET | /reports/monthly?date=YYYY-MM-DD | Previous calendar month |

Each report contains:

- Highest glucose value
- Lowest glucose value
- Average glucose value
- Total reading count

Daily reports include individual readings. Monthly and MTD reports include daily average trend data.

### Health Check

```http
GET /health
```

## Validation Rules

- Glucose values must be integers between 40 and 600 mg/dL.
- Only four predefined time slots are allowed.
- Each time slot can contain only one reading per user per day.
- Future dates are not permitted.
- Users can access only their own readings.

The database enforces a composite unique constraint on `userId`, `date` and `slot`.

## Testing

### Backend

From the `server` directory:

```bash
npm test
```

### Frontend

From the `client` directory:

```bash
npm test
```

### Production Build

From the `client` directory:

```bash
npm run build
```

### Final Test Results

Verified on 26 December 2026:

| Test Suite | Passed |
| --- | ---: |
| Authentication | 17 |
| Reading Management | 58 |
| Reports | 27 |
| Report Trends | 4 |
| Health Check | 2 |
| Reading Form | 14 |
| Pagination | 6 |
| Total | 128/128 |

Backend and frontend test suites passed successfully.

The frontend production build also completed successfully.

## Architectural Decisions

- Layered backend architecture separating routes, controllers, services and database access.
- PostgreSQL constraints protect data integrity.
- Passwords are hashed using bcrypt.
- JWT tokens are stored in sessionStorage for this assignment.
- Calendar dates are stored using PostgreSQL's DATE type.
- Application timezone defaults to Asia/Kolkata.
- Report averages are calculated using all matching readings.
- Database-level aggregation and pagination reduce unnecessary data retrieval.
- Missing chart data is represented as null instead of zero.

## Future Improvements

- HttpOnly cookie-based authentication.
- Code splitting to reduce the initial frontend bundle size.
- Docker Compose for simplified local setup.
- Additional accessibility and end-to-end testing.

## Disclaimer

Sweety is a glucose tracking demonstration application and is not intended to provide medical diagnoses or treatment recommendations.

## Author

Uttam Barve

GitHub: https://github.com/UttamBarve
# SIA Backend

## Prerequisites

* Docker and Docker Compose
* Node.js
* pnpm

## Setup and Run

1. Clone the repository and enter the directory.

2. Install dependencies:
```bash
pnpm install
```

3. Setup environment variables:
```bash
cp .env.example .env
```

4. Start the dummy databases:
```bash
docker-compose up -d db mongodb
```

5. Setup the database schema and add dummy data:
```bash
pnpm gen:orm
pnpm db:migrate
pnpm db:seed
```

6. Start the development server:
```bash
pnpm dev
```

## Test Accounts

| Role     | Email            | Password    |
| -------- | ---------------- | ----------- |
| Admin    | admin@sia.com    | admin123    |
| Student  | student@sia.com  | student123  |
| Lecturer | lecturer@sia.com | lecturer123 |
| Guest    | guest@sia.com    | guest123    |

The API will be available at http://localhost:8000

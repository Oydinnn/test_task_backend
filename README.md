# Mini-CRM Backend

A backend service for managing customers and tasks, built with NestJS, Prisma, PostgreSQL, and Redis.

## Tech Stack

- Framework: NestJS (TypeScript)
- Database: PostgreSQL + Prisma ORM v7 (with driver adapter @prisma/adapter-pg)
- Cache: Redis (via ioredis)
- Queue: BullMQ (for background jobs, e.g. welcome emails)
- Auth: JWT (access + refresh tokens), bcrypt for password hashing
- API Docs: Swagger
- Containerization: Docker + Docker Compose

## Getting Started (Docker)

1. Copy the example environment file:
   cp .env.example .env

2. Start everything with one command:
   docker compose up -d --build

3. Check that everything is running:
   docker compose ps

4. Open Swagger API docs:
   http://localhost:3000/api/docs

5. View logs:
   docker compose logs -f app

6. Stop everything:
   docker compose down

## API Overview

Auth: POST /auth/register, POST /auth/login, POST /auth/refresh, POST /auth/logout, GET /auth/me
Customers: GET /customers, GET /customers/:id, POST /customers, PATCH /customers/:id, DELETE /customers/:id
Tasks: GET /tasks, GET /tasks/:id, POST /tasks, PATCH /tasks/:id, DELETE /tasks/:id
Dashboard: GET /dashboard

All endpoints except register, login, and refresh require a Bearer access token.

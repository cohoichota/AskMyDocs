# RAG Chatbot Assistant

A full-stack Retrieval-Augmented Generation (RAG) chatbot that lets you upload documents and chat with them using Google Gemini or OpenAI models.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, TailwindCSS |
| Backend | Node.js, Express, TypeScript, Prisma |
| Database | PostgreSQL 16 |
| Cache / Queue | Redis 7 |
| Vector DB | Qdrant |
| LLM | Google Gemini / OpenAI |

---

## Prerequisites

- [Docker](https://www.docker.com/get-started) & Docker Compose v2+
- A **Google Gemini API key** → [Get one here](https://aistudio.google.com/app/apikey)
- *(Optional)* An **OpenAI API key** for GPT models

---

## Quick Start with Docker

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd RAG
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in the **required** values (see [Environment Setup](#environment-setup) below for the full guide).

Everything else (database URLs, ports, etc.) is pre-configured for Docker and works out of the box.

### 3. Start all services

```bash
docker compose up
```

This starts:
- **PostgreSQL** on port `5432`
- **Redis** on port `6379`
- **Qdrant** on port `6333`
- **Backend API** on port `3001`
- **Frontend** on port `3000`

### 4. Run database migrations (first time only)

In a new terminal, while Docker is running:

```bash
docker compose exec backend npx prisma migrate deploy
```

### 5. Open the app

Visit [http://localhost:3000](http://localhost:3000) → Register an account → Start chatting!

---

## Running in Detached Mode

To run in the background:

```bash
docker compose up -d
```

To stop:

```bash
docker compose down
```

To stop and remove all data volumes (full reset):

```bash
docker compose down -v
```

---

## Useful Commands

```bash
# View logs for all services
docker compose logs -f

# View logs for a specific service
docker compose logs -f backend
docker compose logs -f frontend

# Restart a single service after code changes
docker compose restart backend

# Open a shell inside the backend container
docker compose exec backend sh

# Run Prisma Studio (DB GUI) inside the container
docker compose exec backend npx prisma studio
```

---

## Local Development (without Docker for app services)

If you prefer to run the backend and frontend locally but keep the infrastructure (Postgres, Redis, Qdrant) in Docker:

```bash
# 1. Start only infrastructure services
docker compose up postgres redis qdrant

# 2. In backend/
cd backend
cp .env.example .env   # configure with localhost URLs
npm install
npx prisma migrate dev
npm run dev            # runs on http://localhost:3001

# 3. In frontend/ (new terminal)
cd frontend
npm install
npm run dev            # runs on http://localhost:3000
```

For local dev, update `backend/.env` to use `localhost` instead of Docker service names:

```env
DATABASE_URL=postgresql://raguser:ragpassword@localhost:5432/ragchatbot
REDIS_URL=redis://localhost:6379
QDRANT_URL=http://localhost:6333
```

---

## Project Structure

```
RAG/
├── docker-compose.yml      # All services
├── .env                    # Root environment variables (used by Docker)
├── backend/
│   ├── src/
│   │   ├── controllers/    # Route handlers
│   │   ├── services/       # RAG, embedding, streaming logic
│   │   ├── middleware/     # Auth (JWT), file upload
│   │   ├── routes/         # Express routers
│   │   └── workers/        # Background document processing
│   └── prisma/             # Database schema & migrations
└── frontend/
    └── src/
        ├── app/            # Next.js App Router pages
        ├── components/     # UI components
        ├── store/          # Zustand state (auth, chat)
        └── hooks/          # React Query hooks
```

---

## Environment Setup

The project uses three `.env` files depending on how you run it:

| File | Used by | Copy from |
|---|---|---|
| `.env` | Docker Compose (all services) | `.env.example` |
| `backend/.env` | Backend when running locally | `backend/.env.example` |
| `frontend/.env.local` | Frontend when running locally | `frontend/.env.example` |

---

### Docker Compose (`.env`)

```bash
cp .env.example .env
```

Then open `.env` and fill in:

```env
# ── REQUIRED ──────────────────────────────────────────
GEMINI_API_KEY=your_google_gemini_api_key     # https://aistudio.google.com/app/apikey
JWT_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_another_long_secret

# ── OPTIONAL (only for OpenAI/GPT models) ─────────────
OPENAI_API_KEY=your_openai_api_key
```

All other values (database URLs, ports, Qdrant, Redis) are pre-configured for Docker and **do not need to be changed**.

---

### Local Backend (`backend/.env`)

Used when running the backend with `npm run dev` (infra via Docker):

```bash
cd backend
cp .env.example .env
```

Key difference from Docker: service hostnames use `localhost` instead of Docker service names.

```env
# ── REQUIRED ──────────────────────────────────────────
GEMINI_API_KEY=your_google_gemini_api_key
JWT_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_another_long_secret

# ── Pre-filled (localhost for local dev) ───────────────
DATABASE_URL=postgresql://raguser:ragpassword@localhost:5432/ragchatbot
REDIS_URL=redis://localhost:6379
QDRANT_URL=http://localhost:6333
```

---

### Local Frontend (`frontend/.env.local`)

```bash
cd frontend
cp .env.example .env.local
```

Only two variables needed — both are pre-filled:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

### Full Variable Reference

| Variable | Required | Default | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | ✅ | — | Google Gemini API key |
| `OPENAI_API_KEY` | ❌ | — | OpenAI API key (for GPT models) |
| `JWT_SECRET` | ✅ | — | JWT signing secret (min 32 chars in prod) |
| `JWT_REFRESH_SECRET` | ✅ | — | Refresh token secret (min 32 chars in prod) |
| `JWT_EXPIRES_IN` | ❌ | `7d` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | ❌ | `7d` | Refresh token lifetime |
| `DATABASE_URL` | ✅ | pre-set | PostgreSQL connection string |
| `REDIS_URL` | ✅ | pre-set | Redis connection string |
| `QDRANT_URL` | ✅ | pre-set | Qdrant vector DB URL |
| `GEMINI_MODEL` | ❌ | `gemini-2.5-flash-lite` | Gemini model name |
| `OPENAI_MODEL` | ❌ | `gpt-4o-mini` | OpenAI model name |
| `MAX_FILE_SIZE_MB` | ❌ | `20` | Max upload file size |
| `MAX_FILES_PER_UPLOAD` | ❌ | `5` | Max files per upload request |
| `CHUNK_SIZE` | ❌ | `512` | Token chunk size for RAG indexing |
| `CHUNK_OVERLAP` | ❌ | `64` | Overlap between chunks |
| `CORS_ORIGIN` | ❌ | `http://localhost:3000` | Allowed frontend origin |

# 📄 RAG Chatbot Assistant — Full-Stack App Specification

> A production-ready, Dockerized full-stack web application that lets users upload documents (PDF, DOCX, TXT, etc.) and chat with an AI assistant powered by **Google Gemini Pro** using **Retrieval-Augmented Generation (RAG)**.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [System Architecture](#3-system-architecture)
4. [Folder Structure](#4-folder-structure)
5. [Backend Specification](#5-backend-specification)
6. [Frontend Specification](#6-frontend-specification)
7. [RAG Pipeline](#7-rag-pipeline)
8. [Database Schema](#8-database-schema)
9. [API Contracts](#9-api-contracts)
10. [Docker & Infrastructure](#10-docker--infrastructure)
11. [Environment Variables](#11-environment-variables)
12. [Development Setup](#12-development-setup)
13. [Security Considerations](#13-security-considerations)
14. [Future Enhancements](#14-future-enhancements)

---

## 1. Project Overview

### What It Does
- Users upload documents (PDF, DOCX, TXT, PPTX, CSV, MD)
- The system parses, chunks, embeds, and stores them in a vector database
- Users chat with an AI assistant that retrieves relevant document chunks and generates grounded answers using **Google Gemini Pro**
- Answers include **source citations** pointing to the exact document and page/section

### Key Features
- 📁 Multi-document upload & management (per user/session)
- 🔍 Semantic search over uploaded documents (RAG)
- 💬 Streaming chat responses
- 📌 Source citations in responses (document name + page)
- 🗂️ Multiple chat sessions / conversation history
- 🔐 Simple auth (JWT-based, optional Google OAuth)
- 🐳 Fully Dockerized (dev + prod)

---

## 2. Tech Stack

### Backend
| Layer | Technology | Reason |
|---|---|---|
| Runtime | **Node.js 20 (LTS)** | JS ecosystem consistency |
| Framework | **Express.js** | Lightweight, flexible REST API |
| LLM | **Google Gemini Pro** (`@google/generative-ai`) | Primary LLM + embeddings |
| Embeddings | **Gemini `embedding-001` model** | Free, high-quality embeddings |
| Vector DB | **Qdrant** (self-hosted via Docker) | Fast, open-source, REST API |
| Database | **PostgreSQL 16** | Sessions, users, document metadata |
| ORM | **Prisma** | Type-safe DB access |
| File Parsing | `pdf-parse`, `mammoth` (DOCX), `csv-parser` | Multi-format document ingestion |
| File Storage | Local volume (dev) / S3-compatible (prod) | Store raw uploaded files |
| Auth | **JWT** + bcrypt | Stateless auth |
| Queue | **BullMQ** + Redis | Async document processing jobs |
| Streaming | Server-Sent Events (SSE) | Real-time chat streaming |

### Frontend
| Layer | Technology | Reason |
|---|---|---|
| Framework | **Next.js 14** (App Router) | SSR, routing, API routes |
| UI Library | **shadcn/ui** + Tailwind CSS | Beautiful, accessible components |
| State | **Zustand** | Lightweight global state |
| Data Fetching | **TanStack Query** (React Query) | Cache, loading, error states |
| File Upload | **react-dropzone** | Drag-and-drop UX |
| Chat UI | Custom component with streaming | SSE-based real-time messages |
| Icons | **Lucide React** | Consistent icon set |
| Markdown | **react-markdown** + `remark-gfm` | Render AI markdown responses |

### Infrastructure
| Component | Technology |
|---|---|
| Containerization | Docker + Docker Compose |
| Reverse Proxy | Nginx (prod) |
| Vector DB | Qdrant (Docker) |
| Cache / Queue Broker | Redis 7 (Docker) |
| Database | PostgreSQL 16 (Docker) |

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                        │
│                    Next.js 14 (App Router)                   │
│         Chat UI │ Document Manager │ Upload Dropzone          │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP / SSE
┌──────────────────────────▼──────────────────────────────────┐
│                     EXPRESS.JS BACKEND                        │
│                                                               │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│   │  Auth Router │  │  Chat Router │  │  Document Router  │  │
│   └──────────────┘  └──────┬───────┘  └────────┬─────────┘  │
│                             │                    │            │
│   ┌─────────────────────────▼────────────────────▼─────────┐ │
│   │                    RAG Service                          │ │
│   │  1. Embed query  →  2. Vector search  →  3. Augment    │ │
│   │  4. Gemini Pro stream  →  5. Return with citations      │ │
│   └────────────┬──────────────────────┬────────────────────┘ │
│                │                      │                       │
│   ┌────────────▼──────┐  ┌───────────▼──────────────────┐   │
│   │  BullMQ Worker    │  │       Gemini Pro API           │   │
│   │  (Doc Ingestion)  │  │  (embedding-001 + gemini-pro)  │   │
│   └────────────┬──────┘  └──────────────────────────────┘   │
└────────────────┼────────────────────────────────────────────┘
                 │
    ┌────────────┼──────────────────────┐
    │            │                      │
┌───▼───┐  ┌────▼────┐           ┌─────▼──────┐
│Qdrant │  │Postgres │           │   Redis     │
│Vector │  │   DB    │           │(Queue/Cache)│
│  DB   │  │         │           │             │
└───────┘  └─────────┘           └────────────┘
```

### Document Ingestion Flow (Async)
```
User uploads file
       │
       ▼
Backend saves raw file → returns 202 Accepted
       │
       ▼
BullMQ job enqueued
       │
       ▼
Worker picks up job:
  1. Parse file (pdf-parse / mammoth / csv-parser)
  2. Split into chunks (512 tokens, 64 overlap)
  3. Embed each chunk via Gemini embedding-001
  4. Upsert vectors into Qdrant (collection = user_id)
  5. Save metadata to PostgreSQL
  6. Mark document as "ready"
       │
       ▼
Frontend polls /documents/:id/status → shows "Ready"
```

### Chat / Query Flow (Real-time)
```
User sends message
       │
       ▼
Backend: embed query → vector search Qdrant (top 5 chunks)
       │
       ▼
Build augmented prompt:
  [System] You are a helpful assistant. Answer ONLY from context.
  [Context] chunk1 (source: doc.pdf p.3) \n chunk2 ...
  [User] {question}
       │
       ▼
Stream response from Gemini Pro via SSE
       │
       ▼
Parse citations → attach to final message
       │
       ▼
Save conversation to PostgreSQL
```

---

## 4. Folder Structure

```
rag-chatbot/
├── docker-compose.yml          # Dev orchestration
├── docker-compose.prod.yml     # Prod orchestration
├── .env.example
├── nginx/
│   └── nginx.conf              # Reverse proxy config
│
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── index.js            # Entry point
│   │   ├── config/
│   │   │   ├── env.js          # Validated env vars (zod)
│   │   │   ├── gemini.js       # Gemini client singleton
│   │   │   ├── qdrant.js       # Qdrant client singleton
│   │   │   └── redis.js        # Redis/BullMQ client
│   │   ├── middleware/
│   │   │   ├── auth.js         # JWT verification middleware
│   │   │   ├── upload.js       # Multer config (file size, types)
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── document.routes.js
│   │   │   ├── chat.routes.js
│   │   │   └── session.routes.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── document.controller.js
│   │   │   ├── chat.controller.js
│   │   │   └── session.controller.js
│   │   ├── services/
│   │   │   ├── rag.service.js       # Core RAG logic
│   │   │   ├── embedding.service.js # Gemini embed wrapper
│   │   │   ├── vector.service.js    # Qdrant CRUD
│   │   │   ├── parser.service.js    # PDF/DOCX/TXT parsers
│   │   │   └── chunker.service.js   # Text chunking logic
│   │   ├── workers/
│   │   │   └── ingestion.worker.js  # BullMQ document processor
│   │   └── utils/
│   │       ├── jwt.js
│   │       ├── logger.js       # Winston logger
│   │       └── prompts.js      # Prompt templates
│   └── uploads/                # Temp file storage (mounted volume)
│
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── next.config.js
    ├── tailwind.config.js
    ├── src/
    │   ├── app/
    │   │   ├── layout.jsx
    │   │   ├── page.jsx                # Redirect to /chat
    │   │   ├── (auth)/
    │   │   │   ├── login/page.jsx
    │   │   │   └── register/page.jsx
    │   │   └── (app)/
    │   │       ├── layout.jsx          # App shell with sidebar
    │   │       └── chat/
    │   │           ├── page.jsx        # New chat
    │   │           └── [sessionId]/
    │   │               └── page.jsx    # Existing chat session
    │   ├── components/
    │   │   ├── ui/                     # shadcn/ui components
    │   │   ├── chat/
    │   │   │   ├── ChatWindow.jsx      # Main chat area
    │   │   │   ├── MessageBubble.jsx   # Single message w/ citations
    │   │   │   ├── MessageInput.jsx    # Input + send button
    │   │   │   └── CitationBadge.jsx   # Source citation chip
    │   │   ├── documents/
    │   │   │   ├── DocumentPanel.jsx   # Sidebar document list
    │   │   │   ├── DocumentCard.jsx    # Single document w/ status
    │   │   │   └── UploadDropzone.jsx  # Drag-and-drop uploader
    │   │   └── layout/
    │   │       ├── Sidebar.jsx         # Sessions + docs sidebar
    │   │       └── Header.jsx
    │   ├── hooks/
    │   │   ├── useChat.js              # SSE streaming hook
    │   │   ├── useDocuments.js         # Document CRUD + polling
    │   │   └── useSession.js
    │   ├── lib/
    │   │   ├── api.js                  # Axios instance w/ auth header
    │   │   └── utils.js
    │   └── store/
    │       ├── authStore.js            # Zustand auth state
    │       └── chatStore.js            # Active session, messages
    └── public/
```

---

## 5. Backend Specification

### 5.1 Authentication (`/api/auth`)

**POST `/api/auth/register`**
- Body: `{ email, password, name }`
- Hash password with bcrypt (cost 12)
- Create user in PostgreSQL
- Return: `{ accessToken, user }`

**POST `/api/auth/login`**
- Body: `{ email, password }`
- Return: `{ accessToken, user }`

**GET `/api/auth/me`** _(protected)_
- Return current user profile

JWT: short-lived access token (15m) + httpOnly refresh token cookie (7d)

---

### 5.2 Document Management (`/api/documents`)

**POST `/api/documents/upload`** _(protected, multipart/form-data)_
- Field: `files[]` (multiple files allowed)
- Allowed MIME types: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `text/plain`, `text/csv`, `text/markdown`
- Max file size: 20MB per file, 5 files per upload
- Saves file to `./uploads/{userId}/`
- Creates DB record with status `PENDING`
- Enqueues BullMQ ingestion job
- Returns: `{ documents: [{ id, name, status: "PENDING" }] }`

**GET `/api/documents`** _(protected)_
- Returns all documents for the authenticated user
- Includes: `id, name, status, pageCount, chunkCount, createdAt`

**GET `/api/documents/:id/status`** _(protected)_
- Returns: `{ id, status }` — status: `PENDING | PROCESSING | READY | ERROR`

**DELETE `/api/documents/:id`** _(protected)_
- Removes file from disk
- Deletes all Qdrant vectors with `document_id` filter
- Removes DB record

---

### 5.3 Chat Sessions (`/api/sessions`)

**POST `/api/sessions`** _(protected)_
- Creates a new chat session
- Body: `{ title?: string, documentIds: [string] }` — documents to scope the RAG search to
- Returns: `{ session: { id, title, documentIds, createdAt } }`

**GET `/api/sessions`** _(protected)_
- Returns all sessions for the user (id, title, lastMessage, updatedAt)

**GET `/api/sessions/:id`** _(protected)_
- Returns session + full message history

**PATCH `/api/sessions/:id`** _(protected)_
- Update title or document scope

**DELETE `/api/sessions/:id`** _(protected)_
- Deletes session and all its messages

---

### 5.4 Chat / RAG (`/api/chat`)

**POST `/api/chat/:sessionId/message`** _(protected, SSE)_
- Body: `{ message: string }`
- Sets response headers: `Content-Type: text/event-stream`
- Executes full RAG pipeline (see §7)
- Streams SSE events:
  ```
  event: chunk
  data: {"text": "Hello, "}

  event: chunk
  data: {"text": "based on the document..."}

  event: citations
  data: {"citations": [{"documentId": "abc", "documentName": "report.pdf", "page": 3, "excerpt": "..."}]}

  event: done
  data: {"messageId": "msg_123", "totalTokens": 450}
  ```
- Saves complete message + citations to DB after stream ends

---

### 5.5 Parser Service

```javascript
// services/parser.service.js

async function parseFile(filePath, mimeType) {
  switch (mimeType) {
    case 'application/pdf':
      return parsePDF(filePath);       // pdf-parse → { text, pages }
    case 'application/vnd.openxmlformats...':
      return parseDOCX(filePath);      // mammoth → { text }
    case 'text/plain':
    case 'text/markdown':
      return parsePlainText(filePath); // fs.readFile
    case 'text/csv':
      return parseCSV(filePath);       // csv-parser → convert to text table
    default:
      throw new Error('Unsupported file type');
  }
}
```

---

### 5.6 Chunker Service

```javascript
// services/chunker.service.js
// Strategy: Recursive character text splitter

const CHUNK_SIZE = 512;     // tokens (approx chars / 4)
const CHUNK_OVERLAP = 64;

function chunkText(text, metadata) {
  // Split on: paragraph → sentence → word boundaries
  // Each chunk: { text, chunkIndex, startChar, endChar, ...metadata }
  // metadata includes: documentId, documentName, pageNumber (if available)
}
```

---

### 5.7 Ingestion Worker

```javascript
// workers/ingestion.worker.js
const worker = new Worker('document-ingestion', async (job) => {
  const { documentId, filePath, mimeType, userId } = job.data;

  // 1. Update status to PROCESSING
  await prisma.document.update({ where: { id: documentId }, data: { status: 'PROCESSING' } });

  // 2. Parse file
  const { text, pages } = await parserService.parseFile(filePath, mimeType);

  // 3. Chunk text
  const chunks = chunkerService.chunkText(text, { documentId, userId });

  // 4. Embed chunks in batches of 20 (rate limit safe)
  const embeddings = await embeddingService.embedBatch(chunks.map(c => c.text));

  // 5. Upsert to Qdrant
  await vectorService.upsertChunks(userId, chunks, embeddings);

  // 6. Update DB: status = READY, chunkCount, pageCount
  await prisma.document.update({
    where: { id: documentId },
    data: { status: 'READY', chunkCount: chunks.length, pageCount: pages }
  });
}, { connection: redisConnection, concurrency: 3 });
```

---

## 6. Frontend Specification

### 6.1 Pages & Routes

| Route | Component | Description |
|---|---|---|
| `/login` | LoginPage | Email/password login form |
| `/register` | RegisterPage | Registration form |
| `/chat` | ChatPage (new) | Creates new session on first message |
| `/chat/[sessionId]` | ChatPage | Loads existing session |

### 6.2 App Layout (Authenticated)

```
┌─────────────────────────────────────────────────────────┐
│  SIDEBAR (280px)              │   MAIN CONTENT           │
│                               │                          │
│  [+ New Chat]                 │  ┌──────────────────┐   │
│                               │  │   Chat Window     │   │
│  SESSIONS                     │  │                   │   │
│  ├─ "Q3 Report Analysis"      │  │  [AI message]     │   │
│  ├─ "Product Roadmap Q&A"     │  │  [User message]   │   │
│  └─ "Contract Review"         │  │  [AI message]     │   │
│                               │  │   ▌ (streaming)   │   │
│  ─────────────────────────    │  └──────────────────┘   │
│  DOCUMENTS                    │                          │
│  [Upload Drop Zone]           │  ┌──────────────────┐   │
│                               │  │  [Attach docs 📎] │   │
│  ├─ 📄 annual_report.pdf ✅   │  │  Type a message...│   │
│  ├─ 📄 roadmap.docx ✅        │  │         [Send ➤]  │   │
│  └─ 📄 contract.pdf ⏳        │  └──────────────────┘   │
└───────────────────────────────┴──────────────────────────┘
```

### 6.3 Key Components

#### `ChatWindow.jsx`
- Renders list of `MessageBubble` components
- Auto-scrolls to bottom on new messages
- Shows typing indicator during streaming

#### `MessageBubble.jsx`
- User messages: right-aligned, accent color
- AI messages: left-aligned, renders Markdown via `react-markdown`
- Collapsible **Citations** section at bottom of AI messages:
  ```
  📎 Sources
  ├─ annual_report.pdf — Page 12
  └─ roadmap.docx — Section 3
  ```

#### `UploadDropzone.jsx`
- Drag-and-drop zone using `react-dropzone`
- Shows upload progress bar per file
- Polls document status every 3s until `READY`
- Displays status badges: ⏳ Processing / ✅ Ready / ❌ Error

#### `useChat.js` (SSE Hook)
```javascript
function useChat(sessionId) {
  const sendMessage = async (message) => {
    const eventSource = new EventSource(`/api/chat/${sessionId}/message?msg=...`);
    // OR use fetch + ReadableStream for POST with body

    // Prefer: POST with fetch + response.body stream reader
    const response = await fetch(`/api/chat/${sessionId}/message`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });

    const reader = response.body.getReader();
    // Parse SSE chunks, update messages state incrementally
  };

  return { messages, sendMessage, isStreaming };
}
```

---

## 7. RAG Pipeline

### 7.1 Prompt Template

```javascript
// utils/prompts.js

const SYSTEM_PROMPT = `You are a helpful document assistant. 
Answer questions ONLY based on the provided context documents.
If the answer is not found in the context, say "I couldn't find that information in the uploaded documents."
Always cite your sources by referencing the document name and page number when possible.
Format your response in clear Markdown.`;

function buildAugmentedPrompt(question, contextChunks) {
  const contextText = contextChunks.map((chunk, i) =>
    `[Source ${i + 1}: ${chunk.documentName}, Page ${chunk.page ?? 'N/A'}]\n${chunk.text}`
  ).join('\n\n---\n\n');

  return `${SYSTEM_PROMPT}

## Context Documents:
${contextText}

## User Question:
${question}

## Answer:`;
}
```

### 7.2 RAG Service

```javascript
// services/rag.service.js

async function* ragStream(sessionId, userMessage, userId) {
  // Step 1: Embed the user query
  const queryEmbedding = await embeddingService.embed(userMessage);

  // Step 2: Get document scope from session
  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  const documentFilter = session.documentIds.length > 0
    ? { must: [{ key: 'documentId', match: { any: session.documentIds } }] }
    : {};

  // Step 3: Vector search in Qdrant (top 5 chunks)
  const results = await vectorService.search(userId, queryEmbedding, {
    limit: 5,
    filter: documentFilter,
    scoreThreshold: 0.7
  });

  // Step 4: Build augmented prompt
  const prompt = buildAugmentedPrompt(userMessage, results);

  // Step 5: Stream from Gemini Pro
  const geminiModel = geminiClient.getGenerativeModel({ model: 'gemini-pro' });
  const streamResult = await geminiModel.generateContentStream(prompt);

  let fullResponse = '';
  for await (const chunk of streamResult.stream) {
    const text = chunk.text();
    fullResponse += text;
    yield { type: 'chunk', text };
  }

  // Step 6: Emit citations
  const citations = results.map(r => ({
    documentId: r.payload.documentId,
    documentName: r.payload.documentName,
    page: r.payload.page,
    excerpt: r.payload.text.substring(0, 150) + '...',
    score: r.score
  }));

  yield { type: 'citations', citations };

  // Step 7: Save to DB
  await prisma.message.createMany({
    data: [
      { sessionId, role: 'USER', content: userMessage },
      { sessionId, role: 'ASSISTANT', content: fullResponse, citations: JSON.stringify(citations) }
    ]
  });

  yield { type: 'done' };
}
```

---

## 8. Database Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String     @id @default(cuid())
  email        String     @unique
  passwordHash String
  name         String
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  documents    Document[]
  sessions     Session[]
}

model Document {
  id          String         @id @default(cuid())
  userId      String
  user        User           @relation(fields: [userId], references: [id], onDelete: Cascade)

  name        String         // Original filename
  mimeType    String
  filePath    String         // Path on disk
  fileSize    Int            // Bytes
  status      DocumentStatus @default(PENDING)
  pageCount   Int?
  chunkCount  Int?
  errorMsg    String?

  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt

  sessions    SessionDocument[]
}

enum DocumentStatus {
  PENDING
  PROCESSING
  READY
  ERROR
}

model Session {
  id        String    @id @default(cuid())
  userId    String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  title     String    @default("New Chat")
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  messages  Message[]
  documents SessionDocument[]
}

model SessionDocument {
  sessionId  String
  documentId String
  session    Session  @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  document   Document @relation(fields: [documentId], references: [id], onDelete: Cascade)

  @@id([sessionId, documentId])
}

model Message {
  id        String   @id @default(cuid())
  sessionId String
  session   Session  @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  role      MessageRole
  content   String      @db.Text
  citations Json?       // Array of citation objects

  createdAt DateTime @default(now())
}

enum MessageRole {
  USER
  ASSISTANT
  SYSTEM
}
```

---

## 9. API Contracts

### Base URL: `http://localhost:3001/api`

### Request Headers (all protected routes)
```
Authorization: Bearer <accessToken>
Content-Type: application/json
```

### Error Response Format
```json
{
  "error": {
    "code": "DOCUMENT_NOT_FOUND",
    "message": "Document with id abc123 not found",
    "statusCode": 404
  }
}
```

### Upload Response (202 Accepted)
```json
{
  "documents": [
    {
      "id": "clx...",
      "name": "annual_report.pdf",
      "status": "PENDING",
      "fileSize": 2048576,
      "mimeType": "application/pdf"
    }
  ]
}
```

### Chat SSE Stream Format
```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive

data: {"type":"chunk","text":"Based on "}

data: {"type":"chunk","text":"the Q3 report..."}

data: {"type":"citations","citations":[{"documentId":"abc","documentName":"q3_report.pdf","page":5,"excerpt":"Revenue grew by 23%...","score":0.94}]}

data: {"type":"done","messageId":"msg_456","sessionId":"sess_789"}
```

---

## 10. Docker & Infrastructure

### `docker-compose.yml` (Development)

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: raguser
      POSTGRES_PASSWORD: ragpassword
      POSTGRES_DB: ragchatbot
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U raguser"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5

  qdrant:
    image: qdrant/qdrant:latest
    volumes:
      - qdrant_data:/qdrant/storage
    ports:
      - "6333:6333"   # REST API
      - "6334:6334"   # gRPC
    environment:
      QDRANT__SERVICE__HTTP_PORT: 6333

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://raguser:ragpassword@postgres:5432/ragchatbot
      REDIS_URL: redis://redis:6379
      QDRANT_URL: http://qdrant:6333
      GEMINI_API_KEY: ${GEMINI_API_KEY}
      JWT_SECRET: ${JWT_SECRET}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
    volumes:
      - ./backend:/app
      - /app/node_modules
      - uploads_data:/app/uploads
    ports:
      - "3001:3001"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      qdrant:
        condition: service_started
    command: npm run dev   # nodemon for hot reload

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:3001/api
      NEXT_PUBLIC_APP_URL: http://localhost:3000
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next
    ports:
      - "3000:3000"
    depends_on:
      - backend
    command: npm run dev

volumes:
  postgres_data:
  redis_data:
  qdrant_data:
  uploads_data:
```

### `backend/Dockerfile`

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Generate Prisma client
RUN npx prisma generate

EXPOSE 3001

CMD ["node", "src/index.js"]
```

### `frontend/Dockerfile`

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
```

### `nginx/nginx.conf` (Production)

```nginx
upstream backend {
  server backend:3001;
}

upstream frontend {
  server frontend:3000;
}

server {
  listen 80;
  server_name _;

  client_max_body_size 25M;

  # Frontend
  location / {
    proxy_pass http://frontend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
  }

  # Backend API
  location /api {
    proxy_pass http://backend;
    proxy_http_version 1.1;
    proxy_set_header Connection '';  # Required for SSE
    proxy_buffering off;             # Required for SSE streaming
    proxy_cache off;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_read_timeout 300s;        # Long timeout for streaming
  }
}
```

---

## 11. Environment Variables

### `.env.example`

```bash
# ─── API Keys ───────────────────────────────────────────
GEMINI_API_KEY=your_google_gemini_api_key_here

# ─── Auth ───────────────────────────────────────────────
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_REFRESH_SECRET=your_refresh_token_secret_min_32_chars
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=7d

# ─── Database ───────────────────────────────────────────
DATABASE_URL=postgresql://raguser:ragpassword@postgres:5432/ragchatbot

# ─── Redis ──────────────────────────────────────────────
REDIS_URL=redis://redis:6379

# ─── Vector DB ──────────────────────────────────────────
QDRANT_URL=http://qdrant:6333
QDRANT_COLLECTION_PREFIX=user_docs

# ─── File Upload ────────────────────────────────────────
MAX_FILE_SIZE_MB=20
MAX_FILES_PER_UPLOAD=5
UPLOAD_DIR=./uploads

# ─── Backend Server ─────────────────────────────────────
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000

# ─── Frontend (Next.js public vars) ─────────────────────
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ─── Gemini Config ──────────────────────────────────────
GEMINI_MODEL=gemini-pro
GEMINI_EMBEDDING_MODEL=embedding-001
GEMINI_MAX_OUTPUT_TOKENS=2048
GEMINI_TEMPERATURE=0.3

# ─── RAG Config ─────────────────────────────────────────
CHUNK_SIZE=512
CHUNK_OVERLAP=64
TOP_K_RESULTS=5
SIMILARITY_THRESHOLD=0.7
```

---

## 12. Development Setup

### Prerequisites
- Docker Desktop (v24+) & Docker Compose v2
- Node.js 20+ (for local dev without Docker)
- Google Gemini API key (free tier available at [aistudio.google.com](https://aistudio.google.com))

### Quick Start

```bash
# 1. Clone and enter project
git clone <repo-url> && cd rag-chatbot

# 2. Set up environment variables
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY, JWT_SECRET, JWT_REFRESH_SECRET

# 3. Start all services
docker compose up -d

# 4. Run database migrations
docker compose exec backend npx prisma migrate dev --name init

# 5. Seed database (optional)
docker compose exec backend npm run seed

# 6. View logs
docker compose logs -f backend
docker compose logs -f frontend

# App is now running at:
# Frontend: http://localhost:3000
# Backend API: http://localhost:3001/api
# Qdrant Dashboard: http://localhost:6333/dashboard
```

### Useful Commands

```bash
# Rebuild a specific service
docker compose up -d --build backend

# Run Prisma Studio (DB GUI)
docker compose exec backend npx prisma studio

# Reset everything
docker compose down -v && docker compose up -d

# Check Qdrant collections
curl http://localhost:6333/collections
```

---

## 13. Security Considerations

| Concern | Mitigation |
|---|---|
| File upload abuse | MIME type validation, size limits (20MB), extension whitelist |
| Path traversal | Use `cuid()` for stored file names, never use original filename |
| JWT security | Short expiry (15min), refresh token rotation, httpOnly cookies |
| Prompt injection | Sanitize user input, clear system/user delimiter in prompts |
| Data isolation | All Qdrant queries filtered by `userId`; all DB queries scoped by `userId` |
| Rate limiting | `express-rate-limit` on all endpoints (100 req/15min per IP) |
| CORS | Strict origin allowlist via `CORS_ORIGIN` env var |
| Secrets | Never commit `.env`; use Docker secrets in production |

---

## 14. Future Enhancements

| Feature | Description |
|---|---|
| 🔗 URL ingestion | Crawl and index web pages as documents |
| 🖼️ Image support | Use Gemini Vision to process images/scanned PDFs |
| 👥 Teams/sharing | Share document collections and chat sessions |
| 📊 Analytics | Track which documents are queried most, token usage |
| 🔔 Webhooks | Notify when document processing completes |
| 🌐 Multi-language | Detect query language, respond in same language |
| 🔄 Re-ingestion | Re-process documents when chunking strategy changes |
| 📤 Export | Export chat history as PDF or Markdown |
| 🧩 Plugin system | Connect Google Drive / Notion / Confluence as doc sources |
| 🔍 Hybrid search | Combine BM25 keyword search + vector search for better recall |

---

*Generated spec — ready for AI-assisted vibe coding. All services are containerized, all secrets are environment-driven, and each layer has clear interfaces for independent development.*
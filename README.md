# QuizPulse AI – Live AI Quiz Engine for Classrooms

QuizPulse AI is a full-stack, real-time classroom quiz platform powered by AI. Teachers generate structured quizzes from topics or uploaded PDFs, host live synchronized quiz rooms via room codes or QR codes, track live participation and leaderboards, and receive AI-driven learning gap insights after each session.

## Architecture Overview

```
+-----------------------+       REST API (JWT)        +-----------------------+
|   Next.js Frontend    | --------------------------> |   FastAPI Backend     |
|  (React, TypeScript,  |                             |  (Python, Pydantic,   |
|  Tailwind, Recharts)  | <-------------------------- |  Gemini/Claude AI)    |
+-----------------------+      JSON / Analytics       +-----------------------+
            |                                                     |
            | Supabase Realtime (WebSockets)                      | Service Role Client
            v                                                     v
+-----------------------------------------------------------------------------+
|                        Supabase (PostgreSQL + Auth + RLS)                   |
+-----------------------------------------------------------------------------+
```

## Quick Start

### 1. Database Setup (Supabase)
1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard.
3. Paste and run `database/schema.sql`.
4. Copy your **Project URL**, **anon public key**, and **service_role secret key** from **Project Settings -> API**.

### 2. Backend Setup (FastAPI)
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your Supabase and AI API keys
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
API docs available at `http://localhost:8000/docs`.

### 3. Frontend Setup (Next.js)
```bash
cd frontend
npm install
cp .env.local.example .env.local
# Edit frontend/.env.local with your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```
App available at `http://localhost:3000`.

### 4. Running Tests
```bash
cd backend
pytest -v
```

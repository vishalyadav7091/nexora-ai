# Nexora

Nexora is a personal AI workspace with streamed Groq chat, Supabase conversation and PDF knowledge storage, and browser read-aloud. Ollama settings are retained for a future local model option.

## One-time setup

## Features

- Streamed assistant chat with saved conversation history.
- Rename, search, and delete conversations.
- Upload text-based PDFs; Nexora extracts pages, chunks the text, ranks relevant passages, and supplies them to chat with page citations.
- Record a voice message; Groq Whisper transcribes it into the composer before you send it.
- Read assistant replies aloud manually or turn on automatic voice replies using browser speech synthesis.
- Use safe local tools: `/calc 2 * (3 + 4)`, `/time`, and `/help`.
- Groq is the current LLM provider; the API key stays in the backend.

## Setup

### 1. Supabase
1. Create a project at supabase.com
2. SQL Editor -> New query -> paste `backend/schema.sql` -> Run
3. Project Settings -> API: copy the **Project URL** and the **service_role** (or "secret") key

### 2. backend/.env
Copy `backend/.env.example` to `backend/.env` and set:
- `NEXORA_API_KEY` (your Groq API key)
- `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`

Groq is the active provider, using `openai/gpt-oss-20b`. Ollama settings stay in the file for a future switch with `NEXORA_PROVIDER=ollama`.

Assistant replies have a **Read aloud** control that uses your browser's built-in speech synthesis. Microphone recordings are transcribed by Groq Whisper.

The service key stays in the backend only. Never put it in the frontend.

## Deploy from GitHub

The root `Dockerfile` packages the React frontend and FastAPI backend into one same-origin service. `render.yaml` is a Render Blueprint for this setup. The hosted app is password-protected: set a strong `NEXORA_ACCESS_PASSWORD` during Blueprint setup, along with `NEXORA_API_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_KEY`. Keep those values in Render's secret environment settings, not in GitHub. After the first deployment completes, Render shows the public service URL; enter the access password on the Nexora unlock screen.

To deploy, open [Render Blueprints](https://dashboard.render.com/blueprints), connect the `vishalyadav7091/nexora-ai` GitHub repo, and create the Blueprint. Render prompts for the four secret values during setup. The free web service can sleep while idle and take a little longer to wake on the next visit.

## Run

Double-click `start.bat`, then open http://localhost:5173

### Run with Docker

1. Make sure Docker Desktop is running and `backend/.env` contains the Groq key and Supabase settings.
2. Double-click `docker-up.bat`, or run `docker compose up --build -d` from this folder.
3. Open http://localhost:8080. Nginx serves the UI and proxies chat/API requests to the backend, including streamed replies.
4. Stop the containers with `docker-down.bat` or `docker compose down`.

The backend secret file is excluded from Docker build contexts and supplied to the backend container at runtime. The local Ollama option is preserved; if enabled inside Docker, set `NEXORA_LOCAL_BASE_URL=http://host.docker.internal:11434/v1` to reach Ollama running on Windows.

Manual start:
```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
```
cd frontend
npm install
npm run dev
```

## Data and voice

- Messages and extracted PDF text chunks are stored in your Supabase project. Raw PDF file bytes are not stored by this app.
- Chat prompts and relevant PDF excerpts are sent to Groq for response generation.
- When you record a voice message, its audio is sent to Groq Whisper for transcription. The transcript is placed in the composer; you choose when to send it as a chat prompt.
- Read-aloud uses browser speech synthesis.

## Structure

```
backend/
  main.py       API: /health /chat /conversations
  db.py         Supabase access (Personal Data Layer)
  schema.sql    tables (run once in Supabase)
frontend/src
  App.tsx, lib/api.ts, lib/useConversations.ts, components/
```\n

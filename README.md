# AI Study Copilot

**Your notes in. Your study plan out.**

An AI-powered personalized learning and revision platform for college and MCA students, built with the **MERN stack** (MongoDB, Express.js, React + Vite, Node.js) and the **Google Gemini API**.

---

## Features

- **Authentication & User Isolation**: JWT + `bcrypt` password hashing, protected backend & frontend routes, per-user MongoDB ownership.
- **My Materials**: Upload text-based `.pdf`, `.docx`, and `.pptx` notes with Multer validation, automatic text extraction, and chunking (`DocumentChunk`).
- **AI Study Room**: Explain topics in **Beginner**, **Exam-ready**, or **Deep dive** mode in **English** or **Hinglish** using Gemini Flash.
- **Ask My Notes (RAG)**: Hybrid cosine-similarity + keyword chunk retrieval with source file & page citations, plus explicit **"Not found in your uploaded notes"** grounding.
- **Notes Summarizer**: Generate Short, Detailed, Unit-wise, Key Definitions, Exam Revision Notes, and Topic Breakdowns with Copy & Markdown download.
- **Important Question Generator**: Short-answer, Long-answer, Definition, Conceptual, and Exam-oriented written questions with expandable answer outlines.
- **Flashcard Generator**: Generate, flip, shuffle, save, and rate cards (`Easy` / `Difficult`) with a *Revisit Difficult* filter.
- **Study & Exam Planner**: Track exam countdowns, set daily study hours, generate realistic balanced weekly revision plans, check off tasks, and reschedule incomplete tasks.
- **Progress & History**: Real topic confidence ratings, weekly study hours chart, and session history (with honest empty states when no activity exists yet).

---

## Prerequisites

- **Node.js** v18+ (tested on Node v20)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI
- **Google Gemini API Key** (free tier from Google AI Studio)

---

## Setup & Run Locally

### 1. Configure Backend (`server/`)

```powershell
cd C:\Users\HP\.gemini\antigravity\scratch\ai-study-copilot\server
npm install
```

Update `server/.env` (see `server/.env.example` for reference):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/ai-study-copilot
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
GEMINI_EMBEDDING_MODEL=text-embedding-004
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-20b
MAX_FILE_SIZE_MB=15
```

Start the backend:

```powershell
npm run dev
```

Health check: `http://localhost:5000/api/health`

### 2. Configure & Run Frontend (`client/`)

Open a second terminal:

```powershell
cd C:\Users\HP\.gemini\antigravity\scratch\ai-study-copilot\client
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

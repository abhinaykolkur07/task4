# Gradeline — Assessment & Testing Module

A full-stack assessment platform: quiz builder, practice tests, timed exams,
auto-grading, and a performance analytics dashboard.

## Stack
- **Backend:** Node.js, Express, SQLite (better-sqlite3)
- **Frontend:** React (Vite), Tailwind CSS, Recharts

## Project layout
```
assessment-platform/
  backend/     Express API + SQLite database (auto-created on first run)
  frontend/    React app (Vite dev server proxies /api to the backend)
```

## Running it locally

### 1. Backend
```bash
cd backend
npm install
npm start          # runs on http://localhost:4000
```
The SQLite database file (`assessment.db`) is created automatically on first run.

### 2. Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev         # runs on http://localhost:5173
```
Open http://localhost:5173. The dev server proxies `/api/*` requests to the
backend at `localhost:4000` (see `vite.config.js`).

To build for production:
```bash
npm run build        # outputs to frontend/dist
```

## How to use it
- Use the role switcher in the top-right of the nav to flip between
  **Student** and **Instructor** views (no login system — this is a
  functional prototype, so identity is just a generated local ID + name
  stored in your browser).
- **As an instructor:** go to *Manage Quizzes → New quiz*. Add questions
  (MCQ, multiple-select, true/false, or fill-in-the-blank), mark correct
  answers, set duration/passing %/marks, then **Publish**.
- **As a student:** go to *Assessments*, start a quiz/practice test/exam.
  Answers autosave as you go; exams auto-submit when the timer hits zero.
  After submitting you get an instantly graded result with a
  pass/fail stamp, per-question breakdown, and a downloadable report.
- **Performance** shows score trends, subject/topic breakdowns, and
  weak-topic flags, computed from all of a student's graded attempts.

## API overview
| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/quizzes` | list / create quizzes |
| GET/PUT/DELETE | `/quizzes/:id` | read / edit / delete a quiz |
| PATCH | `/quizzes/:id/publish` | publish or unpublish |
| POST | `/attempts/start` | start or resume an attempt |
| PATCH | `/attempts/:id/save` | autosave in-progress answers |
| POST | `/attempts/:id/submit` | manual submit + auto-grade |
| POST | `/attempts/:id/auto-submit` | timeout submit + auto-grade |
| GET | `/attempts?studentId=&quizId=` | attempt history |
| GET | `/results/:studentId` | all graded results for a student |
| GET | `/results/attempt/:attemptId` | detailed single result |
| GET | `/performance/:studentId` | analytics: scores, trends, weak topics |

## Notes / next steps
This covers Tasks 1–5 from the Module 5 spec (quiz generation, practice
tests, exam simulation, auto grading, performance analysis) as a working
prototype. Not yet included, as flagged as future work in the spec: real
authentication/roles, AI-generated quizzes, adaptive testing, a shared
question bank, and proctoring.

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const db = new Database(path.join(__dirname, "assessment.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS quizzes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  instructions TEXT,
  type TEXT NOT NULL DEFAULT 'quiz',           -- quiz | practice | exam
  duration_minutes INTEGER DEFAULT 20,
  total_marks INTEGER DEFAULT 0,
  passing_percentage INTEGER DEFAULT 40,
  randomize_questions INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 0,              -- 0 = unlimited (practice)
  status TEXT NOT NULL DEFAULT 'draft',        -- draft | published
  scheduled_start TEXT,
  scheduled_end TEXT,
  subject TEXT,
  topic TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL,                 -- mcq | multi_select | true_false | fill_blank
  marks INTEGER NOT NULL DEFAULT 1,
  explanation TEXT,
  order_index INTEGER DEFAULT 0,
  correct_text TEXT                              -- for fill_blank
);

CREATE TABLE IF NOT EXISTS options (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0,
  order_index INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  student_name TEXT,
  mode TEXT NOT NULL,                           -- practice | exam
  status TEXT NOT NULL DEFAULT 'in_progress',   -- in_progress | submitted | auto_submitted
  answers TEXT NOT NULL DEFAULT '{}',           -- JSON: {questionId: [optionIds] | text}
  started_at TEXT DEFAULT CURRENT_TIMESTAMP,
  submitted_at TEXT
);

CREATE TABLE IF NOT EXISTS results (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  quiz_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  total_marks INTEGER NOT NULL,
  obtained_marks INTEGER NOT NULL,
  percentage REAL NOT NULL,
  passed INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  incorrect_count INTEGER NOT NULL,
  breakdown TEXT NOT NULL DEFAULT '[]',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_questions_quiz ON questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_options_question ON options(question_id);
CREATE INDEX IF NOT EXISTS idx_attempts_quiz ON attempts(quiz_id);
CREATE INDEX IF NOT EXISTS idx_attempts_student ON attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_results_student ON results(student_id);
`);

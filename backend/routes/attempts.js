import { Router } from "express";
import { nanoid } from "nanoid";
import { db } from "../db.js";
import { gradeAttempt } from "../grading.js";

const router = Router();

function studentFacingQuiz(quizId) {
  const quiz = db.prepare(`SELECT * FROM quizzes WHERE id = ?`).get(quizId);
  if (!quiz) return null;
  let questions = db
    .prepare(`SELECT id, question_text, question_type, marks, order_index FROM questions WHERE quiz_id = ? ORDER BY order_index`)
    .all(quizId)
    .map((q) => ({
      ...q,
      options: db
        .prepare(`SELECT id, option_text FROM options WHERE question_id = ? ORDER BY order_index`)
        .all(q.id),
    }));
  if (quiz.randomize_questions) {
    questions = [...questions].sort(() => Math.random() - 0.5);
  }
  return { ...quiz, questions };
}

// POST /attempts/start  { quizId, studentId, studentName, mode: 'practice'|'exam' }
router.post("/start", (req, res) => {
  const { quizId, studentId, studentName, mode } = req.body;
  const quiz = db.prepare(`SELECT * FROM quizzes WHERE id = ?`).get(quizId);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  if (quiz.status !== "published") return res.status(400).json({ error: "Quiz is not published" });

  if (mode === "exam") {
    const now = new Date();
    if (quiz.scheduled_start && now < new Date(quiz.scheduled_start)) {
      return res.status(403).json({ error: "This exam has not started yet" });
    }
    if (quiz.scheduled_end && now > new Date(quiz.scheduled_end)) {
      return res.status(403).json({ error: "This exam window has closed" });
    }
  }

  if (quiz.max_attempts > 0) {
    const used = db
      .prepare(`SELECT COUNT(*) c FROM attempts WHERE quiz_id=? AND student_id=? AND status != 'in_progress'`)
      .get(quizId, studentId).c;
    if (used >= quiz.max_attempts) {
      return res.status(403).json({ error: "No attempts remaining for this assessment" });
    }
  }

  // Reuse an in-progress attempt if one exists (resume)
  const existing = db
    .prepare(`SELECT * FROM attempts WHERE quiz_id=? AND student_id=? AND status='in_progress' ORDER BY started_at DESC LIMIT 1`)
    .get(quizId, studentId);

  let attempt = existing;
  if (!attempt) {
    const id = nanoid(12);
    db.prepare(`
      INSERT INTO attempts (id, quiz_id, student_id, student_name, mode, status, answers)
      VALUES (?, ?, ?, ?, ?, 'in_progress', '{}')
    `).run(id, quizId, studentId, studentName || "Student", mode);
    attempt = db.prepare(`SELECT * FROM attempts WHERE id = ?`).get(id);
  }

  res.json({ attempt, quiz: studentFacingQuiz(quizId) });
});

// PATCH /attempts/:id/save  { answers }  -- autosave, no grading
router.patch("/:id/save", (req, res) => {
  const attempt = db.prepare(`SELECT * FROM attempts WHERE id = ?`).get(req.params.id);
  if (!attempt) return res.status(404).json({ error: "Attempt not found" });
  if (attempt.status !== "in_progress") return res.status(400).json({ error: "Attempt already submitted" });
  db.prepare(`UPDATE attempts SET answers = ? WHERE id = ?`).run(JSON.stringify(req.body.answers || {}), attempt.id);
  res.json({ ok: true });
});

function finalizeAttempt(attemptId, answers, autoSubmitted = false) {
  const attempt = db.prepare(`SELECT * FROM attempts WHERE id = ?`).get(attemptId);
  if (!attempt) return { error: "Attempt not found", code: 404 };
  if (attempt.status !== "in_progress") {
    const existingResult = db.prepare(`SELECT * FROM results WHERE attempt_id = ?`).get(attemptId);
    return { attempt, result: existingResult };
  }

  const finalAnswers = answers ?? JSON.parse(attempt.answers || "{}");
  const grade = gradeAttempt(attempt.quiz_id, finalAnswers);

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE attempts SET answers=?, status=?, submitted_at=CURRENT_TIMESTAMP WHERE id=?
    `).run(JSON.stringify(finalAnswers), autoSubmitted ? "auto_submitted" : "submitted", attemptId);

    const resultId = nanoid(12);
    db.prepare(`
      INSERT INTO results (id, attempt_id, quiz_id, student_id, total_marks, obtained_marks,
        percentage, passed, correct_count, incorrect_count, breakdown)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      resultId,
      attemptId,
      attempt.quiz_id,
      attempt.student_id,
      grade.totalMarks,
      grade.obtainedMarks,
      grade.percentage,
      grade.passed ? 1 : 0,
      grade.correctCount,
      grade.incorrectCount,
      JSON.stringify(grade.breakdown)
    );
  });
  tx();

  const updatedAttempt = db.prepare(`SELECT * FROM attempts WHERE id = ?`).get(attemptId);
  const result = db.prepare(`SELECT * FROM results WHERE attempt_id = ?`).get(attemptId);
  return { attempt: updatedAttempt, result };
}

// POST /attempts/:id/submit  { answers }  (practice or exam manual submit)
router.post("/:id/submit", (req, res) => {
  const out = finalizeAttempt(req.params.id, req.body.answers, false);
  if (out.error) return res.status(out.code).json({ error: out.error });
  res.json(out);
});

// POST /attempts/:id/auto-submit  (called on timeout, uses last autosaved answers)
router.post("/:id/auto-submit", (req, res) => {
  const out = finalizeAttempt(req.params.id, req.body.answers, true);
  if (out.error) return res.status(out.code).json({ error: out.error });
  res.json(out);
});

// GET /attempts/:id  full attempt + result if graded
router.get("/:id", (req, res) => {
  const attempt = db.prepare(`SELECT * FROM attempts WHERE id = ?`).get(req.params.id);
  if (!attempt) return res.status(404).json({ error: "Attempt not found" });
  const result = db.prepare(`SELECT * FROM results WHERE attempt_id = ?`).get(attempt.id);
  res.json({ attempt, result });
});

// GET /attempts?quizId=&studentId=   history / comparison
router.get("/", (req, res) => {
  const { quizId, studentId } = req.query;
  let sql = `SELECT a.*, r.percentage, r.passed, r.obtained_marks, r.total_marks
             FROM attempts a LEFT JOIN results r ON r.attempt_id = a.id WHERE 1=1`;
  const params = [];
  if (quizId) { sql += ` AND a.quiz_id = ?`; params.push(quizId); }
  if (studentId) { sql += ` AND a.student_id = ?`; params.push(studentId); }
  sql += ` ORDER BY a.started_at DESC`;
  res.json(db.prepare(sql).all(...params));
});

export default router;

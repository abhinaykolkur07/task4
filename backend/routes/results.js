import { Router } from "express";
import { db } from "../db.js";

const router = Router();

// GET /results/:studentId  -- all results for a student, most recent first
router.get("/:studentId", (req, res) => {
  const rows = db
    .prepare(`
      SELECT r.*, q.title as quiz_title, q.type as quiz_type, q.subject, q.topic, a.mode, a.submitted_at
      FROM results r
      JOIN quizzes q ON q.id = r.quiz_id
      JOIN attempts a ON a.id = r.attempt_id
      WHERE r.student_id = ?
      ORDER BY r.created_at DESC
    `)
    .all(req.params.studentId);
  res.json(rows.map((r) => ({ ...r, breakdown: JSON.parse(r.breakdown) })));
});

// GET /results/attempt/:attemptId  -- detailed single result with breakdown + downloadable report data
router.get("/attempt/:attemptId", (req, res) => {
  const result = db.prepare(`SELECT * FROM results WHERE attempt_id = ?`).get(req.params.attemptId);
  if (!result) return res.status(404).json({ error: "Result not found" });
  const quiz = db.prepare(`SELECT * FROM quizzes WHERE id = ?`).get(result.quiz_id);
  res.json({ ...result, breakdown: JSON.parse(result.breakdown), quiz });
});

export default router;

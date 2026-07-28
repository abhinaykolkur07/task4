import { Router } from "express";
import { nanoid } from "nanoid";
import { db } from "../db.js";

const router = Router();

function serializeQuiz(quizId, includeAnswers = false) {
  const quiz = db.prepare(`SELECT * FROM quizzes WHERE id = ?`).get(quizId);
  if (!quiz) return null;
  const questions = db
    .prepare(`SELECT * FROM questions WHERE quiz_id = ? ORDER BY order_index`)
    .all(quizId)
    .map((q) => {
      const options = db
        .prepare(`SELECT * FROM options WHERE question_id = ? ORDER BY order_index`)
        .all(q.id)
        .map((o) => (includeAnswers ? o : { id: o.id, option_text: o.option_text }));
      return includeAnswers ? { ...q, options } : { ...q, correct_text: undefined, options };
    });
  return { ...quiz, questions };
}

// GET /quizzes  (list, optional ?type=quiz|practice|exam&status=)
router.get("/", (req, res) => {
  const { type, status } = req.query;
  let sql = `SELECT * FROM quizzes WHERE 1=1`;
  const params = [];
  if (type) {
    sql += ` AND type = ?`;
    params.push(type);
  }
  if (status) {
    sql += ` AND status = ?`;
    params.push(status);
  }
  sql += ` ORDER BY updated_at DESC`;
  const quizzes = db.prepare(sql).all(...params);
  const withCounts = quizzes.map((q) => {
    const count = db
      .prepare(`SELECT COUNT(*) c FROM questions WHERE quiz_id = ?`)
      .get(q.id).c;
    return { ...q, question_count: count };
  });
  res.json(withCounts);
});

// GET /quizzes/:id  (instructor view w/ answers via ?answers=1)
router.get("/:id", (req, res) => {
  const includeAnswers = req.query.answers === "1";
  const quiz = serializeQuiz(req.params.id, includeAnswers);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  res.json(quiz);
});

// POST /quizzes  create quiz (with nested questions/options)
router.post("/", (req, res) => {
  const {
    title,
    description = "",
    instructions = "",
    type = "quiz",
    duration_minutes = 20,
    passing_percentage = 40,
    randomize_questions = false,
    max_attempts = 0,
    status = "draft",
    scheduled_start = null,
    scheduled_end = null,
    subject = "",
    topic = "",
    questions = [],
  } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }
  if (status === "published" && questions.length === 0) {
    return res.status(400).json({ error: "Cannot publish a quiz with no questions" });
  }

  const id = nanoid(10);
  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);

  const insertQuiz = db.prepare(`
    INSERT INTO quizzes (id, title, description, instructions, type, duration_minutes,
      total_marks, passing_percentage, randomize_questions, max_attempts, status,
      scheduled_start, scheduled_end, subject, topic)
    VALUES (@id, @title, @description, @instructions, @type, @duration_minutes,
      @total_marks, @passing_percentage, @randomize_questions, @max_attempts, @status,
      @scheduled_start, @scheduled_end, @subject, @topic)
  `);

  const insertQuestion = db.prepare(`
    INSERT INTO questions (id, quiz_id, question_text, question_type, marks, explanation, order_index, correct_text)
    VALUES (@id, @quiz_id, @question_text, @question_type, @marks, @explanation, @order_index, @correct_text)
  `);
  const insertOption = db.prepare(`
    INSERT INTO options (id, question_id, option_text, is_correct, order_index)
    VALUES (@id, @question_id, @option_text, @is_correct, @order_index)
  `);

  const tx = db.transaction(() => {
    insertQuiz.run({
      id,
      title: title.trim(),
      description,
      instructions,
      type,
      duration_minutes,
      total_marks: totalMarks,
      passing_percentage,
      randomize_questions: randomize_questions ? 1 : 0,
      max_attempts,
      status,
      scheduled_start,
      scheduled_end,
      subject,
      topic,
    });

    questions.forEach((q, i) => {
      const qId = nanoid(10);
      insertQuestion.run({
        id: qId,
        quiz_id: id,
        question_text: q.question_text,
        question_type: q.question_type,
        marks: Number(q.marks) || 1,
        explanation: q.explanation || "",
        order_index: i,
        correct_text: q.question_type === "fill_blank" ? q.correct_text || "" : null,
      });
      (q.options || []).forEach((o, j) => {
        insertOption.run({
          id: nanoid(10),
          question_id: qId,
          option_text: o.option_text,
          is_correct: o.is_correct ? 1 : 0,
          order_index: j,
        });
      });
    });
  });

  tx();
  res.status(201).json(serializeQuiz(id, true));
});

// PUT /quizzes/:id  full replace (edit quiz + questions)
router.put("/:id", (req, res) => {
  const existing = db.prepare(`SELECT * FROM quizzes WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Quiz not found" });

  const {
    title,
    description = "",
    instructions = "",
    type = existing.type,
    duration_minutes = existing.duration_minutes,
    passing_percentage = existing.passing_percentage,
    randomize_questions = false,
    max_attempts = existing.max_attempts,
    status = existing.status,
    scheduled_start = existing.scheduled_start,
    scheduled_end = existing.scheduled_end,
    subject = existing.subject,
    topic = existing.topic,
    questions = [],
  } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }
  if (status === "published" && questions.length === 0) {
    return res.status(400).json({ error: "Cannot publish a quiz with no questions" });
  }

  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE quizzes SET title=@title, description=@description, instructions=@instructions,
        type=@type, duration_minutes=@duration_minutes, total_marks=@total_marks,
        passing_percentage=@passing_percentage, randomize_questions=@randomize_questions,
        max_attempts=@max_attempts, status=@status, scheduled_start=@scheduled_start,
        scheduled_end=@scheduled_end, subject=@subject, topic=@topic, updated_at=CURRENT_TIMESTAMP
      WHERE id=@id
    `).run({
      id: req.params.id,
      title: title.trim(),
      description,
      instructions,
      type,
      duration_minutes,
      total_marks: totalMarks,
      passing_percentage,
      randomize_questions: randomize_questions ? 1 : 0,
      max_attempts,
      status,
      scheduled_start,
      scheduled_end,
      subject,
      topic,
    });

    // Replace questions/options wholesale (simplest correct approach)
    db.prepare(`DELETE FROM questions WHERE quiz_id = ?`).run(req.params.id);

    const insertQuestion = db.prepare(`
      INSERT INTO questions (id, quiz_id, question_text, question_type, marks, explanation, order_index, correct_text)
      VALUES (@id, @quiz_id, @question_text, @question_type, @marks, @explanation, @order_index, @correct_text)
    `);
    const insertOption = db.prepare(`
      INSERT INTO options (id, question_id, option_text, is_correct, order_index)
      VALUES (@id, @question_id, @option_text, @is_correct, @order_index)
    `);

    questions.forEach((q, i) => {
      const qId = nanoid(10);
      insertQuestion.run({
        id: qId,
        quiz_id: req.params.id,
        question_text: q.question_text,
        question_type: q.question_type,
        marks: Number(q.marks) || 1,
        explanation: q.explanation || "",
        order_index: i,
        correct_text: q.question_type === "fill_blank" ? q.correct_text || "" : null,
      });
      (q.options || []).forEach((o, j) => {
        insertOption.run({
          id: nanoid(10),
          question_id: qId,
          option_text: o.option_text,
          is_correct: o.is_correct ? 1 : 0,
          order_index: j,
        });
      });
    });
  });

  tx();
  res.json(serializeQuiz(req.params.id, true));
});

// DELETE /quizzes/:id
router.delete("/:id", (req, res) => {
  const existing = db.prepare(`SELECT id FROM quizzes WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Quiz not found" });
  db.prepare(`DELETE FROM quizzes WHERE id = ?`).run(req.params.id);
  res.json({ ok: true });
});

// PATCH /quizzes/:id/publish  { status: 'published' | 'draft' }
router.patch("/:id/publish", (req, res) => {
  const quiz = db.prepare(`SELECT * FROM quizzes WHERE id = ?`).get(req.params.id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  const qCount = db.prepare(`SELECT COUNT(*) c FROM questions WHERE quiz_id=?`).get(quiz.id).c;
  const status = req.body.status === "draft" ? "draft" : "published";
  if (status === "published" && qCount === 0) {
    return res.status(400).json({ error: "Add at least one question before publishing" });
  }
  db.prepare(`UPDATE quizzes SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(status, quiz.id);
  res.json(serializeQuiz(quiz.id, true));
});

export default router;

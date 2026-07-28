import { db } from "./db.js";

/**
 * Grades a submitted attempt against the correct answers stored for the quiz.
 * answers shape: { [questionId]: string[] (option ids) | string (fill_blank text) }
 */
export function gradeAttempt(quizId, answers) {
  const questions = db
    .prepare(`SELECT * FROM questions WHERE quiz_id = ? ORDER BY order_index`)
    .all(quizId);

  let totalMarks = 0;
  let obtainedMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  const breakdown = [];

  for (const q of questions) {
    totalMarks += q.marks;
    const given = answers[q.id];
    let isCorrect = false;

    if (q.question_type === "fill_blank") {
      const correct = (q.correct_text || "").trim().toLowerCase();
      const attempt = (given || "").toString().trim().toLowerCase();
      isCorrect = correct.length > 0 && attempt === correct;
    } else {
      // mcq | multi_select | true_false -> compare option id sets
      const options = db
        .prepare(`SELECT * FROM options WHERE question_id = ?`)
        .all(q.id);
      const correctIds = options.filter((o) => o.is_correct).map((o) => o.id).sort();
      const givenIds = Array.isArray(given) ? [...given].sort() : given ? [given] : [];
      isCorrect =
        correctIds.length > 0 &&
        correctIds.length === givenIds.length &&
        correctIds.every((id, i) => id === givenIds[i]);
    }

    if (isCorrect) {
      obtainedMarks += q.marks;
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }

    breakdown.push({
      questionId: q.id,
      questionText: q.question_text,
      marks: q.marks,
      isCorrect,
      given: given ?? null,
      explanation: q.explanation || null,
    });
  }

  const quiz = db.prepare(`SELECT * FROM quizzes WHERE id = ?`).get(quizId);
  const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 10000) / 100 : 0;
  const passed = percentage >= (quiz?.passing_percentage ?? 40);

  return { totalMarks, obtainedMarks, percentage, passed, correctCount, incorrectCount, breakdown };
}

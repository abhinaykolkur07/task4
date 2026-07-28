import { Router } from "express";
import { db } from "../db.js";

const router = Router();

// GET /performance/:studentId
router.get("/:studentId", (req, res) => {
  const { studentId } = req.params;

  const results = db
    .prepare(`
      SELECT r.*, q.title as quiz_title, q.subject, q.topic, q.type as quiz_type, a.submitted_at
      FROM results r
      JOIN quizzes q ON q.id = r.quiz_id
      JOIN attempts a ON a.id = r.attempt_id
      WHERE r.student_id = ?
      ORDER BY a.submitted_at ASC
    `)
    .all(studentId);

  if (results.length === 0) {
    return res.json({
      totalAttempts: 0,
      highestScore: 0,
      averageScore: 0,
      latestScore: 0,
      trend: [],
      subjectPerformance: [],
      topicPerformance: [],
      correctVsIncorrect: { correct: 0, incorrect: 0 },
      weakTopics: [],
    });
  }

  const percentages = results.map((r) => r.percentage);
  const totalAttempts = results.length;
  const highestScore = Math.max(...percentages);
  const averageScore = Math.round((percentages.reduce((a, b) => a + b, 0) / totalAttempts) * 100) / 100;
  const latestScore = results[results.length - 1].percentage;

  const trend = results.map((r) => ({
    date: r.submitted_at,
    quiz: r.quiz_title,
    percentage: r.percentage,
  }));

  const bySubject = {};
  const byTopic = {};
  let correct = 0;
  let incorrect = 0;

  for (const r of results) {
    correct += r.correct_count;
    incorrect += r.incorrect_count;
    const subj = r.subject || "General";
    const top = r.topic || "General";
    bySubject[subj] = bySubject[subj] || { total: 0, count: 0 };
    bySubject[subj].total += r.percentage;
    bySubject[subj].count += 1;
    byTopic[top] = byTopic[top] || { total: 0, count: 0 };
    byTopic[top].total += r.percentage;
    byTopic[top].count += 1;
  }

  const subjectPerformance = Object.entries(bySubject).map(([subject, v]) => ({
    subject,
    averagePercentage: Math.round((v.total / v.count) * 100) / 100,
    attempts: v.count,
  }));

  const topicPerformance = Object.entries(byTopic).map(([topic, v]) => ({
    topic,
    averagePercentage: Math.round((v.total / v.count) * 100) / 100,
    attempts: v.count,
  }));

  const weakTopics = topicPerformance
    .filter((t) => t.averagePercentage < 60)
    .sort((a, b) => a.averagePercentage - b.averagePercentage);

  res.json({
    totalAttempts,
    highestScore,
    averageScore,
    latestScore,
    trend,
    subjectPerformance,
    topicPerformance,
    correctVsIncorrect: { correct, incorrect },
    weakTopics,
  });
});

export default router;

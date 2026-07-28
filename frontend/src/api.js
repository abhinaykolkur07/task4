const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Quizzes
  listQuizzes: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/quizzes${qs ? `?${qs}` : ""}`);
  },
  getQuiz: (id, withAnswers = false) =>
    request(`/quizzes/${id}${withAnswers ? "?answers=1" : ""}`),
  createQuiz: (body) => request(`/quizzes`, { method: "POST", body: JSON.stringify(body) }),
  updateQuiz: (id, body) => request(`/quizzes/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteQuiz: (id) => request(`/quizzes/${id}`, { method: "DELETE" }),
  setPublish: (id, status) =>
    request(`/quizzes/${id}/publish`, { method: "PATCH", body: JSON.stringify({ status }) }),

  // Attempts
  startAttempt: (body) => request(`/attempts/start`, { method: "POST", body: JSON.stringify(body) }),
  saveAttempt: (id, answers) =>
    request(`/attempts/${id}/save`, { method: "PATCH", body: JSON.stringify({ answers }) }),
  submitAttempt: (id, answers) =>
    request(`/attempts/${id}/submit`, { method: "POST", body: JSON.stringify({ answers }) }),
  autoSubmitAttempt: (id, answers) =>
    request(`/attempts/${id}/auto-submit`, { method: "POST", body: JSON.stringify({ answers }) }),
  getAttempt: (id) => request(`/attempts/${id}`),
  listAttempts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/attempts${qs ? `?${qs}` : ""}`);
  },

  // Results
  resultsForStudent: (studentId) => request(`/results/${studentId}`),
  resultForAttempt: (attemptId) => request(`/results/attempt/${attemptId}`),

  // Performance
  performance: (studentId) => request(`/performance/${studentId}`),
};

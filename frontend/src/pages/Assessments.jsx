import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../UserContext.jsx";
import { api } from "../api.js";

const TABS = [
  { key: "quiz", label: "Quizzes" },
  { key: "practice", label: "Practice tests" },
  { key: "exam", label: "Exams" },
];

export default function Assessments() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [tab, setTab] = useState("quiz");
  const [quizzes, setQuizzes] = useState([]);
  const [starting, setStarting] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.listQuizzes({ status: "published", type: tab }).then(setQuizzes);
  }, [tab]);

  async function start(quiz) {
    setError("");
    setStarting(quiz.id);
    try {
      const mode = quiz.type === "exam" ? "exam" : "practice";
      const { attempt } = await api.startAttempt({
        quizId: quiz.id,
        studentId: user.id,
        studentName: user.name,
        mode,
      });
      navigate(`/take/${attempt.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setStarting(null);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow mb-2">Assessments</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Pick something to attempt</h1>
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors ${
              tab === t.key ? "bg-ink text-paper border-ink" : "border-paper-line text-graphite hover:border-ink-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="text-alert text-sm bg-alert-light rounded-sm p-3">{error}</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {quizzes.map((q) => (
          <div key={q.id} className="ruled-card p-5 flex flex-col gap-3">
            <div>
              <span className="eyebrow">{q.subject || "General"} {q.topic ? `· ${q.topic}` : ""}</span>
              <h3 className="font-display font-semibold text-lg leading-snug mt-1">{q.title}</h3>
            </div>
            <p className="text-sm text-graphite line-clamp-2 min-h-[2.5rem]">{q.description}</p>
            <div className="flex items-center gap-4 text-xs font-mono text-graphite">
              <span>{q.question_count} questions</span>
              <span>{q.total_marks} marks</span>
              <span>{q.duration_minutes} min</span>
              {q.max_attempts > 0 && <span>{q.max_attempts} attempt cap</span>}
            </div>
            {q.type === "exam" && (q.scheduled_start || q.scheduled_end) && (
              <p className="text-xs text-amber font-medium">
                Window: {q.scheduled_start ? new Date(q.scheduled_start).toLocaleString() : "open"} —{" "}
                {q.scheduled_end ? new Date(q.scheduled_end).toLocaleString() : "open"}
              </p>
            )}
            <div className="torn-divider -mx-5" />
            <button
              onClick={() => start(q)}
              disabled={starting === q.id}
              className="self-start px-4 py-2 text-sm font-medium rounded-sm bg-ink text-paper hover:bg-ink-600 disabled:opacity-50"
            >
              {starting === q.id ? "Starting…" : q.type === "exam" ? "Begin exam" : "Start"}
            </button>
          </div>
        ))}
        {quizzes.length === 0 && <p className="text-sm text-graphite">Nothing published in this category yet.</p>}
      </div>
    </div>
  );
}

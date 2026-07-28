import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

const TYPE_LABEL = { quiz: "Quiz", practice: "Practice test", exam: "Exam" };

export default function ManageQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    api
      .listQuizzes()
      .then(setQuizzes)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = quizzes.filter((q) => filter === "all" || q.status === filter);

  async function togglePublish(q) {
    try {
      await api.setPublish(q.id, q.status === "published" ? "draft" : "published");
      load();
    } catch (e) {
      alert(e.message);
    }
  }

  async function remove(q) {
    if (!confirm(`Delete "${q.title}"? This can't be undone.`)) return;
    await api.deleteQuiz(q.id);
    load();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Quiz management</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Your assessments</h1>
        </div>
        <Link
          to="/manage/new"
          className="inline-flex items-center justify-center px-5 py-2.5 bg-ink text-paper rounded-sm font-medium text-sm hover:bg-ink-600 transition-colors"
        >
          + New quiz
        </Link>
      </div>

      <div className="flex gap-2">
        {["all", "draft", "published"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-sm font-medium rounded-full border transition-colors ${
              filter === f
                ? "bg-ink text-paper border-ink"
                : "border-paper-line text-graphite hover:border-ink-300"
            }`}
          >
            {f === "all" ? "All" : f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {error && <p className="text-alert text-sm">{error}</p>}
      {loading && <p className="text-sm text-graphite">Loading assessments…</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((q) => (
          <div key={q.id} className="ruled-card p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="eyebrow">{TYPE_LABEL[q.type] || q.type}</span>
                <h3 className="font-display font-semibold text-lg leading-snug mt-1">{q.title}</h3>
              </div>
              <span
                className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${
                  q.status === "published" ? "bg-correct-light text-correct" : "bg-amber-light text-amber"
                }`}
              >
                {q.status}
              </span>
            </div>
            <p className="text-sm text-graphite line-clamp-2 min-h-[2.5rem]">
              {q.description || "No description yet."}
            </p>
            <div className="flex items-center gap-4 text-xs font-mono text-graphite">
              <span>{q.question_count} questions</span>
              <span>{q.total_marks} marks</span>
              <span>{q.duration_minutes} min</span>
            </div>
            <div className="torn-divider -mx-5" />
            <div className="flex items-center gap-2 pt-1">
              <Link
                to={`/manage/${q.id}/edit`}
                className="text-sm font-medium px-3 py-1.5 rounded-sm border border-paper-line hover:border-ink-300"
              >
                Edit
              </Link>
              <Link
                to={`/manage/${q.id}/preview`}
                className="text-sm font-medium px-3 py-1.5 rounded-sm border border-paper-line hover:border-ink-300"
              >
                Preview
              </Link>
              <button
                onClick={() => togglePublish(q)}
                className="text-sm font-medium px-3 py-1.5 rounded-sm border border-paper-line hover:border-ink-300"
              >
                {q.status === "published" ? "Unpublish" : "Publish"}
              </button>
              <button
                onClick={() => remove(q)}
                className="ml-auto text-sm font-medium px-3 py-1.5 rounded-sm text-alert hover:bg-alert-light"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {!loading && filtered.length === 0 && (
          <p className="text-sm text-graphite">No assessments match this filter.</p>
        )}
      </div>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "../UserContext.jsx";
import { api } from "../api.js";

export default function Overview() {
  const { user } = useUser();
  return user.role === "instructor" ? <InstructorOverview /> : <StudentOverview />;
}

function StudentOverview() {
  const { user } = useUser();
  const [perf, setPerf] = useState(null);
  const [quizzes, setQuizzes] = useState([]);

  useEffect(() => {
    api.performance(user.id).then(setPerf);
    api.listQuizzes({ status: "published" }).then(setQuizzes);
  }, [user.id]);

  return (
    <div className="space-y-10">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Good to see you</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight">
            Hello, {user.name.split(" ")[0]}.
          </h1>
          <p className="text-graphite mt-2 max-w-lg">
            Here's where things stand. Pick up a scheduled exam, keep practicing, or check how your
            scores are trending.
          </p>
        </div>
        <Link
          to="/assessments"
          className="shrink-0 inline-flex items-center justify-center px-5 py-2.5 bg-ink text-paper rounded-sm font-medium text-sm hover:bg-ink-600 transition-colors"
        >
          Browse assessments →
        </Link>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Attempts" value={perf?.totalAttempts ?? "—"} />
        <StatCard label="Highest score" value={perf ? `${perf.highestScore}%` : "—"} accent="correct" />
        <StatCard label="Average score" value={perf ? `${perf.averageScore}%` : "—"} />
        <StatCard label="Latest score" value={perf ? `${perf.latestScore}%` : "—"} accent="amber" />
      </section>

      {perf?.weakTopics?.length > 0 && (
        <section className="ruled-card p-6">
          <p className="eyebrow mb-3 text-alert">Needs attention</p>
          <div className="flex flex-wrap gap-2">
            {perf.weakTopics.map((t) => (
              <span
                key={t.topic}
                className="px-3 py-1.5 bg-alert-light text-alert text-sm rounded-full font-medium"
              >
                {t.topic} · {t.averagePercentage}%
              </span>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-xl font-semibold">Available now</h2>
          <Link to="/assessments" className="text-sm font-medium text-ink-500 hover:text-ink">
            View all
          </Link>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {quizzes.slice(0, 4).map((q) => (
            <Link
              key={q.id}
              to="/assessments"
              className="ruled-card p-5 flex flex-col gap-2 hover:-translate-y-0.5 transition-transform"
            >
              <div className="flex items-center justify-between">
                <span className="eyebrow">{q.type}</span>
                <span className="text-xs font-mono text-graphite">{q.duration_minutes} min</span>
              </div>
              <h3 className="font-display font-semibold text-lg leading-snug">{q.title}</h3>
              <p className="text-sm text-graphite line-clamp-2">{q.description}</p>
            </Link>
          ))}
          {quizzes.length === 0 && (
            <p className="text-sm text-graphite">No published assessments yet — check back soon.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function InstructorOverview() {
  const [quizzes, setQuizzes] = useState([]);

  useEffect(() => {
    api.listQuizzes().then(setQuizzes);
  }, []);

  const published = quizzes.filter((q) => q.status === "published").length;
  const drafts = quizzes.filter((q) => q.status === "draft").length;
  const totalQuestions = quizzes.reduce((s, q) => s + (q.question_count || 0), 0);

  return (
    <div className="space-y-10">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Instructor console</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight">Assessment desk</h1>
          <p className="text-graphite mt-2 max-w-lg">
            Build quizzes, schedule exams, and watch how the class is doing — all in one place.
          </p>
        </div>
        <Link
          to="/manage/new"
          className="shrink-0 inline-flex items-center justify-center px-5 py-2.5 bg-ink text-paper rounded-sm font-medium text-sm hover:bg-ink-600 transition-colors"
        >
          + New quiz
        </Link>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total assessments" value={quizzes.length} />
        <StatCard label="Published" value={published} accent="correct" />
        <StatCard label="Drafts" value={drafts} accent="amber" />
        <StatCard label="Questions authored" value={totalQuestions} />
      </section>

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-xl font-semibold">Recently updated</h2>
          <Link to="/manage" className="text-sm font-medium text-ink-500 hover:text-ink">
            Manage all
          </Link>
        </div>
        <div className="ruled-card divide-y divide-paper-line">
          {quizzes.slice(0, 6).map((q) => (
            <Link
              key={q.id}
              to={`/manage/${q.id}/edit`}
              className="flex items-center justify-between px-5 py-4 hover:bg-paper-dim transition-colors"
            >
              <div>
                <p className="font-medium">{q.title}</p>
                <p className="text-xs text-graphite mt-0.5">
                  {q.question_count} questions · {q.total_marks} marks
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  q.status === "published" ? "bg-correct-light text-correct" : "bg-amber-light text-amber"
                }`}
              >
                {q.status}
              </span>
            </Link>
          ))}
          {quizzes.length === 0 && (
            <p className="text-sm text-graphite px-5 py-6">
              Nothing here yet.{" "}
              <Link to="/manage/new" className="underline font-medium">
                Create your first quiz
              </Link>
              .
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  const accentClass =
    accent === "correct" ? "text-correct" : accent === "amber" ? "text-amber" : "text-ink";
  return (
    <div className="ruled-card p-5">
      <p className="eyebrow mb-2">{label}</p>
      <p className={`font-display text-3xl font-semibold tabular ${accentClass}`}>{value}</p>
    </div>
  );
}

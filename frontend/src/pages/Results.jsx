import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "../UserContext.jsx";
import { api } from "../api.js";

export default function Results() {
  const { user } = useUser();
  const [results, setResults] = useState([]);

  useEffect(() => {
    api.resultsForStudent(user.id).then(setResults);
  }, [user.id]);

  // group by quiz for "compare previous attempts"
  const byQuiz = results.reduce((acc, r) => {
    (acc[r.quiz_title] ||= []).push(r);
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow mb-2">Results</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Your attempt history</h1>
      </div>

      {Object.keys(byQuiz).length === 0 && (
        <p className="text-sm text-graphite">
          No attempts yet.{" "}
          <Link to="/assessments" className="underline font-medium">
            Take an assessment
          </Link>{" "}
          to see results here.
        </p>
      )}

      <div className="space-y-6">
        {Object.entries(byQuiz).map(([title, attempts]) => (
          <div key={title} className="ruled-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-lg">{title}</h3>
              <span className="text-xs text-graphite font-mono">{attempts.length} attempt(s)</span>
            </div>
            <div className="space-y-2">
              {attempts.map((r) => (
                <Link
                  key={r.id}
                  to={`/result/${r.attempt_id}`}
                  className="flex items-center justify-between px-3 py-2.5 rounded-sm hover:bg-paper-dim transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        r.passed ? "bg-correct-light text-correct" : "bg-alert-light text-alert"
                      }`}
                    >
                      {r.passed ? "Pass" : "Fail"}
                    </span>
                    <span className="text-sm text-graphite">
                      {r.submitted_at ? new Date(r.submitted_at.replace(" ", "T") + "Z").toLocaleString() : "—"}
                    </span>
                    <span className="text-xs uppercase tracking-wide text-graphite">{r.mode}</span>
                  </div>
                  <span className="font-mono text-sm tabular font-semibold">
                    {r.obtained_marks}/{r.total_marks} · {r.percentage}%
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

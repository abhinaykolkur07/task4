import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function QuizPreview() {
  const { id } = useParams();
  const [quiz, setQuiz] = useState(null);

  useEffect(() => {
    api.getQuiz(id, true).then(setQuiz);
  }, [id]);

  if (!quiz) return <p className="text-graphite text-sm">Loading preview…</p>;

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="flex items-center justify-between">
        <Link to="/manage" className="text-sm font-medium text-ink-500 hover:text-ink">
          ← Back to manage
        </Link>
        <span className="eyebrow">Preview · instructor view (answers revealed)</span>
      </div>

      <div className="ruled-card p-8">
        <p className="eyebrow mb-2">{quiz.type}</p>
        <h1 className="font-display text-3xl font-semibold mb-3">{quiz.title}</h1>
        <p className="text-graphite mb-4">{quiz.description}</p>
        <div className="flex gap-6 text-sm font-mono text-graphite">
          <span>{quiz.duration_minutes} min</span>
          <span>{quiz.total_marks} marks</span>
          <span>Pass at {quiz.passing_percentage}%</span>
        </div>
        {quiz.instructions && (
          <div className="mt-4 bg-paper-dim rounded-sm p-4 text-sm">{quiz.instructions}</div>
        )}
      </div>

      <div className="space-y-4">
        {quiz.questions.map((q, i) => (
          <div key={q.id} className="ruled-card p-5">
            <div className="flex justify-between items-start mb-3">
              <p className="font-medium">
                <span className="text-graphite mr-2">{i + 1}.</span>
                {q.question_text}
              </p>
              <span className="text-xs font-mono text-graphite shrink-0 ml-3">{q.marks} pt</span>
            </div>
            {q.question_type === "fill_blank" ? (
              <p className="text-sm">
                Correct answer:{" "}
                <span className="font-mono bg-correct-light text-correct px-2 py-0.5 rounded-sm">
                  {q.correct_text}
                </span>
              </p>
            ) : (
              <div className="space-y-1.5">
                {q.options.map((o) => (
                  <div
                    key={o.id}
                    className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-sm ${
                      o.is_correct ? "bg-correct-light text-correct font-medium" : "text-graphite"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${o.is_correct ? "bg-correct" : "bg-ink-200"}`} />
                    {o.option_text}
                  </div>
                ))}
              </div>
            )}
            {q.explanation && <p className="text-xs text-graphite mt-3 italic">Explanation: {q.explanation}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

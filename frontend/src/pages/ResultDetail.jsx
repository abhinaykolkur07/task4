import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import StampBadge from "../components/StampBadge.jsx";

export default function ResultDetail() {
  const { attemptId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.resultForAttempt(attemptId).then(setData).catch((e) => setError(e.message));
  }, [attemptId]);

  if (error) return <p className="text-alert text-sm">{error}</p>;
  if (!data) return <p className="text-sm text-graphite">Loading result…</p>;

  function downloadReport() {
    const lines = [
      `Assessment report — ${data.quiz.title}`,
      `Score: ${data.obtained_marks}/${data.total_marks} (${data.percentage}%)`,
      `Result: ${data.passed ? "PASS" : "FAIL"}`,
      `Correct: ${data.correct_count}  Incorrect: ${data.incorrect_count}`,
      "",
      "Breakdown:",
      ...data.breakdown.map(
        (b, i) => `${i + 1}. [${b.isCorrect ? "✓" : "✗"}] (${b.marks} pt) ${b.questionText}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.quiz.title.replace(/\s+/g, "_")}_report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div className="ruled-card p-8 flex flex-col md:flex-row items-center gap-8">
        <StampBadge passed={Boolean(data.passed)} percentage={data.percentage} />
        <div className="flex-1 text-center md:text-left">
          <p className="eyebrow mb-1">{data.quiz.title}</p>
          <h1 className="font-display text-2xl font-semibold mb-2">
            {data.obtained_marks} / {data.total_marks} marks
          </h1>
          <p className="text-sm text-graphite">
            {data.correct_count} correct · {data.incorrect_count} incorrect · pass mark{" "}
            {data.quiz.passing_percentage}%
          </p>
          <div className="flex gap-3 mt-4 justify-center md:justify-start">
            <button
              onClick={downloadReport}
              className="px-4 py-2 text-sm font-medium rounded-sm border border-paper-line hover:border-ink-300"
            >
              Download report
            </button>
            <Link
              to="/assessments"
              className="px-4 py-2 text-sm font-medium rounded-sm bg-ink text-paper hover:bg-ink-600"
            >
              Back to assessments
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <p className="eyebrow">Answer breakdown</p>
        {data.breakdown.map((b, i) => (
          <div
            key={b.questionId}
            className={`ruled-card p-4 border-l-4 ${b.isCorrect ? "border-l-correct" : "border-l-alert"}`}
          >
            <div className="flex justify-between items-start gap-3">
              <p className="text-sm font-medium">
                <span className="text-graphite mr-2">{i + 1}.</span>
                {b.questionText}
              </p>
              <span
                className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-full ${
                  b.isCorrect ? "bg-correct-light text-correct" : "bg-alert-light text-alert"
                }`}
              >
                {b.isCorrect ? `+${b.marks}` : "0"} pt
              </span>
            </div>
            {b.explanation && <p className="text-xs text-graphite mt-2 italic">{b.explanation}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

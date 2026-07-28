import React, { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function TakeAssessment() {
  const { id: attemptId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [saveState, setSaveState] = useState("saved"); // saved | saving | dirty
  const autosaveTimer = useRef(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    api.getAttempt(attemptId).then(async ({ attempt }) => {
      setAttempt(attempt);
      if (attempt.status !== "in_progress") {
        navigate(`/result/${attemptId}`, { replace: true });
        return;
      }
      const q = await api.getQuiz(attempt.quiz_id);
      setQuiz(q);
      setAnswers(JSON.parse(attempt.answers || "{}"));

      const startedAt = new Date(attempt.started_at.replace(" ", "T") + "Z").getTime();
      const deadline = startedAt + q.duration_minutes * 60 * 1000;
      const remaining = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setSecondsLeft(remaining);
    });
  }, [attemptId, navigate]);

  const doSubmit = useCallback(
    async (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        const fn = auto ? api.autoSubmitAttempt : api.submitAttempt;
        await fn(attemptId, answers);
      } finally {
        navigate(`/result/${attemptId}`, { replace: true });
      }
    },
    [attemptId, answers, navigate]
  );

  // Countdown timer
  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) {
      doSubmit(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, doSubmit]);

  // Autosave (debounced)
  useEffect(() => {
    if (!attempt) return;
    setSaveState("dirty");
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(async () => {
      setSaveState("saving");
      try {
        await api.saveAttempt(attemptId, answers);
        setSaveState("saved");
      } catch {
        setSaveState("dirty");
      }
    }, 900);
    return () => clearTimeout(autosaveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  if (!quiz || !attempt) return <p className="text-sm text-graphite">Loading assessment…</p>;

  const q = quiz.questions[current];
  const answeredCount = Object.keys(answers).filter((k) => {
    const v = answers[k];
    return Array.isArray(v) ? v.length > 0 : Boolean(v);
  }).length;

  function setAnswerOption(question, optionId, multi) {
    setAnswers((prev) => {
      if (multi) {
        const cur = new Set(prev[question.id] || []);
        cur.has(optionId) ? cur.delete(optionId) : cur.add(optionId);
        return { ...prev, [question.id]: Array.from(cur) };
      }
      return { ...prev, [question.id]: [optionId] };
    });
  }

  function setFillBlank(question, text) {
    setAnswers((prev) => ({ ...prev, [question.id]: text }));
  }

  const mins = Math.floor((secondsLeft ?? 0) / 60);
  const secs = (secondsLeft ?? 0) % 60;
  const isLowTime = secondsLeft !== null && secondsLeft <= 60;

  return (
    <div className="grid md:grid-cols-[220px_1fr] gap-8">
      {/* Question navigator */}
      <aside className="md:sticky md:top-24 md:self-start space-y-4">
        <div className={`ruled-card p-4 text-center ${isLowTime ? "border-alert" : ""}`}>
          <p className="eyebrow mb-1">Time remaining</p>
          <p className={`font-mono text-2xl font-semibold tabular ${isLowTime ? "text-alert" : "text-ink"}`}>
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </p>
        </div>
        <div className="ruled-card p-4">
          <p className="eyebrow mb-2">Progress</p>
          <p className="text-sm mb-3 tabular">
            {answeredCount} / {quiz.questions.length} answered
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {quiz.questions.map((qq, i) => {
              const v = answers[qq.id];
              const done = Array.isArray(v) ? v.length > 0 : Boolean(v);
              return (
                <button
                  key={qq.id}
                  onClick={() => setCurrent(i)}
                  className={`w-8 h-8 rounded-sm text-xs font-mono flex items-center justify-center border transition-colors ${
                    i === current
                      ? "bg-ink text-paper border-ink"
                      : done
                      ? "bg-correct-light text-correct border-correct/40"
                      : "border-paper-line text-graphite"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
        <p className="text-xs text-graphite text-center">
          {saveState === "saving" ? "Saving…" : saveState === "dirty" ? "Unsaved changes" : "All changes saved"}
        </p>
      </aside>

      {/* Question panel */}
      <div className="space-y-6 pb-10">
        <div>
          <p className="eyebrow mb-1">{quiz.title}</p>
          <p className="text-xs text-graphite font-mono">
            Question {current + 1} of {quiz.questions.length} · {q.marks} pt{q.marks !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="ruled-card p-6">
          <p className="font-display text-xl font-medium mb-6 leading-snug">{q.question_text}</p>

          {q.question_type === "fill_blank" ? (
            <input
              className="input text-base py-3"
              placeholder="Type your answer"
              value={answers[q.id] || ""}
              onChange={(e) => setFillBlank(q, e.target.value)}
            />
          ) : (
            <div className="space-y-2">
              {q.options.map((o) => {
                const multi = q.question_type === "multi_select";
                const selected = (answers[q.id] || []).includes(o.id);
                return (
                  <button
                    key={o.id}
                    onClick={() => setAnswerOption(q, o.id, multi)}
                    className={`w-full flex items-center gap-3 text-left px-4 py-3 rounded-sm border transition-colors ${
                      selected ? "border-ink bg-ink-50" : "border-paper-line hover:border-ink-300"
                    }`}
                  >
                    <span className={multi ? `bubble-check ${selected ? "selected" : ""}` : `bubble ${selected ? "selected" : ""}`}>
                      {selected && <span className="text-paper text-xs">✓</span>}
                    </span>
                    <span className="text-sm">{o.option_text}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <button
            disabled={current === 0}
            onClick={() => setCurrent((c) => c - 1)}
            className="px-4 py-2 text-sm font-medium rounded-sm border border-paper-line disabled:opacity-40"
          >
            ← Previous
          </button>
          {current < quiz.questions.length - 1 ? (
            <button
              onClick={() => setCurrent((c) => c + 1)}
              className="px-4 py-2 text-sm font-medium rounded-sm border border-paper-line hover:border-ink-300"
            >
              Next →
            </button>
          ) : (
            <button
              disabled={submitting}
              onClick={() => doSubmit(false)}
              className="px-5 py-2 text-sm font-medium rounded-sm bg-ink text-paper hover:bg-ink-600 disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit assessment"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

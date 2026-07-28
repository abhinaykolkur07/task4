import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

const QUESTION_TYPES = [
  { value: "mcq", label: "Multiple choice (single answer)" },
  { value: "multi_select", label: "Multiple select" },
  { value: "true_false", label: "True / False" },
  { value: "fill_blank", label: "Fill in the blank" },
];

function newQuestion(type = "mcq") {
  const base = {
    localId: crypto.randomUUID(),
    question_text: "",
    question_type: type,
    marks: 1,
    explanation: "",
    correct_text: "",
    options: [],
  };
  if (type === "true_false") {
    base.options = [
      { localId: crypto.randomUUID(), option_text: "True", is_correct: true },
      { localId: crypto.randomUUID(), option_text: "False", is_correct: false },
    ];
  } else if (type === "mcq" || type === "multi_select") {
    base.options = [
      { localId: crypto.randomUUID(), option_text: "", is_correct: false },
      { localId: crypto.randomUUID(), option_text: "", is_correct: false },
    ];
  }
  return base;
}

export default function QuizEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState({
    title: "",
    description: "",
    instructions: "",
    type: "quiz",
    duration_minutes: 20,
    passing_percentage: 40,
    randomize_questions: false,
    max_attempts: 0,
    scheduled_start: "",
    scheduled_end: "",
    subject: "",
    topic: "",
  });
  const [questions, setQuestions] = useState([newQuestion()]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    api.getQuiz(id, true).then((q) => {
      setMeta({
        title: q.title,
        description: q.description || "",
        instructions: q.instructions || "",
        type: q.type,
        duration_minutes: q.duration_minutes,
        passing_percentage: q.passing_percentage,
        randomize_questions: Boolean(q.randomize_questions),
        max_attempts: q.max_attempts,
        scheduled_start: q.scheduled_start || "",
        scheduled_end: q.scheduled_end || "",
        subject: q.subject || "",
        topic: q.topic || "",
      });
      setQuestions(
        q.questions.map((qq) => ({
          localId: qq.id,
          question_text: qq.question_text,
          question_type: qq.question_type,
          marks: qq.marks,
          explanation: qq.explanation || "",
          correct_text: qq.correct_text || "",
          options: qq.options.map((o) => ({
            localId: o.id,
            option_text: o.option_text,
            is_correct: Boolean(o.is_correct),
          })),
        }))
      );
    });
  }, [id, isEdit]);

  const totalMarks = questions.reduce((s, q) => s + (Number(q.marks) || 0), 0);

  function updateMeta(patch) {
    setMeta((m) => ({ ...m, ...patch }));
  }

  function updateQuestion(localId, patch) {
    setQuestions((qs) => qs.map((q) => (q.localId === localId ? { ...q, ...patch } : q)));
  }

  function changeQuestionType(localId, type) {
    setQuestions((qs) =>
      qs.map((q) => (q.localId === localId ? { ...newQuestion(type), localId, marks: q.marks, question_text: q.question_text, explanation: q.explanation } : q))
    );
  }

  function addQuestion() {
    setQuestions((qs) => [...qs, newQuestion()]);
  }

  function removeQuestion(localId) {
    setQuestions((qs) => qs.filter((q) => q.localId !== localId));
  }

  function addOption(qLocalId) {
    setQuestions((qs) =>
      qs.map((q) =>
        q.localId === qLocalId
          ? { ...q, options: [...q.options, { localId: crypto.randomUUID(), option_text: "", is_correct: false }] }
          : q
      )
    );
  }

  function updateOption(qLocalId, oLocalId, patch) {
    setQuestions((qs) =>
      qs.map((q) =>
        q.localId === qLocalId
          ? {
              ...q,
              options: q.options.map((o) => (o.localId === oLocalId ? { ...o, ...patch } : o)),
            }
          : q
      )
    );
  }

  function setSingleCorrect(qLocalId, oLocalId) {
    setQuestions((qs) =>
      qs.map((q) =>
        q.localId === qLocalId
          ? { ...q, options: q.options.map((o) => ({ ...o, is_correct: o.localId === oLocalId })) }
          : q
      )
    );
  }

  function removeOption(qLocalId, oLocalId) {
    setQuestions((qs) =>
      qs.map((q) =>
        q.localId === qLocalId ? { ...q, options: q.options.filter((o) => o.localId !== oLocalId) } : q
      )
    );
  }

  function validate() {
    const errs = [];
    if (!meta.title.trim()) errs.push("Give the assessment a title.");
    if (questions.length === 0) errs.push("Add at least one question.");
    questions.forEach((q, i) => {
      const n = i + 1;
      if (!q.question_text.trim()) errs.push(`Question ${n}: text is required.`);
      if (q.question_type === "fill_blank") {
        if (!q.correct_text.trim()) errs.push(`Question ${n}: provide the correct answer.`);
      } else {
        if (q.options.length < 2) errs.push(`Question ${n}: needs at least two options.`);
        if (q.options.some((o) => !o.option_text.trim())) errs.push(`Question ${n}: fill in all option text.`);
        if (!q.options.some((o) => o.is_correct)) errs.push(`Question ${n}: mark a correct option.`);
      }
    });
    return errs;
  }

  async function save(status) {
    const errs = validate();
    if (status === "published" && errs.length > 0) {
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    // draft saves are lenient about missing fields, but still needs a title
    if (!meta.title.trim()) {
      setErrors(["Give the assessment a title."]);
      return;
    }
    setErrors([]);
    setSaving(true);
    const payload = {
      ...meta,
      status,
      scheduled_start: meta.scheduled_start || null,
      scheduled_end: meta.scheduled_end || null,
      questions: questions.map((q) => ({
        question_text: q.question_text,
        question_type: q.question_type,
        marks: Number(q.marks) || 1,
        explanation: q.explanation,
        correct_text: q.correct_text,
        options: q.options.map((o) => ({ option_text: o.option_text, is_correct: o.is_correct })),
      })),
    };
    try {
      if (isEdit) {
        await api.updateQuiz(id, payload);
      } else {
        const created = await api.createQuiz(payload);
        navigate(`/manage/${created.id}/edit`, { replace: true });
      }
      setNotice(status === "published" ? "Published." : "Draft saved.");
      setTimeout(() => setNotice(""), 2500);
    } catch (e) {
      setErrors([e.message]);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 pb-24">
      <div>
        <p className="eyebrow mb-2">{isEdit ? "Edit assessment" : "New assessment"}</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {meta.title || "Untitled assessment"}
        </h1>
      </div>

      {errors.length > 0 && (
        <div className="bg-alert-light border border-alert/30 rounded-sm p-4">
          <p className="text-alert font-semibold text-sm mb-1">Fix these before publishing:</p>
          <ul className="text-sm text-alert list-disc pl-5 space-y-0.5">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      {notice && <div className="bg-correct-light text-correct text-sm rounded-sm p-3 font-medium">{notice}</div>}

      {/* Meta settings */}
      <section className="ruled-card p-6 space-y-5">
        <p className="eyebrow">Details</p>
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Title">
            <input
              className="input"
              value={meta.title}
              onChange={(e) => updateMeta({ title: e.target.value })}
              placeholder="e.g. Algebra Fundamentals"
            />
          </Field>
          <Field label="Type">
            <select className="input" value={meta.type} onChange={(e) => updateMeta({ type: e.target.value })}>
              <option value="quiz">Quiz</option>
              <option value="practice">Practice test</option>
              <option value="exam">Exam</option>
            </select>
          </Field>
          <Field label="Subject">
            <input className="input" value={meta.subject} onChange={(e) => updateMeta({ subject: e.target.value })} placeholder="e.g. Math" />
          </Field>
          <Field label="Topic">
            <input className="input" value={meta.topic} onChange={(e) => updateMeta({ topic: e.target.value })} placeholder="e.g. Algebra" />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            className="input min-h-[70px]"
            value={meta.description}
            onChange={(e) => updateMeta({ description: e.target.value })}
          />
        </Field>
        <Field label="Instructions shown to students">
          <textarea
            className="input min-h-[70px]"
            value={meta.instructions}
            onChange={(e) => updateMeta({ instructions: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Field label="Duration (min)">
            <input
              type="number"
              min={1}
              className="input"
              value={meta.duration_minutes}
              onChange={(e) => updateMeta({ duration_minutes: Number(e.target.value) })}
            />
          </Field>
          <Field label="Passing %">
            <input
              type="number"
              min={0}
              max={100}
              className="input"
              value={meta.passing_percentage}
              onChange={(e) => updateMeta({ passing_percentage: Number(e.target.value) })}
            />
          </Field>
          <Field label="Max attempts (0 = ∞)">
            <input
              type="number"
              min={0}
              className="input"
              value={meta.max_attempts}
              onChange={(e) => updateMeta({ max_attempts: Number(e.target.value) })}
            />
          </Field>
          <Field label="Total marks">
            <div className="input bg-paper-dim font-mono tabular flex items-center">{totalMarks}</div>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={meta.randomize_questions}
            onChange={(e) => updateMeta({ randomize_questions: e.target.checked })}
          />
          Randomize question order for each attempt
        </label>

        {meta.type === "exam" && (
          <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-paper-line">
            <Field label="Scheduled start">
              <input
                type="datetime-local"
                className="input"
                value={meta.scheduled_start}
                onChange={(e) => updateMeta({ scheduled_start: e.target.value })}
              />
            </Field>
            <Field label="Scheduled end">
              <input
                type="datetime-local"
                className="input"
                value={meta.scheduled_end}
                onChange={(e) => updateMeta({ scheduled_end: e.target.value })}
              />
            </Field>
          </div>
        )}
      </section>

      {/* Questions */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">Questions ({questions.length})</p>
          <button onClick={addQuestion} className="text-sm font-medium text-ink-500 hover:text-ink">
            + Add question
          </button>
        </div>

        {questions.map((q, i) => (
          <QuestionCard
            key={q.localId}
            index={i}
            q={q}
            onChangeType={(type) => changeQuestionType(q.localId, type)}
            onUpdate={(patch) => updateQuestion(q.localId, patch)}
            onRemove={() => removeQuestion(q.localId)}
            onAddOption={() => addOption(q.localId)}
            onUpdateOption={(oId, patch) => updateOption(q.localId, oId, patch)}
            onSetSingleCorrect={(oId) => setSingleCorrect(q.localId, oId)}
            onRemoveOption={(oId) => removeOption(q.localId, oId)}
          />
        ))}
      </section>

      {/* Sticky action bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-paper/95 backdrop-blur border-t border-paper-line">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <p className="text-sm text-graphite">
            {questions.length} question{questions.length !== 1 ? "s" : ""} · {totalMarks} marks total
          </p>
          <div className="flex gap-3">
            <button
              disabled={saving}
              onClick={() => save("draft")}
              className="px-4 py-2 text-sm font-medium rounded-sm border border-paper-line hover:border-ink-300 disabled:opacity-50"
            >
              Save draft
            </button>
            <button
              disabled={saving}
              onClick={() => save("published")}
              className="px-5 py-2 text-sm font-medium rounded-sm bg-ink text-paper hover:bg-ink-600 disabled:opacity-50"
            >
              Publish
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuestionCard({ index, q, onChangeType, onUpdate, onRemove, onAddOption, onUpdateOption, onSetSingleCorrect, onRemoveOption }) {
  return (
    <div className="ruled-card p-5 space-y-4">
      <div className="flex items-start gap-3">
        <span className="font-display font-semibold text-graphite text-sm w-6 pt-2.5">{index + 1}.</span>
        <div className="flex-1 space-y-3">
          <textarea
            className="input min-h-[52px]"
            placeholder="Question text"
            value={q.question_text}
            onChange={(e) => onUpdate({ question_text: e.target.value })}
          />
          <div className="flex flex-wrap gap-3">
            <select className="input w-auto" value={q.question_type} onChange={(e) => onChangeType(e.target.value)}>
              {QUESTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              className="input w-24"
              value={q.marks}
              onChange={(e) => onUpdate({ marks: Number(e.target.value) })}
              aria-label="Marks"
            />
          </div>

          {q.question_type === "fill_blank" ? (
            <input
              className="input"
              placeholder="Correct answer (exact match, case-insensitive)"
              value={q.correct_text}
              onChange={(e) => onUpdate({ correct_text: e.target.value })}
            />
          ) : (
            <div className="space-y-2">
              {q.options.map((o) => (
                <div key={o.localId} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      q.question_type === "multi_select"
                        ? onUpdateOption(o.localId, { is_correct: !o.is_correct })
                        : onSetSingleCorrect(o.localId)
                    }
                    className={
                      q.question_type === "multi_select"
                        ? `bubble-check ${o.is_correct ? "selected" : ""}`
                        : `bubble ${o.is_correct ? "selected" : ""}`
                    }
                    aria-label="Mark correct"
                  >
                    {o.is_correct && <span className="text-paper text-xs">✓</span>}
                  </button>
                  <input
                    className="input flex-1"
                    placeholder="Option text"
                    value={o.option_text}
                    disabled={q.question_type === "true_false"}
                    onChange={(e) => onUpdateOption(o.localId, { option_text: e.target.value })}
                  />
                  {q.question_type !== "true_false" && q.options.length > 2 && (
                    <button onClick={() => onRemoveOption(o.localId)} className="text-graphite hover:text-alert text-sm px-1">
                      ✕
                    </button>
                  )}
                </div>
              ))}
              {q.question_type !== "true_false" && (
                <button onClick={onAddOption} className="text-xs font-medium text-ink-500 hover:text-ink">
                  + Add option
                </button>
              )}
            </div>
          )}

          <input
            className="input"
            placeholder="Explanation shown after grading (optional)"
            value={q.explanation}
            onChange={(e) => onUpdate({ explanation: e.target.value })}
          />
        </div>
        <button onClick={onRemove} className="text-graphite hover:text-alert text-sm px-1 pt-2.5" aria-label="Remove question">
          ✕
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-graphite mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

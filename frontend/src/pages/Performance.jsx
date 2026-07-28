import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useUser } from "../UserContext.jsx";
import { api } from "../api.js";

const INK = "#1C2B47";
const CORRECT = "#2F7A4D";
const ALERT = "#B23A2E";
const AMBER = "#C08A2E";

export default function Performance() {
  const { user } = useUser();
  const [studentId, setStudentId] = useState(user.id);
  const [perf, setPerf] = useState(null);

  useEffect(() => {
    api.performance(studentId).then(setPerf);
  }, [studentId]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Performance analysis</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {user.role === "instructor" ? "Student performance lookup" : "How you're doing"}
          </h1>
        </div>
        {user.role === "instructor" && (
          <input
            className="input max-w-xs"
            placeholder="Student ID"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          />
        )}
      </div>

      {!perf || perf.totalAttempts === 0 ? (
        <p className="text-sm text-graphite">No attempts recorded yet for this student.</p>
      ) : (
        <>
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total attempts" value={perf.totalAttempts} />
            <StatCard label="Highest score" value={`${perf.highestScore}%`} color={CORRECT} />
            <StatCard label="Average score" value={`${perf.averageScore}%`} color={INK} />
            <StatCard label="Latest score" value={`${perf.latestScore}%`} color={AMBER} />
          </section>

          <section className="ruled-card p-6">
            <p className="eyebrow mb-4">Score trend</p>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={perf.trend.map((t, i) => ({ ...t, index: i + 1 }))}>
                <CartesianGrid stroke="#DAD5C6" vertical={false} />
                <XAxis dataKey="index" tick={{ fontSize: 12, fill: "#5B5B53" }} label={{ value: "Attempt", position: "insideBottom", offset: -2, fontSize: 11, fill: "#5B5B53" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#5B5B53" }} />
                <Tooltip
                  formatter={(v, n, p) => [`${v}%`, p.payload.quiz]}
                  contentStyle={{ fontFamily: "Inter", fontSize: 12, borderRadius: 2, borderColor: "#DAD5C6" }}
                />
                <Line type="monotone" dataKey="percentage" stroke={INK} strokeWidth={2} dot={{ r: 4, fill: INK }} />
              </LineChart>
            </ResponsiveContainer>
          </section>

          <div className="grid md:grid-cols-2 gap-6">
            <section className="ruled-card p-6">
              <p className="eyebrow mb-4">Subject-wise performance</p>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={perf.subjectPerformance} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid stroke="#DAD5C6" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: "#5B5B53" }} />
                  <YAxis type="category" dataKey="subject" tick={{ fontSize: 12, fill: "#1C2B47" }} width={90} />
                  <Tooltip formatter={(v) => `${v}%`} contentStyle={{ fontFamily: "Inter", fontSize: 12, borderRadius: 2, borderColor: "#DAD5C6" }} />
                  <Bar dataKey="averagePercentage" fill={INK} radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>

            <section className="ruled-card p-6">
              <p className="eyebrow mb-4">Correct vs incorrect</p>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={[
                      { name: "Correct", value: perf.correctVsIncorrect.correct },
                      { name: "Incorrect", value: perf.correctVsIncorrect.incorrect },
                    ]}
                    dataKey="value"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                  >
                    <Cell fill={CORRECT} />
                    <Cell fill={ALERT} />
                  </Pie>
                  <Tooltip contentStyle={{ fontFamily: "Inter", fontSize: 12, borderRadius: 2, borderColor: "#DAD5C6" }} />
                </PieChart>
              </ResponsiveContainer>
            </section>
          </div>

          <section className="ruled-card p-6">
            <p className="eyebrow mb-4">Topic-wise performance</p>
            <div className="space-y-3">
              {perf.topicPerformance.map((t) => (
                <div key={t.topic}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{t.topic}</span>
                    <span className="font-mono text-graphite">{t.averagePercentage}%</span>
                  </div>
                  <div className="h-2 bg-paper-dim rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${t.averagePercentage}%`,
                        background: t.averagePercentage < 60 ? ALERT : t.averagePercentage < 80 ? AMBER : CORRECT,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {perf.weakTopics.length > 0 && (
            <section className="ruled-card p-6 border-l-4 border-l-alert">
              <p className="eyebrow text-alert mb-2">Weak topics — recommended focus</p>
              <div className="flex flex-wrap gap-2">
                {perf.weakTopics.map((t) => (
                  <span key={t.topic} className="px-3 py-1.5 bg-alert-light text-alert text-sm rounded-full font-medium">
                    {t.topic} · {t.averagePercentage}%
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="ruled-card p-5">
      <p className="eyebrow mb-2">{label}</p>
      <p className="font-display text-3xl font-semibold tabular" style={{ color }}>
        {value}
      </p>
    </div>
  );
}

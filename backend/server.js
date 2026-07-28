import express from "express";
import cors from "cors";
import quizzesRouter from "./routes/quizzes.js";
import attemptsRouter from "./routes/attempts.js";
import resultsRouter from "./routes/results.js";
import performanceRouter from "./routes/performance.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.use("/quizzes", quizzesRouter);
app.use("/attempts", attemptsRouter);
app.use("/results", resultsRouter);
app.use("/performance", performanceRouter);

app.get("/health", (req, res) => res.json({ ok: true, service: "assessment-backend" }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Assessment API running on http://localhost:${PORT}`));

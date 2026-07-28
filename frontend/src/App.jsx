import React from "react";
import { Routes, Route } from "react-router-dom";
import { UserProvider, useUser } from "./UserContext.jsx";
import Nav from "./components/Nav.jsx";

import Overview from "./pages/Overview.jsx";
import ManageQuizzes from "./pages/ManageQuizzes.jsx";
import QuizEditor from "./pages/QuizEditor.jsx";
import Assessments from "./pages/Assessments.jsx";
import TakeAssessment from "./pages/TakeAssessment.jsx";
import ResultDetail from "./pages/ResultDetail.jsx";
import Results from "./pages/Results.jsx";
import Performance from "./pages/Performance.jsx";
import QuizPreview from "./pages/QuizPreview.jsx";

function Shell() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/manage" element={<ManageQuizzes />} />
          <Route path="/manage/new" element={<QuizEditor />} />
          <Route path="/manage/:id/edit" element={<QuizEditor />} />
          <Route path="/manage/:id/preview" element={<QuizPreview />} />
          <Route path="/assessments" element={<Assessments />} />
          <Route path="/take/:id" element={<TakeAssessment />} />
          <Route path="/result/:attemptId" element={<ResultDetail />} />
          <Route path="/results" element={<Results />} />
          <Route path="/performance" element={<Performance />} />
        </Routes>
      </main>
      <footer className="border-t border-paper-line">
        <div className="max-w-6xl mx-auto px-6 py-6 text-xs text-graphite flex items-center justify-between">
          <span>Gradeline — Assessment &amp; Testing Module</span>
          <span className="font-mono">v1.0</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <UserProvider>
      <Shell />
    </UserProvider>
  );
}

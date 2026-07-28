import React from "react";
import { NavLink } from "react-router-dom";
import { useUser } from "../UserContext.jsx";

const studentLinks = [
  { to: "/", label: "Overview" },
  { to: "/assessments", label: "Assessments" },
  { to: "/results", label: "Results" },
  { to: "/performance", label: "Performance" },
];

const instructorLinks = [
  { to: "/", label: "Overview" },
  { to: "/manage", label: "Manage Quizzes" },
  { to: "/performance", label: "Class Performance" },
];

export default function Nav() {
  const { user, setUser } = useUser();
  const links = user.role === "instructor" ? instructorLinks : studentLinks;

  return (
    <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur border-b border-paper-line">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full border-2 border-ink flex items-center justify-center rotate-[-8deg]">
              <span className="font-display font-bold text-xs">G</span>
            </div>
            <span className="font-display font-semibold text-lg tracking-tight">Gradeline</span>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                className={({ isActive }) =>
                  `px-3 py-2 text-sm font-medium rounded-sm transition-colors ${
                    isActive ? "bg-ink text-paper" : "text-ink-600 hover:bg-ink-50"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={user.role}
            onChange={(e) => setUser({ ...user, role: e.target.value })}
            className="text-sm border border-paper-line rounded-sm px-2 py-1.5 bg-white font-medium"
            aria-label="Switch role"
          >
            <option value="student">Student view</option>
            <option value="instructor">Instructor view</option>
          </select>
          <div className="hidden sm:flex flex-col items-end leading-tight">
            <span className="text-sm font-semibold">{user.name}</span>
            <span className="text-[11px] text-graphite uppercase tracking-wide">{user.role}</span>
          </div>
          <div className="w-9 h-9 rounded-full bg-ink text-paper flex items-center justify-center font-display font-semibold text-sm">
            {user.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
          </div>
        </div>
      </div>
      <nav className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === "/"}
            className={({ isActive }) =>
              `px-3 py-1.5 text-sm whitespace-nowrap rounded-sm font-medium ${
                isActive ? "bg-ink text-paper" : "text-ink-600"
              }`
            }
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

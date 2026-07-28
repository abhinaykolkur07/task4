import React, { createContext, useContext, useEffect, useState } from "react";

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("gradeline_user");
    return saved
      ? JSON.parse(saved)
      : { id: "stu_" + Math.random().toString(36).slice(2, 8), name: "Alex Chen", role: "student" };
  });

  useEffect(() => {
    localStorage.setItem("gradeline_user", JSON.stringify(user));
  }, [user]);

  return <UserContext.Provider value={{ user, setUser }}>{children}</UserContext.Provider>;
}

export function useUser() {
  return useContext(UserContext);
}

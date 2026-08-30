import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem("sentryfeed_user");
    if (raw) {
      try {
        setUser(JSON.parse(raw));
      } catch {
        // ignore corrupt state
      }
    }
    setReady(true);
  }, []);

  function login(user, token) {
    window.localStorage.setItem("sentryfeed_token", token);
    window.localStorage.setItem("sentryfeed_user", JSON.stringify(user));
    setUser(user);
  }

  function logout() {
    window.localStorage.removeItem("sentryfeed_token");
    window.localStorage.removeItem("sentryfeed_user");
    setUser(null);
  }

  // Merges partial fields (e.g. after a profile edit) into the stored
  // session without needing a fresh login/token.
  function updateUser(partial) {
    setUser((prev) => {
      const next = { ...prev, ...partial };
      window.localStorage.setItem("sentryfeed_user", JSON.stringify(next));
      return next;
    });
  }

  return (
    <AuthContext.Provider value={{ user, ready, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

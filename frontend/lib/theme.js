import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(null);

export const DRAGON_ELEMENTS = [
  { id: "inferno", label: "Inferno", swatch: "linear-gradient(135deg, #ffb703, #ff6b1a 55%, #d62828)" },
  { id: "emerald", label: "Emerald", swatch: "linear-gradient(135deg, #d9f99d, #22c55e 55%, #0f6e42)" },
  { id: "void", label: "Void", swatch: "linear-gradient(135deg, #f3c6ff, #a855f7 55%, #4c1d95)" },
  { id: "frost", label: "Frost", swatch: "linear-gradient(135deg, #e0f7ff, #38bdf8 55%, #0c4a75)" },
];

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  const [dragon, setDragon] = useState("inferno");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("ignis_theme");
    const initialTheme = savedTheme || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initialTheme);
    document.documentElement.setAttribute("data-theme", initialTheme);

    const savedDragon = window.localStorage.getItem("ignis_dragon") || "inferno";
    setDragon(savedDragon);
    document.documentElement.setAttribute("data-dragon", savedDragon);
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      window.localStorage.setItem("ignis_theme", next);
      return next;
    });
  }

  function setDragonElement(id) {
    setDragon(id);
    document.documentElement.setAttribute("data-dragon", id);
    window.localStorage.setItem("ignis_dragon", id);
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, dragon, setDragonElement }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

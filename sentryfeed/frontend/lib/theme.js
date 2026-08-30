import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(null);
const THEMES = ["light", "dark", "dragon"];
const DRAGON_COLORS = ["inferno", "void", "jade", "solar", "amethyst"];

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  const [dragonColor, setDragonColorState] = useState("inferno");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("ignis_theme");
    const savedDragonColor = window.localStorage.getItem("ignis_dragon_color");
    const initial =
      savedTheme && THEMES.includes(savedTheme)
        ? savedTheme
        : window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    const initialDragonColor =
      savedDragonColor && DRAGON_COLORS.includes(savedDragonColor) ? savedDragonColor : "inferno";
    setTheme(initial);
    setDragonColorState(initialDragonColor);
    document.documentElement.setAttribute("data-theme", initial);
    document.documentElement.setAttribute("data-dragon", initialDragonColor);
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = THEMES[(THEMES.indexOf(prev) + 1) % THEMES.length];
      document.documentElement.setAttribute("data-theme", next);
      window.localStorage.setItem("ignis_theme", next);
      return next;
    });
  }

  function setDragonColor(color) {
    if (!DRAGON_COLORS.includes(color)) return;
    setDragonColorState(color);
    document.documentElement.setAttribute("data-dragon", color);
    window.localStorage.setItem("ignis_dragon_color", color);
    setTheme((prev) => {
      if (prev === "dragon") return prev;
      document.documentElement.setAttribute("data-theme", "dragon");
      window.localStorage.setItem("ignis_theme", "dragon");
      return "dragon";
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, dragonColor, setDragonColor, DRAGON_COLORS }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

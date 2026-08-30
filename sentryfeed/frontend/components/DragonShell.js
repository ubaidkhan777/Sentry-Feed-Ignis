import { useTheme } from "../lib/theme";

export default function DragonShell({ children }) {
  const { theme } = useTheme() || {};
  if (theme !== "dragon") return children;
  return <div className="dragon-shell">{children}</div>;
}

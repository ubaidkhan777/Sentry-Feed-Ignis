import { useTheme } from "../lib/theme";

const LABELS = {
  inferno: "Inferno",
  void: "Void frost",
  jade: "Jade",
  solar: "Solar",
  amethyst: "Amethyst",
};

export default function ThemeStrip() {
  const { theme, dragonColor, setDragonColor, DRAGON_COLORS } = useTheme() || {};
  if (!DRAGON_COLORS) return null;

  return (
    <div className="theme-strip">
      <div className="container theme-strip-inner">
        {DRAGON_COLORS.map((c) => (
          <button
            key={c}
            className="theme-story"
            onClick={() => setDragonColor(c)}
            title={LABELS[c]}
          >
            <span className={`theme-story-ring theme-story-ring-${c} ${theme === "dragon" && dragonColor === c ? "active" : ""}`}>
              <span className="theme-story-inner" />
            </span>
            <span className="theme-story-label">{LABELS[c]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

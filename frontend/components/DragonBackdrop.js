import { useEffect, useState } from "react";
import { useTheme } from "../lib/theme";

export default function DragonBackdrop() {
  const { theme } = useTheme() || {};
  const [embers, setEmbers] = useState([]);

  useEffect(() => {
    const list = Array.from({ length: 26 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      duration: 5 + Math.random() * 5,
      delay: Math.random() * 8,
      drift: (Math.random() * 40 - 20).toFixed(0) + "px",
    }));
    setEmbers(list);
  }, []);

  if (theme !== "dragon") return null;

  return (
    <div className="dragon-backdrop" aria-hidden="true">
      <svg className="dragon-coil" viewBox="0 0 480 1400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMin slice">
        <defs>
          <filter id="dragonBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="11" />
          </filter>
          <filter id="dragonBlurSoft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>

        <path
          d="M 70,1320 C 20,1180 55,1030 190,1010 C 340,988 360,870 245,790 C 130,712 120,570 250,510 C 390,446 415,300 320,175 C 255,90 290,25 380,-10"
          fill="none" stroke="var(--dragon-crimson)" strokeWidth="80" strokeLinecap="round"
          opacity="0.5" filter="url(#dragonBlur)"
        />
        <path
          d="M 70,1320 C 20,1180 55,1030 190,1010 C 340,988 360,870 245,790 C 130,712 120,570 250,510 C 390,446 415,300 320,175 C 255,90 290,25 380,-10"
          fill="none" stroke="var(--dragon-ember-hot)" strokeWidth="40" strokeLinecap="round"
          className="dragon-glow-core" opacity="0.75"
        />
        <path
          d="M 70,1320 C 20,1180 55,1030 190,1010 C 340,988 360,870 245,790 C 130,712 120,570 250,510 C 390,446 415,300 320,175 C 255,90 290,25 380,-10"
          fill="none" stroke="var(--dragon-gold)" strokeWidth="8" strokeLinecap="round"
          opacity="0.8" filter="url(#dragonBlurSoft)"
        />

        <g className="dragon-spikes" fill="var(--dragon-gold)" opacity="0.85">
          <path d="M 175,995 L 150,940 L 205,960 Z" />
          <path d="M 300,845 L 280,790 L 335,812 Z" />
          <path d="M 220,720 L 198,668 L 252,688 Z" />
          <path d="M 320,470 L 300,414 L 354,436 Z" />
          <path d="M 335,235 L 316,180 L 370,204 Z" />
        </g>

        <g transform="translate(24,1290)">
          <path
            d="M 0,80 C -8,44 12,6 58,0 C 96,-4 122,20 119,55 C 116,84 90,96 64,84 C 49,104 20,108 0,80 Z"
            fill="var(--dragon-crimson)" opacity="0.9"
          />
          <path d="M 20,14 L 4,-30" stroke="var(--dragon-gold)" strokeWidth="7" strokeLinecap="round" />
          <path d="M 43,6 L 37,-36" stroke="var(--dragon-gold)" strokeWidth="7" strokeLinecap="round" />
          <circle cx="75" cy="34" r="9" fill="var(--dragon-gold)" filter="url(#dragonBlurSoft)" />
          <circle cx="75" cy="34" r="3.5" fill="#fff8e0" />
        </g>
      </svg>

      <div className="dragon-embers">
        {embers.map((e) => (
          <span
            key={e.id}
            className="dragon-ember-particle"
            style={{
              left: e.left + "%",
              animationDuration: e.duration + "s",
              animationDelay: e.delay + "s",
              "--drift": e.drift,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Base({ children, size = 22, className = "" }) {
  return (
    <svg
      className={`nav-svg-icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function HomeIcon(props) {
  return (
    <Base {...props}>
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10v9.5h13V10" />
    </Base>
  );
}

export function ReelsIcon(props) {
  return (
    <Base {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M10 8.5l6 3.5-6 3.5v-7z" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function PeopleIcon(props) {
  return (
    <Base {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M2.8 20c.7-3.4 3.2-5.4 6.2-5.4s5.5 2 6.2 5.4" />
      <circle cx="17" cy="7.5" r="2.4" />
      <path d="M15.5 14.3c2.6.3 4.4 2.2 5 5.2" />
    </Base>
  );
}

export function CreateIcon(props) {
  return (
    <Base {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <path d="M12 8v8M8 12h8" />
    </Base>
  );
}

export function BellIcon(props) {
  return (
    <Base {...props}>
      <path d="M6 9.5a6 6 0 0 1 12 0c0 4 1.5 5.2 1.5 5.2H4.5S6 13.5 6 9.5Z" />
      <path d="M10 18a2 2 0 0 0 4 0" />
    </Base>
  );
}

export function ShieldIcon(props) {
  return (
    <Base {...props}>
      <path d="M12 3.5 19 6.5v5.2c0 4.6-2.9 7.7-7 8.8-4.1-1.1-7-4.2-7-8.8V6.5L12 3.5Z" />
    </Base>
  );
}

export function GearIcon(props) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M12 3.5v2M12 18.5v2M20.5 12h-2M5.5 12h-2M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4M17.7 17.7l-1.4-1.4M7.7 7.7 6.3 6.3" />
    </Base>
  );
}

export function ThemeIcon({ theme, ...props }) {
  if (theme === "dark") {
    return (
      <Base {...props}>
        <path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a6.8 6.8 0 0 0 9.5 9.5Z" />
      </Base>
    );
  }
  if (theme === "dragon") {
    return (
      <Base {...props}>
        <path d="M12 3.5c2 2.7 3 5 3 7a3 3 0 1 1-6 0c0-.7.2-1.4.5-2C8.6 9.6 8 10.9 8 12.5a4 4 0 1 0 8 0c0-3.6-2-6.7-4-9Z" fill="currentColor" stroke="none" />
      </Base>
    );
  }
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="4.3" />
      <path d="M12 2.5v2M12 19.5v2M21.5 12h-2M4.5 12h-2M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4M18.5 18.5l-1.4-1.4M6.9 6.9 5.5 5.5" />
    </Base>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="var(--primary)" />
      <rect x="19" y="6.5" width="10" height="4.5" rx="1.5" fill="var(--primary-foreground)" />
      <path
        d="M20.5 10h7v5l4.5 6v15a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V21l4.5-6z"
        fill="var(--primary-foreground)"
      />
      <path
        d="M16 27c3-2 5 2 8 0s5-2 8 0v9a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z"
        fill="var(--primary-glow)"
      />
    </svg>
  );
}

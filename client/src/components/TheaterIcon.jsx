/** Little cinema: a glowing screen between curtains, with a row of seats. */
export default function TheaterIcon({ size = 22, title = 'Watched in a theatre', className = '' }) {
  return (
    <svg
      className={`theater-icon ${className}`}
      viewBox="0 0 32 32"
      width={size}
      height={size}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      {/* screen */}
      <rect x="7" y="5" width="18" height="11" rx="1" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.8" />
      <path d="M10 13l4-4 3 3 2-2 3 3" fill="none" stroke="var(--orange)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      {/* curtains */}
      <path d="M2 3h28" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <path d="M3 3c0 6 1 11 4 15V3z" fill="var(--danger)" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M29 3c0 6-1 11-4 15V3z" fill="var(--danger)" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
      {/* seats */}
      {[5, 12.5, 20].map((x) => (
        <path
          key={x}
          d={`M${x} 29v-6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v6`}
          fill="var(--orange)"
          stroke="var(--ink)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

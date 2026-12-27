export function BrandMark({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role="img" aria-label="MII Virtual Lab 标志">
      <defs>
        <linearGradient id="miibrand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4D8DFF" />
          <stop offset="1" stopColor="#1D4FD8" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#miibrand)" />
      <ellipse cx="20" cy="20" rx="15" ry="6.4" stroke="#EAF3FF" strokeWidth="1.9" transform="rotate(-28 20 20)" />
      <ellipse cx="20" cy="20" rx="15" ry="6.4" stroke="#EAF3FF" strokeWidth="1.9" transform="rotate(32 20 20)" />
      <circle cx="20" cy="20" r="4.2" fill="#FFD27A" />
      <circle cx="32.3" cy="12.8" r="2.4" fill="#FFFFFF" />
      <circle cx="9.2" cy="26.8" r="1.8" fill="#BFD9FF" />
    </svg>
  );
}

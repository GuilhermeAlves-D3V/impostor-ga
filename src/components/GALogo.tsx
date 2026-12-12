export function GALogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
    >
      <polygon
        points="66,18 134,18 182,66 182,134 134,182 66,182 18,134 18,66"
        stroke="var(--ga-accent)"
        strokeWidth="14"
        strokeLinejoin="miter"
      />
      <path
        d="M 87 72 L 87 43 L 75 43 L 43 75 L 43 125 L 75 157 L 87 157 L 87 104 L 66 104"
        stroke="var(--ga-text)"
        strokeWidth="14"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
      <path
        d="M 113 164 L 113 43 L 125 43 L 157 75 L 157 125 L 134 148"
        stroke="var(--ga-text)"
        strokeWidth="14"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
      <line
        x1="113"
        y1="104"
        x2="157"
        y2="104"
        stroke="var(--ga-text)"
        strokeWidth="14"
        strokeLinecap="butt"
      />
    </svg>
  );
}

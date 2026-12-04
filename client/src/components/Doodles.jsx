// Hand-drawn & scrapbook SVG illustrations, logo, and selective student mascots

export function StudyCopilotLogo({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="14"
        fill="#FBF8F1"
        stroke="#1E1D1A"
        strokeWidth="3"
      />
      <path
        d="M15 20C15 17.8 16.8 16 19 16H31V47H19C16.8 47 15 45.2 15 43V20Z"
        fill="#B8D4F9"
        stroke="#1E1D1A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M49 20C49 17.8 47.2 16 45 16H33V47H45C47.2 47 49 45.2 49 43V20Z"
        fill="#FFF5B8"
        stroke="#1E1D1A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M20 24H27M20 30H26M37 24H44M37 30H43" stroke="#1E1D1A" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M45 9L46.7 13.3L51 15L46.7 16.7L45 21L43.3 16.7L39 15L43.3 13.3L45 9Z"
        fill="#18A957"
        stroke="#1E1D1A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StudentMascot({ size = 128, mood = 'happy' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      aria-label="Cute student study mascot"
    >
      {/* Cozy yellow halo doodle */}
      <circle cx="70" cy="72" r="54" fill="#FFF5B8" stroke="#1E1D1A" strokeWidth="2.2" strokeDasharray="5 5" />
      {/* Spark doodles */}
      <path d="M24 34L26 39L31 41L26 43L24 48L22 43L17 41L22 39L24 34Z" fill="#B8D4F9" stroke="#1E1D1A" strokeWidth="1.5" />
      <path d="M116 32L117.5 36L121.5 37.5L117.5 39L116 43L114.5 39L110.5 37.5L114.5 36L116 32Z" fill="#FAD7C4" stroke="#1E1D1A" strokeWidth="1.5" />
      {/* Body / sweater */}
      <path
        d="M42 114C42 96 54 88 70 88C86 88 98 96 98 114"
        fill="#B8D4F9"
        stroke="#1E1D1A"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Open notebook held by mascot */}
      <path
        d="M45 102L70 107L95 102V122L70 127L45 122V102Z"
        fill="#FFFDF9"
        stroke="#1E1D1A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M70 107V127" stroke="#1E1D1A" strokeWidth="2" />
      {/* Head */}
      <circle cx="70" cy="60" r="24" fill="#FAD7C4" stroke="#1E1D1A" strokeWidth="2.6" />
      {/* Hair */}
      <path
        d="M46 56C46 41 57 32 71 32C85 32 94 42 94 56C88 48 80 46 71 46C61 46 52 49 46 56Z"
        fill="#2D2A26"
        stroke="#1E1D1A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Glasses */}
      <circle cx="60" cy="62" r="7" fill="#FFFDF9" fillOpacity="0.6" stroke="#1E1D1A" strokeWidth="2.1" />
      <circle cx="80" cy="62" r="7" fill="#FFFDF9" fillOpacity="0.6" stroke="#1E1D1A" strokeWidth="2.1" />
      <path d="M67 62H73" stroke="#1E1D1A" strokeWidth="2.1" />
      {/* Eyes */}
      <circle cx="60" cy="62" r="2.2" fill="#1E1D1A" />
      <circle cx="80" cy="62" r="2.2" fill="#1E1D1A" />
      {/* Expression */}
      {mood === 'happy' ? (
        <path d="M64 73C67 76 73 76 76 73" stroke="#1E1D1A" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M65 74H75" stroke="#1E1D1A" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {/* Pencil tucked behind ear */}
      <path d="M93 48L104 37L108 41L97 52" fill="#FFE066" stroke="#1E1D1A" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyDeskMascot({ size = 116 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" fill="none" aria-hidden="true">
      <rect x="18" y="84" width="92" height="12" rx="6" fill="#CCE8D4" stroke="#1E1D1A" strokeWidth="2.4" />
      {/* Stacked notebook */}
      <rect x="34" y="54" width="44" height="30" rx="5" fill="#FFF5B8" stroke="#1E1D1A" strokeWidth="2.4" />
      <path d="M42 64H70M42 72H62" stroke="#1E1D1A" strokeWidth="2" strokeLinecap="round" />
      {/* Coffee mug with steam */}
      <rect x="84" y="62" width="18" height="22" rx="4" fill="#FAD7C4" stroke="#1E1D1A" strokeWidth="2.2" />
      <path d="M102 67C107 67 107 78 102 78" stroke="#1E1D1A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M90 54C88 50 92 47 90 43M96 54C94 50 98 47 96 43" stroke="#7A7467" strokeWidth="1.8" strokeLinecap="round" />
      {/* Small star */}
      <path d="M29 36L31 41L36 43L31 45L29 50L27 45L22 43L27 41L29 36Z" fill="#B8D4F9" stroke="#1E1D1A" strokeWidth="1.5" />
    </svg>
  );
}

export function SketchArrow({ className = '' }) {
  return (
    <svg
      className={className}
      width="44"
      height="24"
      viewBox="0 0 44 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 13C14 8 27 8 38 12"
        stroke="#1E1D1A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M31 6L40 12.5L31 18"
        stroke="#1E1D1A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SparkDoodle({ color = '#FFF5B8', size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z"
        fill={color}
        stroke="#1E1D1A"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

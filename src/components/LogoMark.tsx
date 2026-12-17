interface LogoMarkProps {
  className?: string;
}

export function LogoMark({ className = 'w-8 h-8' }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#E4572E" />
      {/* Speech-fox body */}
      <path
        d="M17 26C17 19.5 23.2 15 32 15C40.8 15 47 19.5 47 26V31.5C47 38.4 40.8 43.5 32 43.5H25.2L16.5 50.5L19.4 41.2C17.9 38.5 17 35.2 17 31.5V26Z"
        fill="#FFF6EE"
      />
      {/* Fox ears */}
      <path d="M19 23.5L13.5 14.5L23.5 19Z" fill="#FFF6EE" />
      <path d="M45 23.5L50.5 14.5L40.5 19Z" fill="#FFF6EE" />
      {/* Ranger hat */}
      <path d="M21 22C22 15.5 26 12.2 32 12.2C38 12.2 42 15.5 43 22H21Z" fill="#FFF6EE" stroke="#E4572E" strokeWidth="2.2" />
      <path d="M14.5 22.8C22 20.4 42 20.4 49.5 22.8C45.5 25 18.5 25 14.5 22.8Z" fill="#1E2428" />
      {/* Eyes & nose */}
      <circle cx="27" cy="30.5" r="2.1" fill="#1E2428" />
      <circle cx="37" cy="30.5" r="2.1" fill="#1E2428" />
      <path d="M29.8 35H34.2L32 38.2Z" fill="#E4572E" />
    </svg>
  );
}

export function RangerEmblem({ className = 'w-40 h-40' }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Concentric warm rings */}
      <circle cx="90" cy="90" r="84" stroke="#F4D3BF" strokeWidth="1.5" />
      <circle cx="90" cy="90" r="66" stroke="#F4D3BF" strokeWidth="1.5" />
      <circle cx="90" cy="90" r="46" fill="#E4572E" />

      {/* Speech bubble tail on bottom-left matching mockup */}
      <path d="M51 111L42 135L68 122Z" fill="#E4572E" />

      {/* Ranger hat */}
      <path
        d="M62 75C63.8 59.5 74.5 50 90 50C105.5 50 116.2 59.5 118 75H62Z"
        fill="#FFF6EE"
        stroke="#E4572E"
        strokeWidth="3"
      />
      <ellipse cx="90" cy="76" rx="33" ry="6.5" fill="#FFF6EE" stroke="#E4572E" strokeWidth="3" />

      {/* Face eyes and nose */}
      <circle cx="78" cy="96" r="4.5" fill="#1E2428" />
      <circle cx="102" cy="96" r="4.5" fill="#1E2428" />
      <path d="M84.5 106.5H95.5L90 115Z" fill="#1E2428" />
    </svg>
  );
}

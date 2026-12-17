interface LogoMarkProps {
  className?: string;
}

export function LogoMark({ className = 'w-7 h-7' }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="2" width="28" height="28" rx="8" className="fill-orange-700 dark:fill-orange-600" />
      <path
        d="M7 9.5C7 8.11929 8.11929 7 9.5 7H17.5C18.8807 7 20 8.11929 20 9.5V12C20 13.3807 18.8807 14.5 17.5 14.5H11L7.85 16.9C7.47 17.19 7 16.92 7 16.44V9.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M14.5 16.5H22.5C23.8807 16.5 25 17.6193 25 19V24.94C25 25.42 24.53 25.69 24.15 25.4L21 23H14.5C13.1193 23 12 21.8807 12 20.5V19C12 17.6193 13.1193 16.5 14.5 16.5Z"
        fill="#FED7AA"
      />
    </svg>
  );
}

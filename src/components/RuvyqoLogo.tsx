import { useId } from 'react';

interface RuvyqoLogoProps {
  className?: string;
}

/**
 * Dynamic swept "R" mark incorporating a curving white highway road
 * flowing into the Electric Teal brand stroke, matching the RUVYQO identity.
 */
export function RuvyqoLogoMark({ className = 'w-8 h-7' }: RuvyqoLogoProps) {
  const gradId = useId();

  return (
    <svg
      viewBox="0 0 96 78"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="18" y1="68" x2="86" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D9488" />
          <stop offset="55%" stopColor="#13B8A6" />
          <stop offset="100%" stopColor="#2DD4BF" />
        </linearGradient>
      </defs>

      {/* Top bowl & diagonal right leg of the dynamic R */}
      <path
        d="M32 10H64.5C78.8 10 87 18.2 84.4 30.2C82.4 39.4 75.5 45.4 64.8 47.4L79.6 70H63.2L49.8 48.2H38.5C47.8 41.2 53.8 36.8 60.2 35.8C66.4 34.8 70.1 31.4 70.9 26.8C71.7 22.1 68.4 19.6 61.5 19.6H27.2L32 10Z"
        fill={`url(#${gradId})`}
      />

      {/* Sweeping curved highway leg entering from bottom-left */}
      <path
        d="M6 70C14 45.5 31.5 30 57 25.2C44 33.4 32 46.8 25.8 70H6Z"
        fill="#FFFFFF"
      />

      {/* Dashed road lane markings along the sweeping white stem */}
      <path
        d="M15.8 65.5C21.2 49.5 32.2 37.8 46.5 30.4"
        stroke="#101D35"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="4.5 5.5"
      />

      {/* Inner teal highlight accent echoing speed along the road edge */}
      <path
        d="M28.2 70C31.8 57.5 38.6 47.8 47.4 41.2L51.8 48C44.8 53.2 39.8 60.6 36.8 70H28.2Z"
        fill="#13B8A6"
        opacity="0.28"
      />
    </svg>
  );
}

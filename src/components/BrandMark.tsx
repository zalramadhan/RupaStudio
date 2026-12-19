import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 26, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 64 64"
    width={size}
    height={size}
    fill="none"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="rupaMarkLime" x1="14" y1="12" x2="52" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#A3E635" />
        <stop offset="100%" stopColor="#65A30D" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="15" fill="#090B09" stroke="#2D382B" strokeWidth="2.5" />
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M19 15H36.5C43.4 15 48.5 19.6 48.5 26.2C48.5 31.3 45.4 35.2 40.5 36.7L49 49H39.2L31.7 37.6H27.2V49H19V15ZM27.2 22.2V30.8H35.5C38.6 30.8 40.4 29.1 40.4 26.5C40.4 23.9 38.6 22.2 35.5 22.2H27.2Z"
      fill="url(#rupaMarkLime)"
    />
  </svg>
);

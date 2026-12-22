import React from 'react';

export function InvoCoLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="invoBlueCard" x1="4" y1="6" x2="26" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="invoVioletCard" x1="16" y1="14" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>

        {/* Bottom-right violet card */}
        <rect
          x="14"
          y="10"
          width="16"
          height="20"
          rx="4"
          transform="rotate(-8 14 10)"
          fill="url(#invoVioletCard)"
        />
        {/* Top royal blue card */}
        <rect
          x="6"
          y="4"
          width="18"
          height="20"
          rx="4.5"
          transform="rotate(-8 6 4)"
          fill="url(#invoBlueCard)"
        />
        {/* Front dark charcoal invoice card */}
        <rect
          x="8"
          y="10"
          width="17"
          height="20"
          rx="4"
          transform="rotate(-8 8 10)"
          fill="#0F172A"
        />
        {/* Two minimal light document lines */}
        <rect
          x="12"
          y="15.5"
          width="9"
          height="2"
          rx="1"
          transform="rotate(-8 12 15.5)"
          fill="#E2E8F0"
        />
        <rect
          x="12.7"
          y="20"
          width="6"
          height="2"
          rx="1"
          transform="rotate(-8 12.7 20)"
          fill="#94A3B8"
        />
      </svg>

      {!compact && (
        <span className="text-[20px] font-extrabold tracking-tight leading-none">
          <span className="text-[#111827]">Invo</span>
          <span className="text-[#2563EB]">Co</span>
        </span>
      )}
    </div>
  );
}


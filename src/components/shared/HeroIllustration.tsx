import React from 'react';

/**
 * Custom editorial SaaS hero illustration built in crisp inline SVG.
 * Zero external image dependencies, matches the CareerConnect palette exactly.
 */
export const HeroIllustration: React.FC<{ activeJobs: number; placements: number }> = ({
  activeJobs,
  placements,
}) => (
  <svg
    viewBox="0 0 560 440"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full h-auto max-w-[540px] mx-auto drop-shadow-sm"
    role="img"
    aria-label="Illustration of CareerConnect job portal showing recruitment poster, live application pipeline, and candidate matching"
  >
    {/* Subtle warm editorial backdrop card */}
    <rect x="24" y="24" width="512" height="392" rx="20" fill="#ECE8DE" className="dark:fill-[#1A211D]" />
    <circle cx="485" cy="78" r="46" fill="#D9EAE2" className="dark:fill-[#1B3A2E]" />
    <circle cx="72" cy="364" r="34" fill="#F2DCCF" className="dark:fill-[#3B261C]" />

    {/* Decorative grid dots */}
    {[0, 1, 2, 3, 4].map((r) =>
      [0, 1, 2, 3].map((c) => (
        <circle
          key={`${r}-${c}`}
          cx={420 + c * 18}
          cy={328 + r * 16}
          r="2"
          fill="#C9C1B0"
          className="dark:fill-[#334039]"
        />
      )),
    )}

    {/* Main Dashboard Sheet */}
    <rect x="58" y="56" width="332" height="288" rx="14" fill="#FFFFFF" stroke="#DCD6C9" strokeWidth="1.5" className="dark:fill-[#161C19] dark:stroke-[#2D3832]" />
    {/* Top window bar */}
    <rect x="58" y="56" width="332" height="38" rx="14" fill="#1C221F" />
    <rect x="58" y="80" width="332" height="14" fill="#1C221F" />
    <circle cx="80" cy="75" r="4" fill="#C76535" />
    <circle cx="94" cy="75" r="4" fill="#E6C27A" />
    <circle cx="108" cy="75" r="4" fill="#3FA47F" />
    <rect x="132" y="69" width="128" height="12" rx="4" fill="#2E3732" />

    {/* Open role header */}
    <rect x="78" y="114" width="42" height="42" rx="9" fill="#1B6B4F" />
    <text x="99" y="140" textAnchor="middle" fill="#FFFFFF" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="14" fontWeight="800">
      NF
    </text>
    <rect x="132" y="116" width="150" height="11" rx="4" fill="#1C221F" className="dark:fill-[#EAE7DF]" />
    <rect x="132" y="135" width="96" height="8" rx="4" fill="#9AA59F" />
    <rect x="308" y="118" width="60" height="22" rx="6" fill="#EAF4EF" />
    <text x="338" y="133" textAnchor="middle" fill="#1B6B4F" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9.5" fontWeight="800">
      ACTIVE
    </text>

    {/* Pipeline Status Track */}
    <text x="78" y="186" fill="#5A6660" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9.5" fontWeight="700" letterSpacing="0.8">
      APPLICATION PIPELINE
    </text>
    <line x1="94" y1="210" x2="348" y2="210" stroke="#DDD6C8" strokeWidth="3" strokeLinecap="round" className="dark:stroke-[#303B35]" />
    <line x1="94" y1="210" x2="262" y2="210" stroke="#1B6B4F" strokeWidth="3" strokeLinecap="round" />

    {[
      { x: 94, label: 'Applied', done: true },
      { x: 178, label: 'Review', done: true },
      { x: 262, label: 'Shortlist', done: true },
      { x: 348, label: 'Accepted', done: false },
    ].map((step) => (
      <g key={step.label}>
        <circle
          cx={step.x}
          cy={210}
          r="9"
          fill={step.done ? '#1B6B4F' : '#FFFFFF'}
          stroke={step.done ? '#1B6B4F' : '#C8C0B0'}
          strokeWidth="2.5"
        />
        {step.done && (
          <path
            d={`M${step.x - 3.5} 210L${step.x - 1} 212.5L${step.x + 3.5} 207.5`}
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <text
          x={step.x}
          y={233}
          textAnchor="middle"
          fill="#5A6660"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="9"
          fontWeight="600"
        >
          {step.label}
        </text>
      </g>
    ))}

    {/* Mini Analytics Bars */}
    <rect x="78" y="256" width="290" height="68" rx="10" fill="#F7F5F0" stroke="#E8E3D8" className="dark:fill-[#1D2420] dark:stroke-[#2D3832]" />
    <text x="94" y="276" fill="#1C221F" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9.5" fontWeight="700" className="dark:fill-[#EAE7DF]">
      Category Demand
    </text>
    {[
      { x: 96, h: 24, color: '#1B6B4F' },
      { x: 120, h: 34, color: '#2F8A6A' },
      { x: 144, h: 19, color: '#C76535' },
      { x: 168, h: 30, color: '#1B6B4F' },
      { x: 192, h: 22, color: '#546159' },
      { x: 216, h: 38, color: '#1B6B4F' },
    ].map((bar, i) => (
      <rect
        key={i}
        x={bar.x}
        y={316 - bar.h}
        width="16"
        height={bar.h}
        rx="4"
        fill={bar.color}
      />
    ))}
    <text x="352" y="290" textAnchor="end" fill="#1B6B4F" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="18" fontWeight="800">
      {activeJobs}
    </text>
    <text x="352" y="305" textAnchor="end" fill="#5A6660" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9" fontWeight="600">
      OPEN ROLES
    </text>

    {/* Floating Auto-Generated Job Poster Card */}
    <g transform="translate(334, 118)">
      <rect x="0" y="0" width="184" height="238" rx="14" fill="#FFFFFF" stroke="#DCD6C9" strokeWidth="1.5" className="dark:fill-[#1A211D] dark:stroke-[#323D37]" />
      <rect x="0" y="0" width="184" height="62" rx="14" fill="#15543E" />
      <rect x="0" y="48" width="184" height="14" fill="#15543E" />
      <rect x="0" y="62" width="184" height="4" fill="#C76535" />
      <text x="14" y="24" fill="#FFFFFF" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9" fontWeight="800" letterSpacing="0.8">
        AUTO POSTER
      </text>
      <text x="14" y="46" fill="#DDF0E7" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fontWeight="800">
        We Are Hiring
      </text>

      <rect x="14" y="80" width="128" height="10" rx="3" fill="#1C221F" className="dark:fill-[#EAE7DF]" />
      <rect x="14" y="96" width="90" height="8" rx="3" fill="#9AA59F" />
      <rect x="14" y="116" width="156" height="26" rx="6" fill="#EAF4EF" />
      <text x="24" y="133" fill="#144D39" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="10" fontWeight="800">
        ₹12 - 17 LPA · Hybrid
      </text>

      {/* Skill chips */}
      <rect x="14" y="152" width="44" height="16" rx="8" fill="#F2EFE8" />
      <rect x="64" y="152" width="54" height="16" rx="8" fill="#F2EFE8" />
      <rect x="124" y="152" width="38" height="16" rx="8" fill="#F2EFE8" />

      {/* Bottom CTA + Mini QR */}
      <rect x="14" y="182" width="156" height="42" rx="8" fill="#1C221F" />
      <text x="26" y="201" fill="#FFFFFF" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="10" fontWeight="800">
        Scan to Apply
      </text>
      <text x="26" y="214" fill="#9EB0A6" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="7.5">
        CareerConnect QR
      </text>
      <rect x="132" y="189" width="28" height="28" rx="4" fill="#FFFFFF" />
      {/* Mini QR pixels */}
      <rect x="136" y="193" width="7" height="7" fill="#1C221F" />
      <rect x="149" y="193" width="7" height="7" fill="#1C221F" />
      <rect x="136" y="206" width="7" height="7" fill="#1C221F" />
      <rect x="146" y="203" width="4" height="4" fill="#1C221F" />
      <rect x="152" y="209" width="4" height="4" fill="#1C221F" />
    </g>

    {/* Floating Notification Pill */}
    <g transform="translate(86, 326)">
      <rect x="0" y="0" width="232" height="62" rx="12" fill="#FFFFFF" stroke="#DCD6C9" strokeWidth="1.5" className="dark:fill-[#1B231F] dark:stroke-[#323D37]" />
      <rect x="12" y="13" width="36" height="36" rx="9" fill="#FBF2EC" />
      <path d="M30 22a6 6 0 0 0-6 6v4l-2 2v1h16v-1l-2-2v-4a6 6 0 0 0-6-6Z" stroke="#C76535" strokeWidth="1.8" fill="none" />
      <circle cx="30" cy="39" r="1.8" fill="#C76535" />
      <text x="58" y="29" fill="#1C221F" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11" fontWeight="800" className="dark:fill-[#F4F2EC]">
        Instant Status Alerts
      </text>
      <text x="58" y="45" fill="#5A6660" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9.5" fontWeight="500" className="dark:fill-[#9AA59F]">
        {placements} verified placement{placements === 1 ? '' : 's'} notified live
      </text>
    </g>
  </svg>
);

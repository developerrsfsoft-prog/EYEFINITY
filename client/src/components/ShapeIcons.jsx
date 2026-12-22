import React from 'react';

export function FrameShapeIcon({ shape, size = 76 }) {
  const stroke = 'currentColor';
  switch (shape) {
    case 'rectangle':
      return (
        <svg width={size} height={size * 0.42} viewBox="0 0 120 50" fill="none" aria-hidden="true">
          <rect x="6" y="10" width="44" height="30" rx="5" stroke={stroke} strokeWidth="2.2" />
          <rect x="70" y="10" width="44" height="30" rx="5" stroke={stroke} strokeWidth="2.2" />
          <path d="M50 20C54 16 66 16 70 20" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="2" y1="16" x2="6" y2="16" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="114" y1="16" x2="118" y2="16" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'round':
      return (
        <svg width={size} height={size * 0.42} viewBox="0 0 120 50" fill="none" aria-hidden="true">
          <circle cx="30" cy="25" r="18" stroke={stroke} strokeWidth="2.2" />
          <circle cx="90" cy="25" r="18" stroke={stroke} strokeWidth="2.2" />
          <path d="M48 22C53 16 67 16 72 22" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="6" y1="21" x2="12" y2="21" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="108" y1="21" x2="114" y2="21" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'square':
      return (
        <svg width={size} height={size * 0.42} viewBox="0 0 120 50" fill="none" aria-hidden="true">
          <rect x="8" y="8" width="42" height="34" rx="7" stroke={stroke} strokeWidth="2.2" />
          <rect x="70" y="8" width="42" height="34" rx="7" stroke={stroke} strokeWidth="2.2" />
          <path d="M50 18C55 15 65 15 70 18" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="3" y1="15" x2="8" y2="15" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="112" y1="15" x2="117" y2="15" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'oval':
      return (
        <svg width={size} height={size * 0.42} viewBox="0 0 120 50" fill="none" aria-hidden="true">
          <ellipse cx="29" cy="25" rx="22" ry="15" stroke={stroke} strokeWidth="2.2" />
          <ellipse cx="91" cy="25" rx="22" ry="15" stroke={stroke} strokeWidth="2.2" />
          <path d="M51 22C55 18 65 18 69 22" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="2" y1="21" x2="7" y2="21" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="113" y1="21" x2="118" y2="21" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'cat-eye':
    default:
      return (
        <svg width={size} height={size * 0.42} viewBox="0 0 120 50" fill="none" aria-hidden="true">
          <path
            d="M4 11C18 11 42 15 49 20C50 32 41 40 28 40C14 40 8 27 4 11Z"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M116 11C102 11 78 15 71 20C70 32 79 40 92 40C106 40 112 27 116 11Z"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M49 20C54 16 66 16 71 20" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
}

export function SizingDiagram() {
  return (
    <div
      style={{
        background: 'var(--bg-white)',
        border: '1px solid var(--border)',
        borderRadius: 6,
        padding: '32px 24px',
      }}
    >
      <svg
        viewBox="0 0 760 220"
        fill="none"
        style={{ width: '100%', maxWidth: 720, margin: '0 auto', display: 'block' }}
        role="img"
        aria-label="Eyefinity frame sizing diagram showing Frame Width, Lens Width, Bridge Distance, and Temple Length"
      >
        {/* Front Frame Width Dimension */}
        <line x1="60" y1="26" x2="430" y2="26" stroke="#115E59" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1="60" y1="18" x2="60" y2="34" stroke="#115E59" strokeWidth="1.5" />
        <line x1="430" y1="18" x2="430" y2="34" stroke="#115E59" strokeWidth="1.5" />
        <text x="245" y="18" textAnchor="middle" fill="#115E59" fontSize="11" fontWeight="600" letterSpacing="1.6">
          01 • TOTAL FRAME WIDTH (128 – 145 MM)
        </text>

        {/* Left & Right Lenses Front View */}
        <rect x="74" y="56" width="144" height="98" rx="20" stroke="#111418" strokeWidth="3.2" fill="#FAF9F6" />
        <rect x="272" y="56" width="144" height="98" rx="20" stroke="#111418" strokeWidth="3.2" fill="#FAF9F6" />
        <path d="M218 86C231 70 259 70 272 86" stroke="#111418" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="60" y1="74" x2="74" y2="74" stroke="#111418" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="416" y1="74" x2="430" y2="74" stroke="#111418" strokeWidth="3.5" strokeLinecap="round" />

        {/* Lens Width Callout */}
        <line x1="80" y1="106" x2="212" y2="106" stroke="#666E78" strokeWidth="1.2" />
        <text x="146" y="124" textAnchor="middle" fill="#3E454D" fontSize="11" fontWeight="600">
          LENS WIDTH (50–55 MM)
        </text>

        {/* Bridge Callout */}
        <line x1="218" y1="176" x2="272" y2="176" stroke="#115E59" strokeWidth="1.6" />
        <line x1="218" y1="168" x2="218" y2="184" stroke="#115E59" strokeWidth="1.6" />
        <line x1="272" y1="168" x2="272" y2="184" stroke="#115E59" strokeWidth="1.6" />
        <text x="245" y="198" textAnchor="middle" fill="#115E59" fontSize="10.5" fontWeight="600" letterSpacing="1.2">
          02 • BRIDGE (16–22 MM)
        </text>

        {/* Side Temple Profile */}
        <path
          d="M500 84H682C702 84 714 96 714 114V146C714 152 706 154 702 148L692 122C689 112 682 106 670 106H500Z"
          stroke="#111418"
          strokeWidth="3"
          fill="#FAF9F6"
        />
        <line x1="500" y1="54" x2="714" y2="54" stroke="#115E59" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1="500" y1="46" x2="500" y2="62" stroke="#115E59" strokeWidth="1.5" />
        <line x1="714" y1="46" x2="714" y2="62" stroke="#115E59" strokeWidth="1.5" />
        <text x="607" y="42" textAnchor="middle" fill="#115E59" fontSize="11" fontWeight="600" letterSpacing="1.4">
          03 • TEMPLE LENGTH (138–148 MM)
        </text>
        <text x="607" y="182" textAnchor="middle" fill="#666E78" fontSize="11">
          Example Stamp: 52 □ 18 — 142
        </text>
      </svg>
    </div>
  );
}

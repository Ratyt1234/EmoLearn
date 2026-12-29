import React, { useId } from 'react';

/**
 * Modern brain + emotion-inspired mark for EmoLearn.
 * Uses unique gradient IDs so multiple instances can coexist safely.
 */
export default function EmoLearnLogo({
  size = 40,
  glow = false,
  variant = 'default',
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `emolearn-g-${uid}`;
  const innerGlowId = `emolearn-ig-${uid}`;
  const isLavender = variant === 'lavender';

  const startColor = isLavender ? '#8B6EB8' : '#A855F7';
  const midColor = isLavender ? '#A78BFA' : '#3B82F6';
  const endColor = isLavender ? '#DCD0EF' : '#22D3EE';
  const glowCenter = isLavender ? '#8B6EB8' : '#6366F1';
  const glowMid = isLavender ? '#C9B8E8' : '#0EA5E9';
  const dotColor = isLavender ? '#DCD0EF' : '#22D3EE';

  return (
    <span
      className={`emolearn-logo${glow ? ' is-glowing' : ''}${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {glow && <span className="emolearn-logo-halo" />}
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={startColor} />
            <stop offset="52%" stopColor={midColor} />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
          <radialGradient id={innerGlowId} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor={glowCenter} stopOpacity="0.34" />
            <stop offset="65%" stopColor={glowMid} stopOpacity="0.1" />
            <stop offset="100%" stopColor="#08090D" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="2" y="2" width="60" height="60" rx="18" fill="#0D0F18" />
        <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${innerGlowId})`} />
        <rect
          x="2.75"
          y="2.75"
          width="58.5"
          height="58.5"
          rx="17.25"
          stroke={`url(#${gradId})`}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Stylized symmetric brain hemispheres */}
        <path
          d="M32 16.5c-2.8-2.6-7.6-2.4-10.2.8-1.4 1.7-1.9 3.9-1.7 6-3.1 1-5.1 4.1-4.8 7.4.2 2.2 1.4 4.1 3.1 5.3-.5 2.7.5 5.6 2.7 7.4 2.8 2.3 7.2 2.6 10.9.3V16.5Z"
          stroke={`url(#${gradId})`}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M32 16.5c2.8-2.6 7.6-2.4 10.2.8 1.4 1.7 1.9 3.9 1.7 6 3.1 1 5.1 4.1 4.8 7.4-.2 2.2-1.4 4.1-3.1 5.3.5 2.7-.5 5.6-2.7 7.4-2.8 2.3-7.2 2.6-10.9.3V16.5Z"
          stroke={`url(#${gradId})`}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Emotional neural pathways / pulse */}
        <path
          d="M22.5 26.5c2.6.4 4.3 2.2 4.3 4.5s-1.7 4-4.3 4.4"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M41.5 26.5c-2.6.4-4.3 2.2-4.3 4.5s1.7 4 4.3 4.4"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Subtle glowing heart/spark node at center */}
        <circle cx="32" cy="30.5" r="2.6" fill={dotColor} className="emolearn-core-dot" />
        <path
          d="M26.5 41.2c1.6-2.1 3.4-3 5.5-3s3.9.9 5.5 3"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
      </svg>
    </span>
  );
}

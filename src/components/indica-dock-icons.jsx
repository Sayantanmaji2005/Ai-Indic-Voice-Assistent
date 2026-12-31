"use client";

import React, { useId } from "react";

/**
 * Handcrafted duotone + micro-textured vector icons for the Live Indica Floating Dock.
 * Preserves Indica's crisp minimalist silhouette while adding layered depth, inner hatch/grille
 * texture, subtle specular gradients, and active state micro-accents.
 */
export function IndicaDockIcon({ name, active = false, muted = false, size = 20 }) {
  const uid = useId().replace(/:/g, "");
  const gTint = `${uid}-tint`;
  const gSheen = `${uid}-sheen`;
  const pHatch = `${uid}-hatch`;

  const commonSvgProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    className: "indica-dock-svg-icon",
    "aria-hidden": "true",
  };

  if (name === "transcript") {
    return (
      <svg {...commonSvgProps}>
        <defs>
          <linearGradient id={gTint} x1="3" y1="4" x2="21" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="currentColor" stopOpacity={active ? "0.2" : "0.1"} />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
          </linearGradient>
          <pattern id={pHatch} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.8" />
          </pattern>
        </defs>
        <path
          d="M5.5 4.5h13A2.5 2.5 0 0 1 21 7v8.2a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.1a.45.45 0 0 1-.7-.37V17.7A2.5 2.5 0 0 1 3 15.3V7a2.5 2.5 0 0 1 2.5-2.5Z"
          fill={`url(#${gTint})`}
        />
        <path
          d="M5.5 4.5h13A2.5 2.5 0 0 1 21 7v8.2a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.1a.45.45 0 0 1-.7-.37V17.7A2.5 2.5 0 0 1 3 15.3V7a2.5 2.5 0 0 1 2.5-2.5Z"
          fill={`url(#${pHatch})`}
        />
        <path
          d="M5.5 4.5h13A2.5 2.5 0 0 1 21 7v8.2a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.1a.45.45 0 0 1-.7-.37V17.7A2.5 2.5 0 0 1 3 15.3V7a2.5 2.5 0 0 1 2.5-2.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Crisp interior message wave bars */}
        <path
          d="M7.75 9.3h8.5M7.75 12.6h5.4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        {active && <circle cx="17.2" cy="12.6" r="1.1" fill="currentColor" />}
      </svg>
    );
  }

  if (name === "mic") {
    return (
      <svg {...commonSvgProps}>
        <defs>
          <linearGradient id={gSheen} x1="9" y1="3" x2="15" y2="15" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.34" />
            <stop offset="55%" stopColor="currentColor" stopOpacity="0.14" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.28" />
          </linearGradient>
          <pattern id={pHatch} width="2.6" height="2.6" patternUnits="userSpaceOnUse">
            <circle cx="1.2" cy="1.2" r="0.55" fill="currentColor" fillOpacity="0.35" />
          </pattern>
        </defs>
        {/* Condenser capsule filled with subtle mesh dot texture */}
        <rect x="9" y="2.8" width="6" height="11.2" rx="3" fill={`url(#${gSheen})`} />
        <rect x="9.6" y="3.6" width="4.8" height="7.4" rx="2.4" fill={`url(#${pHatch})`} />
        <rect
          x="9"
          y="2.8"
          width="6"
          height="11.2"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        {/* Capsule specular highlight */}
        <path
          d="M10.7 5.2v3.6"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* Acoustic cradle & pedestal */}
        <path
          d="M5.6 10.7a6.4 6.4 0 0 0 12.8 0"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M12 17.2v3.5M8.8 20.7h6.4"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {muted && (
          <path
            d="M4.2 4.2L19.8 19.8"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  if (name === "camera") {
    return (
      <svg {...commonSvgProps}>
        <defs>
          <linearGradient id={gTint} x1="3" y1="6" x2="17" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="currentColor" stopOpacity={active ? "0.22" : "0.1"} />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
          </linearGradient>
          <pattern id={pHatch} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" strokeOpacity="0.11" strokeWidth="0.75" />
          </pattern>
        </defs>
        <rect x="2.8" y="6.2" width="13.8" height="11.6" rx="3" fill={`url(#${gTint})`} />
        <rect x="2.8" y="6.2" width="13.8" height="11.6" rx="3" fill={`url(#${pHatch})`} />
        <path
          d="M16.6 10.1l4-2.4a.9.9 0 0 1 1.35.78v7.04a.9.9 0 0 1-1.35.78l-4-2.4V10.1Z"
          fill="currentColor"
          fillOpacity={active ? "0.18" : "0.08"}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <rect
          x="2.8"
          y="6.2"
          width="13.8"
          height="11.6"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        {/* Optical lens ring inside body */}
        <circle
          cx="9.6"
          cy="12"
          r="2.8"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeOpacity="0.85"
        />
        {active ? (
          <circle cx="9.6" cy="12" r="1.1" fill="#0f766e" />
        ) : (
          <path
            d="M3.8 4.4L19.8 20.4"
            stroke="currentColor"
            strokeWidth="1.95"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  if (name === "switchCamera") {
    return (
      <svg {...commonSvgProps}>
        <defs>
          <linearGradient id={gTint} x1="4" y1="5" x2="20" y2="19" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        <path
          d="M4.2 8.8A2.2 2.2 0 0 1 6.4 6.6h1.3l1.1-1.6h6.4l1.1 1.6h1.3a2.2 2.2 0 0 1 2.2 2.2v7.8a2.2 2.2 0 0 1-2.2 2.2H6.4a2.2 2.2 0 0 1-2.2-2.2V8.8Z"
          fill={`url(#${gTint})`}
        />
        <path
          d="M5.5 9.3a6.9 6.9 0 0 1 11.7-2.2l1.3 1.4M18.5 14.7a6.9 6.9 0 0 1-11.7 2.2l-1.3-1.4"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18.7 5.2v3.5h-3.5M5.3 18.8v-3.5h3.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="12"
          cy="12"
          r="2.4"
          fill="currentColor"
          fillOpacity="0.15"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    );
  }

  if (name === "screenShare") {
    return (
      <svg {...commonSvgProps}>
        <defs>
          <linearGradient id={gTint} x1="3" y1="4" x2="21" y2="17" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="currentColor" stopOpacity={active ? "0.24" : "0.11"} />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
          </linearGradient>
          <pattern id={pHatch} width="3" height="3" patternUnits="userSpaceOnUse">
            <path d="M0 3L3 0" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect x="2.8" y="4" width="18.4" height="12.6" rx="2.6" fill={`url(#${gTint})`} />
        <rect x="2.8" y="4" width="18.4" height="12.6" rx="2.6" fill={`url(#${pHatch})`} />
        <rect
          x="2.8"
          y="4"
          width="18.4"
          height="12.6"
          rx="2.6"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M8.6 20h6.8M12 16.6V20"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {active ? (
          <>
            <path
              d="M9.7 8.1l4.6 4.6M14.3 8.1l-4.6 4.6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="18.1" cy="6.8" r="1.15" fill="currentColor" />
          </>
        ) : (
          <path
            d="M12 13.5V7.7m0 0l-2.4 2.4M12 7.7l2.4 2.4"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    );
  }

  if (name === "clipboardPaste") {
    return (
      <svg {...commonSvgProps}>
        <defs>
          <linearGradient id={gTint} x1="5" y1="4" x2="19" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="currentColor" stopOpacity={active ? "0.22" : "0.1"} />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
          </linearGradient>
          <pattern id={pHatch} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
            <line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" strokeOpacity="0.09" strokeWidth="0.75" />
          </pattern>
        </defs>
        <rect x="4.5" y="4.8" width="13.2" height="16" rx="2.4" fill={`url(#${gTint})`} />
        <rect x="4.5" y="4.8" width="13.2" height="16" rx="2.4" fill={`url(#${pHatch})`} />
        <path
          d="M14.8 4.8h.5a2.4 2.4 0 0 1 2.4 2.4v2M17.7 16.2v2.2a2.4 2.4 0 0 1-2.4 2.4H6.9a2.4 2.4 0 0 1-2.4-2.4V7.2a2.4 2.4 0 0 1 2.4-2.4h.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <rect
          x="8.1"
          y="2.9"
          width="6"
          height="3.4"
          rx="1.2"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.65"
        />
        {/* Frame corners + incoming snap arrow */}
        <path
          d="M13 12.8h7.5m0 0l-2.3-2.3m2.3 2.3l-2.3 2.3"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7.6 10.6h3.2M7.6 14.8h2.6"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "miniHud") {
    return (
      <svg {...commonSvgProps}>
        <defs>
          <linearGradient id={gTint} x1="2.8" y1="4.5" x2="21.2" y2="19.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="currentColor" stopOpacity={active ? "0.2" : "0.09"} />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <rect x="2.8" y="4.5" width="18.4" height="14.6" rx="2.6" fill={`url(#${gTint})`} />
        <path
          d="M21.2 10.2V7.1a2.6 2.6 0 0 0-2.6-2.6H5.4a2.6 2.6 0 0 0-2.6 2.6v9.4a2.6 2.6 0 0 0 2.6 2.6h4.2"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Popped-out shaded PiP card */}
        <rect
          x="11.4"
          y="12"
          width="9.8"
          height="7.4"
          rx="2"
          fill="currentColor"
          fillOpacity={active ? "0.26" : "0.14"}
          stroke="currentColor"
          strokeWidth="1.75"
        />
        {/* Subtle pop-out guide chevron */}
        <path
          d="M6.4 8.3l3.1 2.7m0 0H7.1m2.4 0V8.7"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // "endCall"
  return (
    <svg {...commonSvgProps}>
      <defs>
        <linearGradient id={gTint} x1="4" y1="5" x2="20" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <path
        d="M5.4 5.9a1.8 1.8 0 0 1 1.95-.5l2.55.85a1.8 1.8 0 0 1 1.2 1.48l.22 1.7a1.8 1.8 0 0 1-.52 1.5l-.95.95a11.3 11.3 0 0 0 2.27 2.27l.95-.95a1.8 1.8 0 0 1 1.5-.52l1.7.22a1.8 1.8 0 0 1 1.48 1.2l.85 2.55a1.8 1.8 0 0 1-.5 1.95l-.66.66c-.82.82-2.06 1.08-3.15.63C9.68 18.08 5.92 14.32 4.1 9.71c-.45-1.09-.19-2.33.63-3.15l.67-.66Z"
        fill={`url(#${gTint})`}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M4.2 4.2L19.8 19.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

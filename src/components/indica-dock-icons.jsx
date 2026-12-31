"use client";

import React from "react";

/**
 * Clean architectural black-outline vector icons for the Live Indica Floating Dock.
 * Sharp uniform stroke geometry with zero cartoon blobs, hatches, or glossy fills.
 */
export function IndicaDockIcon({ name, active = false, muted = false, size = 19 }) {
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
        <path
          d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.8L5.2 20.2a.4.4 0 0 1-.6-.33V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinejoin="round"
        />
        <path
          d="M7.8 9.6h8.4M7.8 12.8h5.2"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "mic") {
    return (
      <svg {...commonSvgProps}>
        <rect
          x="9"
          y="2.8"
          width="6"
          height="11.2"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.85"
        />
        <path
          d="M10.7 6.8h2.6M10.7 9.6h2.6"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.82"
        />
        <path
          d="M5.5 10.8a6.5 6.5 0 0 0 13 0M12 17.3v3.6M8.8 20.9h6.4"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        {muted && (
          <path
            d="M4.2 4.2L19.8 19.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  if (name === "camera") {
    return (
      <svg {...commonSvgProps}>
        <rect
          x="2.8"
          y="6.2"
          width="13.6"
          height="11.6"
          rx="2.6"
          stroke="currentColor"
          strokeWidth="1.85"
        />
        <path
          d="M16.4 10.2l4.1-2.3a.8.8 0 0 1 1.2.7v6.8a.8.8 0 0 1-1.2.7l-4.1-2.3v-3.6Z"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinejoin="round"
        />
        <circle
          cx="9.6"
          cy="12"
          r="2.4"
          stroke="currentColor"
          strokeWidth="1.65"
        />
        {!active && (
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
        <path
          d="M6.2 8.2a6.9 6.9 0 0 1 11.4-1.5l1.1 1.2M17.8 15.8a6.9 6.9 0 0 1-11.4 1.5l-1.1-1.2"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18.9 4.8v3.4h-3.4M5.1 19.2v-3.4h3.4"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="12"
          cy="12"
          r="2.35"
          stroke="currentColor"
          strokeWidth="1.75"
        />
      </svg>
    );
  }

  if (name === "screenShare") {
    return (
      <svg {...commonSvgProps}>
        <rect
          x="2.8"
          y="4.2"
          width="18.4"
          height="12.4"
          rx="2.3"
          stroke="currentColor"
          strokeWidth="1.85"
        />
        <path
          d="M8.5 20h7M12 16.6V20"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        {active ? (
          <path
            d="M9.8 8.3l4.4 4.4M14.2 8.3l-4.4 4.4"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M12 13.4V7.8m0 0-2.4 2.4M12 7.8l2.4 2.4"
            stroke="currentColor"
            strokeWidth="1.85"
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
        <path
          d="M14.6 4.8h.7a2.2 2.2 0 0 1 2.2 2.2v1.8M17.5 16.2v2.4a2.2 2.2 0 0 1-2.2 2.2H6.7a2.2 2.2 0 0 1-2.2-2.2V7a2.2 2.2 0 0 1 2.2-2.2h.7"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <rect
          x="8.1"
          y="3"
          width="5.8"
          height="3.2"
          rx="1.1"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M12.6 12.6h7.6m0 0-2.3-2.3m2.3 2.3-2.3 2.3"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "miniHud") {
    return (
      <svg {...commonSvgProps}>
        <path
          d="M21.2 10.4V7.1a2.4 2.4 0 0 0-2.4-2.4H5.2a2.4 2.4 0 0 0-2.4 2.4v9.4a2.4 2.4 0 0 0 2.4 2.4h4.4"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <rect
          x="11.6"
          y="12.1"
          width="9.6"
          height="7.2"
          rx="1.8"
          stroke="currentColor"
          strokeWidth="1.85"
        />
        <path
          d="M6.8 8.4l2.7 2.5m0 0H7.3m2.2 0V8.7"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // "endCall"
  return (
    <svg {...commonSvgProps}>
      <path
        d="M5.6 5.8a1.6 1.6 0 0 1 1.78-.45l2.42.8a1.6 1.6 0 0 1 1.07 1.32l.2 1.6a1.6 1.6 0 0 1-.46 1.34l-.9.9a11.2 11.2 0 0 0 2.38 2.38l.9-.9a1.6 1.6 0 0 1 1.34-.46l1.6.2a1.6 1.6 0 0 1 1.32 1.07l.8 2.42a1.6 1.6 0 0 1-.45 1.78l-.62.62c-.78.78-1.95 1.02-2.98.6C9.5 18.02 5.98 14.5 4.4 9.4c-.42-1.03-.18-2.2.6-2.98l.6-.62Z"
        stroke="currentColor"
        strokeWidth="1.8"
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

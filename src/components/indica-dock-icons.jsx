"use client";

import React from "react";

/**
 * Modern minimalist black-outline vector icons for the Live Indica Floating Dock.
 * Precision 24x24 geometric grid, uniform 1.85px round strokes, zero clutter or fills.
 */
export function IndicaDockIcon({ name, active = false, muted = false, size = 19 }) {
  const svgProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    className: "indica-dock-svg-icon",
    stroke: "currentColor",
    strokeWidth: "1.85",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  if (name === "transcript") {
    return (
      <svg {...svgProps}>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
        <path d="M8.5 10.5h7M8.5 14h4.5" strokeWidth="1.75" />
      </svg>
    );
  }

  if (name === "mic") {
    return (
      <svg {...svgProps}>
        <rect x="9" y="2.5" width="6" height="11" rx="3" />
        <path d="M5.5 10.5a6.5 6.5 0 0 0 13 0" />
        <path d="M12 17v4M8.5 21h7" />
        {muted && <path d="M4 4l16 16" strokeWidth="2" />}
      </svg>
    );
  }

  if (name === "camera") {
    return (
      <svg {...svgProps}>
        <rect x="2.5" y="6" width="13.5" height="12" rx="2.5" />
        <path d="m16 10 4.4-2.5a.8.8 0 0 1 1.1.7v7.6a.8.8 0 0 1-1.1.7L16 14" />
        {!active && <path d="M3.5 3.5l17 17" strokeWidth="1.95" />}
      </svg>
    );
  }

  if (name === "switchCamera") {
    return (
      <svg {...svgProps}>
        <path d="M11 19H4.5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2h2.2l1.4-1.8a1 1 0 0 1 .8-.4h6.2a1 1 0 0 1 .8.4l1.4 1.8h2.2a2 2 0 0 1 2 2V11" />
        <circle cx="11.5" cy="12.5" r="2.7" />
        <path d="M15.5 19.5h5v-4.5" strokeWidth="1.75" />
        <path d="M20.5 15a5 5 0 0 1-7.8 4.2" strokeWidth="1.75" />
      </svg>
    );
  }

  if (name === "screenShare") {
    return (
      <svg {...svgProps}>
        <rect x="2.5" y="4" width="19" height="13" rx="2.4" />
        <path d="M8.5 20.5h7M12 17v3.5" />
        {active ? (
          <path d="m9.8 8.3 4.4 4.4M14.2 8.3l-4.4 4.4" />
        ) : (
          <path d="M12 13.5V7.8M9.5 10.3 12 7.8l2.5 2.5" />
        )}
      </svg>
    );
  }

  if (name === "clipboardPaste") {
    return (
      <svg {...svgProps}>
        <rect x="8.5" y="2.8" width="7" height="3.2" rx="1" />
        <path d="M15.5 4.4H17a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6.4a2 2 0 0 1 2-2h1.5" />
        <path d="M9 11.5h6M9 15h4" strokeWidth="1.75" />
      </svg>
    );
  }

  if (name === "miniHud") {
    return (
      <svg {...svgProps}>
        <rect x="2.5" y="4.5" width="19" height="15" rx="2.4" />
        <rect x="12.2" y="11.5" width="6.8" height="5" rx="1.2" />
      </svg>
    );
  }

  // "endCall" — Crisp iconic modern phone hang-up silhouette
  return (
    <svg {...svgProps}>
      <path d="M4.2 14.8c4.4-3.8 11.2-3.8 15.6 0a1.5 1.5 0 0 1 .2 2l-1.2 1.6a1.4 1.4 0 0 1-1.7.4l-2.5-.9a1.4 1.4 0 0 1-.9-1.2l-.1-1.1a10.4 10.4 0 0 0-3.2 0l-.1 1.1a1.4 1.4 0 0 1-.9 1.2l-2.5.9a1.4 1.4 0 0 1-1.7-.4L4 16.8a1.5 1.5 0 0 1 .2-2Z" />
    </svg>
  );
}

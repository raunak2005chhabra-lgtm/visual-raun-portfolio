import React from 'react';

// Line icons drawn to match lucide's style (24px grid, 2px round strokes),
// since the icon library no longer ships brand logos.
const base = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const InstagramIcon = ({ size = 24, ...rest }) => (
  <svg width={size} height={size} {...base} {...rest}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none" />
  </svg>
);

export const LinkedinIcon = ({ size = 24, ...rest }) => (
  <svg width={size} height={size} {...base} {...rest}>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 10.5V16.5" />
    <circle cx="8" cy="7.6" r="0.6" fill="currentColor" stroke="none" />
    <path d="M12 16.5V10.5M12 13.2c0-1.6 1-2.7 2.4-2.7S16.5 11.4 16.5 13v3.5" />
  </svg>
);

export const WhatsappIcon = ({ size = 24, ...rest }) => (
  <svg width={size} height={size} {...base} {...rest}>
    {/* round speech bubble with its tail at the lower left */}
    <path d="M3.5 20.5l1.3-4.1A8.5 8.5 0 1 1 8 19.6z" />
    {/* handset */}
    <path d="M9.2 8.6c.3-.4.8-.4 1 0l.7 1.3c.1.3 0 .6-.2.8l-.5.4c.5 1.1 1.4 2 2.5 2.5l.4-.5c.2-.2.5-.3.8-.2l1.3.7c.4.2.4.7 0 1-.6.7-1.5 1-2.3.7a7.2 7.2 0 0 1-4.4-4.4c-.3-.8 0-1.7.7-2.3z" />
  </svg>
);

import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export const IconMap = (p: P) => (<svg {...base} {...p}><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" /><path d="M9 4v14M15 6v14" /></svg>);
export const IconAsk = (p: P) => (<svg {...base} {...p}><path d="M21 12a8 8 0 1 1-3.2-6.4" /><path d="M8.5 9a3.5 3.5 0 1 1 5 3c-.9.6-1.5 1.2-1.5 2.2" /><circle cx="12" cy="17.5" r=".6" fill="currentColor" /></svg>);
export const IconReport = (p: P) => (<svg {...base} {...p}><path d="M4 20l4-1 10-10a2.8 2.8 0 0 0-4-4L4 15v5z" /><path d="M13 6l4 4" /></svg>);
export const IconMethod = (p: P) => (<svg {...base} {...p}><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z" /><path d="M8 9h8M8 13h6" /></svg>);
export const IconPlus = (p: P) => (<svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>);
export const IconMinus = (p: P) => (<svg {...base} {...p}><path d="M5 12h14" /></svg>);
export const IconReset = (p: P) => (<svg {...base} {...p}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>);
export const IconMenu = (p: P) => (<svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
export const IconClose = (p: P) => (<svg {...base} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>);
export const IconBack = (p: P) => (<svg {...base} {...p}><path d="M15 5l-7 7 7 7" /></svg>);
export const IconCheck = (p: P) => (<svg {...base} {...p}><path d="M5 12.5l4.5 4.5L19 7" /></svg>);
export const IconAlert = (p: P) => (<svg {...base} {...p}><path d="M12 4l9 16H3l9-16z" /><path d="M12 10v4M12 17v.5" /></svg>);
export const IconClock = (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
export const IconFlare = (p: P) => (<svg {...base} {...p}><path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-5 0 2 1 3 2 3 0-3 1-5 1-7z" /></svg>);
export const IconChevron = (p: P) => (<svg {...base} {...p}><path d="M6 9l6 6 6-6" /></svg>);
export const IconCloudOff = (p: P) => (<svg {...base} {...p}><path d="M4 4l16 16" /><path d="M7.5 18H6a4 4 0 0 1-.6-7.95" /><path d="M9 6.2A5.5 5.5 0 0 1 17.5 10a3.6 3.6 0 0 1 2.9 5.6" /><path d="M11 18h6" /></svg>);
export const IconPin = (p: P) => (<svg {...base} {...p}><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>);

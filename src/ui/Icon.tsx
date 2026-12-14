import type { VoiceKind } from '@/music/types';

const PATHS = {
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none" />,
  rec: <circle cx="12" cy="12" r="6" fill="currentColor" stroke="none" />,
  undo: <path d="M9 7 4.5 11.5 9 16M5 11.5h9.5a4.5 4.5 0 0 1 0 9H12" />,
  redo: <path d="m15 7 4.5 4.5L15 16m4-4.5H9.5a4.5 4.5 0 0 0 0 9H12" />,
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <circle cx="9" cy="9" r="1.2" fill="currentColor" />
      <circle cx="15" cy="15" r="1.2" fill="currentColor" />
      <circle cx="15" cy="9" r="1.2" fill="currentColor" />
      <circle cx="9" cy="15" r="1.2" fill="currentColor" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  download: <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" />,
  folder: <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
  save: <path d="M5 4.5h11l3 3V19a.5.5 0 0 1-.5.5h-13A.5.5 0 0 1 5 19zM8.5 4.5v4h6v-4M8 19.5v-6h8v6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M5 7h14M10 7V5h4v2m-6.5 0 .8 12h7.4l.8-12" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  left: <path d="m14.5 6-6 6 6 6" />,
  right: <path d="m9.5 6 6 6-6 6" />,
  close: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  keys: (
    <>
      <rect x="3" y="6.5" width="18" height="11" rx="2.5" />
      <path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8" />
    </>
  ),
  chain: <path d="M4 8h6v8H4zM14 8h6v8h-6zM10 12h4" />,
  more: (
    <>
      <circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

/** Little drawings of each instrument for the track headers, drawn for this app. */
const VOICE_PATHS: Record<VoiceKind, React.ReactNode> = {
  kick: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" />
    </>
  ),
  snare: (
    <>
      <ellipse cx="12" cy="10" rx="7.5" ry="2.6" />
      <path d="M4.5 10v5c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6v-5M8 12.4v5M12 12.6v5M16 12.4v5" />
    </>
  ),
  clap: (
    <>
      <path d="M9 19.5c-2.6-1-4-3.4-3.6-6.2l.8-5.3a1.3 1.3 0 0 1 2.6.3l-.3 3.2 3.6-6a1.3 1.3 0 0 1 2.2 1.3l-2.4 4.4 4.1-4a1.3 1.3 0 0 1 1.8 1.9L14 13.6" />
      <path d="M18 3.5 19 2M20.5 6.5l1.5-.6M20.5 10l1.4.4" />
    </>
  ),
  hatClosed: (
    <>
      <path d="M4 9.5c2-1.6 14-1.6 16 0M4 11.2c2 1.6 14 1.6 16 0" />
      <path d="M12 12.5v8M9.5 20.5h5M12 4v4.3" />
    </>
  ),
  hatOpen: (
    <>
      <path d="M4 7.5c2-1.6 14-1.6 16 0M4 13c2 1.6 14 1.6 16 0" />
      <path d="M12 14.3v6.2M9.5 20.5h5M12 3.5v2.8" />
    </>
  ),
  tom: (
    <>
      <ellipse cx="12" cy="8.5" rx="6.5" ry="2.4" />
      <path d="M5.5 8.5v6.5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4V8.5M5.5 12.5h13" />
    </>
  ),
  rim: (
    <>
      <ellipse cx="11" cy="14" rx="7.5" ry="2.6" />
      <path d="M3.5 14v2.5c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6V14M14 13.5l6-10" />
    </>
  ),
  bass: <path d="M3 15.5 8 7.5v8l5-8v8l5-8v8l3-4.5" />,
};

export function VoiceIcon({ voice, size = 20 }: { voice: VoiceKind; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {VOICE_PATHS[voice]}
    </svg>
  );
}

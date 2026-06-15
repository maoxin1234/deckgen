// Tiny inline SVG icon set (no icon dependency). 1.8 stroke, currentColor.
import type { SVGProps } from "react";

function Base({ children, size = 18, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Sparkles = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
    <path d="m6.3 6.3 1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4" />
  </Base>
);
export const Wand = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}>
    <path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M15 9l-9 9-3-3 9-9M17.8 6.2 19 5" />
  </Base>
);
export const Plus = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M12 5v14M5 12h14" /></Base>
);
export const Trash = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></Base>
);
export const ArrowUp = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M12 19V5M5 12l7-7 7 7" /></Base>
);
export const ArrowDown = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M12 5v14M19 12l-7 7-7-7" /></Base>
);
export const Download = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></Base>
);
export const Play = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M6 4l14 8-14 8V4z" /></Base>
);
export const Copy = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></Base>
);
export const ChevronLeft = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="m15 18-6-6 6-6" /></Base>
);
export const ChevronRight = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="m9 18 6-6-6-6" /></Base>
);
export const X = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M18 6 6 18M6 6l12 12" /></Base>
);
export const Palette = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}>
    <circle cx="13.5" cy="6.5" r="1.5" /><circle cx="17.5" cy="10.5" r="1.5" />
    <circle cx="6.5" cy="12.5" r="1.5" /><circle cx="8.5" cy="7.5" r="1.5" />
    <path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.2 0-1 .8-1.8 1.8-1.8H16a6 6 0 0 0 6-6c0-4.4-4.5-8-10-8z" />
  </Base>
);
export const Present = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></Base>
);
export const FileText = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></Base>
);
export const Cloud = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.3 9.2 4 4 0 0 0 7 17h10.5z" /></Base>
);
export const Share = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></Base>
);
export const Image = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></Base>
);
export const Undo = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-1" /></Base>
);
export const Redo = (p: SVGProps<SVGSVGElement> & { size?: number }) => (
  <Base {...p}><path d="m15 14 5-5-5-5" /><path d="M20 9H9a5 5 0 0 0 0 10h1" /></Base>
);
export const Spinner = ({ size = 18, ...p }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...p} style={{ animation: "spin 0.8s linear infinite", ...p.style }}>
    <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

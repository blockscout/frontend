// SPDX-License-Identifier: LicenseRef-Blockscout

// cspell:ignore gcube cblink hblink

// One-off New Year decor for eth.blockscout.com (season 2026/2027).
// Ported from the approved handoff (newyear-decor.css): timings, phases and order are kept 1:1.
// Theme switch: the app sets class "light" / "dark" on <html> (next-themes), not data-theme.

export const GARLAND_CSS = `
.xmas-garland {
  --ny-b1:#9F7AEA; --ny-b2:#0BC5EA; --ny-b3:#ED8936; --ny-b4:#3182CE; --ny-b5:#ECC94B;
  --ny-wire:rgba(16,17,18,.08); --ny-str:rgba(16,17,18,.16); --ny-cube-edge:rgba(16,17,18,.24);
  --ny-halo-max:.72;
}
.dark .xmas-garland {
  --ny-b1:#B794F4; --ny-b2:#76E4F7; --ny-b3:#F6AD55; --ny-b4:#63B3ED; --ny-b5:#FBD38D;
  --ny-wire:rgba(255,255,255,.12); --ny-str:rgba(255,255,255,.24); --ny-cube-edge:rgba(255,255,255,.88);
  --ny-halo-max:.88;
}

.xmas-garland{position:absolute;left:0;top:calc(100% - 4px);width:100%;height:40px;pointer-events:none;display:block;overflow:visible;z-index:3}
/* mobile: above the sticky mobile header (z-index sticky2 = 1102) so the glow is not cut off; still below overlays (1300+) */
@media (max-width: 999.98px){.xmas-garland{z-index:1103}}
.xmas-garland .wire{fill:none;stroke:var(--ny-wire);stroke-width:1}
.xmas-garland .str{stroke:var(--ny-str);stroke-width:1}
.xmas-garland .gcube{transform-box:view-box;animation:xmas-swing 6s ease-in-out infinite}
.xmas-garland .gcube .body{transform-box:fill-box;transform-origin:center;animation:xmas-cblink 2.4s ease-in-out infinite;animation-delay:var(--d)}
.xmas-garland .gcube .body polygon{fill:var(--c);stroke:var(--ny-cube-edge);stroke-width:1}
.xmas-garland .gcube .body path{fill:none;stroke:var(--ny-cube-edge);stroke-width:1;opacity:.8}
.xmas-garland .gcube .halo{fill:var(--c);filter:blur(6px);transform-box:fill-box;transform-origin:center}
.xmas-garland .gcube .halo{opacity:0;animation:xmas-hblink 2.4s ease-in-out infinite;animation-delay:var(--d)}
.dark .xmas-garland .gcube .halo{transform:scale(1.25)}
@keyframes xmas-cblink{0%,100%{opacity:.32}50%{opacity:1}}
@keyframes xmas-hblink{0%,100%{opacity:0}50%{opacity:var(--ny-halo-max)}}
@keyframes xmas-swing{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}

/* Reduced motion (system setting only): static frame, static glow, no flashes */
@media (prefers-reduced-motion: reduce) {
  .xmas-garland *{animation:none!important;transition:none!important}
  .xmas-garland .gcube .body{opacity:1}
  .xmas-garland .gcube .halo{opacity:calc(var(--ny-halo-max) * .72)}
}
`;

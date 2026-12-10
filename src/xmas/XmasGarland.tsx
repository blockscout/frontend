// SPDX-License-Identifier: LicenseRef-Blockscout

// cspell:ignore gcube cblink hblink

// Garland of cubes under the top bar. Ported 1:1 from the handoff (newyear-decor.js, buildGarland).
// The parent element must be position:relative; the wire sits on its bottom edge.

import React from 'react';

import { GARLAND_CSS } from './styles';

const SEG = 160;

function buildGarland(W: number) {
  const n = Math.ceil(W / SEG);
  // straight wire: every cube hangs on a 8px string from the same line
  // Safari ignores CSS filter:blur() on SVG elements, so the glow uses an SVG blur filter (same 6px radius)
  let out = '<defs><filter id="xmas-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter></defs>' +
    `<path class="wire" d="M0 4H${ W }"/>`;
  let k = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) {
      const x = i * SEG + 40 * (j + 1);
      const col = `var(--ny-b${ (k % 5) + 1 })`;
      const style = `--c:${ col };--d:${ -((k * 560) % 2400) }ms;transform-origin:${ x }px 4px;animation-delay:${ -(k * 700) }ms`;
      out += `<g class="gcube" data-i="${ k }" style="${ style }">` +
        `<line class="str" x1="${ x }" y1="4" x2="${ x }" y2="12"/>` +
        `<g transform="translate(${ x - 8 } 12)">` +
        `<circle class="halo" cx="8" cy="8" r="12" filter="url(#xmas-glow)"/>` +
        `<g class="body"><polygon points="8,0.5 15,4 15,12 8,15.5 1,12 1,4"/><path d="M8 8v7.5M8 8L1 4M8 8l7-4"/></g>` +
        `</g></g>`;
      k++;
    }
  }
  return out;
}

const XmasGarland = () => {
  const ref = React.useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    const svg = ref.current;
    const root = svg?.parentElement;
    if (!svg || !root) {
      return;
    }

    let lastWidth = -1;
    const build = () => {
      const W = root.clientWidth;
      if (W === lastWidth) {
        return;
      }
      lastWidth = W;
      svg.setAttribute('viewBox', `0 0 ${ W } 40`);
      svg.innerHTML = buildGarland(W);
    };

    const ro = new ResizeObserver(build);
    ro.observe(root);
    build();

    return () => {
      ro.disconnect();
      svg.innerHTML = '';
    };
  }, []);

  return (
    <>
      <style>{ GARLAND_CSS }</style>
      <svg ref={ ref } className="xmas-garland" aria-hidden="true"/>
    </>
  );
};

export default React.memo(XmasGarland);

export const heroArt = `<svg class="hero-art" viewBox="0 0 260 155" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="planetGlow"><stop stop-color="#a88cff" stop-opacity=".36"/><stop offset="1" stop-color="#a88cff" stop-opacity="0"/></radialGradient>
    <radialGradient id="planetBody" cx=".28" cy=".2" r=".92"><stop stop-color="#e0cfff"/><stop offset=".38" stop-color="#a387ff"/><stop offset=".78" stop-color="#6946c8"/><stop offset="1" stop-color="#38226d"/></radialGradient>
    <linearGradient id="orbitLine" x1="20" y1="110" x2="230" y2="30" gradientUnits="userSpaceOnUse"><stop stop-color="#e6a658" stop-opacity=".15"/><stop offset=".44" stop-color="#ffce88"/><stop offset="1" stop-color="#f8a95b" stop-opacity=".4"/></linearGradient>
    <clipPath id="planetClip"><circle cx="135" cy="76" r="42"/></clipPath>
  </defs>
  <ellipse cx="135" cy="77" rx="115" ry="76" fill="url(#planetGlow)"/>
  <ellipse cx="135" cy="78" rx="108" ry="26" transform="rotate(-19 135 78)" stroke="#b09bff" stroke-opacity=".22" stroke-width="1" stroke-dasharray="3 5"/>
  <ellipse cx="135" cy="78" rx="92" ry="20" transform="rotate(-19 135 78)" stroke="url(#orbitLine)" stroke-width="3"/>
  <circle cx="135" cy="76" r="42" fill="url(#planetBody)"/>
  <g clip-path="url(#planetClip)" opacity=".34" stroke="#5735b1">
    <path d="M87 49c25 15 57 23 98 18" stroke-width="7"/>
    <path d="M85 62c28 17 64 24 103 20" stroke-width="3"/>
    <path d="M90 80c28 16 59 20 96 17" stroke-width="8"/>
    <path d="M103 101c21 10 43 14 68 13" stroke-width="3"/>
  </g>
  <path d="M48 99c-7 12 25 13 68 3 42-10 85-29 103-45" stroke="url(#orbitLine)" stroke-width="4" stroke-linecap="round"/>
  <circle cx="213" cy="47" r="5" fill="#ffc16b"/><circle cx="45" cy="48" r="2" fill="#c6b7ff"/>
  <path d="M70 18v12m-6-6h12M222 99v10m-5-5h10" stroke="#b59dff" stroke-width="1.7" stroke-linecap="round"/>
  <circle cx="190" cy="18" r="2" fill="#fff0c8"/><circle cx="85" cy="128" r="2" fill="#a38dff"/>
</svg>`;

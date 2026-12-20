const paths = {
  tv: '<rect x="3" y="4" width="18" height="13" rx="3"/><path d="M8 21h8M12 17v4"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 19v-1a6 6 0 0 1 12 0v1M16 5.3a3 3 0 0 1 0 5.7M18 13a5 5 0 0 1 3 5v1"/>',
  play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  refresh: '<path d="M20 8a8.5 8.5 0 0 0-14-2L3 9m0-5v5h5m-4 7a8.5 8.5 0 0 0 14 2l3-3m0 5v-5h-5"/>',
  sparkle: '<path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2z"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  cloud: '<path d="M7 18h11a4 4 0 0 0 .4-8A7 7 0 0 0 5 10.5 4 4 0 0 0 7 18z"/>',
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3zM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-7-3h6"/>',
  grid: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  link: '<path d="m10 14 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m5 1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>'
};
export function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
}

export function planet(index = 0, size = 42) {
  const colors = [["#c6a9ff","#7755e7","#f2caff"],["#ffc574","#e17948","#ffe3ae"],["#67e2d6","#23a5a4","#b5fff1"],["#ff96b4","#d65a91","#ffd1e1"]];
  const [light, dark, ring] = colors[index % 4];
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="23" r="14" fill="${light}"/>
    <path d="M11 20c6 5 15 8 26 6M14 30c6 4 14 5 20 4" stroke="${dark}" stroke-width="3" opacity=".6" fill="none"/>
    <path d="M12 23C1 30 4 35 15 32m20-14c10-3 15-2 11 3-4 6-18 15-29 18" stroke="${ring}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  </svg>`;
}

/* Illustrations for the Malhar site — layered SVG scenes, all vector, no image files. */
(function () {
  const M = window.Malhar;

  // Hero hills — 4 parallax layers, last one blends into the cream page.
  M.hills = () => `<svg viewBox="0 0 1440 360" preserveAspectRatio="none" aria-hidden="true">
    <g class="layer" data-depth="0.15"><path fill="#24503F" d="M0 190C120 120 220 110 330 150S560 90 690 120 920 60 1060 110 1300 80 1440 130V360H0Z"/></g>
    <g class="layer" data-depth="0.3"><path fill="#1E4A3A" d="M0 240C140 180 260 200 380 220S600 160 760 200 1000 150 1150 190 1340 170 1440 200V360H0Z"/>
      ${Array.from({ length: 26 }, (_, i) => { const x = 20 + i * 56, y = 222 - Math.sin(i * 0.7) * 16; return `<path fill="#173d30" d="M${x} ${y}l8-34 8 34z"/>`; }).join('')}</g>
    <g class="layer" data-depth="0.5"><path fill="#163A2E" d="M0 290C180 250 300 270 470 268S760 230 930 262 1240 240 1440 262V360H0Z"/>
      ${Array.from({ length: 18 }, (_, i) => { const x = 40 + i * 80; return `<ellipse cx="${x}" cy="${284 - (i % 3) * 6}" rx="34" ry="14" fill="#1d4637"/>`; }).join('')}</g>
    <g class="layer" data-depth="0"><path fill="#F7F3E2" d="M0 330C240 300 420 316 720 312S1200 296 1440 318V360H0Z"/></g>
  </svg>`;

  // Story scene: misty hills, silver oaks wrapped in pepper vines, coffee shrubs.
  M.storyScene = () => {
    const vine = (x, h) => {
      let leaves = '', spikes = '';
      for (let y = 0; y < h; y += 14) {
        const side = (y / 14) % 2 ? 1 : -1;
        leaves += `<path d="M${x} ${560 - y}q${side * 18} -4 ${side * 20} -16q${-side * 14} -2 ${-side * 20} 16z" fill="${y % 28 ? '#2f7d4f' : '#3d9460'}"/>`;
        if (y % 42 === 0 && y > 40) spikes += `<g transform="translate(${x + side * 12} ${566 - y})">${Array.from({ length: 6 }, (_, k) => `<circle cx="${(k % 2) * 4}" cy="${k * 4}" r="2.6" fill="${k < 2 ? '#c2362b' : '#6c9a35'}"/>`).join('')}</g>`;
      }
      return `<line x1="${x}" y1="580" x2="${x}" y2="${560 - h}" stroke="#7a6a58" stroke-width="7"/>${leaves}${spikes}`;
    };
    return `<svg class="scene" viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe7d4"/><stop offset=".6" stop-color="#f4eed6"/></linearGradient>
      <filter id="mist"><feGaussianBlur stdDeviation="10"/></filter></defs>
      <rect width="400" height="600" fill="url(#sky)"/>
      <g class="layer" data-y="-30"><circle cx="300" cy="120" r="46" fill="#ffd98a"/><circle cx="300" cy="120" r="70" fill="#ffd98a" opacity=".25"/></g>
      <g class="layer" data-y="-50"><path fill="#9cc6a6" d="M0 260C60 200 110 210 170 240S280 190 400 230V600H0Z"/></g>
      <g class="layer" data-y="-20"><ellipse cx="120" cy="280" rx="160" ry="22" fill="#fff" opacity=".7" filter="url(#mist)"/><ellipse cx="330" cy="300" rx="120" ry="18" fill="#fff" opacity=".6" filter="url(#mist)"/></g>
      <g class="layer" data-y="-80"><path fill="#5f9e74" d="M0 330C80 290 150 300 220 320S330 290 400 310V600H0Z"/>
        ${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${20 + i * 48}" cy="${336 - (i % 2) * 8}" rx="26" ry="11" fill="#4f8c63"/>`).join('')}</g>
      <g class="layer" data-y="-130">
        <path fill="#2f6b4c" d="M0 420C90 390 180 400 260 410S360 395 400 400V600H0Z"/>
        ${vine(70, 330)}${vine(200, 280)}${vine(330, 350)}
        <g fill="#2a5e40">${[50, 120, 170, 250, 300, 370].map((x) => `<ellipse cx="${x}" cy="200" rx="40" ry="26" transform="translate(0 ${x % 3 * 10})"/>`).join('')}</g>
      </g>
      <g class="layer" data-y="-200"><path fill="#193F34" d="M0 520C120 490 260 500 400 486V600H0Z"/>
        ${Array.from({ length: 12 }, (_, i) => `<g transform="translate(${10 + i * 36} ${514 - (i % 2) * 6})"><ellipse rx="22" ry="16" fill="#225443"/><circle cx="-6" cy="-4" r="2.4" fill="#c2362b"/><circle cx="5" cy="2" r="2.4" fill="#c2362b"/></g>`).join('')}</g>
    </svg>`;
  };

  // Journey step illustrations
  M.stepArt = (i) => {
    switch (i) {
      case 0: return `<div style="transform:translate(-30px,-10px) rotate(-14deg)">${M.pepperLeaf(150)}</div><div style="transform:translate(34px,10px)">${M.pepperSpike(150)}</div>`;
      case 1: {
        let corns = '';
        for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) corns += `<circle cx="${30 + c * 18 + (r % 2) * 9}" cy="${118 + r * 13}" r="6" fill="${['#3a2a20', '#2b1e17', '#4b3524'][(r + c) % 3]}"/>`;
        return `<svg viewBox="0 0 220 220" width="220" height="220"><g data-spin><circle cx="110" cy="62" r="26" fill="#ffd166"/>${Array.from({ length: 12 }, (_, k) => `<rect x="108" y="18" width="4" height="12" rx="2" fill="#ffd166" transform="rotate(${k * 30} 110 62)"/>`).join('')}</g>
          <path d="M14 112L206 112L192 190L28 190Z" fill="#c9a56b"/><path d="M14 112L206 112" stroke="#9c7a45" stroke-width="4"/>${Array.from({ length: 10 }, (_, k) => `<path d="M${30 + k * 17} 112L${36 + k * 16} 190" stroke="#b08c55"/>`).join('')}${corns}</svg>`;
      }
      case 2: return `<svg viewBox="0 0 220 220" width="220" height="220"><ellipse cx="110" cy="150" rx="92" ry="30" fill="#0c221b"/><ellipse cx="110" cy="140" rx="92" ry="30" fill="none" stroke="#ABFC79" stroke-width="4"/>
          ${Array.from({ length: 7 }, (_, r) => Array.from({ length: 11 }, (_, c) => `<circle cx="${40 + c * 14}" cy="${126 + r * 5}" r="1.6" fill="#ABFC79" opacity=".5"/>`).join('')).join('')}
          <g data-bounce>${[[70, 70, 11], [110, 52, 13], [150, 74, 10], [92, 96, 12], [132, 100, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b1e17"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3.5}" fill="#fff" opacity=".2"/>`).join('')}</g>
          <rect x="150" y="20" width="56" height="26" rx="13" fill="#F2652A"/><text x="178" y="38" text-anchor="middle" fill="#fff" style="font:800 13px 'DM Sans'">5mm+</text></svg>`;
      case 3: return `<div style="width:120px;transform:rotate(-8deg) translateX(-34px)">${M.pouch({ name: 'Black Pepper', variant: 'Whole', slug: 'step', theme: { pouch: '#193F34', ink: '#ABFC79', accent: '#F2652A', fill: 'pepper' } }, { weight: '250g', shadow: false })}</div><div style="width:110px;transform:rotate(9deg) translate(50px,14px)">${M.pouch({ name: 'Green Cardamom', variant: 'Bold 8mm+', slug: 'step2', theme: { pouch: '#2F7D4F', ink: '#F8F5E4', accent: '#ABFC79', fill: 'cardamom' } }, { weight: '100g', shadow: false })}</div>`;
      default: return `<svg viewBox="0 0 220 220" width="220" height="220"><circle cx="110" cy="110" r="78" fill="#2a5a4a"/>
          <g fill="#3d7a5f"><path d="M70 60c20-10 40 0 44 14s-12 22-6 36-16 20-30 10-18-30-16-44 0-12 8-16z"/><path d="M130 120c14-6 34 4 34 22s-20 30-34 22-12-38 0-44z"/><path d="M140 52c12-2 26 8 22 18s-18 6-24 0-8-16 2-18z"/></g>
          <circle cx="110" cy="110" r="78" fill="none" stroke="#ABFC79" stroke-width="2" stroke-dasharray="3 6"/>
          <path d="M30 150C70 40 170 30 200 70" fill="none" stroke="#F2652A" stroke-width="3" stroke-dasharray="6 6"/>
          <g data-plane transform="translate(196 66) rotate(40)"><path d="M-14 0L14 0M0 0L-8 -12M0 0L-8 12M10 0L4 -5M10 0L4 5" stroke="#F7F3E2" stroke-width="4" stroke-linecap="round"/></g>
          <circle cx="86" cy="118" r="6" fill="#F2652A"/><circle cx="86" cy="118" r="12" fill="#F2652A" opacity=".3"/></svg>`;
    }
  };

  // Why section: overhead spice board
  M.whyScene = () => {
    let pile = '';
    let s = 7;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let k = 0; k < 120; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 70;
      const x = 150 + Math.cos(a) * d, y = 260 + Math.sin(a) * d * 0.9;
      pile += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(6 + r() * 2).toFixed(1)}" fill="${['#2b1e17', '#3a2a20', '#1d130e'][k % 3]}"/><circle cx="${(x - 2).toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="1.8" fill="#fff" opacity=".2"/>`;
    }
    let pods = '';
    for (let k = 0; k < 16; k++) {
      const x = 380 + (k % 4) * 30 + r() * 10, y = 120 + Math.floor(k / 4) * 22 + r() * 8;
      pods += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(r() * 60 - 30).toFixed(0)})"><ellipse rx="14" ry="7" fill="${['#8cbf5c', '#7aae4d', '#9acb68'][k % 3]}"/><path d="M-12 0Q0-3 12 0" stroke="#4e7a2e" fill="none"/></g>`;
    }
    return `<svg viewBox="0 0 560 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="560" height="420" fill="#0F2A22"/>
      <circle cx="150" cy="260" r="118" fill="#8a5a35"/><circle cx="150" cy="260" r="118" fill="none" stroke="#6b4428" stroke-width="10"/>
      ${Array.from({ length: 6 }, (_, k) => `<circle cx="150" cy="260" r="${20 + k * 16}" fill="none" stroke="#7a4e2e" opacity=".5"/>`).join('')}
      <g data-why-pile>${pile}</g>
      <ellipse cx="430" cy="160" rx="96" ry="78" fill="#efe8cf"/><ellipse cx="430" cy="160" rx="80" ry="62" fill="#e2d8b6"/>${pods}
      <g transform="translate(330 250) rotate(14)" opacity=".95">${M.pepperLeaf(130, '#2F7D4F')}</g>
      <g transform="translate(20 20) rotate(-20)">${M.pepperLeaf(110, '#3d9460')}</g>
      <g transform="translate(300 30)">${M.pepperSpike(110)}</g>
    </svg>`;
  };

  // Export polaroid: jute sacks and cartons
  M.exportScene = () => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="400" height="300" fill="#193F34"/><rect y="220" width="400" height="80" fill="#12302a"/>
    <g transform="translate(40 100)"><path d="M10 0Q60 -14 110 0L124 130Q60 146 -4 130Z" fill="#c9a56b"/><path d="M10 0Q60 -14 110 0" stroke="#8a6c3e" stroke-width="4" fill="none"/>
      <text x="60" y="66" text-anchor="middle" style="font:800 22px 'Bricolage Grotesque';font-stretch:75%" fill="#193F34">MALHAR</text><text x="60" y="86" text-anchor="middle" style="font:700 10px 'DM Sans';letter-spacing:2px" fill="#193F34">BLACK PEPPER · 25KG</text><text x="60" y="104" text-anchor="middle" style="font:600 9px 'DM Sans'" fill="#5a4630">PRODUCT OF INDIA</text></g>
    <g transform="translate(160 120)"><path d="M10 0Q55 -12 100 0L112 110Q55 124 -2 110Z" fill="#d6b77f"/>
      <text x="55" y="58" text-anchor="middle" style="font:800 20px 'Bricolage Grotesque';font-stretch:75%" fill="#193F34">MALHAR</text><text x="55" y="76" text-anchor="middle" style="font:700 9px 'DM Sans';letter-spacing:2px" fill="#193F34">CARDAMOM 8MM</text></g>
    <g transform="translate(270 130)"><rect width="100" height="90" fill="#b98a55"/><rect y="0" width="100" height="16" fill="#a87a47"/><rect x="44" width="12" height="90" fill="#e8d6b0" opacity=".6"/><text x="50" y="60" text-anchor="middle" style="font:800 13px 'DM Sans'" fill="#5a3d1f">FRAGILE ↑</text></g>
    <g transform="translate(286 70)"><rect width="70" height="60" fill="#c99a62"/><rect x="29" width="12" height="60" fill="#e8d6b0" opacity=".6"/></g>
    <circle cx="340" cy="44" r="26" fill="none" stroke="#F2652A" stroke-width="3"/><text x="340" y="41" text-anchor="middle" style="font:800 8px 'DM Sans'" fill="#F2652A">EXPORT</text><text x="340" y="52" text-anchor="middle" style="font:800 8px 'DM Sans'" fill="#F2652A">QUALITY</text>
  </svg>`;

  // Our story: arch-window sunrise over layered Wayanad hills (soft gradients + mist).
  M.storyHills = () => `<svg class="sv-scene" viewBox="0 0 500 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="svSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6D9A8"/><stop offset=".38" stop-color="#F3E6C6"/><stop offset=".7" stop-color="#E2EDD6"/><stop offset="1" stop-color="#D2E6CF"/></linearGradient>
      <radialGradient id="svSun"><stop offset="0" stop-color="#FFE3A3"/><stop offset=".45" stop-color="#FFD98E" stop-opacity=".55"/><stop offset="1" stop-color="#FFD98E" stop-opacity="0"/></radialGradient>
      <linearGradient id="svH1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9E0C8"/><stop offset="1" stop-color="#B2D1B7"/></linearGradient>
      <linearGradient id="svH2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#97C3A1"/><stop offset="1" stop-color="#77A987"/></linearGradient>
      <linearGradient id="svH3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A9470"/><stop offset="1" stop-color="#3D7655"/></linearGradient>
      <linearGradient id="svH4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A5E47"/><stop offset="1" stop-color="#193F34"/></linearGradient>
      <filter id="svBlur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <rect width="500" height="620" fill="url(#svSky)"/>
    <g class="sv-layer" data-depth="0.15"><circle cx="318" cy="196" r="150" fill="url(#svSun)"/><circle cx="318" cy="196" r="52" fill="#FFDB94"/></g>
    <g class="sv-layer" data-depth="0.25"><path fill="url(#svH1)" d="M0 312C70 262 150 250 236 280S392 236 500 266V1000H0Z"/></g>
    <g class="sv-layer" data-depth="0.3"><ellipse cx="200" cy="318" rx="300" ry="22" fill="#fff" opacity=".7" filter="url(#svBlur)"/></g>
    <g class="sv-layer" data-depth="0.45"><path fill="url(#svH2)" d="M0 372C88 330 172 336 252 360S412 318 500 344V1000H0Z"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M0 ${396 + i * 16}C88 ${356 + i * 16} 172 ${362 + i * 16} 252 ${386 + i * 16}S412 ${344 + i * 16} 500 ${370 + i * 16}" fill="none" stroke="#5F9773" stroke-opacity="${0.35 - i * 0.06}" stroke-width="1.4"/>`).join('')}</g>
    <g class="sv-layer" data-depth="0.5"><ellipse cx="330" cy="392" rx="280" ry="20" fill="#fff" opacity=".55" filter="url(#svBlur)"/></g>
    <g class="sv-layer" data-depth="0.7"><path fill="url(#svH3)" d="M0 438C104 396 204 412 288 424S436 394 500 410V1000H0Z"/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M0 ${462 + i * 15}C104 ${420 + i * 15} 204 ${436 + i * 15} 288 ${448 + i * 15}S436 ${418 + i * 15} 500 ${434 + i * 15}" fill="none" stroke="#2C6447" stroke-opacity="${0.45 - i * 0.07}" stroke-width="1.6" stroke-dasharray="2 7" stroke-linecap="round"/>`).join('')}</g>
    <g class="sv-layer" data-depth="1"><path fill="url(#svH4)" d="M0 516C120 488 238 496 330 506S462 488 500 496V1000H0Z"/></g>
  </svg>`;

  M.van = () => `<svg viewBox="0 0 64 40" aria-hidden="true"><rect x="2" y="6" width="38" height="24" rx="4" fill="#ABFC79"/><path d="M40 12h12l8 9v9H40z" fill="#ABFC79"/><path d="M44 15h7l5 6H44z" fill="#193F34"/><circle cx="14" cy="32" r="5" fill="#0F2A22" stroke="#ABFC79" stroke-width="2"/><circle cx="50" cy="32" r="5" fill="#0F2A22" stroke="#ABFC79" stroke-width="2"/><text x="21" y="22" text-anchor="middle" style="font:800 8px 'DM Sans'" fill="#193F34">MALHAR</text></svg>`;
})();

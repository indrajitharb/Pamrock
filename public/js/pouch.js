/* Pamrock stand-up pouch renderer + spice illustrations (pure SVG strings). */
(function () {
  let uid = 0;
  const DISPLAY = "font-family:'Bricolage Grotesque',system-ui,sans-serif;font-stretch:75%;font-weight:800";
  const SCRIPT = "font-family:'Kaushan Script',cursive";
  const BODY = "font-family:'DM Sans',system-ui,sans-serif";

  // Pamrock wordmark (from the brand cover artwork), natural box x≈179–642, y≈105–215
  const WORDMARK = [
    'M599.148 124.618V148.975L620.274 124.618H641.151L617.54 149.969L641.4 190.73H620.522L608.344 168.361C605.858 163.888 603.704 161.982 601.882 162.645C600.059 163.308 599.148 164.302 599.148 165.628V174.824V190.73H581.75V105.232H590.697C593.017 105.232 595.005 106.06 596.662 107.717C598.319 109.374 599.148 111.279 599.148 113.433V124.618Z',
    'M564.044 170.35H576.471C574.648 177.309 571.168 182.611 566.032 186.257C560.895 190.068 554.433 191.973 546.646 191.973C537.201 191.973 529.827 188.908 524.525 182.777C519.223 176.812 516.572 168.279 516.572 157.177C516.572 146.573 519.14 138.288 524.277 132.323C529.579 126.192 536.952 123.127 546.397 123.127C556.339 123.127 564.044 126.109 569.511 132.074C572.494 135.72 574.648 139.945 575.974 144.75H558.576C557.747 143.093 556.919 141.85 556.09 141.022C553.936 138.702 550.871 137.542 546.894 137.542C543.249 137.542 540.266 138.702 537.947 141.022C534.964 144.336 533.473 149.804 533.473 157.426C533.473 165.048 534.964 170.433 537.947 173.581C540.101 176.232 543.332 177.558 547.64 177.558C550.457 177.558 552.859 176.978 554.847 175.818C555.345 175.652 555.759 175.404 556.09 175.072C556.587 174.575 557.084 174.078 557.581 173.581C557.913 173.084 558.576 172.421 559.57 171.593C560.564 170.764 562.055 170.35 564.044 170.35Z',
    'M461.583 184.765C458.104 181.783 455.618 177.806 454.127 172.835C452.636 167.699 451.89 162.396 451.89 156.929C451.89 152.455 452.47 147.981 453.63 143.507C454.956 139.033 456.944 135.305 459.595 132.323C463.903 127.352 469.454 124.452 476.247 123.624C483.041 122.63 489.172 123.127 494.64 125.115C500.936 127.6 505.575 131.909 508.558 138.039C511.375 143.507 512.783 149.886 512.783 157.177C512.783 162.479 512.203 167.036 511.043 170.847C509.884 174.658 508.392 177.889 506.57 180.54C502.593 186.008 497.539 189.405 491.409 190.73C485.941 192.222 480.39 192.305 474.756 190.979C469.288 189.819 464.897 187.748 461.583 184.765ZM480.575 138.197C472.028 141.86 468.791 149.633 468.791 158.171C469.122 165.628 470.531 170.847 473.016 173.829C474.01 175.155 475.75 176.315 478.236 177.309C480.721 178.138 483.207 178.22 485.692 177.558C488.343 176.729 490.663 174.824 492.651 171.841C494.64 168.859 495.717 164.053 495.882 157.426C495.882 151.461 494.888 146.987 492.9 144.004C491.077 141.022 490.342 139.418 486.438 138.288C478.459 135.978 483.017 169.942 483.017 167.5C478.133 156.512 479.354 141.86 480.575 138.197Z',
    'M411.815 190.73V158.668C411.815 152.206 412.727 146.821 414.549 142.513C416.538 138.039 419.189 134.477 422.503 131.826C425.651 129.34 429.296 127.518 433.439 126.358C437.747 125.198 442.138 124.618 446.611 124.618C446.943 124.618 447.357 124.618 447.854 124.618C448.351 124.618 448.766 124.618 449.097 124.618V142.265H443.38C438.575 142.265 435.013 143.424 432.693 145.744C430.373 148.064 429.213 151.709 429.213 156.68V190.73H411.815Z',
    'M364.036 190.73H346.886V151.958V148.478C346.886 144.501 345.643 141.602 343.158 139.779C340.838 137.956 338.187 137.045 335.205 137.045C332.222 137.045 329.571 137.956 327.251 139.779C324.931 141.602 323.772 144.501 323.772 148.478V190.73H306.374V151.958C306.374 140.69 309.273 133.151 315.073 129.34C321.038 125.529 327.583 123.458 334.707 123.127C338.518 123.127 342.247 123.541 345.892 124.369C349.537 125.198 352.851 126.855 355.834 129.34C358.319 127.186 361.219 125.695 364.533 124.866C368.012 123.872 371.575 123.292 375.22 123.127C382.511 123.127 389.221 125.032 395.352 128.843C401.483 132.654 404.548 140.359 404.548 151.958V190.73H395.849C393.364 190.73 391.292 189.985 389.636 188.494C388.144 186.837 387.399 184.765 387.399 182.28V148.478C387.399 144.501 386.156 141.602 383.67 139.779C381.351 137.956 378.7 137.045 375.717 137.045C372.735 137.045 370.001 137.956 367.515 139.779C365.195 141.602 364.036 144.501 364.036 148.478V151.958V190.73Z',
    'M285.461 159.093C283.141 160.253 279.91 161.33 275.768 162.324C271.957 163.152 270.052 163.566 270.052 163.566C268.647 163.957 267.426 164.402 266.389 164.902C264.356 165.883 262.788 167.699 262.183 169.874C261.961 170.671 261.85 171.467 261.85 172.264C261.85 174.419 262.632 175.598 262.78 175.745C266.593 175.801 275.302 171.62 278.253 168.379C272.21 177.219 264.666 178.7 264.99 178.901C266.404 179.778 268.257 180.217 270.549 180.217C275.188 180.217 278.833 178.891 281.484 176.24C284.135 173.59 285.461 169.945 285.461 165.306V159.093ZM289.437 189.66C285.958 191.482 282.23 192.559 278.253 192.891C274.443 193.388 271.046 193.636 268.064 193.636C262.099 193.636 256.88 192.062 252.406 188.914C247.933 185.601 245.696 180.217 245.696 172.761C245.696 165.803 247.684 160.833 251.661 157.851C255.803 154.869 261.022 152.881 267.318 151.886C268.146 151.886 269.141 151.804 270.3 151.638C271.46 151.307 272.786 151.058 274.277 150.892C281.567 149.898 285.212 147.745 285.212 144.431C285.212 141.946 283.887 140.372 281.236 139.709C278.751 138.881 276.431 138.467 274.277 138.467C271.957 138.467 269.886 138.798 268.064 139.461C266.241 140.124 264.916 141.366 264.087 143.189H247.436C248.098 138.053 250.418 133.828 254.394 130.515C258.868 126.704 265.247 124.799 273.531 124.799C282.81 124.799 289.769 126.373 294.408 129.521C299.213 132.834 301.615 137.473 301.615 143.437V166.052C301.615 172.678 300.373 177.897 297.887 181.708C295.568 185.353 292.751 188.003 289.437 189.66Z',
    'M195.901 206.637C195.901 208.957 195.072 210.945 193.416 212.602C191.759 214.259 189.77 215.088 187.45 215.088H179V153.2C179 141.602 182.397 133.731 189.19 129.589C195.984 125.281 203.357 123.127 211.311 123.127C215.453 123.127 219.595 123.955 223.738 125.612C228.046 127.103 231.443 129.34 233.928 132.323C238.899 138.785 241.384 147.07 241.384 157.177C241.384 167.616 238.899 176.066 233.928 182.528C228.957 188.825 222.578 191.973 214.79 191.973C210.648 191.973 207.003 191.228 203.854 189.736C200.54 188.079 197.889 185.511 195.901 182.031V206.637ZM224.235 157.923C224.235 151.461 222.992 146.49 220.507 143.01C218.021 139.531 214.459 137.791 209.819 137.791C205.346 137.791 201.866 139.531 199.381 143.01C197.061 146.158 195.901 151.129 195.901 157.923C195.901 164.219 197.144 168.941 199.629 172.09C202.115 175.569 205.677 177.309 210.316 177.309C214.625 177.309 218.021 175.569 220.507 172.09C222.992 168.61 224.235 163.888 224.235 157.923Z'
  ];

  // "P" brand mark (from the app-icon artwork), natural box 143–369 × 89–423
  function markPaths(fg, bg) {
    return `<path fill="${fg}" d="M204.227 392.308C204.227 400.733 201.226 407.955 195.223 413.973C189.22 419.991 182.017 423 173.614 423H143V198.227C143 156.101 155.305 127.515 179.916 112.47C204.527 96.8234 231.239 89 260.052 89C275.058 89 290.065 92.009 305.072 98.027C320.679 103.443 332.984 111.568 341.988 122.4C359.996 145.87 369 175.96 369 212.67C369 250.584 359.996 281.276 341.988 304.746C323.98 327.614 300.87 339.049 272.657 339.049C257.651 339.049 244.445 336.341 233.04 330.924C221.035 324.906 211.43 315.578 204.227 302.941V392.308Z"/>
      <ellipse fill="${fg}" cx="250" cy="214" rx="67" ry="74"/>
      <path fill="${bg}" d="M301.104 144C291.18 153.16 276.577 163.225 257.297 174.195C239.434 183.856 230.502 188.687 230.502 188.687C224.04 192.673 218.577 196.668 214.114 200.674C205.366 208.523 200.152 219.878 200.273 231.63C200.318 235.937 200.917 240.084 202.071 244.07C205.191 254.851 210.81 259.614 211.76 260.137C230.913 254.894 268.426 221.371 278.496 200.884C261.064 253.853 225.473 272.183 227.384 272.72C235.729 275.061 245.633 274.572 257.097 271.254C280.303 264.537 296.618 252.629 306.041 235.531C315.463 218.433 316.816 198.281 310.099 175.077L301.104 144Z"/>`;
  }

  function wordmark(fill, { x = 0, y = 0, width = 100 } = {}) {
    const s = width / 463;
    return `<g transform="translate(${x} ${y}) scale(${s}) translate(-179 -105)" fill="${fill}">${WORDMARK.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  }
  function mark(fg, bg, { x = 0, y = 0, height = 40 } = {}) {
    const s = height / 334;
    return `<g transform="translate(${x} ${y}) scale(${s}) translate(-143 -89)">${markPaths(fg, bg)}</g>`;
  }

  // deterministic RNG
  function rng(seed) {
    let s = 0;
    for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    s = s || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  // ---- window contents ----
  function contents(kind, seed, x, y, w, h) {
    const r = rng(seed + kind);
    const out = [];
    const grid = (step, fn) => {
      for (let yy = y - step; yy < y + h + step; yy += step * 0.86) {
        const off = (Math.round(yy / step) % 2) * step * 0.5;
        for (let xx = x - step + off; xx < x + w + step; xx += step) fn(xx + (r() - 0.5) * step * 0.35, yy + (r() - 0.5) * step * 0.35);
      }
    };
    const corn = (cx, cy, rad, base, light, dark) => {
      out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="${base}"/>`);
      out.push(`<path d="M${(cx - rad * 0.5).toFixed(1)} ${(cy - rad * 0.1).toFixed(1)}q${(rad * 0.5).toFixed(1)} ${(rad * 0.45).toFixed(1)} ${(rad).toFixed(1)} 0" stroke="${dark}" stroke-width="1" fill="none" opacity=".55"/>`);
      out.push(`<circle cx="${(cx - rad * 0.35).toFixed(1)}" cy="${(cy - rad * 0.38).toFixed(1)}" r="${(rad * 0.28).toFixed(1)}" fill="${light}" opacity=".5"/>`);
    };
    switch (kind) {
      case 'white-pepper':
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#b9a47a"/>`);
        grid(14, (cx, cy) => corn(cx, cy, 6 + r() * 1.6, ['#e3d5b0', '#d6c497', '#cdb98a'][Math.floor(r() * 3)], '#fff8e4', '#9c8558'));
        break;
      case 'green-pepper':
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#3b5d1e"/>`);
        grid(14, (cx, cy) => corn(cx, cy, 6 + r() * 1.6, ['#5f8f2e', '#6fa03a', '#557f28'][Math.floor(r() * 3)], '#d8f5a8', '#2c4a14'));
        break;
      case 'pepper-bold':
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#120c09"/>`);
        grid(17, (cx, cy) => corn(cx, cy, 8 + r() * 1.5, ['#2b1e17', '#33241b', '#241812'][Math.floor(r() * 3)], '#a58b78', '#0c0806'));
        break;
      case 'crushed': {
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#2a1d16"/>`);
        for (let i = 0; i < w * h / 22; i++) {
          const cx = x + r() * w, cy = y + r() * h, s = 1.5 + r() * 4.5;
          const c = ['#5c4636', '#3d2c22', '#7b6553', '#1b120d', '#8e7a68'][Math.floor(r() * 5)];
          out.push(`<path d="M${cx.toFixed(1)} ${cy.toFixed(1)}l${s.toFixed(1)} ${(s * 0.3).toFixed(1)}l${(-s * 0.4).toFixed(1)} ${s.toFixed(1)}l${(-s * 0.9).toFixed(1)} ${(-s * 0.4).toFixed(1)}z" fill="${c}"/>`);
        }
        break;
      }
      case 'cardamom':
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#4d7a31"/>`);
        for (let yy = y - 6; yy < y + h + 10; yy += 11) {
          for (let xx = x - 10 + (r() * 8); xx < x + w + 14; xx += 20) {
            const a = (r() * 180).toFixed(0);
            const c = ['#8cbf5c', '#7aae4d', '#9acb68', '#6f9f44'][Math.floor(r() * 4)];
            out.push(`<g transform="translate(${xx.toFixed(1)} ${yy.toFixed(1)}) rotate(${a})"><ellipse rx="12" ry="6.2" fill="${c}"/><path d="M-11 0Q0 -2.5 11 0" stroke="#4e7a2e" stroke-width=".9" fill="none"/><ellipse cx="-3" cy="-2.6" rx="5" ry="1.4" fill="#d6f0b0" opacity=".45"/><circle cx="12" r="1.6" fill="#5e8a37"/></g>`);
          }
        }
        break;
      case 'long-pepper':
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#24170f"/>`);
        for (let yy = y - 6; yy < y + h + 10; yy += 10) {
          for (let xx = x - 20 + r() * 10; xx < x + w + 20; xx += 34) {
            const a = (-25 + r() * 50).toFixed(0);
            let dots = '';
            for (let k = -14; k <= 14; k += 4) dots += `<circle cx="${k}" cy="${(k % 8 ? -1.6 : 1.6)}" r="1.4" fill="#7a5a43"/>`;
            out.push(`<g transform="translate(${xx.toFixed(1)} ${yy.toFixed(1)}) rotate(${a})"><rect x="-17" y="-4.6" width="34" height="9.2" rx="4.6" fill="${r() > 0.5 ? '#4a3222' : '#3b281b'}"/>${dots}</g>`);
          }
        }
        break;
      case 'coffee':
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#3a2418"/>`);
        for (let i = 0; i < w * h / 9; i++) {
          const c = ['#4e3122', '#2a1810', '#5f3d2a', '#1f120c'][Math.floor(r() * 4)];
          out.push(`<circle cx="${(x + r() * w).toFixed(1)}" cy="${(y + r() * h).toFixed(1)}" r="${(0.7 + r() * 1.5).toFixed(1)}" fill="${c}"/>`);
        }
        break;
      default: // pepper
        out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#140d0a"/>`);
        grid(14, (cx, cy) => corn(cx, cy, 6.2 + r() * 1.8, ['#2e211a', '#3a2a20', '#261a14', '#43311f'][Math.floor(r() * 4)], '#b09883', '#0c0806'));
    }
    return out.join('');
  }

  function wrap(text, max) {
    const words = String(text).toUpperCase().split(/\s+/);
    const lines = [''];
    for (const w of words) {
      const cur = lines[lines.length - 1];
      if (!cur) lines[lines.length - 1] = w;
      else if ((cur + ' ' + w).length <= max) lines[lines.length - 1] = cur + ' ' + w;
      else lines.push(w);
    }
    return lines.slice(0, 2);
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const BODY_PATH = 'M30 16Q30 8 38 8H262Q270 8 270 16L277 378Q278 404 252 406H48Q22 404 23 378Z';

  function pouch(p, opts = {}) {
    const id = 'pch' + ++uid;
    const t = p.theme || {};
    const pc = t.pouch || '#193F34', ink = t.ink || '#ABFC79', acc = t.accent || '#F2652A';
    const weight = opts.weight || (p.variants && p.variants[Math.min(1, p.variants.length - 1)]?.label) || '';
    const lines = wrap(p.name, 14);
    const nameY = 194;
    const nameSvg = lines.map((l, i) => `<text x="150" y="${nameY + i * 24}" text-anchor="middle" fill="${ink}" style="${DISPLAY};font-size:24px;letter-spacing:.3px">${esc(l)}</text>`).join('');
    const varY = nameY + (lines.length - 1) * 24 + 18;
    const win = { x: 64, y: Math.max(226, varY + 14), w: 172, h: 0 };
    win.h = 340 - win.y;
    const shadow = opts.shadow === false ? '' : `<ellipse cx="150" cy="412" rx="128" ry="9" fill="#000" opacity=".22" filter="url(#${id}b)"/>`;
    return `<svg class="pouch-svg" viewBox="0 0 300 424" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(`Pamrock ${p.name} stand-up pouch`)}">
<defs>
  <linearGradient id="${id}g" x1="0" x2="1">
    <stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".07" stop-color="#000" stop-opacity=".06"/>
    <stop offset=".2" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".02"/>
    <stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset=".92" stop-color="#000" stop-opacity=".16"/>
    <stop offset="1" stop-color="#000" stop-opacity=".38"/>
  </linearGradient>
  <linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
  </linearGradient>
  <pattern id="${id}c" width="4" height="10" patternUnits="userSpaceOnUse"><rect width="2" height="10" fill="#000" opacity=".14"/></pattern>
  <clipPath id="${id}w"><rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" rx="${Math.min(44, win.h / 2)}"/></clipPath>
  <clipPath id="${id}p"><path d="${BODY_PATH}"/></clipPath>
  <filter id="${id}b" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
${shadow}
<g clip-path="url(#${id}p)">
  <rect width="300" height="424" fill="${pc}"/>
  <rect x="20" y="8" width="260" height="34" fill="url(#${id}c)"/>
  <path d="M20 42H280" stroke="#000" stroke-opacity=".18"/>
  <path d="M28 57H272" stroke="${ink}" stroke-opacity=".35" stroke-dasharray="5 4" stroke-width="1.4"/>
  <rect x="129" y="68" width="42" height="42" rx="12" fill="${ink}"/>
  ${mark(pc, ink, { x: 139.85, y: 74, height: 30 })}
  ${wordmark(ink, { x: 94, y: 119, width: 112 })}
  <text x="150" y="160" text-anchor="middle" fill="${ink}" opacity=".75" style="${BODY};font-size:7.5px;font-weight:700;letter-spacing:2.6px">COFFEE &amp; SPICES</text>
  <path d="M132 171H168" stroke="${ink}" stroke-opacity=".35"/>
  ${nameSvg}
  <text x="150" y="${varY}" text-anchor="middle" fill="${ink}" opacity=".82" style="${BODY};font-size:11px;font-weight:600;letter-spacing:1.2px">${esc(String(p.variant || '').toUpperCase())}</text>
  <g clip-path="url(#${id}w)">${contents(t.fill || 'pepper', p.slug || p.name, win.x, win.y, win.w, win.h)}
    <rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" fill="url(#${id}g)" opacity=".7"/>
    <path d="M${win.x + 20} ${win.y + 6}Q${win.x + 60} ${win.y + 2} ${win.x + 90} ${win.y + 8}" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>
  <rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" rx="${Math.min(44, win.h / 2)}" fill="none" stroke="${ink}" stroke-width="2.4"/>
  ${weight ? `<g transform="translate(236 ${win.y + 4}) rotate(-12)"><circle r="27" fill="${acc}"/><circle r="23" fill="none" stroke="#fff" stroke-opacity=".55" stroke-dasharray="2 3"/><text y="2" text-anchor="middle" fill="#fff" style="${DISPLAY};font-size:15px">${esc(weight.toUpperCase())}</text><text y="14" text-anchor="middle" fill="#fff" style="${BODY};font-size:6.5px;font-weight:700;letter-spacing:1px">NET WT</text></g>` : ''}
  <text x="150" y="361" text-anchor="middle" fill="${ink}" style="${BODY};font-size:9px;font-weight:700;letter-spacing:2.6px">WAYANAD · KERALA · INDIA</text>
  <path d="M23 378Q150 360 277 378V424H23Z" fill="#000" opacity=".16"/>
  <path d="M23 378Q150 360 277 378" stroke="#fff" stroke-opacity=".18" fill="none"/>
  <rect width="300" height="424" fill="url(#${id}g)"/>
  <rect width="300" height="424" fill="url(#${id}v)"/>
</g>
<path d="M33 22L27 30L33 38" fill="none" stroke="#000" stroke-opacity=".2"/>
</svg>`;
  }

  function pouchBack(p) {
    const id = 'pch' + ++uid;
    const t = p.theme || {};
    const pc = t.pouch || '#193F34', ink = t.ink || '#ABFC79';
    const r = rng('qr' + p.slug);
    let qr = '';
    for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) {
      const finder = (i < 3 && j < 3) || (i > 7 && j < 3) || (i < 3 && j > 7);
      if (finder || r() > 0.5) qr += `<rect x="${i * 5}" y="${j * 5}" width="5" height="5"/>`;
    }
    let bars = '';
    for (let x = 0; x < 86;) { const w = 1 + Math.floor(r() * 3); bars += `<rect x="${x}" width="${w}" height="30"/>`; x += w + 1 + Math.floor(r() * 2); }
    return `<svg class="pouch-svg" viewBox="0 0 300 424" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".1" stop-color="#000" stop-opacity=".1"/><stop offset=".75" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
  <pattern id="${id}c" width="4" height="10" patternUnits="userSpaceOnUse"><rect width="2" height="10" fill="#000" opacity=".14"/></pattern>
  <clipPath id="${id}p"><path d="${BODY_PATH}"/></clipPath>
</defs>
<g clip-path="url(#${id}p)">
  <rect width="300" height="424" fill="${pc}"/>
  <rect x="20" y="8" width="260" height="34" fill="url(#${id}c)"/>
  <path d="M28 57H272" stroke="${ink}" stroke-opacity=".35" stroke-dasharray="5 4" stroke-width="1.4"/>
  ${mark(ink, pc, { x: 132, y: 72, height: 46 })}
  <text x="150" y="146" text-anchor="middle" fill="${ink}" style="${DISPLAY};font-size:18px">FROM OUR HILLS TO YOUR TABLE</text>
  <g fill="${ink}" opacity=".75" style="${BODY};font-size:9px">
    <text x="48" y="174">Ingredients: 100% ${esc(p.name)}</text>
    <text x="48" y="189">Origin: ${esc(p.origin || 'Wayanad, Kerala')}</text>
    <text x="48" y="204">Store in a cool, dry place. Reseal after use.</text>
    <text x="48" y="219">Packed in a nitrogen-flushed, zip-lock pouch.</text>
  </g>
  <rect x="48" y="236" width="204" height="1" fill="${ink}" opacity=".3"/>
  <g transform="translate(48 254)" fill="${ink}">${qr}</g>
  <text x="112" y="266" fill="${ink}" style="${BODY};font-size:9px;font-weight:700;letter-spacing:1px">SCAN TO TRACE</text>
  <text x="112" y="280" fill="${ink}" opacity=".7" style="${BODY};font-size:8.5px">Harvest lot · farm · grading</text>
  <text x="112" y="293" fill="${ink}" opacity=".7" style="${BODY};font-size:8.5px">date, all on one page.</text>
  <g transform="translate(166 322)" fill="${ink}">${bars}</g>
  ${wordmark(ink, { x: 48, y: 322, width: 74 })}
  <text x="48" y="354" fill="${ink}" opacity=".7" style="${BODY};font-size:7.5px;letter-spacing:1.6px">COFFEE &amp; SPICES · WAYANAD</text>
  <path d="M23 378Q150 360 277 378V424H23Z" fill="#000" opacity=".16"/>
  <rect width="300" height="424" fill="url(#${id}g)"/>
</g></svg>`;
  }

  // ---- decorative spices ----
  function peppercorn(size = 40, color = '#2b1d16') {
    const id = 'pc' + ++uid;
    return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${id}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#8a7262"/><stop offset=".35" stop-color="${color}"/><stop offset="1" stop-color="#0d0806"/></radialGradient></defs>
<circle cx="20" cy="20" r="17" fill="url(#${id})"/><path d="M8 18q6 5 12 1t12 2M10 26q5-3 10 0t11-1M13 11q4 4 9 1" stroke="#000" stroke-opacity=".45" fill="none" stroke-width="1.3"/><circle cx="14" cy="12" r="3" fill="#fff" opacity=".18"/></svg>`;
  }
  function cardamomPod(size = 70) {
    const id = 'cp' + ++uid;
    return `<svg viewBox="0 0 70 34" width="${size}" height="${size * 34 / 70}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8e07f"/><stop offset=".5" stop-color="#7fb04c"/><stop offset="1" stop-color="#4f7d2c"/></linearGradient></defs>
<path d="M4 17C10 3 52 0 64 15c1 1 1 3 0 4C52 33 10 31 4 17z" fill="url(#${id})"/><path d="M8 17C24 12 46 12 62 17" stroke="#4a7429" stroke-width="1.2" fill="none"/><path d="M10 12C24 7 44 7 58 11M10 22c14 4 34 5 48 1" stroke="#4a7429" stroke-opacity=".5" fill="none"/><circle cx="65" cy="17" r="2.6" fill="#5c8a34"/><ellipse cx="26" cy="9" rx="12" ry="2" fill="#fff" opacity=".3"/></svg>`;
  }
  function pepperLeaf(size = 120, color = '#2F7D4F') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><path d="M60 112C20 92 8 52 22 14 50 22 108 34 104 80 102 98 84 110 60 112z" fill="${color}"/><path d="M60 112C52 82 42 50 22 14M54 80C66 72 80 68 98 66M46 56C60 50 72 46 88 44M36 36c10-4 22-4 36-4" stroke="#000" stroke-opacity=".22" stroke-width="2" fill="none"/></svg>`;
  }
  function pepperSpike(size = 140) {
    let berries = '';
    const r = rng('spike');
    for (let i = 0; i < 16; i++) {
      const y = 18 + i * 7.2, x = 70 + Math.sin(i * 1.3) * 5;
      const c = i < 4 ? '#c2362b' : i < 8 ? '#d9822b' : '#6c9a35';
      berries += `<circle cx="${(x - 7 + r() * 2).toFixed(1)}" cy="${y.toFixed(1)}" r="5.6" fill="${c}"/><circle cx="${(x + 7 - r() * 2).toFixed(1)}" cy="${(y + 3.6).toFixed(1)}" r="5.6" fill="${c}"/>`;
    }
    return `<svg viewBox="0 0 140 140" width="${size}" height="${size}" aria-hidden="true"><path d="M70 4C71 40 68 90 72 136" stroke="#3d5a1f" stroke-width="3" fill="none"/>${berries}</svg>`;
  }

  window.Malhar = Object.assign(window.Malhar || {}, { pouch, pouchBack, peppercorn, cardamomPod, pepperLeaf, pepperSpike, wordmark, mark, esc });
})();

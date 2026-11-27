/* Farm to world: sticky stage that transforms through five steps as the text scrolls past.
   Each step has its own colour and illustration. On phones each step shows its scene inline. */
(function () {
  const M = window.Malhar;

  // ---------- small drawing helpers ----------
  const leaf = (x, y, rot, s, fill) =>
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><g class="jr-sway" style="animation-delay:${(x % 7) * -0.4}s"><path d="M0 0C-26-8-40-36-22-56C-10-68 0-58 0-50C0-58 10-68 22-56C40-36 26-8 0 0Z" fill="${fill}"/><path d="M0-4V-52" stroke="#1F4D36" stroke-opacity=".35" stroke-width="1.6"/></g></g>`;
  const corn = (x, y, r, c) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}"/><circle cx="${(x - r * 0.35).toFixed(1)}" cy="${(y - r * 0.35).toFixed(1)}" r="${(r * 0.3).toFixed(1)}" fill="#fff" opacity=".28"/>`;
  const spike = (x, y, n) => {
    let b = `<path d="M${x} ${y - 14}V${y + n * 9}" stroke="#5B7A35" stroke-width="2"/>`;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const c = t < 0.22 ? '#C8372D' : t < 0.4 ? '#E07A2E' : t < 0.6 ? '#9DB43F' : '#6E9F3A';
      b += corn(x + (i % 2 ? 5 : -5), y + i * 9, 6.2, c);
    }
    return `<g class="jr-sway" style="animation-delay:${(x % 5) * -0.7}s">${b}</g>`;
  };
  const pill = (x, y, w, text, fill = '#fff', ink = '#193F34') =>
    `<g transform="translate(${x} ${y})"><rect width="${w}" height="32" rx="16" fill="${fill}"/><text x="${w / 2}" y="21" text-anchor="middle" fill="${ink}" style="font:700 13px 'DM Sans',sans-serif">${text}</text></g>`;

  // ---------- the five scenes ----------
  const SCENES = [
    // 1 · On the vine
    (hero, x) => {
      const leaves = [[214, 452, -118, 1.15, '#3F8F5C'], [286, 402, 118, 1.1, '#56A870'], [210, 330, -112, 1.2, '#56A870'], [292, 280, 115, 1.15, '#3F8F5C'], [212, 206, -120, 1.1, '#3F8F5C'], [288, 150, 118, 1.05, '#56A870'], [216, 88, -112, 1, '#56A870'], [286, 36, 115, 1, '#3F8F5C']];
      return `<svg viewBox="0 0 500 500" aria-hidden="true">
        <defs><linearGradient id="jrTrunk${x}" x1="0" x2="1"><stop offset="0" stop-color="#857259"/><stop offset=".5" stop-color="#A89379"/><stop offset="1" stop-color="#76644F"/></linearGradient>
          <linearGradient id="jrFade${x}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".14" stop-color="#fff"/><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
          <mask id="jrMask${x}" maskUnits="userSpaceOnUse" x="-50" y="-40" width="600" height="600"><rect x="-50" y="-40" width="600" height="600" fill="url(#jrFade${x})"/></mask></defs>
        <circle cx="250" cy="250" r="205" fill="#fff" opacity=".4"/>
        <g mask="url(#jrMask${x})">
        <rect x="222" y="-30" width="56" height="580" rx="22" fill="url(#jrTrunk${x})"/>
        ${[60, 150, 250, 360, 450].map((y) => `<path d="M232 ${y}q12 10 0 24M262 ${y + 30}q-10 12 4 26" stroke="#6A5844" stroke-width="2" fill="none" opacity=".5"/>`).join('')}
        <path d="M250 540C196 480 304 430 250 372S198 270 250 220 304 118 250 60 210 0 250-30" stroke="#3B7A4E" stroke-width="6" fill="none" stroke-linecap="round"/>
        ${leaves.map((l) => leaf(...l)).join('')}
        ${spike(330, 300, 12)}${spike(172, 232, 11)}${spike(326, 150, 9)}
        </g>
      </svg>`;
    },
    // 2 · In the sun
    (hero, x) => {
      let corns = '';
      for (let r = 0; r < 6; r++) {
        const y = 272 + r * 28, s = 0.75 + r * 0.12;
        const L = 70 - ((y - 250) / 180) * 50, R = 430 + ((y - 250) / 180) * 50, n = 13;
        for (let c = 0; c < n; c++) {
          const t = c / (n - 1);
          const col = t < 0.3 ? ['#6E9F3A', '#5E8F35'][c % 2] : t < 0.62 ? ['#5A4128', '#4A3424'][c % 2] : ['#1F1510', '#2A1D16'][c % 2];
          corns += corn(L + (c + 0.5) * ((R - L) / n) + ((r * 7 + c * 3) % 5) - 2, y + ((c * 5) % 6) - 3, 6.4 * s, col);
        }
      }
      return `<svg viewBox="0 0 500 500" aria-hidden="true">
        <defs><clipPath id="jrMat${x}"><polygon points="70,250 430,250 480,432 20,432"/></clipPath></defs>
        <circle cx="388" cy="112" r="120" fill="#FFD77A" opacity=".45"/>
        <g class="jr-spin">${Array.from({ length: 12 }, (_, k) => `<rect x="385" y="30" width="6" height="22" rx="3" fill="#FFB938" transform="rotate(${k * 30} 388 112)"/>`).join('')}</g>
        <circle cx="388" cy="112" r="46" fill="#FFC24D"/>
        <polygon points="70,250 430,250 480,432 20,432" fill="#D9B074"/>
        <g clip-path="url(#jrMat${x})">
          ${Array.from({ length: 16 }, (_, i) => `<path d="M0 ${256 + i * 12}H500" stroke="#B88B4E" stroke-opacity=".45" stroke-width="2"/>`).join('')}
          ${Array.from({ length: 22 }, (_, i) => `<path d="M${70 + i * 17} 250L${20 + i * 21.8} 432" stroke="#C79C5E" stroke-opacity=".55" stroke-width="3"/>`).join('')}
          ${corns}
        </g>
        <polygon points="70,250 430,250 480,432 20,432" fill="none" stroke="#A97C40" stroke-width="4" stroke-linejoin="round"/>
        ${pill(36, 448, 92, 'Fresh', '#6E9F3A', '#fff')}${pill(372, 448, 112, 'Sun-dried', '#1F1510', '#fff')}
        <path d="M140 464H360" stroke="#193F34" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 6"/><path d="M352 458l10 6-10 6" stroke="#193F34" stroke-opacity=".45" stroke-width="2" fill="none"/>
      </svg>`;
    },
    // 3 · At the sieve
    (hero, x) => {
      let mesh = '';
      for (let i = -20; i < 40; i++) mesh += `<path d="M${80 + i * 12} 110l120 140M${80 + i * 12} 250l120-140" stroke="#A98656" stroke-opacity=".45" stroke-width="1.2"/>`;
      const bowl = (x, r, label, n, on) => {
        let pile = '';
        for (let k = 0; k < n; k++) { const a = k * 2.4, d = Math.sqrt(k) * r * 1.25; pile += corn(x + Math.cos(a) * d, 382 - Math.abs(Math.sin(a)) * d * 0.45 - (n - k) * 0.25, r, k % 2 ? '#2A1D16' : '#1F1510'); }
        return `<g opacity="${on ? 1 : 0.72}"><path d="M${x - 72} 384Q${x} 456 ${x + 72} 384Z" fill="#FFFDF5" stroke="${on ? '#5FAE3A' : '#D9CCAE'}" stroke-width="${on ? 4 : 2}"/>${pile}
          <text x="${x}" y="${on ? 478 : 474}" text-anchor="middle" fill="#5E7068" style="font:700 13px 'DM Sans',sans-serif">${label}</text></g>`;
      };
      return `<svg viewBox="0 0 500 500" aria-hidden="true">
        <defs><clipPath id="jrSieve${x}"><ellipse cx="250" cy="170" rx="150" ry="50"/></clipPath></defs>
        <ellipse cx="250" cy="178" rx="172" ry="66" fill="#B4844C"/>
        <ellipse cx="250" cy="170" rx="172" ry="62" fill="#C99A5E"/>
        <ellipse cx="250" cy="170" rx="150" ry="50" fill="#EBDDBD"/>
        <g clip-path="url(#jrSieve${x})">${mesh}</g>
        ${[[200, 160, 12], [236, 148, 13], [272, 166, 12], [310, 152, 12.5], [252, 184, 13], [214, 186, 11.5], [292, 188, 12], [330, 174, 11]].map(([x, y, r]) => corn(x, y, r, '#211611')).join('')}
        <g opacity=".7">${corn(170, 252, 4, '#3A2A20')}${corn(160, 282, 3.6, '#3A2A20')}${corn(150, 314, 3.2, '#3A2A20')}${corn(250, 262, 5, '#2A1D16')}${corn(256, 300, 5, '#2A1D16')}</g>
        ${bowl(104, 4.2, 'Under 4mm', 20, false)}${bowl(250, 5.6, '4–5mm', 15, false)}${bowl(396, 8.4, '5mm+', 11, true)}
        ${pill(330, 300, 132, '✓ Pamrock grade', '#ABFC79')}
      </svg>`;
    },
    // 4 · In the pouch
    (hero) => {
      const pouch = hero ? M.pouch(hero, { weight: '250g', shadow: false }).replace('<svg class="pouch-svg"', '<svg class="pouch-svg" x="150" y="128" width="200" height="283"') : '';
      const bubbles = [[118, 200, 20, true], [384, 170, 16, false], [396, 280, 22, true], [104, 312, 14, false], [150, 110, 12, false], [352, 90, 18, true], [430, 220, 10, false]];
      return `<svg viewBox="0 0 500 500" aria-hidden="true">
        <circle cx="250" cy="260" r="205" fill="#fff" opacity=".35"/>
        <ellipse cx="250" cy="428" rx="104" ry="12" fill="#000" opacity=".16"/>
        ${pouch}
        ${bubbles.map(([x, y, r, t], i) => `<g class="jr-bubble" style="animation-delay:${i * -0.6}s"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".7" stroke="#193F34" stroke-opacity=".15"/>${t ? `<text x="${x}" y="${y + 4}" text-anchor="middle" fill="#193F34" style="font:700 ${Math.round(r * 0.62)}px 'DM Sans',sans-serif">N₂</text>` : ''}</g>`).join('')}
        ${pill(24, 432, 168, '✓ Nitrogen-flushed')}${pill(330, 432, 146, '✓ Zip-lock seal')}
      </svg>`;
    },
    // 5 · To your door (India)
    () => {
      const INDIA = [[205, 38], [232, 30], [258, 52], [262, 88], [292, 112], [322, 150], [350, 170], [384, 186], [420, 190], [452, 180], [482, 196], [476, 226], [452, 236], [440, 262], [420, 256], [404, 272], [396, 300], [372, 322], [350, 346], [322, 374], [302, 398], [288, 428], [268, 462], [252, 486], [236, 466], [222, 432], [208, 396], [196, 356], [184, 320], [172, 300], [150, 292], [124, 276], [104, 256], [110, 234], [140, 226], [150, 204], [160, 176], [150, 148], [172, 124], [190, 96], [196, 64]];
      const inside = (x, y) => { let c = false; for (let i = 0, j = INDIA.length - 1; i < INDIA.length; j = i++) { const [xi, yi] = INDIA[i], [xj, yj] = INDIA[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
      let dots = '';
      for (let y = 30; y <= 490; y += 10) for (let x = 100; x <= 486; x += 10) if (inside(x, y)) dots += `<circle cx="${x}" cy="${y}" r="2.6"/>`;
      const O = [226, 436];
      const dest = [['Delhi', 238, 170, 10, -6], ['Mumbai', 178, 318, -58, 4], ['Kolkata', 398, 288, 10, 4], ['Hyderabad', 266, 336, 10, -6], ['Chennai', 288, 404, 10, 4]];
      const arcs = dest.map(([n, x, y, lx, ly]) => {
        const mx = (O[0] + x) / 2, my = (O[1] + y) / 2, d = Math.hypot(x - O[0], y - O[1]);
        return `<path class="jr-route" d="M${O[0]} ${O[1]}Q${mx - d * 0.18} ${my - d * 0.2} ${x} ${y}" fill="none" stroke="#ABFC79" stroke-width="2"/>
          <circle cx="${x}" cy="${y}" r="4.5" fill="#F7F3E2"/><text x="${x + lx}" y="${y + ly}" fill="#F7F3E2" opacity=".9" style="font:600 12px 'DM Sans',sans-serif">${n}</text>`;
      }).join('');
      return `<svg viewBox="0 0 500 500" aria-hidden="true">
        <polygon points="${INDIA.map((p) => p.join(',')).join(' ')}" fill="#21503F" stroke="#ABFC79" stroke-opacity=".35" stroke-width="1.5" stroke-linejoin="round"/>
        <g fill="#ABFC79" fill-opacity=".32">${dots}</g>
        ${arcs}
        <circle class="jr-pulse" cx="${O[0]}" cy="${O[1]}" r="18" fill="#F2652A" opacity=".4"/><circle cx="${O[0]}" cy="${O[1]}" r="7" fill="#F2652A" stroke="#fff" stroke-width="2.5"/>
        <text x="${O[0] - 74}" y="${O[1] + 5}" fill="#ABFC79" style="font:700 12px 'DM Sans',sans-serif">Wayanad</text>
      </svg>`;
    }
  ];

  const STEPS = [
    { bg: '#DDEFD9', ink: '#193F34', cap: 'On the vine', title: 'Hand-picked at first blush', desc: 'Pepper spikes are picked by hand once the first berries turn red — not a day earlier. Cardamom capsules are harvested every few weeks at peak ripeness.', facts: ['Dec – Mar harvest', 'Picked by hand', 'Shade-grown vines'] },
    { bg: '#F9E3B9', ink: '#193F34', cap: 'In the sun', title: 'Slow-dried on bamboo mats', desc: 'Berries are spread on clean bamboo mats and turned through the day until they crinkle black — slow sun-drying that locks the aroma in, with no artificial heat.', facts: ['4–7 days in the sun', 'Turned by hand', 'No artificial drying'] },
    { bg: '#EFE6D1', ink: '#193F34', cap: 'At the sieve', title: 'Graded bold, sorted twice', desc: 'Every lot is winnowed, sieved by size and checked for density. Light berries and pinheads are removed — only the bold grades go into a Pamrock pouch.', facts: ['Sieved to 5mm+', 'Density checked', 'Hand-sorted twice'] },
    { bg: '#CDF5AE', ink: '#193F34', cap: 'In the pouch', title: 'Sealed fresh with nitrogen', desc: 'We pack in small batches into zip-lock stand-up pouches, flushing out the oxygen with nitrogen so the oils — and the flavour — stay put.', facts: ['Nitrogen-flushed', 'Resealable zip-lock', 'Small-batch packing'] },
    { bg: '#193F34', ink: '#ABFC79', cap: 'To your door', title: 'Delivered across India', desc: 'From our hills in Wayanad to Delhi, Mumbai or Kolkata — tracked door to door by trusted couriers, with cash on delivery if you prefer.', facts: ['All-India delivery', 'Tracked door to door', 'Cash on delivery'] }
  ];

  M.initJourney = function initJourney(hero) {
    const root = document.querySelector('[data-journey]');
    if (!root) return;
    const stage = root.querySelector('[data-jr-stage]');
    const list = root.querySelector('[data-jr-steps]');
    const art = SCENES.map((fn) => fn(hero, 's'));
    const artM = SCENES.map((fn) => fn(hero, 'm'));
    const pad = (i) => String(i + 1).padStart(2, '0');

    stage.innerHTML = `${art.map((svg, i) => `<div class="jr-scene" data-scene="${i}">${svg}</div>`).join('')}
      <div class="jr-meta"><span class="jr-num" data-jr-num>01</span><span class="jr-cap" data-jr-cap>${STEPS[0].cap}</span></div>
      <div class="jr-progress">${STEPS.map((s, i) => `<button data-jr-go="${i}" aria-label="Step ${i + 1}: ${s.cap}"></button>`).join('')}</div>`;
    list.innerHTML = STEPS.map((s, i) => `<article class="jr-step" data-jr-step="${i}">
        <div class="jr-media" style="--bg:${s.bg}">${artM[i]}</div>
        <span class="jr-kicker"><b>${pad(i)}</b> ${s.cap}</span>
        <h3>${s.title}</h3>
        <p>${s.desc}</p>
        <ul class="jr-facts">${s.facts.map((f) => `<li>${f}</li>`).join('')}</ul>
      </article>`).join('');

    const steps = [...list.children];
    const scenes = [...stage.querySelectorAll('.jr-scene')];
    let active = -1;
    function setActive(i) {
      if (i === active) return;
      active = i;
      stage.style.setProperty('--jr-bg', STEPS[i].bg);
      stage.style.setProperty('--jr-ink', STEPS[i].ink);
      scenes.forEach((s, k) => s.classList.toggle('on', k === i));
      steps.forEach((s, k) => s.classList.toggle('on', k === i));
      stage.querySelectorAll('[data-jr-go]').forEach((b, k) => b.classList.toggle('on', k <= i));
      stage.querySelector('[data-jr-num]').textContent = pad(i);
      stage.querySelector('[data-jr-cap]').textContent = STEPS[i].cap;
    }
    setActive(0);

    // The step crossing the middle of the viewport becomes active.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(Number(e.target.dataset.jrStep)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => io.observe(s));

    stage.addEventListener('click', (e) => {
      const b = e.target.closest('[data-jr-go]');
      if (!b) return;
      const el = steps[Number(b.dataset.jrGo)];
      const y = el.getBoundingClientRect().top + scrollY - innerHeight / 2 + el.offsetHeight / 2;
      if (M.lenis) M.lenis.scrollTo(y, { duration: 1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    });
  };
})();

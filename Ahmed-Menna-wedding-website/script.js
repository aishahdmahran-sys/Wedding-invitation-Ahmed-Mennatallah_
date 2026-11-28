(() => {
  const config = window.INVITATION, $ = s => document.querySelector(s);
  $('[data-date]').textContent = config.dateLabel;
  $('[data-time]').textContent = config.timeLabel;
  for (const key of ['venue', 'address']) { const el = $(`[data-${key}]`); el.textContent = config[key]; el.hidden = !config[key]; }
  $('.map').href = config.mapUrl;

  const target = new Date(config.date).getTime();
  const ar = n => String(n).padStart(2, '0').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  function countdown() {
    const s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    $('#days').textContent = ar(Math.floor(s / 86400));
    $('#hours').textContent = ar(Math.floor(s / 3600) % 24);
    $('#minutes').textContent = ar(Math.floor(s / 60) % 60);
    $('#seconds').textContent = ar(s % 60);
  }
  countdown(); setInterval(countdown, 1000);

  const hosts = $('.hosts');
  if ('IntersectionObserver' in window) {
    hosts.classList.add('reveal');
    new IntersectionObserver(e => hosts.classList.toggle('in', e[0].isIntersecting), { threshold: .25 }).observe(hosts);
  }

  // ---- the stage ----
  const W = 1080, H = 1920;
  const canvas = $('#stage'), x = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const art = {};
  const load = name => new Promise((ok, fail) => { const i = new Image(); i.onload = () => { art[name] = i; ok(); }; i.onerror = fail; i.src = `assets/${name}.webp`; });

  const glow = make(128, 128), gx = glow.getContext('2d');
  const halo = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, 'rgba(255,165,55,.55)'); halo.addColorStop(1, 'rgba(255,150,50,0)');
  gx.fillStyle = halo; gx.fillRect(0, 0, 128, 128);

  // The words, with the time (seconds after the tap) when each one appears.
  const lines = [
    ['', 450, 80, 'Logo', 2.4],
    ['بسم الله الرحمن الرحيم', 610, 68, 'Amiri', 2.8],
    ['﴿ وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا', 712, 42, 'Quran', 3.6],
    ['وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةًۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ﴾', 786, 42, 'Quran', 4.6],
    ['نتكرم بدعوتك في حفل زفاف', 900, 58, 'Amiri', 5.8],
    ['عضو بهيئه الرقابه الاداريه', 992, 46, 'Amiri', 6.5],
    ['احمد خشبه', 1090, 122, 'Ruqaa', 6.9],
    ['و', 1212, 72, 'Ruqaa', 7.6],
    ['منه الله كدواني', 1345, 116, 'Ruqaa', 8.1]
  ];
  let sprites = [];
  function lettering([text, , size, font]) {
    const c = make(W, size * 3), k = c.getContext('2d');
    if (font === 'Logo') { // the couple's monogram, tinted gold
      const h = 220, w = h * art.logo.width / art.logo.height, left = 540 - w / 2, top = (size * 3 - h) / 2;
      k.drawImage(art.logo, left, top, w, h);
      const gold = k.createLinearGradient(left, top, left + w, top + h);
      gold.addColorStop(0, '#fff3c4'); gold.addColorStop(.5, '#f3c972'); gold.addColorStop(1, '#cb913f');
      k.globalCompositeOperation = 'source-in'; k.fillStyle = gold; k.fillRect(0, 0, W, size * 3);
      const shadowed = make(W, size * 3), sk = shadowed.getContext('2d');
      sk.shadowColor = 'rgba(20,0,0,.95)'; sk.shadowBlur = 18; sk.shadowOffsetY = 4;
      sk.drawImage(c, 0, 0); sk.drawImage(c, 0, 0);
      return shadowed;
    }
    k.direction = 'rtl'; k.textAlign = 'center'; k.textBaseline = 'middle';
    let s = size; do { k.font = `${s}px ${font}`; s -= 2; } while (k.measureText(text).width > (font === 'Quran' ? 850 : 780));
    const g = k.createLinearGradient(0, size, 0, size * 2);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(.5, '#f3c972'); g.addColorStop(1, '#cb913f');
    k.fillStyle = g; k.shadowColor = 'rgba(20,0,0,.95)'; k.shadowBlur = 18; k.shadowOffsetY = 4;
    k.fillText(text, 540, size * 1.5); k.fillText(text, 540, size * 1.5);
    return c;
  }
  const wipe = make(W, 400), wx = wipe.getContext('2d');
  function drawLine(i, p) {
    if (p <= 0) return;
    const [, y, size] = lines[i]; let image = sprites[i];
    if (p < 1) { // reveal from right to left
      wx.globalCompositeOperation = 'source-over'; wx.clearRect(0, 0, W, 400); wx.drawImage(image, 0, 0);
      const edge = lerp(1100, -200, ease(p)), m = wx.createLinearGradient(edge, 0, edge + 200, 0);
      m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000');
      wx.globalCompositeOperation = 'destination-in'; wx.fillStyle = m; wx.fillRect(0, 0, W, 400); image = wipe;
    }
    x.globalAlpha = ease(p * 1.6); x.drawImage(image, 0, y - size * 1.5); x.globalAlpha = 1;
  }
  const dust = Array.from({ length: 70 }, () => [Math.random() * W, Math.random() * H, 1 + Math.random() * 2.6, 18 + Math.random() * 37, Math.random() * 6.3]);

  let openedAt = null;
  function draw(now) {
    const t = now / 1000, since = openedAt === null ? -1 : (calm ? 99 : t - openedAt);
    const open = ease(since / 2.8), zoom = 1 + .04 * ease((since - 1) / 9);
    x.save(); x.translate(540, 1050); x.scale(zoom, zoom); x.translate(-540, -1050);
    x.drawImage(art.stage, 0, 0);
    for (const [px, py, r, phase] of FLAMES) {
      const f = calm ? 1 : .82 + .18 * Math.sin(t * 11 + phase) * Math.sin(t * 6.3 + phase * 2);
      x.globalAlpha = f; x.drawImage(glow, px - r * 3.4, py - r * 3.4, r * 6.8, r * 6.8); x.globalAlpha = 1;
      x.fillStyle = '#fff3c0'; x.beginPath(); x.ellipse(px, py, r * .34, r * .82 * f, 0, 0, 7); x.fill();
    }
    x.restore();
    const a = ease((since - 2.4) / 1.2);
    if (a > 0) {
      x.save(); x.translate(540, 1000);
      const g = x.createRadialGradient(0, 0, 120, 0, 0, 640);
      g.addColorStop(0, `rgba(35,0,8,${.74 * a})`); g.addColorStop(1, 'rgba(35,0,8,0)');
      x.fillStyle = g; x.fillRect(-540, -700, W, 1400); x.restore();
    }
    const behind = ease((since - 2.2) / 1);
    if (behind > 0) {
      const g = x.createRadialGradient(540, 450, 0, 540, 450, 190);
      g.addColorStop(0, `rgba(30,0,7,${.8 * behind})`); g.addColorStop(1, 'rgba(30,0,7,0)');
      x.fillStyle = g; x.fillRect(350, 260, 380, 380);
    }
    lines.forEach((line, i) => drawLine(i, (since - line[4]) / 1.3));
    if (!calm) for (const [px, py, r, speed, phase] of dust) {
      x.fillStyle = `rgba(255,215,135,${.2 + .5 * Math.abs(Math.sin(t * 1.8 + phase))})`;
      x.beginPath(); x.arc(px + Math.sin(t + phase) * 18, (py + t * speed) % H, r, 0, 7); x.fill();
    }
    if (open < 1) {
      const o = ease((open - .12) / .88);
      for (const [side, image] of [art.left, art.right].entries()) {
        x.save(); if (side) { x.translate(W, 0); x.scale(-1, 1); }
        x.translate(-o * 640, 0);
        const lean = Math.sin(o * Math.PI);
        x.transform(1, 0, -.07 * lean, 1, .035 * H * lean, 0);
        x.drawImage(image, -30, 0, lerp(600, 520, o), H); x.restore();
      }
      const d = ease(open / .4);
      if (d < 1) { const k = 1 + d * .12; x.globalAlpha = 1 - d; x.drawImage(art.dress, 540 - 540 * k, -d * 260, W * k, H * k); x.globalAlpha = 1; }
    }
  }

  // One white dove, drawn facing right. The two .wing groups flap.
  const wing = 'M94 82C80 74 68 62 60 50Q50 50 40 40Q50 40 53 37Q38 33 28 18Q41 21 47 19Q34 10 28 -6Q46 2 53 2Q46 -10 46 -24Q64 -8 70 -4Q70 -16 76 -26Q104 4 114 40C119 56 121 68 120 78Z';
  const doveSVG = `<svg viewBox="0 -30 200 180">
    <g class="wing" style="animation-delay:-.06s"><path d="${wing}" transform="translate(18 -4)" fill="#ded2bd"/></g>
    <path d="M70 84L8 80L24 92L6 100L26 102L16 114C42 112 60 106 78 98Z" fill="#eae0cd"/>
    <path d="M58 88C76 72 106 74 130 72C138 54 160 50 170 62C172 65 174 68 174 70L188 76L172 78C168 98 146 112 118 112C94 112 72 104 58 88Z" fill="#fbf7ee" stroke="#d9ccb4"/>
    <path d="M174 70L188 76L172 78Z" fill="#c29a6b"/><circle cx="160" cy="66" r="2.6" fill="#3a2418"/>
    <g class="wing"><path d="${wing}" fill="#fffcf5" stroke="#d6c7ad"/><path d="M96 74C82 62 66 48 48 39M101 70C86 52 68 34 41 18M106 66C94 44 78 20 45 2M111 62C104 38 92 12 62 -8M115 58C112 36 102 8 79 -14M88 78Q92 68 98 70Q102 60 108 62Q112 52 117 55" fill="none" stroke="#d6c7ad" stroke-width="1.3"/></g>
  </svg>`;
  const layer = $('.doves');
  function releaseDoves() {
    layer.replaceChildren();
    const W = innerWidth, H = innerHeight, size = Math.min(W, 560);
    // [end x, end y, size, delay ms, duration ms] as fractions of the screen
    [[1.25,.10,.34,0,3000],[-.35,.04,.24,100,3200],[1.20,.34,.22,250,3400],[.75,-.25,.28,150,2900],
     [-.30,.30,.18,420,3300],[.30,-.20,.20,550,3100],[1.30,-.05,.17,700,3200],[1.15,.55,.44,60,3600]]
    .forEach(([ex, ey, s, delay, duration], i) => {
      const el = document.createElement('div');
      el.className = 'dove'; el.innerHTML = doveSVG; el.style.width = `${size * s}px`;
      layer.append(el);
      const x0 = W * .5 - size * s / 2, y0 = H * .48;
      const x1 = W * ex, y1 = H * ey, face = x1 < x0 ? -1 : 1;
      const mx = x0 + (x1 - x0) * .42 + (i % 2 ? -30 : 30), my = y0 + (y1 - y0) * .4 - 60;
      const at = (x, y, k) => `translate(${x}px,${y}px) scale(${face * k},${k})`;
      el.animate([
        { transform: at(x0, y0, .25), opacity: 0 },
        { transform: at(x0 + (mx - x0) * .45, y0 + (my - y0) * .45, .85), opacity: 1, offset: .16 },
        { transform: at(mx, my, 1), opacity: 1, offset: .55 },
        { transform: at(x1, y1, 1.08), opacity: .9 }
      ], { duration, delay, easing: 'cubic-bezier(.3,.45,.55,.95)', fill: 'both' }).onfinish = () => el.remove();
    });
  }

  let doveTimer;
  const openButton = $('.open'), more = $('.scroll'), music = $('#music'), musicButton = $('.music');
  let moreTimer, visible = true;
  function loop(now) { if (visible) draw(now); requestAnimationFrame(loop); }
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);

  const fonts = Promise.all(['100px Ruqaa', '100px Amiri', '100px Quran'].map(f => document.fonts.load(f, 'احمد'))).catch(() => {});
  Promise.all([fonts, ...['stage', 'left', 'right', 'dress', 'logo'].map(load)]).then(() => {
    sprites = lines.map(lettering); openButton.disabled = false; requestAnimationFrame(loop);
  }).catch(() => { // if the artwork cannot load, still show the invitation details
    openButton.hidden = true; document.body.classList.remove('locked');
    $('.sr-only').className = '';
  });

  openButton.addEventListener('click', () => {
    openedAt = performance.now() / 1000; openButton.hidden = true;
    document.body.classList.remove('locked');
    if (!calm) doveTimer = setTimeout(releaseDoves, 900);
    moreTimer = setTimeout(() => { more.hidden = false; }, calm ? 0 : 9500);
    if (config.musicUrl && !noSong) { if (!music.getAttribute('src')) music.src = config.musicUrl; musicButton.hidden = false; music.play().catch(() => {}); }
  });
  $('.again').addEventListener('click', () => {
    clearTimeout(moreTimer); clearTimeout(doveTimer); layer.replaceChildren(); more.hidden = true; openedAt = null; openButton.hidden = false;
    scrollTo(0, 0); document.body.classList.add('locked');
  });
  // play only the chosen part of the song, then repeat it
  const from = Number(config.musicStart) || 0, to = Number(config.musicEnd) || 0;
  const rewind = () => { music.currentTime = from; };
  music.addEventListener('loadedmetadata', rewind);
  music.addEventListener('timeupdate', () => { if (to > from && music.currentTime >= to) rewind(); });
  music.loop = false;
  music.addEventListener('ended', () => { rewind(); music.play().catch(() => {}); });
  let noSong = false;
  music.addEventListener('error', () => { noSong = true; musicButton.hidden = true; });
  musicButton.addEventListener('click', () => music.paused ? music.play() : music.pause());
})();

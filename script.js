/* =========================================================
   ZEROTO9 — "Launching Soon"
   script.js  ·  Vanilla JS + GSAP 3 (ScrollTrigger) + Bootstrap 5.3
   ---------------------------------------------------------
   Boot order (see bottom of file):
     initTheme → initNav → initSlider → initSmoke
     → initCountdown → initForms → initCursor
     → initMagnetic → initScroll → initPreloader
     → introSlider
   ========================================================= */
(() => {
  'use strict';

  /* =======================================================
     0. CONFIG & ENVIRONMENT
     ======================================================= */
  const CONFIG = {
    // ↓ Set the reveal date/time here (local time of the visitor)
    launchDate: new Date('2027-03-15T10:00:00'),
    autoplayDelay: 2.5,      // seconds each car stays on screen before the next one drives in
    waitlistBase: 12480,     // "Join 12,480+ car enthusiasts"
    launchProgress: 78,      // "Launch progress 78%"
  };

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IS_MOBILE = window.matchMedia('(max-width: 767.98px)').matches;
  const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasST = hasGSAP && typeof window.ScrollTrigger !== 'undefined';
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  /* =======================================================
     1. CAR DATA  — the ONLY place you need to edit to add a car
     -------------------------------------------------------
     image   : transparent PNG/WebP, nose facing LEFT, tightly cropped
     wheels  : tyre-contact points as fractions of the image (x, y);
               used to emit smoke & skid marks from the right spot
     colours : first entry = default page theme for this car,
               all three appear as "Choose your colour" swatches
     ======================================================= */
  const CARS = [
    {
      id: 'ferrari', short: 'LF',
      brand: 'Ferrari', model: 'LaFerrari', year: 2027,
      word: 'LEGEND', tagline: 'Hybrid V12 Hypercar',
      image: 'assets/cars/ferrari.png',               // ← swap image here
      alt: 'Silver Ferrari LaFerrari hypercar, front three-quarter view',
      hp: 963, accel: 2.4, top: 350,
      wheels: { rear: [0.94, 0.84], front: [0.56, 0.95] },
      colours: [
        { name: 'Racing Red',    c1: '#E8304A', c2: '#9E1428' },
        { name: 'Silver Black',  c1: '#2B2D33', c2: '#0E0F12' },
        { name: 'Electric Blue', c1: '#1C69D4', c2: '#0B3C8A' },
      ],
    },
    {
      id: 'bmw', short: 'M4',
      brand: 'BMW', model: 'M4 GT3', year: 2027,
      word: 'POWER', tagline: 'Twin-Turbo Track Weapon',
      image: 'assets/cars/bmw.png',                   // ← swap image here
      alt: 'Light blue BMW M4 GT3 race car with white stripes, front three-quarter view',
      hp: 590, accel: 3.4, top: 300,
      wheels: { rear: [0.92, 0.86], front: [0.6, 0.96] },
      colours: [
        { name: 'Electric Blue', c1: '#1C69D4', c2: '#0B3C8A' },
        { name: 'Sunset Orange', c1: '#FF6B1A', c2: '#B8420A' },
        { name: 'Silver Black',  c1: '#2B2D33', c2: '#0E0F12' },
      ],
    },
    {
      id: 'lamborghini', short: 'REV',
      brand: 'Lamborghini', model: 'Revuelto', year: 2027,
      word: 'FURY', tagline: 'V12 Plug-in Hybrid',
      image: 'assets/cars/lamborghini.png',           // ← swap image here
      alt: 'Orange Lamborghini Revuelto supercar, front three-quarter view',
      hp: 1015, accel: 2.5, top: 350,
      wheels: { rear: [0.93, 0.83], front: [0.6, 0.95] },
      colours: [
        { name: 'Silver Black',  c1: '#2B2D33', c2: '#0E0F12' },
        { name: 'Sunset Orange', c1: '#FF6B1A', c2: '#B8420A' },
        { name: 'Lime Verde',    c1: '#7AC70C', c2: '#3E6A04' },
      ],
    },
    {
      id: 'porsche', short: '911',
      brand: 'Porsche', model: '911 GT3 RS', year: 2027,
      word: 'RAW', tagline: 'Naturally Aspirated Flat-Six',
      image: 'assets/cars/porsche.png',               // ← swap image here
      alt: 'Lime green Porsche 911 GT3 RS with black wheels, front three-quarter view',
      hp: 525, accel: 3.2, top: 296,
      wheels: { rear: [0.93, 0.86], front: [0.56, 0.96] },
      colours: [
        { name: 'Acid Verde',  c1: '#4E8A0A', c2: '#1B3203' },
        { name: 'Racing Red',  c1: '#E8304A', c2: '#9E1428' },
        { name: 'Silver Black', c1: '#2B2D33', c2: '#0E0F12' },
      ],
    },
  ];

  /* =======================================================
     2. HELPERS
     ======================================================= */
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pad2 = (n) => String(n).padStart(2, '0');
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^\+?[\d\s().-]{7,20}$/;

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = img.onerror = () => resolve();
      img.src = src;
    });
  }

  /** Rendered bounds of an <img> using object-fit: contain + bottom alignment. */
  function contentRect(img) {
    const r = img.getBoundingClientRect();
    const ar = (img.naturalWidth / img.naturalHeight) || 3;
    let w = r.width, h = w / ar;
    if (h > r.height) { h = r.height; w = h * ar; }
    return { left: r.left + (r.width - w) / 2, top: r.bottom - h, width: w, height: h };
  }

  /* =======================================================
     3. THEME  (tweens the CSS custom properties)
     ======================================================= */
  const Theme = {
    root: document.documentElement,
    meta: document.querySelector('meta[name="theme-color"]'),
    set(colour, duration = 0.8) {
      if (hasGSAP && duration > 0 && !REDUCED) {
        gsap.to(this.root, {
          '--theme': colour.c1, '--theme-dark': colour.c2,
          duration, ease: 'power2.inOut', overwrite: true,
        });
      } else {
        this.root.style.setProperty('--theme', colour.c1);
        this.root.style.setProperty('--theme-dark', colour.c2);
      }
      if (this.meta) this.meta.setAttribute('content', colour.c2);
    },
  };

  function initTheme() {
    Theme.set(CARS[0].colours[0], 0);
  }

  /* =======================================================
     5. SMOKE & FOG  (realistic particle system on <canvas>)
     -------------------------------------------------------
     • smokeCanvas : smoke + fog BEHIND the car (CSS blur)
     • fogFront    : low haze IN FRONT of the car, rolling over the tyres
     • fxCanvas    : sharp rubber debris, skid marks, orange tyre glow
     • sprites     : procedurally generated fractal-noise puffs, so every
                     particle has real wispy texture instead of a flat blob
     • normal ("source-over") blending → smoke reads as grey volume,
       not as glowing additive light
     • object pool : particles are recycled, never garbage-collected
     ======================================================= */
  const Smoke = (() => {
    const api = {
      enabled: false,
      burnout() {}, brake() {}, skids() {}, setVisible() {}, setGround() {}, resize() {},
    };
    if (REDUCED) return api;

    const SCALE = IS_MOBILE ? 0.4 : 1;            // −60 % particles on mobile
    const MAX_SMOKE = Math.round(760 * SCALE) + 60;
    const MAX_DEBRIS = Math.round(160 * SCALE) + 10;
    const FOG_TARGET = IS_MOBILE ? 16 : 38;        // fog particles kept alive at all times

    let layer, sc, fc, ffc, sctx, fctx, ffctx;
    let W = 0, H = 0, DPR = 1, last = 0, visible = true, cleared = false;
    let groundImg = null;
    let ground = null;                            // { x1, x2, y } — the floor line under the car
    let fogCount = 0;

    const pool = [], free = [];
    const debris = [], skidMarks = [], glows = [], emitters = [];
    const sprites = [];

    /* ---- fractal value-noise puff sprite ---- */
    function makeNoiseSprite(tone) {
      const S = 128, G = 16;
      const c = document.createElement('canvas');
      c.width = c.height = S;
      const x = c.getContext('2d');
      const img = x.createImageData(S, S);
      const grid = Array.from({ length: (G + 1) * (G + 1) }, Math.random);
      const smooth = (t) => t * t * (3 - 2 * t);
      const noise = (u, v, f) => {
        const fx = u * f, fy = v * f;
        const ix = Math.floor(fx) % G, iy = Math.floor(fy) % G;
        const tx = smooth(fx - Math.floor(fx)), ty = smooth(fy - Math.floor(fy));
        const a = grid[iy * (G + 1) + ix], b = grid[iy * (G + 1) + ix + 1];
        const c2 = grid[(iy + 1) * (G + 1) + ix], d = grid[(iy + 1) * (G + 1) + ix + 1];
        return (a + (b - a) * tx) + ((c2 + (d - c2) * tx) - (a + (b - a) * tx)) * ty;
      };
      const ox = Math.random() * 4, oy = Math.random() * 4;
      for (let py = 0; py < S; py++) {
        for (let px = 0; px < S; px++) {
          const u = px / S, v = py / S;
          const n = 0.5 * noise(u + ox, v + oy, 3) + 0.25 * noise(u + ox, v + oy, 6)
                  + 0.15 * noise(u + ox, v + oy, 12) + 0.1 * noise(u + ox, v + oy, 24);
          const dx = (px - S / 2) / (S / 2), dy = (py - S / 2) / (S / 2);
          const fall = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
          const a = Math.min(1, Math.pow(fall, 1.15) * Math.max(0, n * 1.9 - 0.25));
          const i = (py * S + px) * 4;
          img.data[i] = tone; img.data[i + 1] = tone; img.data[i + 2] = tone + 4;
          img.data[i + 3] = Math.min(255, a * 255);
        }
      }
      x.putImageData(img, 0, 0);
      // pre-blur once here (cheap) instead of a CSS blur on full-screen canvases (expensive every frame)
      const soft = document.createElement('canvas');
      soft.width = soft.height = S;
      const sx = soft.getContext('2d');
      sx.filter = 'blur(3px)';
      sx.drawImage(c, 0, 0);
      return soft;
    }

    function spawn(x, y, o = {}) {
      const p = free.pop();
      if (!p) return null;
      p.active = true;
      p.x = x; p.y = y;
      p.vx = o.vx ?? 0; p.vy = o.vy ?? 0;
      p.size = o.size ?? rand(30, 120) * (IS_MOBILE ? 0.75 : 1);
      p.grow = o.grow ?? rand(60, 160);
      p.life = o.life ?? rand(2, 3.8);
      p.age = o.age ?? 0;
      p.alpha = o.alpha ?? rand(0.18, 0.5);
      p.rot = rand(0, Math.PI * 2);
      p.vr = o.vr ?? rand(-0.6, 0.6);
      p.ph = rand(0, Math.PI * 2);
      p.wf = rand(0.8, 2.4);
      p.wa = o.wa ?? rand(10, 34);
      p.lift = o.lift ?? rand(12, 30);
      p.drag = o.drag ?? 0.955;
      p.front = !!o.front;
      p.fog = !!o.fog;
      p.sprite = sprites[(Math.random() * sprites.length) | 0];
      if (p.fog) fogCount++;
      return p;
    }

    /* Tyre smoke: most rolls backwards (dir = +1 → right, behind a car facing left),
       some curls forward under the body and in front of the tyres. */
    function burst(x, y, count, dir = 1, power = 1) {
      for (let i = 0; i < count; i++) {
        const forward = Math.random() < 0.25;
        spawn(x + rand(-16, 16), y + rand(-8, 4), {
          vx: forward ? rand(-200, 10) * power : dir * rand(80, 460) * power,
          vy: -rand(10, 120) * power,
          front: forward && Math.random() < 0.6,
          alpha: forward ? rand(0.12, 0.3) : undefined,
        });
      }
    }

    /* Ground fog: big, slow, low sheets of haze along the floor line */
    function spawnFog(prewarm) {
      if (!ground) return;
      const w = ground.x2 - ground.x1;
      const front = Math.random() < 0.4;
      const life = rand(7, 12);
      spawn(rand(ground.x1 - w * 0.35, ground.x2 + w * 0.35), ground.y + rand(front ? -4 : -26, front ? 14 : 6), {
        vx: rand(-16, 16), vy: -rand(1, 5),
        size: rand(front ? 110 : 160, front ? 240 : 340) * (IS_MOBILE ? 0.6 : 1),
        grow: rand(6, 16), life, age: prewarm ? rand(0, life * 0.8) : 0,
        alpha: front ? rand(0.1, 0.2) : rand(0.16, 0.3),
        lift: 0, drag: 0.998, wa: rand(4, 12), vr: rand(-0.08, 0.08),
        front, fog: true,
      });
    }

    function spawnDebris(x, y, count, dir = 1) {
      for (let i = 0; i < count; i++) {
        if (debris.length >= MAX_DEBRIS) debris.shift();
        debris.push({
          x, y, vx: dir * rand(80, 440), vy: -rand(60, 300),
          life: rand(0.45, 1.1), age: 0, s: rand(1.2, 3.2), rot: rand(0, 6), vr: rand(-12, 12),
        });
      }
    }

    function addSkid(x, y, len, dir = -1, width = 8) {
      skidMarks.push({ x, y, len, dir, width, age: 0, grow: 0.35, life: 2.2 });
    }
    function addGlow(x, y, r) { glows.push({ x, y, r, age: 0, life: 0.38 }); }

    function pointOn(img, frac) {
      const r = contentRect(img);
      const c = sc.getBoundingClientRect();
      return { x: r.left - c.left + r.width * frac[0], y: r.top - c.top + r.height * frac[1] };
    }

    function updateGround() {
      if (!groundImg) return;
      const r = contentRect(groundImg), c = sc.getBoundingClientRect();
      const x1 = r.left - c.left, x2 = x1 + r.width;
      if (r.width > 0 && x1 > -50 && x2 < W + 50) ground = { x1, x2, y: r.top - c.top + r.height * 0.95 };
    }

    function resize() {
      if (!layer) return;
      W = layer.clientWidth; H = layer.clientHeight;
      DPR = 1;   // smoke is soft — 1× keeps fill-rate low for a steady 60 fps
      [sc, fc, ffc].forEach((c) => { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
      updateGround();
    }

    let groundTimer = 0;
    function update(dt) {
      // keep the floor line fresh (layout changes, car swaps)
      groundTimer += dt;
      if (groundTimer > 0.5) { groundTimer = 0; updateGround(); }

      // top up ground fog
      for (let k = 0; k < 2 && fogCount < FOG_TARGET; k++) spawnFog(false);

      for (let i = emitters.length - 1; i >= 0; i--) {
        const e = emitters[i];
        e.t += dt; e.acc += e.rate * dt;
        const p = e.getPos();
        if (p.x > -150 && p.x < W + 150) {
          while (e.acc >= 1) {
            e.acc -= 1;
            spawn(p.x + rand(-14, 14), p.y + rand(-6, 4), { vx: e.dir * rand(60, 400) * e.power, vy: -rand(10, 130) * e.power });
          }
        } else e.acc = 0;
        if (e.t >= e.duration) emitters.splice(i, 1);
      }

      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.life) { p.active = false; if (p.fog) fogCount--; free.push(p); continue; }
        const drag = Math.pow(p.drag, dt * 60);
        p.vx *= drag;
        p.vy = p.vy * drag - p.lift * dt;
        p.x += (p.vx + Math.sin(p.age * p.wf + p.ph) * p.wa) * dt;
        p.y += p.vy * dt;
        p.size += p.grow * dt * (1 - p.age / p.life * 0.5);   // expansion slows as it dissipates
        p.rot += p.vr * dt;
      }

      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.age += dt;
        if (d.age >= d.life) { debris.splice(i, 1); continue; }
        d.vy += 900 * dt;
        d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
      }
      for (let i = skidMarks.length - 1; i >= 0; i--) {
        skidMarks[i].age += dt;
        if (skidMarks[i].age >= skidMarks[i].life) skidMarks.splice(i, 1);
      }
      for (let i = glows.length - 1; i >= 0; i--) {
        glows[i].age += dt;
        if (glows[i].age >= glows[i].life) glows.splice(i, 1);
      }
    }

    function drawPuff(ctx, p, a) {
      const s = p.size, c = Math.cos(p.rot), si = Math.sin(p.rot);
      ctx.globalAlpha = a;
      ctx.setTransform(DPR * c, DPR * si, -DPR * si, DPR * c, DPR * p.x, DPR * p.y);
      ctx.drawImage(p.sprite, -s / 2, -s / 2, s, s);
    }

    function draw() {
      [sctx, ffctx].forEach((ctx) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      });
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        const k = p.age / p.life;
        const fadeIn = Math.min(1, k / (p.fog ? 0.25 : 0.08));
        const a = p.alpha * fadeIn * (1 - Math.pow(k, p.fog ? 2 : 1.5));
        if (a > 0.003) drawPuff(p.front ? ffctx : sctx, p, a);
      }
      sctx.globalAlpha = 1; ffctx.globalAlpha = 1;

      // ---- sharp FX ----
      fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      fctx.clearRect(0, 0, W, H);

      for (const s of skidMarks) {
        const k = Math.min(1, s.age / s.grow);
        const fade = 1 - Math.max(0, (s.age - s.grow) / (s.life - s.grow));
        const L = s.len * k;
        if (L < 1) continue;
        const x2 = s.x + s.dir * L;
        const g = fctx.createLinearGradient(s.x, 0, x2, 0);
        g.addColorStop(0, `rgba(12,12,14,${0.5 * fade})`);
        g.addColorStop(1, 'rgba(12,12,14,0)');
        fctx.strokeStyle = g; fctx.lineCap = 'round';
        fctx.lineWidth = s.width;
        fctx.beginPath(); fctx.moveTo(s.x, s.y); fctx.lineTo(x2, s.y); fctx.stroke();
        fctx.lineWidth = s.width * 0.35;
        fctx.beginPath(); fctx.moveTo(s.x, s.y + s.width * 0.95); fctx.lineTo(s.x + s.dir * L * 0.9, s.y + s.width * 0.95); fctx.stroke();
      }

      for (const d of debris) {
        const a = 1 - d.age / d.life;
        fctx.fillStyle = `rgba(16,16,18,${0.85 * a})`;
        fctx.save();
        fctx.translate(d.x, d.y); fctx.rotate(d.rot);
        fctx.fillRect(-d.s, -d.s * 0.6, d.s * 2, d.s * 1.2);
        fctx.restore();
      }

      if (glows.length) {
        fctx.globalCompositeOperation = 'lighter';
        for (const g of glows) {
          const a = 1 - g.age / g.life;
          const r = g.r * (1 + g.age * 1.6);
          const grd = fctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
          grd.addColorStop(0, `rgba(255,176,70,${0.8 * a})`);
          grd.addColorStop(0.4, `rgba(255,96,24,${0.3 * a})`);
          grd.addColorStop(1, 'rgba(255,60,0,0)');
          fctx.fillStyle = grd;
          fctx.beginPath(); fctx.arc(g.x, g.y, r, 0, Math.PI * 2); fctx.fill();
        }
        fctx.globalCompositeOperation = 'source-over';
      }
    }

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (!visible) {
        if (!cleared) {
          [sctx, fctx, ffctx].forEach((c) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); });
          cleared = true;
        }
        return;
      }
      cleared = false;
      update(dt);
      draw();
    }

    api.init = () => {
      layer = $('.smoke-layer');
      sc = $('#smokeCanvas'); fc = $('#fxCanvas'); ffc = $('#fogFront');
      if (!layer || !sc || !fc || !ffc) return;
      sctx = sc.getContext('2d'); fctx = fc.getContext('2d'); ffctx = ffc.getContext('2d');
      [246, 238, 228, 216, 200, 186].forEach((t) => sprites.push(makeNoiseSprite(t)));
      for (let i = 0; i < MAX_SMOKE; i++) { const p = { active: false }; pool.push(p); free.push(p); }
      resize();
      if ('ResizeObserver' in window) new ResizeObserver(resize).observe(layer);
      else window.addEventListener('resize', resize);
      api.enabled = true;
      requestAnimationFrame((t) => { last = t; frame(t); });
    };

    /** Tell the system which car image sits on the floor; fog is pre-warmed around it. */
    api.setGround = (img) => {
      if (!api.enabled) return;
      groundImg = img;
      updateGround();
      if (ground && fogCount === 0) for (let i = 0; i < FOG_TARGET; i++) spawnFog(true);
    };

    /** Full burnout at the rear wheel. The emitter follows the wheel as the car launches. */
    api.burnout = (img, car) => {
      if (!api.enabled) return;
      const rear = () => pointOn(img, car.wheels.rear);
      const p = rear();
      const total = Math.round(rand(150, 300) * SCALE);
      burst(p.x, p.y, Math.round(total * 0.35), 1, 1);
      emitters.push({ getPos: rear, rate: (total * 0.55) / 0.9, duration: 0.9, t: 0, acc: 0, dir: 1, power: 1 });
      const f = pointOn(img, car.wheels.front);
      burst(f.x, f.y, Math.round(total * 0.1), 1, 0.55);
      spawnDebris(p.x, p.y, Math.round(34 * SCALE) + 6, 1);
      addGlow(p.x, p.y, IS_MOBILE ? 50 : 85);
    };

    /** Launch skid marks: start at the wheels and stretch the way the car drives (left). */
    api.skids = (img, car) => {
      if (!api.enabled) return;
      const r = pointOn(img, car.wheels.rear);
      addSkid(r.x, r.y, contentRect(img).width * rand(0.7, 1), -1, 8);
    };

    /** Braking puff + short brake marks when the new car stops. */
    api.brake = (img, car) => {
      if (!api.enabled) return;
      const r = pointOn(img, car.wheels.rear), f = pointOn(img, car.wheels.front);
      const n = Math.round(40 * SCALE) + 6;
      burst(r.x, r.y, n, 1, 0.45);
      burst(f.x, f.y, Math.round(n * 0.7), 1, 0.4);
      const w = contentRect(img).width;
      addSkid(f.x, f.y, w * 0.3, 1, 9);
      addSkid(r.x, r.y, w * 0.22, 1, 7);
    };

    api.setVisible = (v) => { visible = v; };
    api.resize = resize;
    return api;
  })();

  function initSmoke() {
    if (Smoke.init) Smoke.init();
  }

  /* =======================================================
     7. SLIDER  (custom — full control over the GSAP sequence)
     ======================================================= */
  const Slider = {
    index: 0, animating: false, ready: false,
    autoplay: !REDUCED, hovering: false, inView: true, timer: null,
  };

  const el = {};   // cached DOM nodes, filled in initSlider()

  function setWord(word, animate = true) {
    const target = el.word;
    const render = () => {
      target.textContent = '';
      [...word].forEach((ch) => {
        const s = document.createElement('span');
        s.className = 'gw-char';
        s.textContent = ch;
        target.appendChild(s);
      });
      return target.children;
    };
    if (!animate || !hasGSAP || REDUCED) { render(); return; }
    const old = Array.from(target.children);
    gsap.to(old, {
      yPercent: -105, opacity: 0, duration: 0.3, stagger: 0.03, ease: 'power3.in',
      onComplete: () => {
        const chars = render();
        gsap.fromTo(chars, { yPercent: 105, opacity: 0 }, {
          yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power4.out',
        });
      },
    });
  }

  function countSpecs(car, animate = true) {
    const targets = [
      [el.specs.hp, car.hp, 0],
      [el.specs.accel, car.accel, 1],
      [el.specs.top, car.top, 0],
    ];
    targets.forEach(([node, value, dec]) => {
      if (!node) return;
      if (!animate || !hasGSAP || REDUCED) { node.textContent = value.toFixed(dec); return; }
      const o = { v: 0 };
      gsap.to(o, {
        v: value, duration: 1.3, ease: 'power2.out',
        onUpdate: () => { node.textContent = o.v.toFixed(dec); },
      });
    });
  }

  function renderSwatches(car, animate = true) {
    el.swatches.innerHTML = car.colours.map((c, i) => `
      <li><button type="button" class="swatch" data-colour="${i}"
        style="--c1:${c.c1};--c2:${c.c2}" aria-pressed="${i === 0}"
        aria-label="${c.name} theme" title="${c.name}"></button></li>`).join('');
    el.swatchName.textContent = car.colours[0].name;
    if (animate && hasGSAP && !REDUCED) {
      // animate the <li> wrappers: .swatch itself has a CSS transform transition that would fight GSAP
      gsap.from($$('li', el.swatches), { scale: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(3)', delay: 0.1 });
    }
  }

  function updateInfo(car, i) {
    el.brand.textContent = car.brand;
    el.model.textContent = car.model;
    el.year.textContent = car.year;
  }

  function updateNav(i) {
    el.current.textContent = pad2(i + 1);
    $$('.model-btn', el.models).forEach((b, k) => {
      b.classList.toggle('is-active', k === i);
      if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    const p = (i + 1) / CARS.length;
    if (hasGSAP) gsap.to(el.progress, { scaleX: p, duration: 0.8, ease: 'power3.inOut' });
    else el.progress.style.transform = `scaleX(${p})`;
  }

  /** Apply a car instantly (no animation). */
  function applyCar(i, animateSwatches = false) {
    const car = CARS[i];
    setCarImage(car);
    el.img.alt = car.alt;
    setWord(car.word, false);
    updateInfo(car, i);
    countSpecs(car, false);
    renderSwatches(car, animateSwatches);
    updateNav(i);
    Theme.set(car.colours[0], hasGSAP && !REDUCED ? 0.8 : 0);
  }

  /** Car sits still on the studio floor (no idle float) — just anchor the ground fog to it. */
  function startIdle() {
    Smoke.setGround(el.img);
  }

  /** Swap the car photo and its floor reflection together. */
  function setCarImage(car) {
    el.img.src = car.image;
    el.img.alt = car.alt;
    if (el.reflect) el.reflect.src = car.image;
  }

  /* ---- Autoplay ---- */
  function stopAutoplay() {
    if (Slider.timer) { Slider.timer.kill(); Slider.timer = null; }
  }
  function startAutoplay() {
    stopAutoplay();
    if (!hasGSAP || !Slider.ready || !Slider.autoplay || Slider.hovering ||
        !Slider.inView || document.hidden || Slider.animating) return;
    Slider.timer = gsap.delayedCall(CONFIG.autoplayDelay, next);
  }

  function next() { goTo(Slider.index + 1); }
  function prev() { goTo(Slider.index - 1); }

  function goTo(i) {
    const n = CARS.length;
    i = ((i % n) + n) % n;
    if (!Slider.ready || Slider.animating || i === Slider.index) return;
    const from = CARS[Slider.index], to = CARS[i];
    Slider.index = i;
    Slider.animating = true;
    stopAutoplay();
    updateNav(i);
    transition(from, to, i).then(() => {
      Slider.animating = false;
      startAutoplay();
    });
  }

  /**
   * The cinematic change (~1.4 s core + settle):
   * 1 rev & shake → 2 burnout smoke + drive out left (blur + skew)
   * 3 theme morph → 4 giant word swap → 5 new car drives in & brakes
   * 6 copy & specs stagger in
   */
  function transition(from, to, i) {
    return new Promise((resolve) => {
      // No GSAP: instant swap
      if (!hasGSAP) { applyCar(i); resolve(); return; }

      // Reduced motion: simple cross-fade, no smoke / shake
      if (REDUCED) {
        gsap.timeline({ onComplete: resolve })
          .to(el.body, { autoAlpha: 0, duration: 0.25 })
          .add(() => {
            setCarImage(to);
            Theme.set(to.colours[0], 0);
            setWord(to.word, false); updateInfo(to, i); countSpecs(to, false); renderSwatches(to, false);
          })
          .to(el.body, { autoAlpha: 1, duration: 0.35 });
        return;
      }

      const rect = el.body.getBoundingClientRect();
      const outX = -(rect.right + 160);
      const inX = window.innerWidth - rect.left + 160;
      const copy = [el.lead, el.meta];

      const tl = gsap.timeline({ onComplete: resolve });

      // 1 — engine rev: body shake + rear squat
      tl.add(() => Smoke.burnout(el.img, from), 0)
        .to(el.body, { x: 'random(-1.5, 1.5)', duration: 0.05, repeat: 5, repeatRefresh: true, ease: 'sine.inOut' }, 0)
        .to(el.img, { rotation: 0.6, transformOrigin: '90% 100%', duration: 0.3, ease: 'sine.out' }, 0)

      // 2 — launch: skid marks + drive out left with motion blur
        .add(() => Smoke.skids(el.img, from), 0.3)
        .to(el.body, { x: outX, y: 0, skewX: 6, filter: 'blur(6px)', duration: 0.6, ease: 'power2.in', force3D: true }, 0.3)
        .to(el.img, { rotation: 0, duration: 0.45, ease: 'sine.inOut' }, 0.3)
        .to(el.titleLines, { yPercent: -105, duration: 0.4, stagger: 0.05, ease: 'power2.in' }, 0.2)
        .to(copy, { y: -10, opacity: 0, duration: 0.35, stagger: 0.04, ease: 'power1.in' }, 0.2)

      // 3 + 4 — theme morph & giant word swap
        .add(() => {
          Theme.set(to.colours[0]);
          renderSwatches(to);
          setWord(to.word);
        }, 0.42)

      // 5 — new car drives in from the right and brakes (back.out bounce + nose dive)
        .add(() => {
          setCarImage(to);
          gsap.set(el.body, { x: inX, skewX: 6, filter: 'blur(6px)' });
        }, 0.9)
        .to(el.body, { x: 0, duration: 0.85, ease: 'expo.out', force3D: true }, 0.92)
        .to(el.body, { skewX: 0, filter: 'blur(0px)', duration: 0.6, ease: 'power2.out', clearProps: 'filter' }, 0.98)
        .add(() => Smoke.brake(el.img, to), 1.2)
        .to(el.img, { rotation: -0.9, transformOrigin: '50% 100%', duration: 0.25, ease: 'sine.out' }, 1.15)
        .to(el.img, { rotation: 0, duration: 0.7, ease: 'sine.inOut' }, 1.4)

      // 6 — copy & specs
        .add(() => { updateInfo(to, i); countSpecs(to); }, 0.95)
        .fromTo(el.titleLines, { yPercent: 105 }, { yPercent: 0, duration: 0.75, stagger: 0.07, ease: 'expo.out' }, 1.0)
        .fromTo(copy, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: 'power3.out' }, 1.05);
    });
  }

  /** Click on the car → rev & burnout in place. */
  function rev() {
    if (!Slider.ready || Slider.animating || !hasGSAP || REDUCED) return;
    const car = CARS[Slider.index];
    Smoke.burnout(el.img, car);
    gsap.timeline()
      .to(el.body, { x: 'random(-1.5, 1.5)', duration: 0.05, repeat: 9, repeatRefresh: true, ease: 'sine.inOut' })
      .to(el.body, { x: 0, duration: 0.2, ease: 'sine.out' });
    gsap.fromTo(el.img, { rotation: 0 }, { rotation: 0.6, transformOrigin: '90% 100%', duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' });
  }

  function renderModelButtons() {
    el.models.innerHTML = CARS.map((c, i) => `
      <li><button type="button" class="model-btn" data-index="${i}"
        aria-label="Show ${c.brand} ${c.model}" title="${c.brand} ${c.model}">${c.short}</button></li>`).join('');
  }

  function populateModelSelect() {
    const sel = $('#cModel');
    if (!sel) return;
    CARS.forEach((c) => {
      const o = document.createElement('option');
      o.value = `${c.brand} ${c.model}`;
      o.textContent = `${c.brand} ${c.model}`;
      sel.appendChild(o);
    });
  }

  function initSlider() {
    Object.assign(el, {
      hero: $('#home'),
      stage: $('#carStage'),
      body: $('.car__body'),
      drag: $('.car__drag'),
      float: $('.car__float'),
      shadow: $('.car__shadow'),
      img: $('#carImg'),
      reflect: $('#carReflect'),
      word: $('#giantWord'),
      lead: $('.hero__lead'),
      titleLines: $$('.hero__title .line > span'),
      meta: $('.car__meta'),
      brand: $('#carBrand'),
      model: $('#carModel'),
      year: $('#carYear'),
      specs: { hp: $('[data-spec="hp"]'), accel: $('[data-spec="accel"]'), top: $('[data-spec="top"]') },
      swatches: $('#swatchList'),
      swatchName: $('#swatchName'),
      models: $('#modelList'),
      current: $('#slideCurrent'),
      progress: $('#slideProgress'),
      autoplayBtn: $('#autoplayToggle'),
    });
    if (!el.stage || !el.img) return;

    $('#slideTotal').textContent = pad2(CARS.length);
    renderModelButtons();
    populateModelSelect();
    applyCar(0);

    // Arrows & model buttons
    $('#nextBtn').addEventListener('click', next);
    $('#prevBtn').addEventListener('click', prev);
    el.models.addEventListener('click', (e) => {
      const b = e.target.closest('.model-btn');
      if (b) goTo(Number(b.dataset.index));
    });

    // Colour swatches (theme tint only)
    el.swatches.addEventListener('click', (e) => {
      const b = e.target.closest('.swatch');
      if (!b) return;
      const c = CARS[Slider.index].colours[Number(b.dataset.colour)];
      Theme.set(c);
      $$('.swatch', el.swatches).forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
      el.swatchName.textContent = c.name;
    });

    // Autoplay toggle (WCAG 2.2.2 — pause moving content)
    const syncAutoplayBtn = () => {
      el.autoplayBtn.setAttribute('aria-pressed', String(Slider.autoplay));
      el.autoplayBtn.setAttribute('aria-label', Slider.autoplay ? 'Pause autoplay' : 'Start autoplay');
      el.autoplayBtn.innerHTML = `<i class="bi ${Slider.autoplay ? 'bi-pause-fill' : 'bi-play-fill'}" aria-hidden="true"></i>`;
    };
    syncAutoplayBtn();
    el.autoplayBtn.addEventListener('click', () => {
      Slider.autoplay = !Slider.autoplay;
      syncAutoplayBtn();
      Slider.autoplay ? startAutoplay() : stopAutoplay();
    });

    // Pause on hover (mouse only)
    el.stage.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      Slider.hovering = true; stopAutoplay();
    });
    el.stage.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      Slider.hovering = false; startAutoplay();
    });

    // Keyboard: ← / → anywhere while the hero is visible; Space/Enter on the stage revs the car
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (!Slider.inView) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    });
    el.stage.addEventListener('keydown', (e) => {
      if (e.target !== el.stage) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); rev(); }
    });

    // Mouse wheel / trackpad over the stage (releases at the first/last slide so the page can scroll)
    let wheelLock = 0;
    el.stage.addEventListener('wheel', (e) => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const d = horiz ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 8) return;
      const dir = d > 0 ? 1 : -1;
      if (!horiz && ((dir > 0 && Slider.index === CARS.length - 1) || (dir < 0 && Slider.index === 0))) return;
      e.preventDefault();
      e.stopPropagation();          // keep Lenis from also scrolling the page
      const now = performance.now();
      if (Slider.animating || now < wheelLock) return;
      wheelLock = now + 1200;
      dir > 0 ? next() : prev();
    }, { passive: false });

    // Drag / swipe (pointer events; vertical page scroll stays native via touch-action: pan-y)
    let drag = null;
    el.stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, a')) return;
      drag = { x: e.clientX, id: e.pointerId, moved: false, target: e.target };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
    });
    const endDrag = (e, cancelled) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const { moved, target } = drag;
      drag = null;
      if (cancelled) return;
      if (!moved) { if (target === el.img) rev(); return; }
      if (dx < -60) next(); else if (dx > 60) prev();
    };
    window.addEventListener('pointerup', (e) => endDrag(e, false));
    window.addEventListener('pointercancel', (e) => endDrag(e, true));

    // Only autoplay / animate smoke while the hero is on screen and the tab is visible
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        Slider.inView = entry.isIntersecting;
        Smoke.setVisible(entry.isIntersecting);
        Slider.inView ? startAutoplay() : stopAutoplay();
      }, { threshold: 0.15 }).observe(el.hero);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stopAutoplay() : startAutoplay()));
  }

  /** Entrance after the preloader: copy staggers in, the first car drives in and brakes. */
  function introSlider() {
    const done = () => { Slider.ready = true; Slider.animating = false; startIdle(); startAutoplay(); };
    if (!hasGSAP || REDUCED || !el.body) { done(); return; }

    const car = CARS[Slider.index];
    Slider.animating = true;
    const inX = window.innerWidth - el.body.getBoundingClientRect().left + 160;
    gsap.set(el.body, { x: inX, skewX: 6, filter: 'blur(6px)' });
    gsap.set(el.word.children, { yPercent: 105, opacity: 0 });

    gsap.timeline({ onComplete: done })
      .from('.site-nav .wrap > *', { y: -30, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 0)
      .from(el.titleLines, { yPercent: 110, duration: 0.9, stagger: 0.1, ease: 'power4.out' }, 0.1)
      .from(el.lead, { y: 24, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, 0.3)
      .to(el.word.children, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: 'power4.out' }, 0.25)
      .to(el.body, { x: 0, duration: 1.1, ease: 'expo.out', force3D: true }, 0.55)
      .to(el.body, { skewX: 0, filter: 'blur(0px)', duration: 0.7, ease: 'power2.out', clearProps: 'filter' }, 0.65)
      .add(() => Smoke.brake(el.img, car), 1.2)
      .to(el.img, { rotation: -0.9, transformOrigin: '50% 100%', duration: 0.25, ease: 'sine.out' }, 1.15)
      .to(el.img, { rotation: 0, duration: 0.7, ease: 'sine.inOut' }, 1.4)
      .add(() => countSpecs(car), 0.9)
      .from(el.meta, { y: 20, opacity: 0, duration: 0.6, ease: 'power3.out' }, 0.9)
      .from(['.hero__side .side-group', '.hero__count'], { y: 30, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, 0.5)
      .from('.hero__bottom > *', { y: 20, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.7);
  }

  /* =======================================================
     8. COUNTDOWN  (flip animation when a number changes)
     ======================================================= */
  function initCountdown() {
    const wrap = $('#countdown');
    if (!wrap) return;
    const units = {};
    $$('.cd-num', wrap).forEach((n) => { units[n.dataset.unit] = n; });
    const prevVals = {};

    const dateEl = $('#launchDateValue');
    if (dateEl) {
      dateEl.textContent = CONFIG.launchDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    function flip(node, val) {
      if (!hasGSAP || REDUCED) { node.textContent = val; return; }
      gsap.timeline()
        .to(node, { rotationX: 90, duration: 0.2, ease: 'power2.in' })
        .add(() => { node.textContent = val; })
        .fromTo(node, { rotationX: -90 }, { rotationX: 0, duration: 0.38, ease: 'back.out(2.2)' });
    }

    function set(key, val) {
      if (prevVals[key] === val) return;
      if (prevVals[key] === undefined) units[key].textContent = val;
      else flip(units[key], val);
      prevVals[key] = val;
    }

    let timer = null;
    function tick() {
      const diff = CONFIG.launchDate.getTime() - Date.now();
      if (diff <= 0) {
        ['days', 'hours', 'minutes', 'seconds'].forEach((k) => set(k, '00'));
        wrap.classList.add('is-live');
        const lbl = $('.hero__count .side-label');
        if (lbl) lbl.textContent = "We're live!";
        clearInterval(timer);
        return;
      }
      set('days', pad2(Math.floor(diff / 864e5)));
      set('hours', pad2(Math.floor(diff / 36e5) % 24));
      set('minutes', pad2(Math.floor(diff / 6e4) % 60));
      set('seconds', pad2(Math.floor(diff / 1e3) % 60));
    }
    tick();
    timer = setInterval(tick, 1000);
  }

  /* =======================================================
     9. FORMS  (notify + contact — validation, states, confetti, toast)
     ======================================================= */
  let waitlistCount = CONFIG.waitlistBase;

  function showToast(title, body) {
    const t = $('#vmToast');
    if (!t) return;
    $('#toastTitle').textContent = title;
    $('#toastBody').textContent = body;
    if (window.bootstrap && bootstrap.Toast) bootstrap.Toast.getOrCreateInstance(t, { delay: 4500 }).show();
  }

  function confetti(origin) {
    if (!hasGSAP || REDUCED || !origin) return;
    const layer = $('#confetti');
    const r = origin.getBoundingClientRect();
    const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    const theme = getComputedStyle(document.documentElement).getPropertyValue('--theme').trim() || '#E8304A';
    const colours = ['#FFFFFF', theme, '#FFD166', '#0B0B0F', '#7AC70C', '#1C69D4'];
    const n = IS_MOBILE ? 50 : 90;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'confetti-piece';
      p.style.background = colours[i % colours.length];
      p.style.left = `${ox}px`; p.style.top = `${oy}px`;
      if (i % 3 === 0) p.style.borderRadius = '50%';
      layer.appendChild(p);
      const ang = rand(-Math.PI * 0.95, -Math.PI * 0.05), v = rand(180, 520);
      gsap.timeline({ onComplete: () => p.remove() })
        .to(p, { x: Math.cos(ang) * v, y: Math.sin(ang) * v, rotation: rand(-540, 540), duration: rand(0.6, 0.9), ease: 'power3.out' })
        .to(p, { y: `+=${rand(380, 640)}`, x: `+=${rand(-80, 80)}`, rotation: `+=${rand(-360, 360)}`, opacity: 0, duration: rand(1.1, 1.7), ease: 'power1.in' });
    }
  }

  function renderWaitlist() {
    const n = $('#waitlistCount');
    if (n) n.textContent = waitlistCount.toLocaleString('en-US');
  }

  function initNotifyForm() {
    const form = $('#notifyForm');
    if (!form) return;
    const input = $('#notifyEmail');
    const msg = $('#notifyMsg');
    const btn = form.querySelector('button[type="submit"]');
    const ico = btn.querySelector('.btn-ico');

    const setMsg = (text, type) => {
      msg.className = `form-msg ${type ? `is-${type}` : ''}`;
      msg.innerHTML = text
        ? `<i class="bi ${type === 'error' ? 'bi-exclamation-circle-fill' : 'bi-check-circle-fill'}" aria-hidden="true"></i> ${text}`
        : '';
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!EMAIL_RE.test(v)) {
        setMsg(v ? 'Please enter a valid email address.' : 'Please enter your email address.', 'error');
        form.classList.remove('is-invalid');
        void form.offsetWidth;                       // restart the shake animation
        form.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      form.classList.remove('is-invalid');
      btn.disabled = true;
      ico.innerHTML = '<span class="spinner-border" aria-hidden="true"></span>';

      // ↓ BACKEND: replace this timeout with your API call, e.g.
      // fetch('/api/notify', { method: 'POST', body: JSON.stringify({ email: v }) })
      setTimeout(() => {
        btn.disabled = false;
        ico.innerHTML = '<i class="bi bi-check-lg" aria-hidden="true"></i>';
        setMsg("You're on the list! 🏁", 'success');
        confetti(btn);
        showToast("You're on the list! 🏁", "We'll email you the moment zeroto9 goes live.");
        waitlistCount += 1;
        renderWaitlist();
        if (hasGSAP && !REDUCED) gsap.fromTo('#waitlistCount', { scale: 1.35 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', display: 'inline-block' });
        input.value = '';
        setTimeout(() => { ico.innerHTML = '<i class="bi bi-arrow-right" aria-hidden="true"></i>'; }, 2600);
      }, 900);
    });

    input.addEventListener('input', () => {
      if (form.classList.contains('is-invalid') && EMAIL_RE.test(input.value.trim())) {
        form.classList.remove('is-invalid');
        input.removeAttribute('aria-invalid');
        setMsg('', '');
      }
    });
  }

  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;
    const success = $('#contactSuccess');
    const submit = $('#contactSubmit');

    const rules = {
      name: (v) => v.trim().length >= 2 || 'Please enter your name (at least 2 characters).',
      email: (v) => EMAIL_RE.test(v.trim()) || 'Please enter a valid email address.',
      phone: (v) => !v.trim() || PHONE_RE.test(v.trim()) || 'Please enter a valid phone number.',
      model: (v) => !!v || 'Please choose the model you are interested in.',
      message: (v) => v.trim().length >= 10 || 'Tell us a little more (at least 10 characters).',
    };

    function validateField(f) {
      const rule = rules[f.name];
      if (!rule) return true;
      const res = rule(f.value);
      const ok = res === true;
      f.classList.toggle('is-invalid', !ok);
      f.classList.toggle('is-valid', ok && f.value.trim() !== '');
      f.setAttribute('aria-invalid', String(!ok));
      const fb = document.getElementById(`${f.id}-error`);
      if (fb) fb.textContent = ok ? '' : res;
      return ok;
    }

    // Re-validate live once a field has been flagged, and on blur once touched
    form.addEventListener('input', (e) => { if (e.target.classList.contains('is-invalid')) validateField(e.target); });
    form.addEventListener('change', (e) => { if (e.target.name === 'model') validateField(e.target); });
    form.addEventListener('focusout', (e) => { if (e.target.name && e.target.value) validateField(e.target); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstBad = null;
      Array.from(form.elements).forEach((f) => {
        if (f.name && rules[f.name] && !validateField(f) && !firstBad) firstBad = f;
      });
      if (firstBad) { firstBad.focus(); return; }

      submit.disabled = true;
      submit.classList.add('is-loading');
      submit.querySelector('.btn-label').textContent = 'Sending…';

      // ↓ BACKEND: replace this timeout with your API call / Formspree / EmailJS etc.
      setTimeout(() => {
        submit.disabled = false;
        submit.classList.remove('is-loading');
        submit.querySelector('.btn-label').textContent = 'Send Message';
        const name = form.elements.namedItem('name').value.trim().split(' ')[0];
        const model = form.elements.namedItem('model').value;
        $('#successText').textContent = `Thanks ${name}, our concierge team will contact you within 24 hours about the ${model}.`;
        form.hidden = true;
        success.hidden = false;
        const check = $('.checkmark', success);
        check.classList.remove('is-drawn');
        void check.getBoundingClientRect();
        check.classList.add('is-drawn');
        $('#successTitle').focus();
        showToast('Message sent ✔', 'We will be in touch within 24 hours.');
      }, 1600);
    });

    $('#contactReset').addEventListener('click', () => {
      form.reset();
      Array.from(form.elements).forEach((f) => { f.classList.remove('is-invalid', 'is-valid'); f.removeAttribute('aria-invalid'); });
      success.hidden = true;
      form.hidden = false;
      form.elements.namedItem('name').focus();
    });
  }

  function initForms() {
    initNotifyForm();
    initContactForm();
  }

  /* =======================================================
     10. CURSOR, MAGNETIC BUTTONS, PARALLAX
     ======================================================= */
  function initCursor() {
    if (!FINE_POINTER || REDUCED || !hasGSAP) return;
    const dot = $('.cursor-dot'), ring = $('.cursor-ring');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    let shown = false;

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!shown) {
        gsap.set([dot, ring], { x: e.clientX, y: e.clientY });
        document.body.classList.add('has-cursor');
        shown = true;
      }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      const interactive = t.closest('a, button, label, select, input, textarea, .swatch');
      ring.classList.toggle('is-link', !!interactive && !t.closest('.car__img'));
      ring.classList.toggle('is-drag', !interactive && !!t.closest('.hero__stage'));
    });
    document.documentElement.addEventListener('mouseleave', () => document.body.classList.add('cursor-hidden'));
    document.documentElement.addEventListener('mouseenter', () => document.body.classList.remove('cursor-hidden'));
    window.addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.82, duration: 0.2 }));
    window.addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.4, ease: 'back.out(3)' }));
  }

  function initMagnetic() {
    if (!FINE_POINTER || REDUCED || !hasGSAP) return;
    $$('[data-magnetic]').forEach((node) => {
      const xTo = gsap.quickTo(node, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(node, 'y', { duration: 0.5, ease: 'power3' });
      node.addEventListener('pointermove', (e) => {
        const r = node.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
      });
      node.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* =======================================================
     10a. WHY CHOOSE US  (card spotlight + mobile swipe dots)
     ======================================================= */
  function initWhy() {
    const cards = $$('.why-card');
    if (!cards.length) return;

    // journey rail: fills with light while the cards scroll into view,
    // lighting each step (node + card) as the light reaches it
    const fill = $('#whyRailFill');
    const nodes = $$('.why__node');
    const light = (p) => {
      nodes.forEach((n, k) => {
        const on = p >= k / nodes.length + 0.02;
        n.classList.toggle('is-lit', on);
        if (cards[k]) cards[k].classList.toggle('is-lit', on);
      });
    };
    if (fill && nodes.length) {
      if (hasST && !REDUCED) {
        ScrollTrigger.create({
          trigger: '.why__rail', start: 'top 85%', end: 'top 30%', scrub: 0.6,
          onUpdate: (self) => { fill.style.transform = `scaleX(${self.progress})`; light(self.progress); },
        });
      } else {
        fill.style.transform = 'scaleX(1)';
        light(1);
      }
    }

    // cursor-following spotlight (desktop)
    if (FINE_POINTER) {
      cards.forEach((card) => {
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${e.clientX - r.left}px`);
          card.style.setProperty('--my', `${e.clientY - r.top}px`);
        });
      });
    }

    // mobile carousel: highlight the dot of the card in view
    const track = $('#whyCards');
    const dots = $$('#whyDots span');
    if (!track || !dots.length) return;
    let ticking = false;
    track.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
        const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
        const i = atEnd ? cards.length - 1 : Math.round(track.scrollLeft / step);
        dots.forEach((d, k) => d.classList.toggle('is-active', k === i));
      });
    }, { passive: true });
  }

  /* =======================================================
     10b. SMOOTH SCROLL  (Lenis, driven by the GSAP ticker)
     -------------------------------------------------------
     • inertial, eased wheel scrolling for the whole page
     • ScrollTrigger is updated on every Lenis frame, so all
       reveals / counters stay perfectly in sync
     • every in-page link, the menu, "Preview" buttons and
       back-to-top use the same eased scrollToTarget()
     • touch devices keep native scrolling (feels best on phones)
     • disabled for prefers-reduced-motion
     ======================================================= */
  let lenis = null;
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  function navOffset() {
    const nav = $('#siteNav');
    return nav ? nav.offsetHeight - 10 : 0;
  }

  /** Smoothly scroll to a selector/element (the hero always scrolls to the very top). */
  function scrollToTarget(target, { immediate = false } = {}) {
    const node = typeof target === 'string' ? $(target) : target;
    if (!node) return;
    const toTop = node.id === 'home' || node.id === 'main';
    if (lenis) {
      lenis.scrollTo(toTop ? 0 : node, { offset: toTop ? 0 : -navOffset(), duration: 1.4, easing: easeOutQuart, immediate, force: true });
      return;
    }
    const y = toTop ? 0 : node.getBoundingClientRect().top + window.scrollY - navOffset();
    window.scrollTo({ top: y, behavior: REDUCED || immediate ? 'auto' : 'smooth' });
  }

  function initSmoothScroll() {
    if (!REDUCED && hasGSAP && typeof window.Lenis !== 'undefined') {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),   // expo-out glide
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.4,
      });
      if (hasST) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.stop();                                   // locked until the preloader finishes

      // pause page scrolling while the mobile menu is open
      const oc = $('#mobileMenu');
      if (oc) {
        oc.addEventListener('show.bs.offcanvas', () => lenis.stop());
        oc.addEventListener('hidden.bs.offcanvas', () => lenis.start());
      }
    }

    // every in-page anchor (#models, #notify, #contact, …) uses the eased scroll
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('js-oc-link') || a.classList.contains('skip-link')) return;
      const href = a.getAttribute('href');
      if (href.length < 2) return;
      const target = $(href);
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target);
    });
  }

  /* =======================================================
     11. NAV, SCROLL & REVEALS
     ======================================================= */
  function initNav() {
    // Off-canvas links: Bootstrap's dismiss cancels anchor navigation, so scroll after it closes
    const oc = $('#mobileMenu');
    if (oc && window.bootstrap) {
      const inst = bootstrap.Offcanvas.getOrCreateInstance(oc);
      $$('.js-oc-link', oc).forEach((a) => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const target = $(a.getAttribute('href'));
          oc.addEventListener('hidden.bs.offcanvas', () => {
            if (target) scrollToTarget(target);
          }, { once: true });
          inst.hide();
        });
      });
    }
  }

  function setNavActive(name) {
    $$('.nav-links a').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === name));
  }

  function initScroll() {
    const nav = $('#siteNav');
    const toTop = $('#toTop');
    const ring = $('#toTopRing');
    const C = 2 * Math.PI * 25;

    const onScroll = () => {
      const y = window.scrollY;
      nav.classList.toggle('is-scrolled', y > 30);
      toTop.classList.toggle('is-visible', y > 420);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      ring.style.strokeDashoffset = String(C * (1 - (max > 0 ? y / max : 0)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    toTop.addEventListener('click', () => scrollToTarget('#home'));

    const bar = $('#launchBar');
    const fillProgress = () => {
      if (hasGSAP && !REDUCED) gsap.to(bar, { width: `${CONFIG.launchProgress}%`, duration: 1.8, ease: 'power3.out' });
      else bar.style.width = `${CONFIG.launchProgress}%`;
      $('#progressPct').textContent = CONFIG.launchProgress;
    };
    const countWaitlist = () => {
      if (!hasGSAP || REDUCED) { renderWaitlist(); return; }
      const o = { v: 0 };
      gsap.to(o, {
        v: waitlistCount, duration: 2, ease: 'power3.out',
        onUpdate: () => { $('#waitlistCount').textContent = Math.round(o.v).toLocaleString('en-US'); },
        onComplete: renderWaitlist,
      });
    };

    if (!hasST) { fillProgress(); renderWaitlist(); return; }

    if (!REDUCED) {
      $$('[data-reveal]').forEach((node) => {
        gsap.from(node, {
          y: 50, opacity: 0, duration: 1, ease: 'power3.out',
          scrollTrigger: { trigger: node, start: 'top 88%', once: true },
        });
      });
    }

    ScrollTrigger.create({
      trigger: '#notify', start: 'top 75%', once: true,
      onEnter: () => { fillProgress(); countWaitlist(); },
    });

    [['#home', 'home'], ['#models', 'models'], ['#contact', 'contact']].forEach(([sel, name]) => {
      ScrollTrigger.create({
        trigger: sel, start: 'top center', end: 'bottom center',
        onToggle: (self) => { if (self.isActive) setNavActive(name); },
      });
    });
  }

  /* =======================================================
     12. PRELOADER  (3D digital instrument cluster)
     -------------------------------------------------------
     Like a real start-up: ignition → both needles sweep to
     max and back (system check) → needles follow the asset
     loading progress → rev to the limiter → curtain wipe.
     Angles are degrees clockwise from 12 o'clock.
     ======================================================= */
  const CLUSTER = {
    sweep: 210,
    speed: { cx: 250, cy: 215, r: 140, start: 190, dir: 1, max: 260 },   // left gauge, clockwise
    tach:  { cx: 750, cy: 215, r: 140, start: 170, dir: -1, max: 8 },    // right gauge, mirrored
  };

  const gAngle = (g, p) => g.start + g.dir * CLUSTER.sweep * p;
  const gPoint = (g, r, a) => {
    const rad = (a * Math.PI) / 180;
    return [(g.cx + r * Math.sin(rad)).toFixed(2), (g.cy - r * Math.cos(rad)).toFixed(2)];
  };
  const gArc = (g, r, a1, a2) => {
    const [x1, y1] = gPoint(g, r, a1), [x2, y2] = gPoint(g, r, a2);
    return `M${x1} ${y1} A${r} ${r} 0 ${Math.abs(a2 - a1) > 180 ? 1 : 0} ${a2 > a1 ? 1 : 0} ${x2} ${y2}`;
  };

  function buildCluster() {
    const { speed, tach } = CLUSTER;
    const end = (g) => gAngle(g, 1);

    [['speed', speed], ['tach', tach]].forEach(([id, g]) => {
      $(`#${id}Ring`).setAttribute('d', gArc(g, g.r + 12, g.start, end(g)));
      $(`#${id}Track`).setAttribute('d', gArc(g, g.r, g.start, end(g)));
      $(`#${id}Fill`).setAttribute('d', gArc(g, g.r, g.start, end(g)));
    });
    // tachometer red zone 6.5 → 8
    $('#tachRed').setAttribute('d', gArc(tach, tach.r, gAngle(tach, 6.5 / 8), end(tach)));

    const ticks = (g, step, labelEvery, redFrom) => {
      let html = '';
      for (let v = 0; v <= g.max + 1e-6; v += step) {
        const a = gAngle(g, v / g.max);
        const major = Math.abs(v / labelEvery - Math.round(v / labelEvery)) < 1e-6;
        const red = redFrom !== undefined && v >= redFrom;
        const [x1, y1] = gPoint(g, g.r - (major ? 15 : 7), a), [x2, y2] = gPoint(g, g.r, a);
        html += `<line class="cl-tick${major ? '' : ' cl-tick--minor'}${red ? ' is-red' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
        if (major) {
          const [lx, ly] = gPoint(g, g.r - 32, a);
          html += `<text class="cl-label${red ? ' is-red' : ''}" x="${lx}" y="${ly}">${Math.round(v)}</text>`;
        }
      }
      return html;
    };
    $('#speedTicks').innerHTML = ticks(speed, 10, 20);
    $('#tachTicks').innerHTML = ticks(tach, 0.5, 1, 6.5);

    const now = new Date();
    $('#clClock').textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  }

  function initPreloader() {
    return new Promise((resolve) => {
      const pre = $('#preloader');
      const finish = () => { document.documentElement.classList.remove('is-loading'); resolve(); };
      if (!pre) { finish(); return; }
      if (!hasGSAP) { pre.remove(); finish(); return; }

      buildCluster();
      const { speed, tach } = CLUSTER;
      const cluster = $('#cluster');
      const n = {
        speedNeedle: $('#speedNeedle'), tachNeedle: $('#tachNeedle'),
        speedFill: $('#speedFill'), tachFill: $('#tachFill'),
        speedValue: $('#speedValue'), gear: $('#gearValue'), mode: $('#modeValue'),
        status: $('#clStatus'), pct: $('#loadPct'),
      };
      const baseTilt = IS_MOBILE ? 10 : 14;
      gsap.set(cluster, { rotationX: baseTilt });

      // live state of both dials (0–1)
      const st = { s: 0, r: 0 };
      const laneTween = gsap.to('#clLane', { strokeDashoffset: -38, duration: 0.5, ease: 'none', repeat: -1 });
      const sheenTween = REDUCED ? null : gsap.fromTo('#clSheen', { x: -100 }, { x: 1500, duration: 2.6, ease: 'power2.inOut', repeat: -1, repeatDelay: 1.2 });

      const render = () => {
        gsap.set(n.speedNeedle, { rotation: gAngle(speed, st.s), svgOrigin: `${speed.cx} ${speed.cy}` });
        gsap.set(n.tachNeedle, { rotation: gAngle(tach, st.r), svgOrigin: `${tach.cx} ${tach.cy}` });
        n.speedFill.style.strokeDashoffset = String(100 - 100 * st.s);
        n.tachFill.style.strokeDashoffset = String(100 - 100 * st.r);
        n.speedValue.textContent = Math.round(st.s * speed.max);
        laneTween.timeScale(0.15 + st.s * 3);
      };
      const setGear = (gear, mode, sport) => {
        if (n.gear.textContent !== gear) {
          n.gear.textContent = gear;
          gsap.fromTo(n.gear, { opacity: 0.2 }, { opacity: 1, duration: 0.3 });
        }
        n.mode.textContent = mode;
        n.mode.classList.toggle('is-sport', !!sport);
      };
      render();

      // asset loading
      let loaded = 0;
      const jobs = [...CARS.map((c) => loadImage(c.image)), document.fonts ? document.fonts.ready : Promise.resolve()];
      jobs.forEach((p) => p.then(() => { loaded++; }, () => { loaded++; }));
      const total = jobs.length;
      const safety = setTimeout(() => { loaded = total; }, 8000);   // never block the page

      const reveal = () => {
        clearTimeout(safety);
        n.status.textContent = 'Ready';
        n.pct.textContent = '100';
        setGear('M', 'Sport+', true);
        gsap.timeline({
          onComplete: () => {
            laneTween.kill(); if (sheenTween) sheenTween.kill();
            pre.remove();
          },
        })
          .to(st, { s: 1, r: 0.97, duration: 0.15, ease: 'power3.in', onUpdate: render })
          .to(st, { r: 0.9, duration: 0.05, repeat: 1, yoyo: true, ease: 'none', onUpdate: render })   // bouncing off the limiter
          .to('.cl-ambient', { opacity: 1, duration: 0.05, repeat: 1, yoyo: true }, '<')
          .to(cluster, { scale: 1.12, opacity: 0, duration: 0.3, ease: 'power2.in' })
          .to('.preloader__brand, .preloader__label', { y: 20, opacity: 0, duration: 0.3 }, '<')
          .add(finish)
          .to('.preloader__slats span', { yPercent: -100, duration: 0.6, ease: 'power4.inOut', stagger: { each: 0.04, from: 'center' } }, '-=0.1');
      };

      // follow loading progress with damped, slightly "alive" needles
      const follow = () => {
        n.status.textContent = 'Warming up';
        const minTime = REDUCED ? 0.2 : 0.3;
        const start = performance.now();
        let shown = 0;
        const tick = () => {
          const t = Math.min(1, (performance.now() - start) / 1000 / minTime);
          const target = Math.min(loaded / total, t);
          shown += (target - shown) * 0.3;
          if (target >= 1 && shown > 0.995) shown = 1;
          st.s = shown * 0.9;
          st.r = 0.11 + shown * 0.68 + Math.sin(performance.now() / 90) * 0.006;   // idle shimmer
          render();
          n.pct.textContent = Math.round(shown * 100);
          if (shown < 0.12) setGear('P', 'Comfort', false);
          else if (shown < 0.7) setGear('D', 'Comfort', false);
          else setGear('S', 'Sport', true);
          if (shown >= 1) { gsap.ticker.remove(tick); reveal(); }
        };
        gsap.ticker.add(tick);
      };

      if (REDUCED) { follow(); return; }

      // cluster powers on, then the classic needle sweep (system check)
      gsap.timeline({ onComplete: follow })
        .from(cluster, { opacity: 0, y: 40, scale: 0.94, duration: 0.45, ease: 'power3.out' })
        .from('.cluster__svg text, #speedTicks, #tachTicks', { opacity: 0, duration: 0.25 }, 0.15)
        .add(() => { n.status.textContent = 'System check'; }, 0.2)
        .to(st, { s: 1, r: 1, duration: 0.35, ease: 'power2.inOut', onUpdate: render }, 0.2)
        .to(st, { s: 0, r: 0.11, duration: 0.35, ease: 'power2.inOut', onUpdate: render });
    });
  }

  /* =======================================================
     13. BOOT
     ======================================================= */
  async function boot() {
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    initTheme();
    initSmoothScroll();
    initNav();
    initSlider();
    initSmoke();
    initCountdown();
    initForms();
    initWhy();
    initCursor();
    initMagnetic();
    initScroll();

    await initPreloader();
    if (lenis) lenis.start();
    introSlider();
    if (hasST) ScrollTrigger.refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

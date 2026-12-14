/* ==========================================================================
   Promex Leasing — script.js (vanilla, sin librerías)
   Cada efecto ligado al scroll usa variables CSS cuyo valor por defecto es el
   estado final: si algo falla, la página se ve completa.
   ========================================================================== */
const WHATSAPP_NUMBER = "525657406323";
window.__pm = 1;

(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = reduceMQ.matches;
  const hoverFine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const root = document.documentElement;
  const body = document.body;
  const BASE_MSG = 'Hola, quiero información sobre financiamiento y arrendamiento con Promex Leasing.';
  const state = { vel: 0 };

  /* ---------- WhatsApp ---------- */
  const waLink = (texto) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto || BASE_MSG)}`;
  const applyWA = (el) => { el.href = waLink(el.dataset.wa); el.target = '_blank'; el.rel = 'noopener'; };
  if (!WHATSAPP_NUMBER) {
    root.classList.add('no-wa');
    const alt = $('#fAlt'); if (alt) alt.hidden = false;
  } else {
    $$('[data-wa]').forEach(applyWA);
  }

  /* ---------- Cargador ---------- */
  const loader = $('#loader');
  (function initLoader() {
    if (!loader) { root.classList.add('ready'); body.classList.remove('lock'); return; }
    const ticks = $('#ld-ticks');
    if (ticks) {
      let h = '';
      for (let a = -110; a <= 110; a += 11) {
        const r = a * Math.PI / 180, s = Math.sin(r), c = Math.cos(r);
        h += `<line x1="${(120 + 103 * s).toFixed(1)}" y1="${(120 - 103 * c).toFixed(1)}" x2="${(120 + 111 * s).toFixed(1)}" y2="${(120 - 111 * c).toFixed(1)}" stroke="rgba(255,255,255,.25)" stroke-width="1.5" stroke-linecap="round"/>`;
      }
      ticks.innerHTML = h;
    }
    const arc = $('#ld-arc'), needle = $('#ld-needle'), num = $('#ld-num');
    const dur = reduce ? 500 : 1600;
    let finished = false, start = 0;
    const finish = () => {
      if (finished) return; finished = true;
      if (arc) arc.setAttribute('stroke-dashoffset', 0);
      if (num) num.textContent = '100';
      loader.classList.add('blink');
      setTimeout(() => {
        loader.classList.add('done');
        root.classList.add('ready');
        body.classList.remove('lock');
        setTimeout(() => loader.classList.add('gone'), 700);
      }, reduce ? 0 : 130);
    };
    const step = (now) => {
      if (finished) return;
      if (!start) start = now;
      const t = clamp((now - start) / dur), e = easeIO(t);
      if (arc) arc.setAttribute('stroke-dashoffset', (100 * (1 - e)).toFixed(2));
      if (needle) needle.setAttribute('transform', `rotate(${(-110 + 220 * e).toFixed(2)} 120 120)`);
      if (num) num.textContent = String(Math.round(e * 100)).padStart(3, '0');
      if (t < 1) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
    setTimeout(finish, 1900); // tope duro: el cargador nunca pasa de ~2.5 s
  })();

  /* ---------- Revelados con respaldo por geometría ---------- */
  const revEls = $$('.reveal, .io');
  const showEl = (el) => {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    const d = parseFloat(el.style.getPropertyValue('--d')) || 0;
    setTimeout(() => el.classList.add('rd'), 1500 + d * 1000);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { showEl(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    revEls.forEach(el => io.observe(el));
  }
  let geoQueued = false;
  const geoReveal = () => {
    geoQueued = false;
    const vh = innerHeight;
    revEls.forEach(el => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.95 && r.bottom > 0) showEl(el);
    });
  };
  const queueGeo = () => { if (!geoQueued) { geoQueued = true; requestAnimationFrame(geoReveal); } };
  addEventListener('scroll', queueGeo, { passive: true });
  addEventListener('resize', queueGeo);
  addEventListener('load', () => { queueGeo(); setTimeout(geoReveal, 2000); });
  setTimeout(geoReveal, 2000);
  if (reduce) revEls.forEach(showEl);

  /* ---------- Menú móvil ---------- */
  const burger = $('#burger'), menu = $('#menu'), hdr = $('#hdr');
  const setMenu = (open) => {
    if (!burger || !menu) return;
    const r = burger.getBoundingClientRect();
    menu.style.setProperty('--ox', (r.left + r.width / 2) + 'px');
    menu.style.setProperty('--oy', (r.top + r.height / 2) + 'px');
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    hdr.classList.toggle('menu-open', open);
    body.classList.toggle('lock', open);
  };
  if (burger) {
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
    addEventListener('resize', () => { if (innerWidth >= 1024 && menu.classList.contains('open')) setMenu(false); });
  }

  /* ---------- Puntero: tilt, foco radial, magnético ---------- */
  if (hoverFine && !reduce) {
    $$('[data-tilt]').forEach(el => {
      const max = parseFloat(el.dataset.tilt) || 8;
      const host = el.closest('.hero__card') || el;
      host.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.setProperty('--ry', (x * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * 2 * max).toFixed(2) + 'deg');
      });
      host.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * .25).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * .35).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
  $$('[data-glow]').forEach(el => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Ripple en el botón del formulario ---------- */
  $$('.ripple').forEach(b => b.addEventListener('pointerdown', (e) => {
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
    const sp = document.createElement('span');
    sp.className = 'rp';
    sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(sp); setTimeout(() => sp.remove(), 750);
  }));

  /* ---------- Hero: canvas «autopista» ---------- */
  const hero = $('.hero');
  let heroVisible = true;
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { heroVisible = e.isIntersecting; if (heroVisible) startRoad && startRoad(); }), { threshold: 0 }).observe(hero);
  }
  let startRoad = null;
  (function initRoad() {
    const cv = $('#road'); if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const mobile = matchMedia('(max-width:767px)').matches;
    let W = 0, H = 0, dpr = 1, hy = 0, gBg = null;
    const rnd = Math.random;
    const palette = ['200,241,105', '255,255,255', '61,219,176'];
    const streaks = Array.from({ length: mobile ? 50 : 90 }, () => ({ off: (rnd() * 2 - 1) * 2.4, z: rnd(), v: .35 + rnd() * .9, c: palette[(rnd() * 3) | 0] }));
    const dust = Array.from({ length: 60 }, () => ({ x: rnd(), y: rnd(), r: .6 + rnd() * 1.6, v: .01 + rnd() * .03 }));
    let mx = 0, mxs = 0, t = 0, last = 0, mult = 1, running = false;
    const lanes = [-1.2, -.4, .4, 1.2];
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hy = H * .42;
      gBg = ctx.createLinearGradient(0, 0, 0, H);
      gBg.addColorStop(0, '#08151A'); gBg.addColorStop(.45, '#0B3B36'); gBg.addColorStop(1, '#08151A');
      if (reduce || !running) draw(0);
    };
    const draw = (dt) => {
      const drift = reduce ? 0 : Math.sin(t * .15) * .02;
      mxs += (mx - mxs) * .05;
      const vx = W * (.5 + mxs * .04 + drift);
      ctx.fillStyle = gBg; ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(vx, hy, 0, vx, hy, Math.max(W, H) * .6);
      g.addColorStop(0, 'rgba(61,219,176,.35)'); g.addColorStop(.25, 'rgba(200,241,105,.12)'); g.addColorStop(1, 'rgba(8,21,26,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // calzada
      ctx.fillStyle = 'rgba(8,21,26,.45)';
      ctx.beginPath(); ctx.moveTo(vx, hy); ctx.lineTo(vx - W * .8, H); ctx.lineTo(vx + W * .8, H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(200,241,105,.28)'; ctx.lineWidth = 1.5;
      [-1.6, 1.6].forEach(e => { ctx.beginPath(); ctx.moveTo(vx, hy); ctx.lineTo(vx + e * W * .5, H); ctx.stroke(); });
      // rayas de carril
      lanes.forEach((ln, li) => {
        for (let i = 0; i < 10; i++) {
          const z0 = ((i / 10) + t * .25) % 1, z1 = Math.min(1, z0 + .05);
          const y0 = hy + (H - hy) * z0 * z0, y1 = hy + (H - hy) * z1 * z1;
          ctx.strokeStyle = `rgba(234,242,238,${(.15 + z0 * .6).toFixed(2)})`;
          ctx.lineWidth = 1 + z0 * 5;
          ctx.beginPath(); ctx.moveTo(vx + ln * W * .5 * z0, y0); ctx.lineTo(vx + ln * W * .5 * z1, y1); ctx.stroke();
        }
      });
      // estelas
      ctx.lineCap = 'round';
      streaks.forEach(s => {
        if (dt) { s.z += s.v * dt * .5 * mult; if (s.z > 1) { s.z = .02; s.off = (rnd() * 2 - 1) * 2.4; } }
        const zp = Math.max(.001, s.z - s.v * .06 * mult * (reduce ? 1 : 1));
        const y1 = hy + (H - hy) * s.z * s.z, y0 = hy + (H - hy) * zp * zp;
        const x1 = vx + s.off * W * .5 * s.z, x0 = vx + s.off * W * .5 * zp;
        ctx.strokeStyle = `rgba(${s.c},${(s.z * .9).toFixed(2)})`;
        ctx.lineWidth = .5 + s.z * 2.4;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      });
      // polvo
      ctx.fillStyle = 'rgba(200,241,105,.4)';
      dust.forEach(d => {
        if (dt) { d.y -= d.v * dt; if (d.y < 0) { d.y = 1; d.x = rnd(); } }
        ctx.beginPath(); ctx.arc(d.x * W, d.y * H, d.r, 0, 6.283); ctx.fill();
      });
    };
    const loop = (now) => {
      if (!running) return;
      if (!heroVisible || document.hidden) { running = false; return; }
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt;
      const target = 1 + .6 * clamp(Math.abs(state.vel) / 1500);
      mult += (target - mult) * .06;
      draw(dt);
      requestAnimationFrame(loop);
    };
    startRoad = () => { if (reduce || running) return; running = true; last = performance.now(); requestAnimationFrame(loop); };
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) startRoad(); });
    if (hoverFine) hero.addEventListener('pointermove', e => { mx = (e.clientX / innerWidth - .5) * 2; });
    resize();
    if (!reduce) startRoad();
  })();

  /* ---------- Hero: plazo que cicla ---------- */
  (function plazo() {
    const el = $('#hPlazo'), ring = $('#hRing'); if (!el || !ring) return;
    const vals = [12, 24, 36, 48, 60, 72]; let i = 3;
    const set = () => { el.textContent = vals[i]; ring.setAttribute('stroke-dashoffset', (100 - vals[i] / 72 * 100).toFixed(1)); };
    set();
    if (reduce) return;
    setInterval(() => { if (!heroVisible || document.hidden) return; i = (i + 1) % vals.length; set(); }, 1400);
  })();

  /* ---------- Manifiesto: palabras ---------- */
  const words = [];
  (function splitWords() {
    const h = $('[data-split]'); if (!h) return;
    const emRe = /^(liquidez|hoy|invirtiendo)/i;
    const out = document.createDocumentFragment();
    Array.from(h.childNodes).forEach(n => {
      if (n.nodeType !== 3) { out.appendChild(n.cloneNode(true)); return; }
      n.textContent.split(/(\s+)/).forEach(tok => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { out.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span');
        s.className = 'w' + (emRe.test(tok) ? ' em' : '');
        s.textContent = tok; out.appendChild(s); words.push(s);
      });
    });
    h.textContent = ''; h.appendChild(out);
  })();

  /* ---------- Contadores (solo animación; el texto final está en el HTML) ---------- */
  const animateNums = (el) => {
    if (!el || el.dataset.done || reduce) return; el.dataset.done = 1;
    const fin = el.textContent;
    const re = /\d+(\.\d+)?/g;
    const nums = (fin.match(re) || []).map(n => ({ v: parseFloat(n), d: (n.split('.')[1] || '').length }));
    if (!nums.length) return;
    const t0 = performance.now(), D = 1200;
    const tick = (now) => {
      const k = easeOut(clamp((now - t0) / D)); let i = 0;
      el.textContent = fin.replace(re, () => { const n = nums[i++]; return (n.v * k).toFixed(n.d); });
      if (k < 1) requestAnimationFrame(tick); else el.textContent = fin;
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { animateNums($('[data-count]', e.target)); cio.unobserve(e.target); } }), { threshold: .45 });
    $$('.scard').forEach(c => cio.observe(c));
  }

  /* ---------- Simulador ---------- */
  (function sim() {
    const sP = $('#sPrecio'), sL = $('#sPlazo'); if (!sP || !sL) return;
    const fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
    const oPrecio = $('#oPrecio'), oPlazo = $('#oPlazo'), oPago = $('#oPago'), oEng = $('#oEng'), oMonto = $('#oMonto'), oPl2 = $('#oPl2'), dEng = $('#dEng'), cta = $('#simCta');
    let eng = 15, shown = 0, raf = 0;
    const fill = (inp) => inp.style.setProperty('--fill', ((inp.value - inp.min) / (inp.max - inp.min) * 100) + '%');
    const tween = (to) => {
      cancelAnimationFrame(raf);
      if (reduce) { shown = to; oPago.textContent = fmt.format(to); return; }
      const from = shown, t0 = performance.now();
      const f = (now) => { const k = easeOut(clamp((now - t0) / 500)); shown = lerp(from, to, k); oPago.textContent = fmt.format(shown); if (k < 1) raf = requestAnimationFrame(f); };
      raf = requestAnimationFrame(f);
    };
    const update = () => {
      const precio = +sP.value, n = +sL.value;
      const enganche = precio * eng / 100, P = precio - enganche, r = .1199 / 12;
      const pago = P * r / (1 - Math.pow(1 + r, -n));
      fill(sP); fill(sL);
      oPrecio.textContent = fmt.format(precio);
      oPlazo.textContent = n + ' meses';
      oEng.textContent = fmt.format(enganche) + ' (' + eng + '%)';
      oMonto.textContent = fmt.format(P);
      oPl2.textContent = n + ' meses';
      dEng.setAttribute('stroke-dasharray', eng + ' 100');
      tween(pago);
      if (cta) {
        cta.dataset.wa = `Hola, simulé un auto de ${fmt.format(precio)} con enganche de ${eng}%, a ${n} meses (≈ ${fmt.format(pago)} al mes). Quiero mi cotización.`;
        if (WHATSAPP_NUMBER) applyWA(cta);
      }
    };
    sP.addEventListener('input', update); sL.addEventListener('input', update);
    $$('.seg__b').forEach(b => b.addEventListener('click', () => {
      eng = +b.dataset.v;
      $$('.seg__b').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
      update();
    }));
    update();
  })();

  /* ---------- FAQ ---------- */
  $$('.ai button').forEach(btn => btn.addEventListener('click', () => {
    const item = btn.closest('.ai'), open = !item.classList.contains('is-open');
    $$('.ai').forEach(i => { i.classList.remove('is-open'); $('button', i).setAttribute('aria-expanded', 'false'); });
    if (open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
  }));

  /* ---------- Formulario ---------- */
  (function form() {
    const f = $('#form'); if (!f) return;
    const nombre = $('#fNombre'), err = $('#eNombre'), btn = $('#fBtn'), ok = $('#fOk');
    nombre.addEventListener('input', () => { if (nombre.value.trim()) { err.textContent = ''; nombre.parentElement.classList.remove('bad'); nombre.removeAttribute('aria-invalid'); } });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      if (!nombre.value.trim()) {
        err.textContent = 'Escribe tu nombre para poder atenderte.';
        nombre.parentElement.classList.add('bad'); nombre.setAttribute('aria-invalid', 'true'); nombre.focus(); return;
      }
      const msg = ($('#fMsg').value || '').trim();
      const texto = `Hola, soy ${nombre.value.trim()} (${$('#fTipo').value}). Me interesa: ${$('#fServ').value}.${msg ? ' ' + msg : ''}`;
      const url = waLink(texto);
      btn.classList.add('sent'); ok.textContent = 'Abriendo WhatsApp…';
      if (!window.open(url, '_blank', 'noopener')) location.href = url;
      setTimeout(() => { btn.classList.remove('sent'); ok.textContent = ''; }, 1500);
    });
  })();

  /* ---------- WhatsApp flotante ---------- */
  const fab = $('#wafab'), bub = $('#wafabBub');
  if (fab && bub && !reduce) {
    setTimeout(() => { bub.classList.add('show'); setTimeout(() => bub.classList.remove('show'), 2000); }, 4000);
  }

  /* ---------- Scroll: efectos ligados al progreso ---------- */
  const prog = $('.progress'), cards = $$('.scard'), simCard = $('#simCard');
  const mani = $('.mani'), maniBar = $('.mani__bar i'), maniCta = $('.mani__cta');
  const cine = $('.cine'), cineMedia = $('.cine__media'), cineTxt = $('#cineTxt');
  const serv = $('#servicios'), servPin = $('#servPin'), servTrack = $('#servTrack'), servBar = $('#servBar'), servCount = $('#servCount');
  const routeBox = $('#routeBox'), rProg = $('#rProg'), rDot = $('#rDot'), mLine = $('.route__mline'), steps = $$('.rs');
  const fill1 = $('#fill1'), fill2 = $('#fill2'), buroBig = $('.buro__big');
  const heroContent = $('#heroContent'), roadCv = $('#road');
  const mq1 = $('#mq1'), mq2 = $('#mq2');
  const anims = [mq1, mq2].map(r => { try { return r && r.firstElementChild.getAnimations()[0]; } catch (e) { return null; } });
  let pinOn = false, travel = 0, curTx = 0, tgtTx = 0, sk = 0, rLen = 0;
  if (rProg) { try { rLen = rProg.getTotalLength(); rProg.style.strokeDasharray = '1'; } catch (e) { rLen = 0; } }
  const rcOf = (el) => el.getBoundingClientRect();

  const setupServ = () => {
    if (!serv || !servTrack) return;
    const want = innerWidth >= 1024 && !reduce;
    if (want) {
      serv.classList.add('pin-on');
      travel = Math.max(0, servTrack.scrollWidth - innerWidth);
      serv.style.setProperty('--ph', (travel + innerHeight) + 'px');
      pinOn = true;
    } else {
      serv.classList.remove('pin-on'); serv.style.removeProperty('--ph'); servTrack.style.removeProperty('--tx');
      pinOn = false; curTx = tgtTx = 0;
    }
  };
  if (servTrack && servBar) servTrack.addEventListener('scroll', () => {
    if (pinOn) return;
    const m = servTrack.scrollWidth - servTrack.clientWidth;
    servBar.style.setProperty('--p', m > 0 ? Math.max(.12, servTrack.scrollLeft / m) : 1);
  }, { passive: true });

  const updateAll = () => {
    const sy = scrollY, vh = innerHeight, vw = innerWidth;
    const docH = Math.max(1, document.documentElement.scrollHeight - vh);
    prog && prog.style.setProperty('--p', clamp(sy / docH).toFixed(4));
    hdr && hdr.classList.toggle('scrolled', sy > 40);
    if (fab) fab.classList.toggle('show', reduce || sy > 300);

    // hero: parallax
    if (hero && sy < hero.offsetHeight + 50 && !reduce) {
      const hh = hero.offsetHeight;
      if (heroContent) heroContent.style.transform = `translate3d(0,${(-sy * .15).toFixed(1)}px,0)`;
      if (roadCv) { roadCv.style.transform = `translate3d(0,${(sy * .3).toFixed(1)}px,0)`; roadCv.style.opacity = (1 - clamp(sy / (hh * .95))).toFixed(3); }
    }

    // marquesina
    if (!reduce) {
      const target = clamp(state.vel * .004, -6, 6);
      sk = lerp(sk, target, .15); if (Math.abs(sk) < .02 && Math.abs(target) < .02) sk = 0;
      if (mq1) mq1.style.setProperty('--sk', sk.toFixed(2) + 'deg');
      if (mq2) mq2.style.setProperty('--sk', (-sk).toFixed(2) + 'deg');
      const rate = 1 + Math.min(3, Math.abs(state.vel) / 600);
      anims.forEach(a => { if (a) { try { a.playbackRate = rate; } catch (e) {} } });
    }

    // manifiesto
    if (mani) {
      const r = rcOf(mani), p = clamp(-r.top / (r.height - vh));
      if (!reduce && words.length) {
        const wp = clamp(p / .8), n = words.length;
        words.forEach((w, i) => { w.style.opacity = (.16 + .84 * clamp(wp * n - i)).toFixed(2); });
      } else words.forEach(w => { w.style.opacity = 1; });
      maniBar && maniBar.style.setProperty('--p', p.toFixed(3));
      maniCta && maniCta.classList.toggle('on', reduce || p > .9);
    }

    // tarjetas apiladas
    if (cards.length && !reduce) {
      const big = vw >= 1024;
      cards.forEach((c, i) => {
        let sum = 0;
        for (let j = i + 1; j < cards.length; j++) {
          const stick = big ? vh * .14 + j * 20 : 84 + j * 14;
          sum += clamp(1 - (rcOf(cards[j]).top - stick) / (vh * .5));
        }
        c.style.setProperty('--s', (1 - .045 * sum).toFixed(4));
        c.style.setProperty('--b', (1 - .12 * sum).toFixed(3));
      });
    }

    // simulador: entrada 3D
    if (simCard && !reduce) simCard.style.setProperty('--p', clamp((vh - rcOf(simCard).top) / (vh * .7)).toFixed(3));

    // cinematográfica
    if (cine) {
      const r = rcOf(cine), p = clamp(-r.top / (r.height - vh)), q = easeOut(clamp(p / .6));
      cineMedia && cineMedia.style.setProperty('--q', reduce ? 1 : q.toFixed(4));
      cineTxt && cineTxt.classList.toggle('on', reduce || p > .45);
    }

    // servicios
    if (serv && pinOn && servPin) {
      const r = rcOf(servPin), p = clamp(-r.top / (r.height - vh));
      tgtTx = -p * travel;
      servBar && servBar.style.setProperty('--p', Math.max(.05, p).toFixed(4));
      if (servCount) servCount.textContent = '0' + (Math.min(5, Math.floor(p * 6)) + 1) + ' / 06';
    }
    if (pinOn) {
      curTx = lerp(curTx, tgtTx, .1); if (Math.abs(curTx - tgtTx) < .4) curTx = tgtTx;
      servTrack.style.setProperty('--tx', curTx.toFixed(1) + 'px');
      $$('.sc__img img', servTrack).forEach(im => {
        const r = rcOf(im.parentElement);
        im.style.setProperty('--py', (((r.left + r.width / 2) / vw - .5) * 24).toFixed(1) + 'px');
      });
    }

    // ruta
    if (routeBox) {
      const r = rcOf(routeBox), p = clamp((vh * .75 - r.top) / r.height);
      const desktop = vw >= 900;
      if (desktop && rLen) {
        rProg.setAttribute('pathLength', '1');
        rProg.style.strokeDashoffset = (1 - p).toFixed(4);
        const pt = rProg.getPointAtLength(rLen * p);
        if (rDot) { rDot.style.translate = 'none'; rDot.style.left = (pt.x / 1000 * r.width).toFixed(1) + 'px'; rDot.style.top = (pt.y / 1000 * r.height).toFixed(1) + 'px'; }
      } else if (mLine) mLine.style.setProperty('--p', p.toFixed(4));
      steps.forEach((s, i) => s.classList.toggle('on', reduce || p >= (i + .4) / 4 - .02));
    }

    // con o sin buró
    if (buroBig && fill1 && fill2) {
      const r = rcOf(buroBig), p = reduce ? 1 : clamp((vh * .85 - r.top) / (vh * .6));
      fill1.style.setProperty('--p', clamp(p * 2).toFixed(3));
      fill2.style.setProperty('--p', clamp(p * 2 - 1).toFixed(3));
    }
  };

  let last = scrollY, lastT = performance.now(), ticking = false;
  const frame = (now) => {
    ticking = false;
    const dt = Math.max(1, now - lastT) / 1000, sy = scrollY;
    state.vel += ((sy - last) / dt - state.vel) * .2;
    last = sy; lastT = now;
    updateAll();
    if (Math.abs(state.vel) > 5 || Math.abs(sk) > .05 || (pinOn && Math.abs(curTx - tgtTx) > .4)) request();
    else state.vel = 0;
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => { setupServ(); request(); });
  addEventListener('load', () => { setupServ(); request(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { setupServ(); request(); });
  reduceMQ.addEventListener && reduceMQ.addEventListener('change', () => location.reload());
  setupServ();
  request();
  setTimeout(() => { setupServ(); request(); }, 2200);
})();

(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);

  const el = {
    scene: $('scene'), shadow: $('env-shadow'), back: $('env-back'), pocket: $('env-pocket'),
    flap: $('flap'), turn: $('flap-turn'), flapOut: $('flap-out'), flapIn: $('flap-in'),
    seal: $('seal'), card: $('card'), cardShadow: $('card-shadow'), face: $('face'),
    img: $('face-img'), sheen: $('sheen'), ig: $('link-ig'), tel: $('link-tel'),
    flip: $('flip'), dust: $('dust'), hint: $('hint'), download: $('download'), contacts: $('contacts'), sound: $('sound'),
  };

  const ALT = {
    front: 'Вика снимает',
    back: 'Сертификат на фотосессию, 6 000 ₽. Действителен до конца 2027 года. Instagram @sokolova_viktory, телефон 8 (982) 102-75-09.',
  };
  // Кликабельные зоны на обороте, в долях от размера карточки
  const HOT = { ig: [.79, .195, .145, .14], tel: [.79, .355, .145, .13] };

  const images = {};
  for (const n of ['front-h', 'back-h', 'seal']) {
    images[n] = new Image();
    images[n].src = `assets/${n}.png`;
  }

  let phase = 'closed'; // closed → opening → done
  let side = 'front';
  let L = null;         // текущая раскладка

  /* ---------- Анимация: доигрывает и записывает итог в style ---------- */
  async function anim(node, frames, opts) {
    const a = node.animate(frames, { fill: 'both', easing: 'ease', ...opts });
    try { await a.finished; } catch { return; }
    const { easing, offset, ...last } = frames[frames.length - 1];
    Object.assign(node.style, last);
    a.cancel();
  }

  /* ---------- Раскладка ---------- */
  function layout() {
    const vw = innerWidth, vh = innerHeight;
    const tall = vw / vh < .85;
    const ratio = 2352 / 1109;

    const W = Math.round(tall ? Math.min(vw * .88, 620) : Math.min(vw * .76, vh * .88, 680));
    const H = Math.round(W * .58);
    const tip = Math.round(H * .6);

    let fw = tall ? vw * .94 : Math.min(vw * .9, (vh - 160) * ratio, 1060);
    fw = Math.round(fw / 2) * 2;
    const fh = Math.round(fw / ratio / 2) * 2;
    const s0 = Math.min(W * .93 / fw, H * .92 / fh);

    L = { vw, vh, tall, W, H, tip, fw, fh, s0, inY: H * .47 - fh * s0 / 2, endY: tall ? -50 : -30, seal: Math.round(W * (tall ? .29 : .235)) };

    const box = (n, x, y, w, h) => Object.assign(n.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    box(el.back, -W / 2, -H / 2, W, H);
    box(el.pocket, -W / 2, -H / 2, W, H);
    box(el.flap, -W / 2, -H / 2, W, tip);
    box(el.shadow, -W * .62, -H * .42, W * 1.24, H * 1.12);
    box(el.seal, -L.seal / 2, -H / 2 + tip - L.seal * .56, L.seal, L.seal);
    box(el.card, -fw / 2, -fh / 2, fw, fh);
    el.hint.style.top = `${Math.min(vh / 2 + H / 2 + Math.max(24, vh * .045), vh - 48)}px`;
    el.contacts.style.top = `${vh / 2 + L.endY + fh / 2 + 24}px`;
    el.contacts.style.display = tall ? '' : 'none';
    if (phase === 'closed') drawEnvelope(L);
    setFace(side);

    el.card.style.transform = phase === 'done'
      ? `translate(0px, ${L.endY}px) scale(1)`
      : `translate(0px, ${L.inY}px) scale(${s0})`;
  }

  function setFace(s) {
    side = s;
    el.img.src = images[`${s}-h`].src;
    el.img.alt = ALT[s];
    const live = s === 'back' && phase === 'done' && !L.tall; // на телефоне ссылки стоят под карточкой
    for (const [a, r] of [[el.ig, HOT.ig], [el.tel, HOT.tel]]) {
      a.hidden = !live;
      ['left', 'top', 'width', 'height'].forEach((k, i) => { a.style[k] = `${r[i] * 100}%`; });
    }
  }

  /* ---------- Конверт (SVG) ---------- */
  let envRun = 0, envReady = Promise.resolve();
  function drawEnvelope({ W, H, tip }) {
    const c = W / 2, r = 7;
    const v = tip - H * .06; // глубина выреза кармана
    // Треугольник со скруглённым кончиком: от (0,y0) к (c,y1) и к (W,y0)
    const wedge = (y0, y1, k = .07) => {
      const x = c * (1 - k), y = y0 + (y1 - y0) * (1 - k);
      return `L${x} ${y}Q${c} ${y1} ${W - x} ${y}`;
    };
    const defs = (id) => `<defs>
      <filter id="p${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="7" result="n"/>
        <feDiffuseLighting in="n" surfaceScale=".5" diffuseConstant="1.17" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting>
        <feBlend in="SourceGraphic" in2="l" mode="multiply" result="m"/>
        <feComposite in="m" in2="SourceAlpha" operator="in"/>
      </filter>
      <filter id="s${id}" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#1c0207" flood-opacity=".6"/></filter>
      <linearGradient id="a${id}" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#7d202d"/><stop offset="1" stop-color="#671722"/></linearGradient>
      <linearGradient id="b${id}" x1="1" y1="0" x2="0" y2=".25"><stop offset="0" stop-color="#6d1925"/><stop offset="1" stop-color="#5d141e"/></linearGradient>
      <linearGradient id="c${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#872432"/><stop offset="1" stop-color="#73202b"/></linearGradient>
      <linearGradient id="d${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a1f2b"/><stop offset="1" stop-color="#8f2838"/></linearGradient>
      <pattern id="g${id}" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0H22M0 0V22" stroke="#d9b26f" stroke-width=".9" opacity=".42" fill="none"/><circle cx="11" cy="11" r="1.5" fill="#d9b26f" opacity=".6"/>
      </pattern></defs>`;
    // Фильтры бумаги тяжёлые, поэтому каждая деталь один раз рисуется в canvas и дальше двигается как готовая картинка
    const PAD = 24, dpr = Math.min(devicePixelRatio || 1, 2), jobs = [], run = ++envRun;
    const paint = (node, h, body, id) => {
      const w2 = W + PAD * 2, h2 = h + PAD * 2, im = new Image();
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w2 * dpr}" height="${h2 * dpr}" viewBox="${-PAD} ${-PAD} ${w2} ${h2}">${defs(id)}${body}</svg>`);
      jobs.push(im.decode().then(() => {
        if (run !== envRun) return;
        const cv = document.createElement('canvas');
        cv.width = w2 * dpr; cv.height = h2 * dpr;
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        Object.assign(cv.style, { position: 'absolute', left: `${-PAD}px`, top: `${-PAD}px`, width: `${w2}px`, height: `${h2}px` });
        node.replaceChildren(cv);
      }));
    };
    const edge = (d, o = .3) => `<path d="${d}" fill="none" stroke="#e79a9f" stroke-opacity="${o}" stroke-width="1"/>`;

    // Задняя стенка с золотистой подкладкой
    paint(el.back, H, `
      <rect width="${W}" height="${H}" rx="${r}" fill="#4a0f19"/>
      <rect width="${W}" height="${H}" rx="${r}" fill="url(#g1)"/>
      <rect width="${W}" height="${H}" rx="${r}" fill="#1c0207" opacity=".28"/>`, 1);

    const left = `M0 ${r}Q0 0 ${r * .7} ${r * .6}L${c} ${v * .985}L${c * 1.05} ${v * 1.03}L${c} ${v * 1.1}L0 ${H}Z`;
    const right = `M${W} ${r}Q${W} 0 ${W - r * .7} ${r * .6}L${c} ${v * .985}L${c * .95} ${v * 1.03}L${c} ${v * 1.1}L${W} ${H}Z`;
    const top = `M1 ${H - 3}${wedge(H, v)}L${W - 1} ${H - 3}`;
    paint(el.pocket, H, `
      <g filter="url(#p2)">
        <path d="${left}" fill="url(#a2)"/><path d="${right}" fill="url(#b2)"/>
        <g filter="url(#s2)"><path d="M0 ${H - r}${wedge(H - r, v)}L${W} ${H - r}Q${W} ${H} ${W - r} ${H}H${r}Q0 ${H} 0 ${H - r}Z" fill="url(#c2)"/></g>
      </g>${edge(top)}`, 2);

    const flapD = `M${r} 0${`Q0 0 ${r * .5} ${r * .7}`}${wedge(0, tip)}L${W - r * .5} ${r * .7}Q${W} 0 ${W - r} 0Z`;
    paint(el.flapOut, tip, `
      <g filter="url(#s3)"><path d="${flapD}" fill="url(#d3)" filter="url(#p3)"/></g>
      ${edge(`M${r * .5} ${r * .7}${wedge(0, tip)}L${W - r * .5} ${r * .7}`, .42)}`, 3);
    paint(el.flapIn, tip, `
      <g transform="translate(0 ${tip}) scale(1 -1)">
        <path d="${flapD}" fill="#7a1f2b"/>
        <g transform="translate(${c} 0) scale(.9) translate(${-c} 0)">
          <path d="${flapD}" fill="#4f111b"/><path d="${flapD}" fill="url(#g4)"/>
          <path d="${flapD}" fill="none" stroke="#d9b26f" stroke-width="1.4" opacity=".8"/>
        </g>
      </g>`, 4);
    envReady = Promise.all(jobs);
  }

  /* ---------- Разворот бумаги (WebGL2): карточка гнётся и переворачивается ---------- */
  const paper = (() => {
    if (reduced) return null;
    const cv = el.flip;
    let gl, u, count;
    const tex = {};
    const VS = `#version 300 es
      in vec2 p; uniform vec2 size, view; uniform float ang, bend, twist, lift, cy;
      out vec2 uv; out vec3 n;
      void main(){
        float x = p.x*size.x*.5, k = max(bend,.0005)/(size.x*.5), f = k*x;
        vec3 q = vec3(sin(f)/k, p.y*size.y*.5, (1.-cos(f))/k);
        vec3 m = vec3(-sin(f), 0., cos(f));
        float a = ang + twist*p.y, c = cos(a), s = sin(a);
        q = vec3(q.x*c+q.z*s, q.y, -q.x*s+q.z*c + lift);
        n = vec3(m.x*c+m.z*s, 0., -m.x*s+m.z*c);
        q.y -= cy;
        float D = 1900.;
        gl_Position = vec4(q.xy*2./view, -q.z/4000., (D-q.z)/D);
        uv = p*vec2(.5,-.5)+.5;
      }`;
    const FS = `#version 300 es
      precision highp float; in vec2 uv; in vec3 n; uniform sampler2D A, B; out vec4 o;
      void main(){
        vec3 m = normalize(n);
        vec3 c = gl_FrontFacing ? texture(A,uv).rgb : texture(B,vec2(1.-uv.x,uv.y)).rgb;
        float z = abs(m.z), side = gl_FrontFacing ? m.x : -m.x;
        o = vec4(c*(mix(.5,1.,pow(z,.7)) - side*.13), 1.);
      }`;

    function init() {
      gl = cv.getContext('webgl2', { antialias: true, alpha: true });
      if (!gl) return false;
      const pr = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const s = gl.createShader(t);
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s);
      }
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr);
      u = Object.fromEntries(['size', 'view', 'ang', 'bend', 'twist', 'lift', 'cy', 'A', 'B'].map((k) => [k, gl.getUniformLocation(pr, k)]));
      const nx = 72, ny = 10, v = [];
      const P = (i, j) => [i / nx * 2 - 1, j / ny * 2 - 1];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
        v.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
      count = v.length / 2;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1);
      return true;
    }

    function texture(name) {
      if (tex[name]) return tex[name];
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[name]);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const ext = gl.getExtension('EXT_texture_filter_anisotropic');
      if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return (tex[name] = t);
    }

    return {
      // Готовит текстуры заранее. Бросает ошибку, если WebGL недоступен (например, файл открыт с диска)
      prepare() {
        if (!gl && !init()) throw new Error('no webgl2');
        if (gl.isContextLost()) throw new Error('context lost');
        const dpr = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.round(L.vw * dpr); cv.height = Math.round(L.vh * dpr);
        gl.viewport(0, 0, cv.width, cv.height);
        const a = texture('front-h'), b = texture('back-h');
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
        gl.activeTexture(gl.TEXTURE0);
      },
      draw(t, from) {
        const w = Math.sin(Math.PI * t);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform2f(u.size, L.fw, L.fh);
        gl.uniform2f(u.view, L.vw, L.vh);
        gl.uniform1f(u.ang, from + Math.PI * t);
        gl.uniform1f(u.bend, 1.05 * w);
        gl.uniform1f(u.twist, .3 * w);
        gl.uniform1f(u.lift, 60 * w);
        gl.uniform1f(u.cy, L.endY);
        gl.drawArrays(gl.TRIANGLES, 0, count);
      },
    };
  })();

  let flipping = false;
  async function flipTo(next, ms = 1350) {
    if (flipping || next === side) return;
    flipping = true;
    const shadow = (t) => {
      const c = Math.max(Math.abs(Math.cos(Math.PI * t)), .12), w = Math.sin(Math.PI * t);
      el.cardShadow.style.transform = `translateY(${22 + 26 * w}px) scale(${.97 * c}, .97)`;
      el.cardShadow.style.opacity = 1 - .45 * w;
    };
    let gl = false;
    if (paper) { try { paper.prepare(); gl = true; } catch { /* ниже запасной вариант */ } }

    if (gl) {
      const from = side === 'front' ? 0 : Math.PI;
      const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      paper.draw(0, from);
      el.flip.style.visibility = 'visible';
      await new Promise((done) => {
        let t0 = null;
        const step = (now) => {
          if (t0 === null) { t0 = now; el.face.style.visibility = 'hidden'; }
          const t = Math.min((now - t0) / ms, 1), e = ease(t);
          paper.draw(e, from); shadow(e);
          if (t < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
      });
      setFace(next);
      try { await el.img.decode(); } catch { /* картинка уже в кэше */ }
      el.face.style.visibility = '';
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      el.flip.style.visibility = 'hidden';
    } else if (reduced) {
      await anim(el.img, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
      setFace(next);
      await anim(el.img, [{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    } else {
      const P = 'perspective(1900px)';
      await anim(el.face, [{ transform: `${P} rotateY(0deg)` }, { transform: `${P} rotateY(90deg)` }], { duration: ms * .42, easing: 'cubic-bezier(.6,0,1,.7)' });
      setFace(next);
      await anim(el.face, [{ transform: `${P} rotateY(-90deg)` }, { transform: `${P} rotateY(0deg)` }], { duration: ms * .5, easing: 'cubic-bezier(0,.4,.2,1)' });
      el.face.style.transform = '';
    }
    flipping = false;
  }

  /* ---------- Звук: всё синтезируется, без аудиофайлов ---------- */
  const sound = (() => {
    let ctx, out, noise, on = true;
    function start() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = on ? 1 : 0; out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    function hiss(at, dur, freq, q, curve) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; s.loop = true;
      f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      g.gain.value = 0; g.gain.setValueCurveAtTime(curve, at, dur);
      s.connect(f).connect(g).connect(out);
      s.start(at, Math.random()); s.stop(at + dur);
    }
    return {
      start,
      toggle() { on = !on; if (out) out.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .03); return on; },
      crack() {
        if (!ctx) return;
        const t = ctx.currentTime + .01;
        const snap = Float32Array.from({ length: 32 }, (_, i) => Math.exp(-i / 5) * (1 - i / 31));
        [0, .016, .038, .07, .085, .13, .19].forEach((d, i) =>
          hiss(t + d, rand(.03, .07), rand(1500, 4800), 1.4, snap.map((v) => v * rand(.5, 1) * (i < 2 ? 1.3 : .6))));
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(55, t + .12);
        g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .16);
        o.connect(g).connect(out); o.start(t); o.stop(t + .17);
      },
      pop() {
        if (!ctx) return;
        const t = ctx.currentTime + .01;
        const tail = (n, v) => Float32Array.from({ length: 48 }, (_, i) => v * Math.exp(-i / n) * (1 - i / 47));
        hiss(t, .28, rand(260, 420), .8, tail(8, .22));
        const c = tail(20, .035);
        hiss(t + .08, .7, rand(5200, 7000), 1.2, c.map((v) => v * rand(.1, 1)));
      },
    };
  })();

  el.sound.addEventListener('click', () => el.sound.setAttribute('aria-pressed', String(sound.toggle())));

  /* ---------- Золотая пыль ---------- */
  const dust = (() => {
    if (reduced) return { burst() {}, firework() {}, resize() {} };
    const cv = el.dust, c = cv.getContext('2d');
    let bits = [], last = 0, w = 0, h = 0;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const s = sprite.getContext('2d'), g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,244,210,1)'); g.addColorStop(.22, 'rgba(236,196,120,.9)');
    g.addColorStop(.5, 'rgba(217,178,111,.22)'); g.addColorStop(1, 'rgba(217,178,111,0)');
    s.fillStyle = g; s.fillRect(0, 0, 32, 32);

    const mote = () => ({ x: rand(0, w), y: rand(0, h), vx: rand(-5, 5), vy: rand(-9, -2), r: rand(1.5, 4), a: rand(.12, .45), p: rand(0, 7), k: rand(.6, 1.8), life: Infinity });
    function resize() {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0);
      bits = bits.filter((b) => b.life !== Infinity);
      const n = w < 600 ? 22 : 38;
      for (let i = 0; i < n; i++) bits.push(mote());
    }
    function frame(now) {
      const dt = Math.min((now - last) / 1000, .05); last = now;
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter';
      bits = bits.filter((b) => b.life > 0);
      for (const b of bits) {
        b.p += dt * b.k * 2;
        if (b.life === Infinity) {
          if (b.y < -10) { b.y = h + 10; b.x = rand(0, w); }
        } else {
          b.life -= dt;
          const drag = Math.exp(-2.3 * dt);
          b.vx *= drag; b.vy = b.vy * drag + 70 * dt;
        }
        b.x += b.vx * dt; b.y += b.vy * dt;
        // на готовом сертификате частиц нет: они остаются как бы за ним
        if (phase === 'done' && Math.abs(b.x - L.vw / 2) < L.fw / 2 + 4 && Math.abs(b.y - L.vh / 2 - L.endY) < L.fh / 2 + 4) continue;
        const fade = b.life === Infinity ? 1 : Math.min(b.life / .9, 1);
        c.globalAlpha = b.a * fade * (.6 + .4 * Math.sin(b.p));
        const d = b.r * 4;
        c.drawImage(sprite, b.x - d / 2, b.y - d / 2, d, d);
        if (b.trail) for (let i = 1; i < 4; i++) {
          c.globalAlpha *= .55;
          c.drawImage(sprite, b.x - b.vx * .022 * i - d / 2, b.y - b.vy * .022 * i - d / 2, d, d);
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame((t) => { last = t; frame(t); });
    return {
      resize,
      firework(x, y, n, speed) {
        for (let i = 0; i < n; i++) {
          const a = (i + Math.random() * .6) / n * Math.PI * 2, v = speed * (i % 3 ? rand(.85, 1) : rand(.4, .65));
          bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(1.6, 3.2), a: rand(.75, 1), p: rand(0, 7), k: rand(2, 5), life: rand(1.2, 2.1), trail: true });
        }
      },
      burst(x, y, n, speed) {
        for (let i = 0; i < n; i++) {
          const a = rand(0, Math.PI * 2), v = speed * Math.pow(Math.random(), .6);
          bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .2, r: rand(1, 4), a: rand(.6, 1), p: rand(0, 7), k: rand(2, 6), life: rand(1, 2.8) });
        }
      },
    };
  })();

  /* ---------- Конверт чуть поворачивается за курсором ---------- */
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  function startTilt() {
    if (reduced || !matchMedia('(hover: hover)').matches) return;
    addEventListener('pointermove', (e) => {
      tilt.tx = (e.clientX / innerWidth - .5) * 9;
      tilt.ty = (e.clientY / innerHeight - .5) * -7;
    });
    const step = () => {
      const open = phase !== 'closed';
      tilt.x += ((open ? 0 : tilt.tx) - tilt.x) * .07;
      tilt.y += ((open ? 0 : tilt.ty) - tilt.y) * .07;
      if (open && Math.abs(tilt.x) + Math.abs(tilt.y) < .02) { el.scene.style.transform = ''; return; }
      el.scene.style.transform = `rotateX(${tilt.y.toFixed(3)}deg) rotateY(${tilt.x.toFixed(3)}deg)`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Сценарий открытия ---------- */
  async function open() {
    if (phase !== 'closed') return;
    phase = 'opening';
    sound.start();
    el.seal.disabled = true;
    el.seal.style.cursor = 'default';
    anim(el.hint, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });

    if (reduced) {
      sound.crack();
      await anim(el.scene, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 });
      hideEnvelope();
      el.card.style.transform = `translate(0px, ${L.endY}px) scale(1)`;
      el.card.style.visibility = 'visible';
      await anim(el.scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      await wait(1500);
      await flipTo('back');
      return finish();
    }

    const env = [el.back, el.pocket, el.flap, el.shadow];
    const move = (y0, y1, opts) => Promise.all(env.map((n) => anim(n, [{ transform: `translateY(${y0}px)` }, { transform: `translateY(${y1}px)` }], opts)));
    const [left, right] = el.seal.querySelectorAll('.half');
    const S = L.seal;

    // 1. Печать продавливается и трескается
    await anim(el.seal, [{ transform: 'scale(1)' }, { transform: 'scale(.9)' }], { duration: 170, easing: 'ease-out' });
    el.seal.classList.add('cracked');
    sound.crack();
    if (navigator.vibrate) navigator.vibrate([18, 30, 12]);
    const b = el.seal.getBoundingClientRect();
    dust.burst(b.left + b.width / 2, b.top + b.height / 2, L.vw < 600 ? 90 : 150, S * 3.4);
    anim(el.seal, [{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    const fall = (n, d) => anim(n, [
      { transform: 'translate(0px,0px) rotate(0deg)', opacity: 1, easing: 'cubic-bezier(.1,.9,.3,1)' },
      { transform: `translate(${d * S * .05}px,0px) rotate(${d * 3}deg)`, opacity: 1, offset: .3, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${d * S * .5}px,${S * 1.5}px) rotate(${d * 48}deg)`, opacity: 0 },
    ], { duration: 1050 });
    fall(left, -1); fall(right, 1);
    await wait(620);

    // 2. Клапан откидывается, конверт опускается, освобождая место
    el.card.style.visibility = 'visible';
    el.cardShadow.style.opacity = 0;
    const drop = Math.min(L.tip * .55, (L.vh - L.H) / 2 + L.H * .12);
    move(0, drop, { duration: 1250, easing: 'cubic-bezier(.6,0,.2,1)' });
    anim(el.card, [{ transform: `translate(0px, ${L.inY}px) scale(${L.s0})` }, { transform: `translate(0px, ${L.inY + drop}px) scale(${L.s0})` }], { duration: 1250, easing: 'cubic-bezier(.6,0,.2,1)' });
    await anim(el.turn, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], { duration: 1250, easing: 'cubic-bezier(.6,0,.2,1)' });
    el.seal.style.visibility = 'hidden';
    el.flap.style.zIndex = 2;

    // 3. Сертификат выезжает из кармана
    const rise = L.inY + drop - L.fh * L.s0 * .5;
    await anim(el.card, [{ transform: `translate(0px, ${L.inY + drop}px) scale(${L.s0})` }, { transform: `translate(0px, ${rise}px) scale(${L.s0})` }], { duration: 1000, easing: 'cubic-bezier(.5,0,.3,1)' });

    // 4. Конверт уходит вниз, сертификат приближается лицевой стороной
    const away = L.vh / 2 + L.H / 2 + L.tip + 60;
    move(drop, away, { duration: 1000, easing: 'cubic-bezier(.6,0,.6,1)' });
    anim(el.cardShadow, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 600 });
    await anim(el.card, [{ transform: `translate(0px, ${rise}px) scale(${L.s0})` }, { transform: `translate(0px, ${L.endY}px) scale(1)` }], { duration: 1100, delay: 80, easing: 'cubic-bezier(.45,0,.15,1)' });
    hideEnvelope();
    shine();
    await wait(650);

    // 5. Разворот на сторону с информацией
    await flipTo('back');
    finish();
  }

  function hideEnvelope() {
    for (const n of [el.back, el.pocket, el.flap, el.shadow, el.seal]) n.style.display = 'none';
  }

  function shine() {
    if (reduced) return;
    anim(el.sheen, [{ transform: 'translateX(-70%)', opacity: 1 }, { transform: 'translateX(70%)', opacity: 1 }], { duration: 1300, easing: 'cubic-bezier(.4,0,.3,1)' })
      .then(() => { el.sheen.style.opacity = 0; });
  }

  // Тихий салют из-за краёв сертификата: текст он не закрывает
  async function salute() {
    if (reduced) return;
    const cx = L.vw / 2, cy = L.vh / 2 + L.endY, w = L.fw / 2, h = L.fh / 2;
    const power = Math.max(190, Math.min(L.vw, L.vh) * .5);
    const spots = L.tall
      ? [[-.55, -1.9, 1], [.6, -2.2, .9], [.05, -2.9, 1.1], [-.62, -2.8, .8], [.45, -1.6, .85]]
      : [[-.8, -1.1, 1], [.84, -1.08, .9], [.05, -1.12, 1.1], [-1.06, .5, .8], [1.06, .35, .85], [-.35, 1.12, .8]];
    for (const [x, y, k] of spots) {
      dust.firework(cx + w * x, cy + h * y, Math.round((L.vw < 600 ? 34 : 52) * k), power * k);
      sound.pop();
      await wait(rand(260, 420));
    }
  }

  function finish() {
    phase = 'done';
    el.scene.style.transform = '';
    layout(); // учтёт поворот экрана во время анимации
    el.card.classList.add('done');
    shine();
    salute();
    el.download.style.visibility = 'visible';
    el.contacts.style.visibility = 'visible';
    anim(el.contacts, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 150 });
    anim(el.download, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 250 });
  }

  /* ---------- События и запуск ---------- */
  el.seal.addEventListener('click', open);
  el.card.addEventListener('click', (e) => {
    if (phase === 'done' && !e.target.closest('a')) flipTo(side === 'front' ? 'back' : 'front');
  });
  addEventListener('resize', () => {
    dust.resize();
    if (phase === 'closed' || (phase === 'done' && !flipping)) layout();
  });

  const ready = Promise.all(Object.values(images).map((i) => i.decode().catch(() => {})));
  Promise.race([ready, wait(6000)]).then(async () => {
    layout();
    await envReady.catch(() => {});
    dust.resize();
    if (paper) { try { paper.prepare(); } catch { /* будет запасной разворот */ } }
    startTilt();
    const rise = [el.back, el.pocket, el.flap, el.shadow, el.seal];
    if (!reduced) rise.forEach((n) => anim(n, [{ transform: 'translateY(46px)' }, { transform: 'translateY(0px)' }], { duration: 1200, easing: 'cubic-bezier(.16,1,.3,1)' }));
    await anim(el.scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 900 });
    if (phase === 'closed') anim(el.hint, [{ opacity: 0 }, { opacity: 1 }], { duration: 800 }).then(() => { if (phase !== 'closed') el.hint.style.opacity = 0; });
  });
})();

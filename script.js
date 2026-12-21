{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Name: look-alike letters, found by a scan ---------- */
const twins = { R: 'Я', S: 'Š', a: 'д', m: 'м', i: 'ї', l: 'ł', e: 'є', g: 'ğ', n: 'п', c: 'ć', h: 'ћ', z: 'з' };
const name = $('name');
for (const word of name.children) {
  word.innerHTML = [...word.textContent].map(c => `<span class="l"><i class="t">${c}</i><i class="f">${twins[c]}</i></span>`).join('');
  word.setAttribute('aria-hidden', 'true');
}
const letters = [...name.querySelectorAll('.l')];
const timers = new Map();
const flip = el => {
  clearTimeout(timers.get(el));
  el.classList.add('fake');
  timers.set(el, setTimeout(() => el.classList.remove('fake'), 900));
};
const touch = e => { const el = e.target.closest('.l'); if (el) flip(el); };
name.addEventListener('pointerover', touch);
name.addEventListener('pointerdown', touch);

if (!calm) {
  const planted = [1, 4, 7, 9, 10, 13, 16].map(i => letters[i]);
  planted.forEach(el => el.classList.add('fake'));
  document.fonts.ready.then(() => setTimeout(() => {
    const box = name.getBoundingClientRect(), time = 1900;
    const bar = name.appendChild(document.createElement('span'));
    bar.className = 'scan';
    bar.animate([{ transform: 'none' }, { transform: `translateX(${box.width}px)` }], { duration: time, easing: 'linear', fill: 'forwards' })
      .finished.then(() => bar.animate([{ opacity: 1 }, { opacity: 0 }], 300).finished).then(() => bar.remove());
    for (const el of planted) {
      const r = el.getBoundingClientRect();
      setTimeout(() => el.classList.remove('fake'), time * (r.left + r.width / 2 - box.left) / box.width);
    }
  }, 700));
}

/* ---------- Arrivals and page colour ---------- */
const seen = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}), { rootMargin: '0px 0px -15% 0px' });
document.querySelectorAll('h2, #bars, .timer').forEach(el => seen.observe(el));

const tone = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) document.body.dataset.tone = e.target.dataset.tone;
}), { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('section, footer').forEach(el => tone.observe(el));

/* ---------- Student route follows the scroll ---------- */
const route = $('route'), stops = [...route.children];
let queued = false;
const follow = () => {
  queued = false;
  const line = innerHeight * .62, r = route.getBoundingClientRect();
  route.style.setProperty('--p', Math.min(1, Math.max(0, (line - r.top) / r.height)));
  for (const li of stops) li.classList.toggle('on', li.getBoundingClientRect().top + 30 < line);
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(follow); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
follow();

/* ---------- Bantay, in miniature ---------- */
const brands = ['gcash.com', 'maya.ph', 'paypal.com', 'metrobank.com.ph', 'bdo.com.ph', 'philhealth.gov.ph', 'facebook.com', 'google.com'];
const samples = ['gcahs.com', 'pаypal.com', 'rnetrobank.com.ph', 'bdo-login.com', 'bdo.com.ph.secure-update.xyz', 'gcash.com'];
const same = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ѕ: 's', ο: 'o', α: 'a', 0: 'o', 1: 'l', 3: 'e', 5: 's' };
const plain = s => [...s].map(c => same[c] || c).join('').replace(/rn/g, 'm').replace(/vv/g, 'w');
const parts = host => {
  const bits = host.split('.');
  const n = bits.length > 2 && /^(com|gov|net|org|edu)$/.test(bits.at(-2)) && bits.at(-1).length === 2 ? 3 : 2;
  return { label: bits.at(-n) || '', site: bits.slice(-n).join('.') };
};
const distance = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
};
/* Returns text pieces; an array inside marks the suspicious part. */
const differ = (host, real) => {
  let s = 0, e = 0;
  while (s < Math.min(host.length, real.length) && host[s] === real[s]) s++;
  while (e < Math.min(host.length, real.length) - s && host.at(-1 - e) === real.at(-1 - e)) e++;
  return [host.slice(0, s), [host.slice(s, host.length - e)], host.slice(host.length - e)];
};
const check = raw => {
  const host = raw.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/^www\./, '').replace(/\.$/, '');
  if (!/^[^\s.]+(\.[^\s.]+)+$/.test(host)) return ['Type a full address, such as gcash.com.'];
  const real = brands.find(b => host === b || host.endsWith('.' + b));
  if (real) return [`This is the real ${real}.`];
  const { label, site } = parts(host);
  const inside = brands.find(b => ('.' + host).includes('.' + b + '.'));
  if (inside) return ['Blocked. It starts like ', inside, ', but the site you would reach is ', [site], '.'];
  for (const b of brands) {
    const own = parts(b).label;
    if (label === own) return ['Blocked. The name matches ', b, ', but the ending is different: ', ...differ(site, b), '.'];
    if (plain(label) === plain(own)) return ['Blocked. ', ...differ(site, b), ` uses look-alike characters to pass for ${b}.`];
    if (label.split('-').includes(own)) return ['Blocked. ', [site], ` adds extra words to the name of ${b}.`];
  }
  for (const b of brands) {
    const own = parts(b).label;
    if (own.length > 4 && distance(label, own) <= (own.length > 5 ? 2 : 1)) return ['Blocked. ', ...differ(site, b), ` is a near-miss spelling of ${b}.`];
  }
  return ['No match. It does not resemble any of the eight sites.'];
};
const addr = $('addr'), verdict = $('verdict');
const judge = () => {
  verdict.replaceChildren(...check(addr.value).map(p => {
    if (!Array.isArray(p)) return p;
    const m = document.createElement('mark'); m.textContent = p[0]; return m;
  }));
  verdict.classList.remove('swap'); void verdict.offsetWidth; verdict.classList.add('swap');
  for (const b of $('tries').children) b.setAttribute('aria-pressed', b.textContent === addr.value);
};
for (const s of samples) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = s;
  b.onclick = () => { addr.value = s; judge(); };
  $('tries').append(b);
}
addr.addEventListener('input', judge);
judge();

/* ---------- Rally Cut: the motion tracker, on a drawn match ---------- */
{
const W = 480, H = 210, FPS = 30, CYCLE = 9, RALLY = 5.8, HIT = .55;
const INK = '#e8eee6', FLAG = '#ff8570', DIM = '#7f95a3';
const pad = document.createElement('canvas'); pad.width = W; pad.height = H;
const film = pad.getContext('2d', { willReadFrequently: true });
const mask = document.createElement('canvas'); mask.width = W; mask.height = H;
const maskCtx = mask.getContext('2d'), maskImg = maskCtx.createImageData(W, H);
const maskPx = new Uint32Array(maskImg.data.buffer); // ABGR

const ballAt = t => {
  const n = Math.floor(t / HIT), u = t / HIT - n, x = 122 + 236 * u;
  const v = u < .7 ? u / .7 : (u - .7) / .3;
  const y = u < .7 ? 105 + 32 * v - 104 * v * (1 - v) : 137 - 32 * v - 24 * v * (1 - v);
  return [n % 2 ? W - x : x, y];
};
const player = (c, x, t, side, swing) => {
  c.strokeStyle = c.fillStyle = '#5f7f92'; c.lineCap = 'round';
  c.beginPath(); c.arc(x, 72, 10, 0, 7); c.fill();
  c.lineWidth = 22; c.beginPath(); c.moveTo(x, 98); c.lineTo(x - side * 3, 130); c.stroke();
  c.lineWidth = 9; c.beginPath(); c.moveTo(x - 6, 138); c.lineTo(x - 11, 188); c.moveTo(x + 5, 138); c.lineTo(x + 12, 188); c.stroke();
  const a = 1 - swing, hx = x + side * 25 * Math.cos(a), hy = 98 + 25 * Math.sin(a);
  c.lineWidth = 7; c.beginPath(); c.moveTo(x, 96); c.lineTo(hx, hy); c.stroke();
  c.beginPath(); c.arc(hx + side * 5, hy, 7, 0, 7); c.fill();
};
const scene = (c, time) => {
  const t = time % CYCLE, on = t < RALLY, n = t / HIT;
  c.fillStyle = '#13283a'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#1b3447'; c.fillRect(0, 188, W, H - 188);
  c.fillStyle = '#3f6076'; c.fillRect(120, 140, 240, 5); c.fillRect(150, 145, 4, 43); c.fillRect(326, 145, 4, 43); c.fillRect(239, 127, 2, 13);
  const near = k => on ? Math.max(0, 1 - Math.abs(((n - k + 1) % 2 + 2) % 2 - 1) * 1.2) : 0;
  const walk = on ? 0 : Math.sin((t - RALLY) / (CYCLE - RALLY) * Math.PI);
  player(c, 86 + 4 * Math.sin(time * 2.3) * !walk - 34 * walk, t, 1, near(0));
  player(c, 394 + 4 * Math.sin(time * 2.1) * !walk + 30 * walk, t, -1, near(1));
  if (on) { const [x, y] = ballAt(t); c.fillStyle = INK; c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill(); }
};

/* Same steps and limits as rallycut/ball.py */
let grays = [], tracks = [], loose = [], count = 0, trail = [], blobs = [], recent = [], history = [], keep = false;
const candidates = () => {
  const [a, b, c] = grays, m = new Uint8Array(W * H), out = [];
  for (let i = 0; i < m.length; i++) {
    const d = a[i] - b[i], e = b[i] - c[i];
    m[i] = (d > 16 || d < -16) && (e > 16 || e < -16) ? 1 : 0;
    maskPx[i] = m[i] ? 0xffe6eee8 : 0xff1e1409;
  }
  const seen = new Uint8Array(m), sum = (x, y) => {
    let s = 0;
    for (let j = Math.max(0, y - 15); j <= Math.min(H - 1, y + 15); j++) for (let i = Math.max(0, x - 15); i <= Math.min(W - 1, x + 15); i++) s += m[j * W + i];
    return s;
  };
  for (let s = 0; s < seen.length; s++) if (seen[s]) {
    const todo = [s]; seen[s] = 0;
    let area = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    while (todo.length) {
      const p = todo.pop(), x = p % W, y = (p - x) / W;
      area++; sx += x; sy += y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let j = Math.max(0, y - 1); j <= Math.min(H - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(W - 1, x + 1); i++) if (seen[j * W + i]) { seen[j * W + i] = 0; todo.push(j * W + i); }
    }
    const x = sx / area, y = sy / area;
    const ok = area >= 3 && area <= 150 && Math.max(x1 - x0, y1 - y0) < 30 && sum(x | 0, y | 0) <= 2.5 * area;
    if (ok) out.push([x, y]);
  }
  return out.length <= 30 ? out : [];
};
const track = found => {
  const free = [...found], kept = [];
  let hit = null;
  for (const [x, y, vx, vy, len, missed] of tracks) {
    const px = x + vx, py = y + vy, off = p => Math.hypot(p[0] - px, p[1] - py);
    const best = free.reduce((m, p) => !m || off(p) < off(m) ? p : m, null);
    if (best && off(best) <= 3 + .35 * Math.hypot(vx, vy)) {
      free.splice(free.indexOf(best), 1);
      const nx = vx + (best[0] - px) / (missed + 1), ny = vy + (best[1] - py) / (missed + 1), speed = Math.hypot(nx, ny);
      if (speed >= 3 && speed <= 90) { kept.push([...best, nx, ny, len + 1, 0]); if (len + 1 >= 4 && !hit) hit = best; }
    } else if (missed < 1) kept.push([px, py, vx, vy, len, missed + 1]);
  }
  for (const [a, b] of loose) for (const [x, y] of free) {
    const speed = Math.hypot(x - a, y - b);
    if (speed >= 3 && speed <= 90) kept.push([x, y, x - a, y - b, 2, 0]);
  }
  tracks = kept.sort((a, b) => b[4] - a[4]).slice(0, 300);
  loose = free;
  return hit;
};
const step = () => {
  scene(film, count++ / FPS);
  const px = film.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = px[i * 4 + 1];
  grays.push(g);
  if (grays.length < 3) return;
  blobs = candidates(); grays.shift();
  const hit = track(blobs);
  trail.push(hit); if (trail.length > 14) trail.shift();
  recent.push(+!!hit); if (recent.length > 33) recent.shift();
  const score = recent.reduce((a, b) => a + b, 0) / 33;
  keep = score > (keep ? .3 : .5);
  history.push([score, keep]); if (history.length > 540) history.shift();
};

const views = {
  Ball: 'Small, on its own and smooth in flight: that is the ball. Large moving shapes are ignored, so players walking around do not count as play.',
  Motion: 'Pixels that differ from the frames before and after. The players show up as well as the ball.',
  Video: 'What a still camera sees, before any detection.'
};
let view = 'Ball';
const fit = el => {
  const k = Math.min(devicePixelRatio || 1, 2), w = Math.round(el.clientWidth * k), h = Math.round(el.clientHeight * k);
  if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
  return [el.getContext('2d'), w, h];
};
const draw = () => {
  const [c, w] = fit($('match')), k = w / W;
  c.setTransform(k, 0, 0, k, 0, 0);
  if (view === 'Motion') { maskCtx.putImageData(maskImg, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(mask, 0, 0); }
  else scene(c, Math.max(0, count - 2) / FPS); // detections belong to the middle frame
  if (view === 'Ball') {
    c.fillStyle = c.strokeStyle = FLAG; c.lineWidth = 1.2;
    trail.forEach((p, i) => { if (p) { c.globalAlpha = (i + 1) / trail.length * .7; c.beginPath(); c.arc(...p, 1.6, 0, 7); c.fill(); } });
    c.globalAlpha = 1;
    const p = trail.at(-1);
    if (p) c.strokeRect(p[0] - 8, p[1] - 8, 16, 16);
  }
  const [s, sw, sh] = fit($('strip')), bw = sw / 540;
  s.clearRect(0, 0, sw, sh);
  history.forEach(([v, on], i) => {
    const h = Math.max(.04, v) * sh;
    s.fillStyle = on ? FLAG : DIM;
    s.fillRect(sw - (history.length - i) * bw, sh - h, bw + .5, h);
  });
};
const look = v => {
  view = v; $('seeing').textContent = views[v];
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.textContent === v);
  draw();
};
for (const v in views) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = v; b.onclick = () => look(v);
  $('views').append(b);
}
$('play').textContent = calm ? 'Play' : 'Pause';
let playing = !calm, visible = false, raf = 0, last = 0;
const loop = now => {
  raf = 0;
  if (!playing || !visible) return;
  if (now - last >= 1000 / FPS - 2) { last = now; step(); draw(); }
  raf = requestAnimationFrame(loop);
};
const run = () => {
  if (count < 380) return;
  $('play').textContent = playing ? 'Pause' : 'Play';
  if (!raf && playing && visible) raf = requestAnimationFrame(loop);
};
$('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; run(); };
let ready = false;
/* Fill the timeline first, a few milliseconds at a time so scrolling stays smooth. */
const warm = () => {
  const until = performance.now() + 8;
  while (count < 380 && performance.now() < until) step();
  draw();
  if (count < 380) setTimeout(warm); else run();
};
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (visible && !ready) { ready = true; warm(); }
  else run();
}, { rootMargin: '200px 0px' }).observe($('match'));
new ResizeObserver(draw).observe($('match'));
look('Ball');
}

/* ---------- Thesis scores ---------- */
const models = ['XGBoost', 'RoBERTa', 'Both, stacked'];
const scores = { Accuracy: [74.41, 77.65, 87.64], Precision: [75.27, 77.36, 87.44], Recall: [68.56, 74.74, 86.35], 'F1 score': [71.76, 76.03, 86.89] };
$('bars').innerHTML = models.map(m => `<div class="bar"><div><span>${m}</span><b></b></div><i></i></div>`).join('');
$('metrics').innerHTML = Object.keys(scores).map(k => `<button type="button">${k}</button>`).join('');
const show = key => {
  [...$('bars').children].forEach((row, i) => {
    row.querySelector('b').textContent = scores[key][i].toFixed(2) + '%';
    row.style.setProperty('--v', scores[key][i] / 100);
  });
  for (const b of $('metrics').children) b.setAttribute('aria-pressed', b.textContent === key);
};
$('metrics').addEventListener('click', e => { if (e.target.matches('button')) show(e.target.textContent); });
show('Accuracy');

/* ---------- Pomodoro ---------- */
const full = 25 * 60;
let left = full, ends = 0, tick = 0;
const paint = () => {
  $('clock').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  $('ring').style.strokeDashoffset = left === full ? '' : 1.01 * (1 - left / full);
  $('start').textContent = tick ? 'Pause' : 'Start';
};
const stop = () => { clearInterval(tick); tick = 0; };
$('start').onclick = () => {
  if (tick) stop();
  else {
    if (!left) left = full;
    ends = Date.now() + left * 1000;
    tick = setInterval(() => { left = Math.max(0, Math.round((ends - Date.now()) / 1000)); if (!left) stop(); paint(); }, 250);
  }
  paint();
};
$('reset').onclick = () => { stop(); left = full; paint(); };

/* ---------- To do ---------- */
const add = text => {
  const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span');
  b.type = 'button'; s.textContent = text; b.setAttribute('aria-label', `Finish: ${text}`);
  b.onclick = () => { b.classList.add('done'); setTimeout(() => li.remove(), calm ? 0 : 650); };
  b.append(s); li.append(b); $('tasks').prepend(li);
};
['Add a task of your own', 'Click a task to finish it'].forEach(add);
$('form').onsubmit = e => { e.preventDefault(); const v = $('task').value.trim(); if (v) { add(v); $('task').value = ''; } };
}

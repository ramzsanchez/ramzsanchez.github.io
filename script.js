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

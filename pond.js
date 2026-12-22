'use strict';

const profile = activeProfile(JSON.parse(document.querySelector('#profile').textContent));
const NAME = profile.name || 'friend';
const shortcuts = document.querySelector('nav');
for (const link of profile.links || []) {
  if (!URL.canParse(link.url)) continue;
  const url = new URL(link.url);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) continue;
  const anchor = document.createElement('a');
  anchor.href = url.href;
  anchor.title = link.title || url.hostname;
  anchor.setAttribute('aria-label', anchor.title);
  const fallback = () => anchor.replaceChildren(document.querySelector('#globe').content.cloneNode(true));
  if (link.icon) {
    const image = new Image();
    image.alt = '';
    image.onerror = fallback;
    image.src = `data:image/png;base64,${link.icon}`;
    anchor.append(image);
  } else {
    fallback();
  }
  shortcuts.append(anchor);
}

const searchForm = document.querySelector('#search');
const searchInput = searchForm.elements.q;
const provider = profile.search && typeof profile.search.template === 'string' ? profile.search : null;
let searchTemplate = '';
if (provider) {
  const template = provider.template;
  try {
    const sample = new URL(template.replaceAll('{searchTerms}', 'koi'));
    const entries = [...sample.searchParams];
    const slot = entries.findIndex(([, value]) => value === 'koi');
    const inPath = template.split(/[?#]/)[0].includes('{searchTerms}');
    if (sample.protocol === 'https:' && sample.hostname && !sample.username && !sample.password) {
      const label = typeof provider.name === 'string' && provider.name.trim()
        ? provider.name.trim() : 'your search provider';
      searchInput.setAttribute('aria-label', `Search the web with ${label}`);
      if (slot >= 0 && !inPath) {
        // Submit the provider's own GET form, keeping any extra template params.
        searchInput.name = entries[slot][0];
        for (const [index, [key, value]] of entries.entries()) {
          if (index === slot) continue;
          const hidden = document.createElement('input');
          hidden.type = 'hidden';
          hidden.name = key;
          hidden.value = value;
          searchForm.prepend(hidden);
        }
        searchForm.action = sample.origin + sample.pathname;
      } else if (inPath) {
        // Templates with the query in the path have to be assembled by script.
        searchTemplate = template;
        searchForm.action = sample.origin + '/';
      }
    }
  } catch { /* Keep the built-in Brave fallback. */ }
}
searchForm.addEventListener('submit', event => {
  searchInput.value = searchInput.value.trim();
  if (!searchInput.value || !searchTemplate) {
    if (!searchInput.value) event.preventDefault();
    return;
  }
  event.preventDefault();
  try {
    const url = new URL(searchTemplate.replaceAll('{searchTerms}', encodeURIComponent(searchInput.value)));
    if (url.protocol === 'https:') location.assign(url.href);
  } catch { /* Leave the page where it is. */ }
});

function greetings(hour) {
  const timely = hour < 5 ? [
    `Still up, ${NAME}? So are the koi.`,
    `Welcome to the night shift, ${NAME}.`,
    'One last tab? Pinky promise?',
    'The pond is yours tonight.',
  ] : hour < 12 ? [
    `Good morning, ${NAME}.`,
    'The early bird gets the good Wi-Fi.',
    `Morning, ${NAME}. Did you sleep well?`,
    'What’s on the breakfast playlist?',
  ] : hour < 18 ? [
    `Good afternoon, ${NAME}.`,
    `Iced coffee time, ${NAME}?`,
    'A little afternoon side quest?',
    'The koi voted for a snack break.',
  ] : [
    `Good evening, ${NAME}.`,
    'What are we watching tonight?',
    `The koi saved you a seat, ${NAME}.`,
    'Cozy playlist or chaotic stream?',
  ];
  return [...timely,
    `Feel like watching OhnePixel, ${NAME}?`,
    'Psst. Is OhnePixel live?',
    `A little hobby time, ${NAME}?`,
    'The koi think your inventory is a W.',
    'That gold one’s a rare drop.',
    `${NAME}, you’re a W in my chat.`,
    'What’s the side quest today?',
    `You’ve got this, ${NAME}.`,
    'The fish are rooting for you.',
    `Hey, ${NAME}. Glad you’re here.`,
    'What song are we playing on repeat?',
    'Put on that song you love.',
    'What if it goes really well?',
    `${NAME}, what made you smile today?`,
    'Tiny wins count too.',
    'Take a breath. Watch a fish.',
    'The koi said hi. All three of them.',
    'That one’s been following you.',
    'You’re the pond’s favorite human.',
    'What should we name the gold one?',
    'Fancy a tiny internet adventure?',
    `Which rabbit hole today, ${NAME}?`,
    'One tab closer to figuring it out.',
    `Are we cooking, ${NAME}?`,
    'Your snack is probably ready.',
    `Hey, ${NAME}. Unclench that jaw.`,
    'You deserve the good headphones.',
    'What’s something fun we could learn?',
  ];
}

function timeGreeting(hour) {
  return hour < 5 ? 'Good night.' : hour < 12 ? 'Good morning.'
    : hour < 18 ? 'Good afternoon.' : 'Good evening.';
}

function greetingSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('greeting') || '{}');
    const mode = ['rotate', 'plain', 'custom'].includes(saved.mode) ? saved.mode : 'rotate';
    const lines = Array.isArray(saved.lines)
      ? saved.lines.filter(line => typeof line === 'string')
        .map(line => line.trim().slice(0, 160)).filter(Boolean).slice(0, 40)
      : [];
    return {mode, lines};
  } catch {
    return {mode: 'rotate', lines: []};
  }
}

function greet() {
  const hour = new Date().getHours();
  const settings = greetingSettings();
  const pool = settings.mode === 'plain' ? [timeGreeting(hour)]
    : settings.mode === 'custom' && settings.lines.length ? settings.lines : greetings(hour);
  const lines = pool.map(line => String(line).replace(/\{name\}|\$\{NAME\}/g, () => NAME).trim()).filter(Boolean);
  if (!lines.length) lines.push(timeGreeting(hour));
  const pick = pool => pool[Math.floor(Math.random() * pool.length)];
  // Store only line IDs, so changing a profile never leaves old names in the deck.
  const period = hour < 5 ? 'late' : hour < 12 ? 'am' : hour < 18 ? 'pm' : 'eve';
  const ids = lines.map((_, i) => settings.mode === 'rotate' && i < 4 ? `${period}-${i}` : `${settings.mode}-${i}`);
  let next = Math.floor(Math.random() * lines.length);
  try {
    const saved = JSON.parse(localStorage.getItem('hello') || '[]');
    const seen = Array.isArray(saved) ? saved.filter(id => ids.includes(id)) : [];
    const remaining = ids.filter(id => !seen.includes(id));
    if (seen.length) {
      next = ids.indexOf(pick(remaining.length ? remaining : ids.filter(id => id !== seen.at(-1))));
    }
    if (!Number.isInteger(next) || next < 0 || next >= lines.length) next = 0;
    localStorage.setItem('hello', JSON.stringify(remaining.length ? [...seen, ids[next]] : [ids[next]]));
  } catch { /* The random pick stands. */ }
  document.querySelector('h1').textContent = lines[next];
}
if (navigator.locks) navigator.locks.request('koi-greeting', greet).catch(greet);
else greet();

const tune = document.querySelector('#tune');
const settingsDialog = document.querySelector('#settings');
const modeInputs = [...settingsDialog.querySelectorAll('input[name="greeting-mode"]')];
const linesBox = settingsDialog.querySelector('#greeting-lines');
const customWanted = () => settingsDialog.querySelector('input[value="custom"]').checked;

function openSettings() {
  const {mode, lines} = greetingSettings();
  for (const input of modeInputs) input.checked = input.value === mode;
  linesBox.value = lines.join('\n');
  linesBox.disabled = !customWanted();
  settingsDialog.showModal();
  (settingsDialog.querySelector('input:checked') || linesBox).focus();
}
for (const input of modeInputs) {
  input.addEventListener('change', () => { linesBox.disabled = !customWanted(); });
}
tune.addEventListener('click', openSettings);
settingsDialog.querySelector('#cancel').addEventListener('click', () => settingsDialog.close());
settingsDialog.querySelector('#save').addEventListener('click', () => {
  const mode = settingsDialog.querySelector('input[name="greeting-mode"]:checked')?.value || 'rotate';
  const lines = mode === 'custom'
    ? linesBox.value.split(/\r?\n/).map(line => line.trim().slice(0, 160)).filter(Boolean).slice(0, 40)
    : greetingSettings().lines;
  try { localStorage.setItem('greeting', JSON.stringify({mode, lines})); } catch { /* Storage is optional. */ }
  settingsDialog.close();
  greet();
});
settingsDialog.addEventListener('close', () => tune.focus());

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const {sin, cos, abs, hypot, atan2, PI, min, max, round} = Math;
let width, height, dx, dy, unit;
let time = 0;
const clamp = x => max(0, min(1, x));
const noise = (x,y) => {
  const n = sin(x * 73.23 + y * 17.17) * 4327.22;
  return n - Math.floor(n);
};

// Each character stays upright on the water's grid, even around a moving bend.
function glyph(x, y, char, color, opacity) {
  ctx.globalAlpha = clamp(opacity);
  ctx.fillStyle = color;
  ctx.fillText(char, x, y);
}

function grid(cx, cy, rx, ry, draw) {
  const right = min(width, cx + rx), bottom = min(height, cy + ry);
  for (let y = max(0, round((cy - ry) / dy)) * dy; y <= bottom; y += dy) {
    for (let x = max(0, round((cx - rx) / dx)) * dx; x <= right; x += dx) {
      draw(x, y, x - cx, y - cy);
    }
  }
}

const ripples = [];
function water() {
  for (let i = 0; i < 37; i++) {
    const x = width * noise(i, 5) + 19 * sin(i + time * .23);
    const y = height * noise(7, i);
    const size = 4 + round(12 * noise(4, i));
    for (let row = 0; row < 4; row++) {
      const wave = sin(time * .63 + row * .76 + i);
      glyph(x + wave * 15, y + dy * row, '_'.repeat(size - row), '#a4a392', .028 + wave * .019);
    }
  }
  for (const ring of ripples) {
    const t = time - ring.start;
    const r = (1 - Math.exp(-t * 1.4)) * unit * .52;
    grid(ring.x, ring.y, r + dx, r + dy, (x, y, u, v) => {
      const d = abs(hypot(u, v * 1.3) - r);
      if (d < dy * .58) glyph(x, y, abs(v) > abs(u) * .5 ? '-' : '.', '#dedbd2', .38 * (1 - t / 2) * (1 - d / dy));
    });
  }
  while (ripples.length && time - ripples[0].start > 2) ripples.shift();
}

function lily(px, py, size, angle, flower) {
  const cx = px * width + 5 * sin(time * .29 + angle);
  const cy = py * height + 3 * cos(time * .35 + angle);
  const r = unit * size;
  grid(cx, cy, r * 1.1, r, (x, y, u, v) => {
    const a = atan2(v * 1.08, u);
    const d = hypot(u, v * 1.08) / r + .025 * cos(5*a) + .012 * sin(13*a);
    if (d > 1 || cos(a - angle) > .979 + d * .008) return;
    const rim = d > .939;
    const vein = abs(sin((a - angle) * 8 + .46 * d)) < .17;
    const glint = .5 + .5 * cos(a + 2.5);
    const symbol = rim ? 'o' : vein ? '+' : '.,:-=+o%O'[round((.5 + .5*cos(6*a+d))*glint*6 + 2*noise(x,y))];
    glyph(x, y, symbol, rim ? '#9bb17e' : '#709265', (rim ? .27 : vein ? .21 : .13) + glint * .20);
  });
  if (!flower) return;
  grid(cx + r * .28, cy + r * .26, r * .39, r * .36, (x, y, u, v) => {
    const a = atan2(v, u), d = hypot(u, v * 1.16) / r;
    if (d < .09) glyph(x, y, '@', '#f8d97e', .95);
    else if (d < .25 + .096 * cos(8 * a)) glyph(x, y, d < .2 ? 'O' : 'o', d < .2 ? '#f6eafa' : '#c094eb', 1.19 - 2*d);
    else if (d < .24 + .075 * sin(9 * a)) glyph(x, y, '+', '#966fba', .63);
  });
}

const colors = ['#f05a39', '#eaae43', '#d44127'];
function fish(kind, phase, rate, size, orbit) {
  const a = phase + time * rate;
  const rx = width * orbit, ry = height * (orbit - .032);
  const cx = width / 2 + rx * cos(a);
  const cy = height / 2 + ry * sin(a);
  const length = unit * size;
  const direction = atan2(ry * cos(a) * rate, -rx * sin(a) * rate);
  const c = cos(direction), s = sin(direction);
  const beat = time * (2.55 + kind * .22) + phase;
  const depth = .81 + .15 * cos(a * 3 + kind);
  const reachX = length * (.68 * abs(c) + .29 * abs(s));
  const reachY = length * (.68 * abs(s) + .29 * abs(c));
  grid(cx, cy, reachX, reachY, (x, y, u, v) => {
    // t runs from nose to tail. The amplitude grows towards the tail.
    const t = .36 - (u * c + v * s) / length;
    if (t < 0 || t > 1.03) return;
    const bend = .15 * t * t * sin(beat - 6.1*t) + .012 * cos(beat - 4*t);
    const side = (v * c - u * s) / length - bend;
    const b = abs(side);
    const grain = noise(round(t * 60), round(side * 43));
    const alpha = depth * (.72 + .28 * grain);
    const fin = side > 0 ? '/' : '\\';
    if (t >= .75) {
      const f = (t - .75) / .25;
      const spread = .019 + .116 * f;
      if (b < spread && f < .68 + .35 * b / spread && b > (f - .59) * .17) {
        glyph(x, y, grain < .2 ? '|' : fin, kind === 1 ? '#eabe75' : '#d9d5c9', alpha * (.63 - .27 * f));
      }
      return;
    }
    const p = t / .75;
    const half = .021 + .124 * Math.sqrt(4*p*(1-p)) * (1-p) ** .86;
    const edge = b / half;
    if (edge > 1) {
      const wing = (t - .19) / .216;
      if (wing > 0 && wing < 1 && b < half + .104 * sin(wing * PI) ** .65 &&
          b > half + .125 * max(0, wing - .46)) {
        glyph(x, y, grain < .22 ? '|' : fin, '#dad6c6', alpha * (.53 - .2 * wing));
      } else if (t > .48 && t < .61 && b < half + .04 * sin((t - .48) * 24)) {
        glyph(x, y, fin, '#ded8bf', alpha * .4);
      }
      return;
    }
    if (hypot(t - .076, b - .065) < .016) {
      glyph(x, y, '@', '#121212', 1);
      return;
    }
    const spots = sin(t*31 + kind*7 + sin(side*35)*1.4) + .54*cos(t*60 - side*29) + .26*sin(side*70 + t*24);
    const red = kind !== 1 && (spots > .08 + edge*.45 || hypot(t - .097, side) < .056);
    const dark = kind === 2 && !red && spots < -.21;
    const color = kind === 1 || red ? colors[kind] : dark ? '#787775' : '#e2ddd1';
    const light = 1 - .36 * edge - .14 * t;
    const scale = 'o0O%#@'[round(clamp(.7 * grain + light - .69) * 5)];
    glyph(x, y, scale, color, alpha * light * (red ? 1.19 : 1));
  });
}

function paint() {
  ctx.clearRect(0, 0, width, height);
  water();
  fish(0, .45, -.147, 1.06, .37);
  fish(1, 4.02, .13, .85, .396);
  fish(2, 2.64, -.122, .82, .405);
  lily(.43, .13, .277, -1.55, true);
  lily(.105, .46, .208, -.98, true);
  lily(.72, .854, .306, -2.26, false);
}

function resize() {
  width = innerWidth;
  height = innerHeight;
  const ratio = min(devicePixelRatio, 2);
  canvas.width = round(width * ratio);
  canvas.height = round(height * ratio);
  ctx.scale(ratio, ratio);
  unit = min(width * .31, height * .39, max(165, width * .222));
  dx = max(3.5, unit / 58);
  dy = dx * 1.55;
  ctx.font = `${dx * 1.78}px Consolas, monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  paint();
}

const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
let frame, previous;
function tick(now) {
  if (now - previous >= 1000 / 24 - 1) {
    time += min(.1, (now - previous) / 1000);
    previous = now;
    paint();
  }
  frame = requestAnimationFrame(tick);
}
function playback() {
  cancelAnimationFrame(frame);
  motion.title = paused ? 'Play animation' : 'Pause animation';
  motion.setAttribute('aria-label', motion.title);
  motion.querySelector('path').setAttribute('d', paused ? 'M7 5l11 7-11 7z' : 'M9 6v12m6-12v12');
  if (!paused && !document.hidden) {
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
motion.addEventListener('click', () => {
  paused = !paused;
  try { localStorage.setItem('still', String(paused)); } catch { /* Storage is optional. */ }
  playback();
});
reduced.addEventListener('change', () => { paused = reduced.matches; playback(); });
document.addEventListener('visibilitychange', playback);
window.addEventListener('resize', resize);
window.addEventListener('pointerdown', event => {
  if (paused || event.target.closest('main,button') || event.button !== 0) return;
  if (ripples.length >= 4) ripples.shift();
  ripples.push({x: event.clientX, y: event.clientY, start: time});
});
try { paused ||= localStorage.getItem('still') === 'true'; } catch { /* Private window. */ }
resize();
playback();

// Backups contain the displayed profile, never Helium's search template, icon
// cache, session data or an unrestricted copy of the page's storage.
function checkedProfile(data) {
  if (typeof data?.name !== 'string' || data.name.length > 256 ||
      !Array.isArray(data.links) || data.links.length > 256) {
    throw new Error('Invalid name or link list.');
  }
  const seen = new Set();
  const links = data.links.map(link => {
    if (typeof link?.title !== 'string' || !link.title.trim() || link.title.length > 512 ||
        typeof link.url !== 'string' || link.url.length > 2048 ||
        !/^https?:\/\/[^/]/i.test(link.url) || /[\\\s]/.test(link.url) || !URL.canParse(link.url)) {
      throw new Error('Invalid favorite link.');
    }
    const url = new URL(link.url);
    const fragment = new URLSearchParams(url.hash.slice(1).split('?').pop());
    const sensitive = /token|password|passwd|secret|api[_-]?key|session|signature|credential|cookie|^(auth|code|key|sig|pwd)$/i;
    if (url.username || url.password || [...url.searchParams.keys(), ...fragment.keys()].some(key => sensitive.test(key))) {
      throw new Error(`Check the link to ${url.hostname}. Remove login details or private keys before backing up.`);
    }
    if (seen.has(url.href) || url.href.length > 2048) throw new Error('Invalid or repeated link.');
    seen.add(url.href);
    return { title: link.title, url: url.href };
  });
  return { name: data.name, links };
}

function validateBackup(data) {
  if (data?.version !== 1) throw new Error('Unsupported backup version. Choose a Koi version 1 backup.');
  const { mode, lines } = data.greeting || {};
  if (!['plain', 'custom', 'rotate'].includes(mode) || !Array.isArray(lines) || lines.length > 40 ||
      !lines.every(line => typeof line === 'string' && line.trim() && line.length <= 160 && !/[\r\n]/.test(line)) ||
      typeof data.paused !== 'boolean') {
    throw new Error('Invalid greeting or animation setting.');
  }
  return { version: 1, ...checkedProfile(data), greeting: { mode, lines }, paused: data.paused };
}

function activeProfile(helium) {
  try {
    const saved = localStorage.getItem('koi.profile');
    if (!saved) return helium;
    const { name, links } = checkedProfile(JSON.parse(saved));
    const icons = new Map(helium.links?.map(link => [link.url, link.icon]));
    return { ...helium, name, links: links.map(link => ({ ...link, icon: icons.get(link.url) })) };
  } catch { return helium; }
}

function currentBackup() {
  const links = [...document.querySelectorAll('nav a')].map(a => ({ title: a.title, url: a.href }));
  return validateBackup({
    version: 1, name: profile.name || '', links,
    greeting: greetingSettings(), paused: localStorage.getItem('still') === 'true',
  });
}

function restoreBackup({ name, links, greeting, paused }) {
  // Remove old link overrides only after their visible result has been saved.
  // Roll back in reverse order if the browser denies a write or runs out of space.
  const writes = [
    ['koi.profile', JSON.stringify({ name, links })],
    ['greeting', JSON.stringify(greeting)],
    ['still', String(paused)],
    ['koi.favorites', null],
    ['hello', null],
  ];
  const previous = writes.map(([key]) => localStorage.getItem(key));
  function write(key, value) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
  let index = 0;
  try {
    for (; index < writes.length; index++) write(...writes[index]);
  } catch (error) {
    while (index > 0) {
      index--;
      write(writes[index][0], previous[index]);
    }
    throw error;
  }
}

async function saveBackup(blob) {
  const name = 'koi-backup.json';
  if (window.showSaveFilePicker) {
    try {
      const file = await window.showSaveFilePicker({
        suggestedName: name, types: [{ description: 'Koi backup', accept: { 'application/json': ['.json'] } }],
      });
      const stream = await file.createWritable();
      await stream.write(blob);
      await stream.close();
      return 'Backup saved.';
    } catch (error) {
      if (error.name === 'AbortError') return '';
      if (error.name !== 'SecurityError' && error.name !== 'NotSupportedError') throw error;
    }
  }
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(blob);
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
  return 'Check your browser downloads for the backup.';
}

function setupBackups() {
  const dialog = document.querySelector('#backups');
  const find = selector => dialog.querySelector(selector);
  const input = find('#backup-file');
  const error = find('#backup-error');
  const status = find('#backup-status');
  const maxBytes = 1024 * 1024;
  let pending;

  function show(data) {
    pending = data;
    error.textContent = status.textContent = '';
    find('#backup-actions').hidden = find('#backup-footer').hidden = !!data;
    find('#backup-preview').hidden = !data;
    if (data) {
      const mode = { rotate: 'Rotating greetings', plain: 'Time of day', custom: 'Custom greeting' }[data.greeting.mode];
      find('#backup-summary').textContent = `${data.name || 'friend'} · ${data.links.length} link${data.links.length === 1 ? '' : 's'} · ${mode} · ${data.paused ? 'Paused' : 'Play when allowed'}`;
      find('#cancel-import').focus();
    }
  }
  document.querySelector('#open-backups').addEventListener('click', () => {
    show(null);
    try { find('#use-helium').hidden = !localStorage.getItem('koi.profile'); }
    catch { find('#use-helium').hidden = true; }
    dialog.showModal();
  });
  find('#close-backups').addEventListener('click', () => dialog.close());
  find('#export-backup').addEventListener('click', async () => {
    show(null);
    try {
      const blob = new Blob([JSON.stringify(currentBackup(), null, 2)], { type: 'application/json' });
      if (blob.size > maxBytes) throw new Error('Backup exceeds 1 MB. Remove a few links and try again.');
      status.textContent = await saveBackup(blob);
    } catch (e) {
      error.textContent = e instanceof DOMException ? 'Couldn’t save the backup. Try another folder.' : e.message;
    }
  });
  find('#import-backup').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    show(null);
    if (file.size > maxBytes) {
      error.textContent = 'Choose a backup of 1 MB or less.';
      return;
    }
    let data;
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      data = JSON.parse(text);
    } catch {
      error.textContent = 'Choose a valid Koi JSON backup.';
      return;
    }
    try { show(validateBackup(data)); }
    catch (e) { error.textContent = e.message; }
  });
  find('#cancel-import').addEventListener('click', () => {
    show(null);
    find('#import-backup').focus();
  });
  find('#restore-backup').addEventListener('click', () => {
    if (!pending) return;
    try {
      restoreBackup(pending);
      location.reload();
    } catch { error.textContent = 'Couldn’t save settings. Check your browser’s storage and try again.'; }
  });
  find('#use-helium').addEventListener('click', () => {
    try {
      localStorage.removeItem('koi.profile');
      location.reload();
    } catch { error.textContent = 'Couldn’t switch profiles. Check your browser’s storage settings.'; }
  });
}
setupBackups();

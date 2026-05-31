/**
 * HATEOAS navigator. The only URL this script knows is "/" — every other
 * URL it ever fetches comes from a `_links` field in a prior response.
 * That's Richardson Level 3 from the client's side.
 *
 * Dev assumption: the Express backend runs on the same origin (or behind
 * a proxy). For dev without a proxy, set window.__apiBase = 'http://localhost:3050'.
 */

const BASE = window.__apiBase ?? 'http://localhost:3050';
const els = {
  url: document.getElementById('current-url'),
  payload: document.getElementById('payload'),
  links: document.getElementById('links'),
  rlLimit: document.getElementById('rl-limit'),
  rlRemaining: document.getElementById('rl-remaining'),
  rlReset: document.getElementById('rl-reset'),
  reqId: document.getElementById('req-id'),
  health: document.getElementById('health-pill'),
  btnRoot: document.getElementById('btn-root'),
};

let preferredVersion = 'v1';

// ── Banner ──────────────────────────────────────────────────────────
(function banner() {
  const b = String.raw`
 ____   _    _   _ ____  ____      _    ____  _____
|  _ \ / \  | \ | |  _ \|  _ \    / \  |  _ \| ____|
| |_) / _ \ |  \| | | | | |_) |  / _ \ | | | |  _|
|  __/ ___ \| |\  | |_| |  _ <  / ___ \| |_| | |___
|_| /_/   \_\_| \_|____/|_| \_\/_/   \_\____/|_____|
`;
  console.log('%c' + b, 'color:#4f46e5;font-family:"Courier New",monospace;font-weight:700');
  console.log(
    '%c05 . weather-hateoas . vanilla HTML/CSS/JS . Express . CockroachDB',
    'color:#475569;font-family:Arial;font-size:12px;letter-spacing:.12em',
  );
})();

// ── Health polling ──────────────────────────────────────────────────
async function probeHealth() {
  try {
    const r = await fetch(`${BASE}/health/ready`);
    if (r.ok) setHealth('live');
    else setHealth('down');
  } catch { setHealth('down'); }
}
function setHealth(state) {
  els.health.className = 'pill ' + (state === 'live' ? 'pill-live' : state === 'down' ? 'pill-down' : 'pill-idle');
  els.health.innerHTML = '<span class="pill-dot"></span>' +
    (state === 'live' ? 'API live' : state === 'down' ? 'API offline' : 'checking');
}
probeHealth();
setInterval(probeHealth, 8000);

// ── Version switcher ───────────────────────────────────────────────
for (const btn of document.querySelectorAll('.version-btn')) {
  btn.addEventListener('click', () => {
    preferredVersion = btn.dataset.version;
    document.querySelectorAll('.version-btn').forEach((b) => b.classList.toggle('version-btn-active', b === btn));
  });
}

// ── Discovery ─────────────────────────────────────────────────────
async function fetchAndRender(url) {
  els.url.textContent = url;
  const headers = { Accept: 'application/json' };
  const res = await fetch(url.startsWith('http') ? url : BASE + url, { headers });

  // Show rate-limit headers from response.
  els.rlLimit.textContent = res.headers.get('RateLimit-Limit') ?? '--';
  els.rlRemaining.textContent = res.headers.get('RateLimit-Remaining') ?? '--';
  els.rlReset.textContent = res.headers.get('RateLimit-Reset') ?? '--';
  els.reqId.textContent = res.headers.get('X-Request-Id') ?? '--';

  let body;
  try { body = await res.json(); }
  catch { body = { _raw: await res.text() }; }

  els.payload.textContent = JSON.stringify(body, null, 2);
  renderLinks(body);
}

function collectLinks(node, prefix = '') {
  // Find any object literally named `_links` at any depth.
  const found = [];
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) {
    node.forEach((n, i) => found.push(...collectLinks(n, prefix + '[' + i + ']')));
    return found;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === '_links' && value && typeof value === 'object') {
      for (const [rel, link] of Object.entries(value)) {
        if (link && typeof link === 'object' && typeof link.href === 'string') {
          found.push({ rel, href: link.href, method: link.method ?? 'GET', source: prefix });
        }
      }
    } else if (typeof value === 'object') {
      found.push(...collectLinks(value, prefix ? prefix + '.' + key : key));
    }
  }
  return found;
}

function renderLinks(body) {
  const links = collectLinks(body);
  if (links.length === 0) {
    els.links.innerHTML = '<li class="link-placeholder">No <code>_links</code> in this response.</li>';
    return;
  }
  els.links.innerHTML = '';
  for (const link of links) {
    const li = document.createElement('li');
    li.className = 'link-row';
    li.innerHTML = `
      <span class="rel">${link.rel}</span>
      <span class="method">${link.method}</span>
      <span class="href" title="${link.href}">${link.href}</span>
    `;
    const btn = document.createElement('button');
    btn.className = 'secondary-btn';
    btn.textContent = 'follow';
    btn.addEventListener('click', () => {
      const target = preferLinkVersion(link.href);
      fetchAndRender(target).catch((err) => {
        els.payload.textContent = String(err);
      });
    });
    li.appendChild(btn);
    els.links.appendChild(li);
  }
}

/**
 * When the user selected a different version than the link suggests, swap
 * the version segment so we can compare v1 vs v2 by clicking the same rel.
 * This is the rare case where the client knows the URL structure.
 */
function preferLinkVersion(href) {
  if (preferredVersion === 'v1') return href.replace('/api/v2/', '/api/v1/');
  if (preferredVersion === 'v2') return href.replace('/api/v1/', '/api/v2/');
  return href;
}

els.btnRoot.addEventListener('click', () => {
  fetchAndRender('/').catch((err) => { els.payload.textContent = String(err); });
});

# vanilla_frontend_weather_hateoas

A **Level 3 RESTful client** built with **vanilla HTML / CSS / JavaScript**.
No framework, no bundler, no build step — deliberately. The whole point is
to show that a HATEOAS client only ever needs to know one URL (`/`) and can
discover everything else by walking `_links`.

> Companion backend: **`express_backend_weather_hateoas`**

---

## What this UI demonstrates

| Topic | Detail |
|---|---|
| HATEOAS navigation | The client enters at `/`, reads `_links`, and renders one button per link. Clicking a button follows the link and re-renders — no hardcoded URLs anywhere in the code |
| URL versioning | The same UI works against `v1` or `v2` because the next URL is always told by the server |
| Health pill | Polls `/health/ready` periodically; the dot turns green / red / amber based on the response |
| No build | Open `index.html` directly, or serve the folder with any static server. There is no `dist/` |
| Accessibility | Semantic markup · focus styles · button labels |
| Lightweight CSS | Hand-written tokens (no Tailwind, no UI kit) — every rule is in `styles.css` |

---

## Files

```
frontend/
├── index.html      Document shell, header, container divs
├── app.js          fetch + render the JSON payload, walk _links
└── styles.css      Tokens + layout + utility classes
```

That's it.

---

## Requirements

- A modern browser
- The companion backend running (default `http://localhost:3050`)

---

## Quick start

The simplest way:

```bash
# Any static server will do. Examples:
npx serve -l 5178                # Node
python -m http.server 5178       # Python
```

Then open `http://localhost:5178`.

You can also open `index.html` directly from the filesystem — but browsers
enforce stricter CORS rules on `file://`, so a static server is recommended.

By default the client calls `http://localhost:3050`. To point at a different
backend, set `window.__apiBase` before `app.js` loads (e.g. in a small inline
script in `index.html`).

---

## License

MIT — see `LICENSE`.

## Author

Paulo Andrade

# Zoho Analytics Navigator

A chat-style widget that guides users through Scimplify's SCM Dashboard in Zoho Analytics via a 3-level decision tree. No searching, no guessing — click three times and land on the right report.

---

## File structure

```
├── index.html          # Standalone page (no build step)
├── ZohoNavigator.jsx   # React component (main widget)
├── styles.css          # All styling — light/dark mode, responsive
├── analytics.js        # Click-tracking module
└── tree.json           # Decision tree — sole source of all URLs & labels
```

---

## Quick start (local)

A local HTTP server is required because `index.html` fetches `tree.json` via `fetch()`, which browsers block on `file://` URLs.

**Option A — Node (npx, no install)**
```bash
npx serve .
# opens at http://localhost:3000
```

**Option B — Python**
```bash
python3 -m http.server 8080
# opens at http://localhost:8080
```

**Option C — VS Code**
Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension, right-click `index.html` → *Open with Live Server*.

All five files (`index.html`, `ZohoNavigator.jsx`, `styles.css`, `analytics.js`, `tree.json`) must be in the same directory.

---

## Deployment

### Static hosting (recommended)

Drop the five files into any static host — Vercel, Netlify, AWS S3 + CloudFront, GitHub Pages, or an Nginx / Apache `public/` folder. No server-side runtime is needed.

```bash
# Netlify CLI example
netlify deploy --dir . --prod

# Vercel CLI example
vercel --prod
```

### Embed inside an existing page

Instead of using `index.html`, load the widget into your own page:

```html
<!-- 1. Stylesheet -->
<link rel="stylesheet" href="/path/to/styles.css" />

<!-- 2. React 18 + Babel (or use your existing React bundle) -->
<script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
<script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>

<!-- 3. Analytics + component -->
<script src="/path/to/analytics.js"></script>
<script type="text/babel" src="/path/to/ZohoNavigator.jsx" data-presets="react"></script>

<!-- 4. Mount point -->
<div id="zan-root"></div>

<!-- 5. Bootstrap -->
<script type="text/babel" data-presets="react">
  fetch('/path/to/tree.json')
    .then(r => r.json())
    .then(data => {
      ReactDOM.createRoot(document.getElementById('zan-root'))
        .render(React.createElement(window.ZohoNavigator, { treeData: data }));
    });
</script>
```

### Use inside a React project (with a bundler)

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import ZohoNavigator from './ZohoNavigator.jsx';
import treeData from './tree.json';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root'))
  .render(<ZohoNavigator treeData={treeData} />);
```

> The component uses `const { useState, useEffect, useRef, useCallback } = React;`
> at the top of the file. For bundler use, change this to:
> `import React, { useState, useEffect, useRef, useCallback } from 'react';`

---

## Analytics integration

`analytics.js` fires four events. Every event is logged to the console **and** forwarded to whatever `window.getAnalytics()` returns (if present).

| Event | When | Key payload fields |
|---|---|---|
| `node_selected` | User clicks a menu option | `nodeId`, `label`, `depth`, `code` |
| `leaf_opened` | A leaf report card is shown | `nodeId`, `label`, `url`, `tags` |
| `back_clicked` | Back button pressed | `fromNodeId`, `depth` |
| `start_over` | Start Over button pressed | — |

**Connecting your analytics provider:**

```js
// Segment example
window.getAnalytics = () => window.analytics;

// Custom example
window.getAnalytics = () => ({
  track(eventName, payload) {
    myTracker.send(eventName, payload);
  }
});
```

If `window.getAnalytics` is absent or throws, the widget continues normally — analytics failures never break the UI.

---

## Updating the tree

`tree.json` is the single source of truth for all navigation labels and report URLs. No code changes are needed when adding or editing reports — only `tree.json` needs updating.

**Node types:**

```jsonc
// Branch node — has options, no url
"po": {
  "bot": "Bot message shown at this level",
  "options": [
    { "label": "...", "sub": "...", "icon": "#HEX", "code": "XX", "next": "node_id" }
  ]
}

// Leaf node — has url, no options
"po_counts_total": {
  "bot": "Description of this report",
  "link": "Display name of the report",
  "url":  "https://analytics.zoho.in/workspace/.../view/...",
  "tags": ["Purchase", "KPI"]
}
```

**Rules:**
- Every `next` value must match an existing node key.
- All `url` values must point to `analytics.zoho.in`.
- Max supported depth is 3 levels below root (root → L1 → L2 → leaf).

---

## Customisation

All visual tokens are CSS custom properties in `styles.css`. Override them in your own stylesheet — no need to edit `styles.css` directly.

```css
/* Example: change brand colour and widget width */
:root {
  --zan-navy:      #1a1a2e;
  --zan-teal:      #e94560;
  --zan-blue:      #0f3460;
}

.zan-widget {
  max-width: 480px;
}
```

**Dark mode** is automatic via `prefers-color-scheme: dark`. To force a specific mode, add a `data-theme` attribute and override the variables:

```css
[data-theme="dark"]  { /* paste dark-mode var block here */ }
[data-theme="light"] { /* paste light-mode var block here */ }
```

---

## Browser support

| Browser | Minimum version |
|---|---|
| Chrome / Edge | 90+ |
| Firefox | 88+ |
| Safari | 14+ |
| Mobile Chrome / Safari | iOS 14+, Android 10+ |

Reduced-motion users (`prefers-reduced-motion: reduce`) see no animations — all transitions are disabled via a CSS media query.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Blank page, console shows CORS error | Opened via `file://` | Use a local HTTP server (see Quick start) |
| "ZohoNavigator failed to load" | Babel CDN blocked or JSX syntax error | Check network tab; ensure all 5 files are served from same origin |
| "Could not load navigation data" | `tree.json` not found or invalid JSON | Confirm `tree.json` is in the same directory and valid JSON |
| Links open in same tab | Browser popup blocker | Allow popups for the domain, or remove `target="_blank"` from `LeafCard` |
| Analytics not firing | `window.getAnalytics` not defined | Assign it before the widget mounts (see Analytics section) |

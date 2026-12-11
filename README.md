# JSONLint Web

A browser-based JSON and JSONC validator, formatter, and minifier powered by
[`@jsonlint/core`](https://github.com/toddynho/jsonlint-core). Input stays in the
browser; the app does not upload documents or require a backend.

## Run locally

```sh
npm install
npm run dev
```

## Deploy to Netlify

Import this repository in Netlify. The included `netlify.toml` configures the
build command (`npm run build`), Node.js 20, and the `dist` publish directory.
Every push to `main` will trigger a deploy.

After the first deploy, add `rbac.space` and `www.rbac.space` under **Domain
management → Domains** in the Netlify site settings. Follow the DNS records
Netlify shows for the site, adding them in Namecheap under **Domain List →
Manage → Advanced DNS**. Remove conflicting parking/redirect records, then set
the preferred hostname and enable HTTPS in Netlify. DNS and certificate
provisioning can take some time.

## Features

- Live diagnostics for strict JSON or JSONC
- Duplicate-key warning, error, or allow modes
- Configurable maximum nesting depth
- Error locations, related duplicate-key locations, and fix hints
- Format, minify, copy, and open local JSON files
- Responsive layout; no account or server-side processing required

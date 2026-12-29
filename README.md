# ishoweditz sensi

Free Fire & Free Fire MAX sensitivity generator (0–200 scale) featuring **792 mobile models across 23 brands**, custom phone mode, **RAM & Storage** selectors, and dedicated **Short Range**, **Mid Range**, and **Long Range** sensitivity combos.

Pure static HTML / CSS / JavaScript — zero build step required, works everywhere!

## Included Publish Configs
- `index.html`, `styles.css`, `phones.js`, `engine.js`, `app.js`, `favicon.svg`
- `site.webmanifest` (PWA / Add to Home Screen support)
- `robots.txt` (SEO crawlable)
- `vercel.json` (Vercel headers & caching)
- `netlify.toml` (Netlify config & caching)
- `_headers` (Cloudflare Pages / Netlify headers)

## How to Publish Online (Free)

### Option 1 — Netlify Drop (Easiest, ~1 minute, no account setup CLI needed)
1. Go to https://app.netlify.com/drop
2. Drag & drop the **folder** `apexsensi-web` (or unzip `ishoweditz-sensi-publish.zip` first and drag the folder).
3. You instantly get a live `https://...netlify.app` link you can share on YouTube/Instagram/WhatsApp!
4. Optional: Rename the site URL (e.g. `ishoweditz-sensi.netlify.app`) in **Site configuration → Change site name**.

### Option 2 — Cloudflare Pages (Fast global CDN, free)
1. Go to https://dash.cloudflare.com/ → **Workers & Pages → Create → Pages → Upload assets**.
2. Name the project `ishoweditz-sensi`.
3. Upload `ishoweditz-sensi-publish.zip` (or the project folder) and click **Deploy site**.

### Option 3 — Vercel
1. Connect a GitHub repo containing these files at https://vercel.com/new (or run `npx vercel` inside this folder if you have Node.js).
2. Click **Deploy** — `vercel.json` is already configured automatically!

### Option 4 — GitHub Pages
1. Create a new public repo named `ishoweditz-sensi` on GitHub and upload all files.
2. Open **Settings → Pages → Build and deployment → Deploy from branch (`main` / root)**.
3. Your site goes live at `https://<your-username>.github.io/ishoweditz-sensi/`.

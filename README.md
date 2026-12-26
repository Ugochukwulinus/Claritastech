# Claritas Technology Limited website

Static multi-page site (hash-routed single page) for Claritas Technology Limited, RC 9861806.
No build step. Open `index.html`, or serve the folder with any static host (GitHub Pages, Netlify, Vercel).

- `index.html`: page structure, theme tokens, structured data (JSON-LD) and FAQ
- `css/styles.css`, `js/*.js`: styles and behaviour (router, calculator, story scroll, touch panel, product cards)
- `img/`, `vid/`, `seq/`, `logo/`: Claritas photos, clips, story frames and logo
- `robots.txt`, `sitemap.xml`, `llms.txt`: put these at the domain root when deploying to claritastechnology.com.ng

Fonts load from Google Fonts. Contact: WhatsApp +234 903 091 1365, phone +234 902 927 5570.

## Deploying to claritastechnology.com.ng (read this first)

`index.html` in this folder is written for the Claude artifact host, which adds the page wrapper (doctype, lang, charset) itself. For a real host, build the deployable copy:

    python3 build_deploy.py ./dist      # run from the folder that contains build_deploy.py

Upload the contents of `dist/` to Netlify, Cloudflare Pages, Vercel or any static host. The build adds the doctype, `lang`, charset, canonical URL, an absolute social-preview image and a corrected sitemap, and writes `_headers` (Netlify / Cloudflare Pages) and `vercel.json` with a strict Content-Security-Policy, security headers and long-lived caching for images and video.

GitHub Pages cannot send custom headers, so put Cloudflare (free plan) in front of it if you use GitHub Pages.

If you later connect a real AI endpoint for the assistant, add its origin to `connect-src` in the CSP.

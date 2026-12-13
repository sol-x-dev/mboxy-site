# MboxY site

Static pages for GitHub Pages. No build step, no trackers, no external fonts or scripts.

Files: index.html, privacy.html, terms.html, 404.html, assets/ (style.css, app.js, icons, fonts/Sora with its OFL licence), .nojekyll, robots.txt

## Publish
1. Create a PUBLIC repo named `mboxy-site` and upload everything in this folder to the repo root.
2. Repo Settings > Pages > Source: "Deploy from a branch", Branch: main, folder: / (root). Save.
3. After a minute the site is at https://<your-github-username>.github.io/mboxy-site/
4. Privacy policy link for Play Console: https://<your-github-username>.github.io/mboxy-site/privacy.html

## Change the support email
The address soldev.support@gmail.com appears in index.html, privacy.html, terms.html and 404.html. Use find and replace across all four.

## Before you publish
Read privacy.html and terms.html once. They are drafts written to match what the app does today. Re-check them whenever the app changes (for example when purchases are added).

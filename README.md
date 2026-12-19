# Nalla Naal: Tamil Calendar — website (calendar.mathuraone.com)

The same app as the Android version, running in the browser. It works offline after the first visit and can be installed to the home screen.

## Publish with GitHub Pages
1. Create a new public repository on GitHub, e.g. `nalla-naal-web`.
2. Upload everything in this folder to the repository root (drag and drop on github.com, or `git push`). Keep the `CNAME` and `.nojekyll` files.
3. Repository › Settings › Pages › Source: "Deploy from a branch" › Branch: `main` / root › Save.
4. At your domain provider (where mathuraone.com is managed) add a DNS record:
   `CNAME  calendar  →  <your-github-username>.github.io`
5. Back in Settings › Pages, set Custom domain to `calendar.mathuraone.com`, wait for the check, then tick **Enforce HTTPS**.

## Updating
Upload the changed files, and raise `VERSION` in `sw.js` (e.g. `nn-1.0.1`) so visitors get the new version.

## Notes
- No ads and no in-app purchases on the website; the home page shows a "Get the app" card linking to Google Play (link in `js/config.js`).
- `privacy.html` is the privacy policy for Play Console — add your contact email before publishing.
- Colours live only in `css/theme.css`.

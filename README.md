# Extension Sentinel

Extension Sentinel is a deep-learning-themed cybersecurity project prototype for malicious browser extension detection. It includes:

- A Netlify-ready website in `site/`
- A Firefox WebExtension in `firefox-extension/`
- A security audit script in `scripts/security-audit.js`

## Suggested Names

- Extension Sentinel
- Add-on Shield
- GuardFox
- PlugInSight
- SafeAddon AI
- BrowserGuard DL
- ExtVerify
- AddonRisk Radar

## Website Workflow

1. Deploy `site/` to Netlify.
2. Open the website.
3. Paste a browser extension URL, such as a Mozilla Add-ons listing.
4. The site validates the URL, requests Mozilla Add-ons metadata through a Netlify Function when possible, and returns a risk verdict.

The website does not claim that an extension is guaranteed safe. It gives a risk score based on metadata, risky permissions, reputation signals, and URL quality.

## Firefox Extension Workflow

1. Open Firefox and go to `about:debugging#/runtime/this-firefox`.
2. Select `Load Temporary Add-on`.
3. Choose `firefox-extension/manifest.json`.
4. Pin the Extension Sentinel toolbar button manually from Firefox's extensions menu.
5. Visit a Mozilla Add-ons extension page.
6. Click the pinned toolbar icon or read the injected warning banner.

Firefox does not allow an extension to force itself to be pinned. The extension is configured as a toolbar action so the user can pin it.

## Security Audit and Patches

Run the security audit:

```bash
npm run audit
```

Start the local website and function together:

```bash
npm run serve
```

Security controls included:

- Strict Netlify security headers
- Content Security Policy without remote scripts
- URL length limits
- HTTPS-only metadata function
- Escaped scan output
- Narrow Firefox host permissions
- No `eval`
- Read-only extension behavior

## Netlify Deploy

Use `site` as the Netlify base directory. The `site/netlify.toml` file sets:

- `publish = "public"`
- `functions = "netlify/functions"`

## Project Limitation

This is a prototype suitable for an academic or final-year project. A production deep learning system would add trained model inference, feature extraction from signed extension packages, publisher reputation history, and sandboxed dynamic analysis.

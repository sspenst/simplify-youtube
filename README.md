<p align="center">
  <img src="src/img/icon-48.png" alt="Simplify YouTube" />
</p>
<h1 align="center">
  Simplify YouTube
</h1>

### Hide features you don't use
- Guide
- Home
- Shorts
- You
- Subscriptions
- More
- Footer
- Voice search
- Create
- Filter buttons
- Breaking news
- Subscriptions latest
- Comments
- Related

## Permissions and page loading

The extension requests only `storage`. Its content script runs automatically on
`https://www.youtube.com/*` and uses shared local preferences across tabs. YouTube
page access is still necessary, and Chrome Web Store may still show a host-access
review warning for the content-script match pattern.

Chrome injects `content.css` before the page DOM is constructed. The content script
starts at `document_start`, reads saved preferences, and enables the relevant CSS
rules with one attribute on the document root. Storage reads are asynchronous, so
this minimizes startup delay without guaranteeing that preferences are applied
before the first paint. No service worker or programmatic CSS injection is needed.

## Development

Requires Node.js 22.18.0 or newer. Run `npm ci` to install dependencies.

- `npm run build` checks types and builds the extension into `dist`, then exits.
- `npm run dev` checks types and watches for changes, rebuilding into `dist`.
- `npm outdated` checks for dependency updates; `npm update` installs updates within the declared version ranges. Major upgrades need an explicit version change and a compatibility check.

Webpack handles TypeScript and CSS directly. PostCSS runs Tailwind for the popup,
and Webpack emits `popup.css`, which the popup loads as a stylesheet.

## Documentation

### `css/`

- One CSS file exists for each preference in `popup.html`
- Webpack combines the files into `content.css`, with each selector scoped to its preference flag

### `content.ts`

- Content scripts monitor the stored preferences with `chrome.storage.onChanged.addListener`
- Each tab updates one document-root attribute to apply preference changes
- JavaScript is executed to update the DOM when CSS is not enough

### `prefs.ts`

- The default set of preferences

### `popup.ts`

- The popup allows you to view and update your preferences
- Preferences are stored globally with `chrome.storage.local.set`

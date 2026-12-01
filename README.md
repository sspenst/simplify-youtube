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
- Subscriptions
- Channels
- You
- Your channel
- History
- Playlists
- Watch later
- Liked videos
- Your videos
- Clips
- More from YouTube
- Explore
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

- `npm run build` checks types and builds the extension into `dist`, then exits.
- `npm run dev` checks types and watches for changes, rebuilding into `dist`.

## Documentation

### `css/`

- One CSS file exists for each preference in `popup.html`
- Webpack combines the files into `content.css`, with each selector scoped to its preference flag

### `content.ts`

- Content scripts monitor the stored preferences with `chrome.storage.onChanged.addListener`
- Each tab updates one document-root attribute to apply preference changes, including conditional border rules
- JavaScript is executed to update the DOM when CSS is not enough

### `prefs.ts`

- The default set of preferences

### `popup.ts`

- The popup allows you to view and update your preferences
- Preferences are stored globally with `chrome.storage.local.set`

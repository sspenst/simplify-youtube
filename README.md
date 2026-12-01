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

## Development

Use Node.js 22.22.3+, 24.15.0+, or 26+ (the versions supported by cssnano 9).

- `npm ci` installs dependencies.
- `npm run build` checks types, builds the extension into `dist/`, and watches for changes.
- `npm run build -- --no-watch` checks types and builds once.
- `npm run typecheck` checks types without emitting JavaScript. Use `npm run typecheck -- --watch` in a separate terminal for continuous type checking while webpack watches.

Webpack's native TypeScript support only removes types; it does not check types or downlevel JavaScript. The source targets ES2020 for modern Chrome, and `erasableSyntaxOnly` prevents syntax such as enums that needs TypeScript code generation. The CSS loaders and static asset copying are unchanged; cssnano is currently not enabled in the PostCSS configuration.

## Documentation

### `css/`

- One CSS file exists for each preference in `popup.html`

### `background.ts`

- The service worker listens for messages from content scripts and inserts or removes CSS files as needed

### `content.ts`

- Content scripts monitor the stored preferences with `chrome.storage.onChanged.addListener`
- When preferences are updated, a message is sent to the background worker from each content script
- JavaScript is executed to update the DOM when CSS is not enough

### `prefs.ts`

- The default set of preferences

### `popup.ts`

- The popup allows you to view and update your preferences
- Preferences are stored globally with `chrome.storage.local.set`

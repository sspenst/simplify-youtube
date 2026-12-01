const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const postcss = require('postcss');

// Exercise the shipped bundle with separate tab contexts and shared extension storage.
// Build first: npm run build -- --no-watch
const dist = path.resolve(__dirname, '../dist');
const bundle = fs.readFileSync(path.join(dist, 'content.bundle.js'), 'utf8');

function createStorage(initial = {}) {
  const data = { ...initial };
  const listeners = [];

  return {
    data,
    listeners,
    update(key, value, area = 'local') {
      data[key] = value;
      for (const listener of listeners) {
        listener({ [key]: { newValue: value } }, area);
      }
    },
  };
}

function createTab(storage, { rootExists = true, logoExists = true } = {}) {
  const attributes = new Map();
  const root = {
    setAttribute: (key, value) => attributes.set(key, value),
    getAttribute: (key) => attributes.get(key) ?? null,
  };
  const originalClick = () => {};
  const logo = { onclick: originalClick };
  const links = { shorts: { click() {} }, subscriptions: { click() {} } };
  let currentLogo = logoExists ? logo : null;
  let completeRead;
  let keys;
  const observers = [];
  const document = {
    documentElement: rootExists ? root : null,
    querySelector(selector) {
      if (selector === "a[id='logo']") return currentLogo;
      if (selector === "a[title='Shorts']") return links.shorts;
      if (selector === "a[href='/feed/subscriptions']") return links.subscriptions;
      return null;
    },
  };

  vm.runInNewContext(bundle, {
    document,
    window: { location: {} },
    chrome: {
      storage: {
        local: {
          get(requestedKeys, callback) {
            keys = requestedKeys;
            const snapshot = { ...storage.data };
            completeRead = () => callback(snapshot);
          },
        },
        onChanged: { addListener: (listener) => storage.listeners.push(listener) },
      },
    },
    MutationObserver: class {
      constructor(callback) { this.callback = callback; }
      observe() { observers.push(this); }
      disconnect() { observers.splice(observers.indexOf(this), 1); }
    },
  });

  return {
    keys,
    logo,
    links,
    originalClick,
    observers,
    completeRead: () => completeRead(),
    flags: () => new Set((attributes.get('data-simplify-youtube-hidden') ?? '').split(' ').filter(Boolean)),
    addPageElements() {
      document.documentElement = root;
      currentLogo = logo;
      for (const observer of [...observers]) observer.callback();
    },
  };
}

test('shipped manifest requests storage only and restricts automatic injection to YouTube', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.background, undefined);
  assert.deepEqual(manifest.content_scripts[0].matches, ['https://www.youtube.com/*']);
  assert.equal(manifest.content_scripts[0].run_at, 'document_start');
  assert.equal(fs.existsSync(path.join(dist, 'background.bundle.js')), false);

  const css = postcss.parse(fs.readFileSync(path.join(dist, 'content.css'), 'utf8'));
  css.walkRules((rule) => {
    for (const selector of rule.selectors) {
      assert.match(selector, /^:where\(html\[data-simplify-youtube-hidden~="[a-z-]+"\]\) /);
    }
  });
});

test('saved settings and live changes apply across tabs, including newly opened tabs', () => {
  const storage = createStorage({ comments: false });
  const first = createTab(storage);
  const second = createTab(storage);
  first.completeRead();
  second.completeRead();
  assert.ok(first.flags().has('comments'));
  assert.deepEqual(first.flags(), second.flags());

  for (const key of first.keys) {
    storage.update(key, false);
    assert.ok(first.flags().has(key), key);
    assert.deepEqual(first.flags(), second.flags());
    storage.update(key, true);
    assert.ok(!first.flags().has(key), key);
  }

  storage.update('comments', false);
  const third = createTab(storage);
  third.completeRead();
  assert.deepEqual(third.flags(), first.flags());
  storage.update('comments', undefined);
  assert.equal(first.flags().size, 0);
  assert.deepEqual(first.flags(), third.flags());
});

test('conditional section rules recalculate and revert with global preferences', () => {
  const storage = createStorage({ footer: false, home: false, shorts: false });
  const tab = createTab(storage);
  tab.completeRead();
  assert.ok(tab.flags().has('home-shorts'));
  assert.ok(tab.flags().has('explore-more-border'));
  storage.update('more', false);
  assert.ok(tab.flags().has('explore-border'));
  assert.ok(!tab.flags().has('explore-more-border'));
  storage.update('explore', false);
  assert.ok(tab.flags().has('you-border'));
  storage.update('footer', true);
  assert.ok(!tab.flags().has('you-border'));
  storage.update('shorts', true);
  assert.ok(!tab.flags().has('home-shorts'));
});

test('a live change during the initial storage read wins over the old snapshot', () => {
  const storage = createStorage({ comments: true });
  const tab = createTab(storage);
  storage.update('comments', false);
  tab.completeRead();
  assert.ok(tab.flags().has('comments'));
  storage.update('comments', true, 'sync');
  assert.ok(tab.flags().has('comments'));
});

test('early startup waits for page elements and retains logo behavior', () => {
  const storage = createStorage({ home: false });
  const tab = createTab(storage, { rootExists: false, logoExists: false });
  tab.completeRead();
  assert.equal(tab.observers.length, 1);
  tab.addPageElements();
  assert.ok(tab.flags().has('home'));
  assert.equal(tab.observers.length, 0);

  let clicks = 0;
  tab.links.shorts.click = () => clicks++;
  tab.logo.onclick({ preventDefault() {}, stopPropagation() {} });
  assert.equal(clicks, 1);
  storage.update('home', true);
  assert.equal(tab.logo.onclick, tab.originalClick);
});

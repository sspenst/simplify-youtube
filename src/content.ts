import { getDefaultPreferences, calculateDynamicPreferences } from './prefs';

const prefs: Record<string, boolean> = getDefaultPreferences();
let initialized = false;
const pendingUpdates: Record<string, boolean> = {};

function applyPreferences() {
  if (!document.documentElement) {
    return;
  }

  const allPrefs = { ...prefs, ...calculateDynamicPreferences(prefs) };
  const hidden = Object.keys(allPrefs).filter((key) => !allPrefs[key]).join(' ');

  // Chrome has already injected the CSS. Enable all matching rules together.
  if (document.documentElement.getAttribute('data-simplify-youtube-hidden') !== hidden) {
    document.documentElement.setAttribute('data-simplify-youtube-hidden', hidden);
  }
}

let originalLogoOnclick: ((this: GlobalEventHandlers, ev: PointerEvent) => any) | null | undefined = undefined;

function getLogoOnclick() {
  // don't return anything until we have set the originalLogoOnclick
  if (originalLogoOnclick === undefined) {
    return null;
  }

  if (prefs.home) {
    return originalLogoOnclick;
  }

  if (prefs.shorts) {
    return (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const a = document.querySelector("a[title='Shorts']") as HTMLAnchorElement | null;

      if (a) {
        a.click();
      } else {
        // shorts link may not be available if we haven't opened the guide yet
        window.location.href = "/shorts";
      }
    };
  }

  if (prefs.subscriptions) {
    return (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const a = document.querySelector("a[href='/feed/subscriptions']") as HTMLAnchorElement | null;

      if (a) {
        a.click();
      } else {
        // subscriptions link may not be available if we haven't opened the guide yet
        window.location.href = "/feed/subscriptions";
      }
    };
  }

  return originalLogoOnclick;
}

function clean() {
  // need to specify the class because there are multiple elements with this id
  const logo = document.querySelector("a[id='logo']") as HTMLAnchorElement | null;

  if (logo) {
    if (originalLogoOnclick === undefined) {
      originalLogoOnclick = logo.onclick;
    }

    logo.onclick = getLogoOnclick();

    return true;
  }

  return false;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') {
    return;
  }

  for (const key in prefs) {
    if (key in changes) {
      const value = changes[key].newValue;
      const preference = typeof value === 'boolean' ? value : getDefaultPreferences()[key];

      prefs[key] = preference;

      if (!initialized) {
        pendingUpdates[key] = preference;
      }
    }
  }

  if (initialized) {
    applyPreferences();
    clean();
  }
});

chrome.storage.local.get(Object.keys(prefs), (data) => {
  for (const key in prefs) {
    if (typeof data[key] === 'boolean') {
      prefs[key] = data[key];
    }
  }

  // Changes received during the initial read must win over its older snapshot.
  Object.assign(prefs, pendingUpdates);
  initialized = true;

  applyPreferences();

  // At document_start, YouTube's logo (or even the root element) may not exist yet.
  if (!clean()) {
    const observer = new MutationObserver(() => {
      applyPreferences();

      if (clean()) {
        observer.disconnect();
      }
    });

    observer.observe(document, { childList: true, subtree: true });
  }
});

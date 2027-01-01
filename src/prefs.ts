// Preference CSS files with their default visible state
export const CSS_FILES: Record<string, boolean> = {
  guide: true,
  home: true,
  shorts: true,
  you: true,
  subscriptions: true,
  more: true,
  footer: true,
  voice: true,
  create: true,
  'filter-buttons': true,
  news: true,
  'subscriptions-latest': true,
  comments: true,
  related: true,
};

// Get all CSS files that should be enabled by default
export function getDefaultPreferences(): Record<string, boolean> {
  return { ...CSS_FILES };
}

/**
 * Shared Theme Manager for DSA Visualizations
 * Persists user preference in localStorage and updates icon/label states.
 */
const THEME_STORAGE_KEY = 'dsa_viz_theme';

export function getPreferredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage restriction
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

export function applyTheme(theme) {
  const normalized = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', normalized);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage restriction
  }
  const toggleBtns = document.querySelectorAll('[data-theme-toggle]');
  toggleBtns.forEach((btn) => {
    btn.setAttribute('aria-pressed', normalized === 'light' ? 'true' : 'false');
    btn.setAttribute('title', normalized === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    const label = btn.querySelector('[data-theme-label]');
    if (label) {
      label.textContent = normalized === 'light' ? 'Light' : 'Dark';
    }
    const icon = btn.querySelector('[data-theme-icon]');
    if (icon) {
      icon.textContent = normalized === 'light' ? '☀️' : '🌙';
    }
  });
}

export function initThemeToggle() {
  applyTheme(getPreferredTheme());
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  });
}

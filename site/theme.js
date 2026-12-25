// Light or dark: follows the device until the visitor presses a [data-theme-switch] button. Runs in the head, so the page never flashes. Also built into the 3D page.
(() => {
  const root = document.documentElement, device = matchMedia('(prefers-color-scheme: dark)'), KEY = 'hms-theme';
  let choice = null; try { choice = localStorage.getItem(KEY); } catch { /* storage is closed: the choice lasts for this visit */ }
  const label = () => document.querySelectorAll('[data-theme-switch]').forEach((b) => { b.title = root.dataset.theme === 'dark' ? 'Use light colours' : 'Use dark colours'; b.setAttribute('aria-label', b.title); });
  const apply = () => { root.dataset.theme = choice === 'dark' || choice === 'light' ? choice : device.matches ? 'dark' : 'light'; label(); dispatchEvent(new Event('themechange')); };
  apply(); addEventListener('DOMContentLoaded', label); device.addEventListener('change', apply);
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { choice = e.newValue; apply(); } });   // the 3D frame and other tabs follow
  addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-theme-switch]')) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'; choice = next === (device.matches ? 'dark' : 'light') ? null : next;
    try { if (choice) localStorage.setItem(KEY, choice); else localStorage.removeItem(KEY); } catch { /* as above */ }
    apply();
  });
})();

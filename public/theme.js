// Runs before the page draws, so dark mode never flashes white first.
// The switch in the header lives in src/shared/lib/theme.ts and uses the same key.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('storyloop.theme');
  } catch {
    // Storage is blocked: follow the device setting.
  }
  var dark = saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (dark) document.querySelector('meta[name="theme-color"]').setAttribute('content', '#0d1428');
})();

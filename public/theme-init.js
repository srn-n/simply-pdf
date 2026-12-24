// Sets the theme and motion before first paint so there is no flash. Mirrors src/lib/store.ts.
try {
  var s = JSON.parse(localStorage.getItem('simply-pdf:settings') || '{}');
  var legacy = { light: 'paper', manila: 'paper', legal: 'paper', tracing: 'paper', dark: 'midnight', carbon: 'midnight', darkroom: 'burgundy', slate: 'olive' };
  var t = legacy[s.theme] || s.theme;
  if (['paper', 'lavender', 'midnight', 'burgundy', 'mocha', 'olive'].indexOf(t) < 0) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'paper';
  var m = s.motion || 'full';
  if (m === 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches) m = 'off';
  var r = document.documentElement;
  r.dataset.theme = t;
  r.dataset.scheme = t === 'paper' ? 'light' : 'dark';
  r.dataset.motion = m;
  // Paint the theme colour before the stylesheet arrives, so the very first
  // frame is never the wrong colour. Same values as THEMES in src/lib/store.ts.
  var bg = { paper: '#ebecee', lavender: '#352e46', midnight: '#303d59', burgundy: '#421b29', mocha: '#60433d', olive: '#65745a' }[t];
  r.style.backgroundColor = bg;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', bg);
} catch (e) {}

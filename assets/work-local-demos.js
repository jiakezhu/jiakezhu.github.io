/* The public portfolio never contacts loopback or exposes private app links. */
(() => {
  if (location.protocol !== 'http:' || !['127.0.0.1','localhost'].includes(location.hostname)) return;
  const links = document.querySelectorAll('#projects [data-local-demo]');
  if (!links.length) return;
  const demoOrigin = raw => {
    if (typeof raw !== 'string') return null;
    try {
      const u = new URL(raw);
      if (u.protocol !== 'http:' || u.hostname !== '127.0.0.1' ||
          Number(u.port) < 1024 || u.pathname !== '/' || u.search || u.hash ||
          u.username || u.password || u.origin === location.origin) return null;
      return u.href;
    } catch { return null; }
  };
  fetch('portfolio-demo.local.json', {cache:'no-store',credentials:'omit',redirect:'error'})
    .then(response => response.ok ? response.json() : null)
    .then(local => {
      if (!local || typeof local !== 'object') return;
      for (const link of links) {
        const id = link.dataset.localDemo;
        const href = Object.hasOwn(local,id) && demoOrigin(local[id]);
        if (!href) continue;
        // Start the Media Outpost preview where the portfolio screenshot was taken.
        link.href = id === 'media-outpost' ? new URL('#observe/all', href).href : href;
        link.hidden = false;
        const state = link.parentElement.querySelector('[data-demo-state]');
        if (state) state.hidden = true;
      }
    })
    .catch(() => { /* No demo runner: retain the explicit non-public label. */ });
})();

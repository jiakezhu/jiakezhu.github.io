/* Let the intro own startup bandwidth; enhance the already-visible homepage afterwards. */
(() => {
  const base = new URL('.', document.currentScript.src);
  const afterIntro = callback => window.JIAKE_HOME_BOOT ? window.JIAKE_HOME_BOOT.afterIntro(callback) : callback();
  function loadScript(file, ordered = true) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(file, base).href;
      script.async = !ordered;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Unable to load ' + file));
      document.head.append(script);
    });
  }
  async function openNotesEntries() {
    const preview = location.protocol === 'file:' ||
      (location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(location.hostname));
    if (!preview) {
      if (location.protocol !== 'https:') return;
      const response = await fetch(new URL('guestbook-service.json', base), {
        cache: 'no-store', credentials: 'omit', redirect: 'error'
      });
      if (!response.ok) return;
      const { api } = await response.json();
      if (typeof api !== 'string' || !api) return;
      const url = new URL(api);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return;
    }
    document.querySelectorAll('[data-guestbook-gated]').forEach(entry => { entry.hidden = false; });
    // The invitation waits for the intro, not for the animated backgrounds.
    afterIntro(() => loadScript('spider-post.js?v=4', false).catch(error => console.warn(error.message)));
  }
  openNotesEntries().catch(() => { /* No usable configuration: leave the public entries hidden. */ });
  afterIntro(() => {
    // async=false preserves dependency order while the downloads run in parallel.
    Promise.all([
      'hero-desk-motion.js?v=3', 'hero-desk.js?v=10',
      'sunflower-envelope.js', 'verse-figure.js?v=5', 'verse-city.js?v=2',
      'hero-mobile-skyline.js?v=1', 'hero-scene.js?v=12'
    ].map(loadScript)).catch(error => console.warn(error.message));
  });

  const journey = document.getElementById('journey');
  if (!journey) return;
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    afterIntro(() => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = new URL('vendor/leaflet.css', base).href;
      document.head.append(stylesheet);
      Promise.all(['vendor/leaflet.js', 'journey.js?v=25'].map(loadScript))
        .catch(error => console.warn(error.message));
    });
  }, { rootMargin: '400px' });
  observer.observe(journey);
})();

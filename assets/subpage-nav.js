(() => {
  const root = document.documentElement;
  const read = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const locales = ['en','zh','fr','es'];
  const requested = new URLSearchParams(location.search).get('lang');
  const saved = read('jiake-language');
  root.lang = locales.includes(requested) ? requested : locales.includes(saved) ? saved : 'en';
  const theme = value => { root.dataset.theme = value === 'light' ? 'light' : 'dark'; };
  theme(read('jiake-theme'));
  document.addEventListener('DOMContentLoaded', () => {
    const tools = document.querySelector('#nav .nav-tools');
    if (!tools) return;
    const button = document.createElement('button');
    button.className = 'theme-toggle';
    button.type = 'button';
    function refresh() {
      const light = root.dataset.theme === 'light';
      button.textContent = light ? '☾' : '☀';
      button.setAttribute('aria-label', light ? '切换深色主题 / Dark theme' : '切换浅色主题 / Light theme');
      button.title = light ? '深色 / Dark' : '浅色 / Light';
    }
    button.addEventListener('click', () => {
      theme(root.dataset.theme === 'light' ? 'dark' : 'light');
      try { localStorage.setItem('jiake-theme', root.dataset.theme); } catch {}
      refresh();
    });
    window.addEventListener('storage', event => {
      if (event.key === 'jiake-theme') { theme(event.newValue); refresh(); }
    });
    document.querySelector('#nav [aria-current="page"]')?.addEventListener('click', event => event.preventDefault());
    tools.append(button);
    refresh();
  });
})();

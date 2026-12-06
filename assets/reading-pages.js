(() => {
  const supported = ['en','zh','fr','es'];
  const buttons = [...document.querySelectorAll('[data-language]')];
  const copy = window.STORY_I18N || {};
  function setLanguage(language) {
    if (!supported.includes(language)) language = 'en';
    document.documentElement.lang = language;
    document.title = (copy[language]?.storyName || '我的故事') + ' · Jiake Zhu';
    document.querySelectorAll('[data-lang]').forEach(element => element.classList.toggle('show',element.dataset.lang === language));
    document.querySelectorAll('.il').forEach(element => element.classList.toggle('show',element.classList.contains(language)));
    buttons.forEach(button => {
      const selected = button.dataset.language === language;
      button.setAttribute('aria-pressed',String(selected));
      button.classList.toggle('active',selected);
    });
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const value = copy[language]?.[element.dataset.i18n];
      if (value) element.textContent = value;
    });
    for(const [attribute,key] of [['aria-label','i18nAria'],['alt','i18nAlt']]) {
      document.querySelectorAll(attribute==='alt'?'[data-i18n-alt]':'[data-i18n-aria]').forEach(element=>{
        const value=copy[language]?.[element.dataset[key]];
        if(value) element.setAttribute(attribute,value);
      });
    }
    const search = document.getElementById('journal-search');
    if (search && copy[language]) {
      search.placeholder = copy[language].searchPlaceholder;
      search.setAttribute('aria-label',copy[language].searchLabel);
    }
    const posts = window.STORY_POST_TRANSLATIONS || {};
    document.querySelectorAll('.journal-card').forEach(card => {
      const original = posts[card.id.replace('post-','')];
      const translation = original?.[language] || original?.zh;
      if (!translation) return;
      card.querySelector('h3').textContent = translation[0];
      card.querySelector('p').textContent = translation[1];
      card.querySelectorAll('.journal-tags span').forEach(tag => {
        if (!tag.dataset.original) tag.dataset.original = tag.textContent.replace(/^#\s*/, '');
        tag.textContent = '# ' + (window.STORY_TAG_TRANSLATIONS?.[tag.dataset.original]?.[language] || tag.dataset.original);
      });
    });
    document.querySelectorAll('a[href]').forEach(link => {
      const target = new URL(link.href);
      if(target.origin !== location.origin || !/\.html$|\/$/.test(target.pathname)) return;
      target.searchParams.set('lang',language);
      link.href = target.href;
    });
    const url = new URL(location.href);
    url.searchParams.set('lang',language);
    history.replaceState(null,'',url);
    try { localStorage.setItem('jiake-language',language); } catch {}
    document.dispatchEvent(new CustomEvent('jiake:languagechange',{detail:{language}}));
  }
  buttons.forEach(button => button.addEventListener('click',() => setLanguage(button.dataset.language)));
  window.addEventListener('storage',event => { if (event.key === 'jiake-language') setLanguage(event.newValue); });
  let language = 'en';
  try { language = localStorage.getItem('jiake-language') || language; } catch {}
  const requested = new URLSearchParams(location.search).get('lang');
  if(supported.includes(requested)) language = requested;
  setLanguage(language);
})();

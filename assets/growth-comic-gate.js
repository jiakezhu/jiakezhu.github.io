(() => {
  const gate = document.getElementById('comic-lock');
  const template = document.getElementById('comic-unlocked-template');
  const copy = window.COMIC_LANGUAGE;
  if (!gate || !template || !copy) return;
  const form = document.getElementById('comic-unlock-form');
  const status = document.getElementById('comic-unlock-status');
  const key = 'jiake-comic-reader-pass-v1';
  let feedback = '';

  function unlock(userAction) {
    if (userAction) {
      try { sessionStorage.setItem(key, '1'); } catch {}
    }
    gate.replaceWith(template.content);
    template.remove();
    document.querySelector('[data-comic-skip]').setAttribute('href', '#comic-pages');
    if (location.hash === '#comic-lock') {
      const url = new URL(location.href);
      url.hash = '';
      history.replaceState(null, '', url);
    }
    copy.refresh();
    document.dispatchEvent(new CustomEvent('comic:unlocked', { detail: { userAction } }));
    if (userAction && !/^#page-?\d+$/.test(location.hash)) {
      const heading = document.querySelector('.comic-intro h1');
      heading?.setAttribute('tabindex', '-1');
      heading?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  try {
    if (sessionStorage.getItem(key) === '1') { unlock(false); return; }
  } catch {}
  document.getElementById('comic-unlock-submit').disabled = false;
  function showFeedback(value) {
    feedback = value;
    status.textContent = value ? copy.text(value) : '';
  }
  const onLanguage = () => showFeedback(feedback);
  document.addEventListener('jiake:languagechange', onLanguage);
  form.addEventListener('change', () => showFeedback(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const selected = form.querySelector('input[name="answer"]:checked');
    if (!selected) { showFeedback('lockEmpty'); form.querySelector('input[name="answer"]')?.focus(); return; }
    if (selected.value !== 'paris-one') { showFeedback('lockWrong'); return; }
    document.removeEventListener('jiake:languagechange', onLanguage);
    unlock(true);
  });
})();

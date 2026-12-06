(() => {
  function paint(canvas) {
    const Figure = window.VerseFigure;
    const ctx = canvas.getContext('2d');
    if (!Figure || !ctx) return false;
    const { width: w, height: h } = canvas;
    const pose = Figure.pose({ tuck: .76, web: 'rest', look: -.08, mood: 'wide' });
    const actor = { pose, dir: 1, center: { x: w * .51, y: h * .8 }, rot: -.12, size: w * 1.12 };
    ctx.clearRect(0, 0, w, h);
    Figure.paint(ctx, actor, { red: '#e8555b', redDeep: '#b52841', blue: '#3765ce', blueDeep: '#234599', eye: '#fff8e9' });
    canvas.parentElement.classList.add('has-spider-art');
    return true;
  }
  function paintAvatars() {
    document.querySelectorAll('canvas[data-spider-avatar]').forEach(canvas => {
      if (!paint(canvas)) document.querySelector('script[src*="verse-figure.js"]')?.addEventListener('load', () => paint(canvas), { once: true });
    });
  }
  paintAvatars();
  const post = document.getElementById('spider-post');
  if (!post) return;
  const otherOverlay = 'dialog[open], .life-modal.open, #nav-links.is-open, .book-transition';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let eligible = false, invited = false, closing = false, hovered = false, retryTimer = 0;
  let readingRemaining = 18000, readingTimer = 0, readingSince = 0, lastScroll = -Infinity;
  const scrollQuietPeriod = 1500;
  let remaining = 8000, hideTimer = 0, runningSince = 0;

  function pauseReading() {
    if (!readingTimer) return;
    clearTimeout(readingTimer);
    readingTimer = 0;
    readingRemaining = Math.max(0, readingRemaining - (performance.now() - readingSince));
  }
  function resumeReading() {
    if (readingTimer || eligible || invited || closing || document.hidden) return;
    readingSince = performance.now();
    readingTimer = setTimeout(() => {
      readingTimer = 0;
      eligible = true;
      maybeInvite();
    }, readingRemaining);
  }
  function pause() {
    if (!hideTimer) return;
    clearTimeout(hideTimer);
    hideTimer = 0;
    remaining = Math.max(0, remaining - (performance.now() - runningSince));
  }
  function resume() {
    if (hideTimer || post.hidden || closing || hovered || post.contains(document.activeElement) || document.hidden) return;
    runningSince = performance.now();
    hideTimer = setTimeout(dismiss, remaining);
  }
  function dismiss() {
    if (post.hidden || closing) return;
    closing = true;
    pause();
    // There is no floating launcher to return focus to.
    if (post.contains(document.activeElement)) document.querySelector('#nav .nav-logo')?.focus({ preventScroll: true });
    post.inert = true;
    if (motion.matches) { post.hidden = true; return; }
    post.classList.add('is-retreating');
    setTimeout(() => { post.hidden = true; }, 280);
  }
  function maybeInvite() {
    if (!eligible || invited || closing || document.hidden) return;
    const settling = scrollQuietPeriod - (performance.now() - lastScroll);
    if (settling > 0) {
      if (!retryTimer) retryTimer = setTimeout(() => { retryTimer = 0; maybeInvite(); }, settling);
      return;
    }
    if (document.querySelector(otherOverlay) || document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) {
      if (!retryTimer) retryTimer = setTimeout(() => { retryTimer = 0; maybeInvite(); }, 450);
      return;
    }
    invited = true;
    clearTimeout(retryTimer);
    paintAvatars();
    post.hidden = false;
    resume();
  }
  post.querySelector('[data-spider-close]').addEventListener('click', dismiss);
  post.querySelector('.spider-post-panel').addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovered = true; pause(); } });
  post.querySelector('.spider-post-panel').addEventListener('pointerleave', () => { hovered = false; resume(); });
  post.addEventListener('focusin', pause);
  post.addEventListener('focusout', () => queueMicrotask(resume));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector(otherOverlay)) dismiss();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauseReading(); pause(); }
    else { resumeReading(); maybeInvite(); resume(); }
  });
  addEventListener('scroll', () => { if (!invited) lastScroll = performance.now(); }, { passive: true });
  addEventListener('pagehide', () => {
    clearTimeout(retryTimer);
    closing = true;
    pauseReading();
    pause();
    post.hidden = true;
  });
  resumeReading();
})();

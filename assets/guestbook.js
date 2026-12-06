import { languages, messageElement, noteElement, preference, requestNotes, restoreTheme, serviceUrl } from './guestbook-shared.js?v=2';
import { copy } from './guestbook-copy.js?v=7';

const $ = selector => document.querySelector(selector);
const form = $('#gb-write-form'), fields = $('#gb-fields'), count = $('#gb-count');
const archiveState = $('#gb-archive-state'), archiveText = $('#gb-archive-text'), list = $('#gb-entries'), more = $('#gb-more');
const themeButton = $('[data-note-theme]'), formStatus = $('#gb-form-status');
const thread = $('#gb-thread'), receipts = $('#gb-receipts'), sendButton = $('#gb-send');
const nicknameInput = $('#gb-nickname'), nicknameField = $('#gb-nickname-field');
const hasSignature = () => form.elements.signature.value === 'named';
const requested = new URLSearchParams(location.search).get('lang'), saved = preference('jiake-language');
let language = languages.includes(requested) ? requested : languages.includes(saved) ? saved : 'en';
let base, notes = [], before = null, pending = null, canWrite = false, sending = false, loading = false;
let archiveStatus = 'opening', status = '';
const received = [];

function languageView() {
  const words = copy[language];
  document.documentElement.lang = language;
  document.title = words.kicker + ' · Jiake ZHU';
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = words[el.dataset.copy]; });
  document.querySelectorAll('[data-placeholder]').forEach(el => { el.placeholder = words[el.dataset.placeholder]; });
  document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label', words[el.dataset.label]));
  document.querySelectorAll('[data-note-lang]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.noteLang === language)));
  $('[data-language-group]').setAttribute('aria-label', words.language);
  list.setAttribute('aria-label', words.archiveList);
  document.querySelectorAll('[data-language-link]').forEach(link => {
    const url = new URL(link.href, location.href);
    url.searchParams.set('lang', language);
    link.href = url.href;
  });
  const light = document.documentElement.dataset.theme === 'light';
  themeButton.textContent = light ? '☾' : '☀';
  themeButton.setAttribute('aria-label', light ? words.dark : words.light);
  renderArchive(true);
  renderReceipts();
  renderForm();
}

function renderArchive(rebuild = false) {
  const words = copy[language];
  if (rebuild) list.replaceChildren(...notes.slice().reverse().map(note => noteElement(note, language, words.guest, words.owner)));
  archiveState.hidden = !archiveStatus;
  archiveText.textContent = words[archiveStatus] || '';
  more.hidden = !before && archiveStatus !== 'unavailable';
  more.disabled = loading;
  more.textContent = archiveStatus === 'unavailable' ? words.retry : words.more;
}

function renderReceipts() {
  const { you, anonymous, pending: receipt } = copy[language];
  receipts.replaceChildren(...received.map(note => messageElement({ ...note, sender: you + ' · ' + (note.nickname || anonymous), outgoing: true, receipt }, language)));
}

function renderForm() {
  const words = copy[language];
  fields.disabled = sending || !canWrite;
  nicknameField.hidden = nicknameInput.disabled = !hasSignature();
  sendButton.disabled = !form.elements.message.value.trim();
  $('[data-submit-label]').textContent = sending ? words.sending : words.send;
  count.textContent = form.elements.message.value.length + ' / 600';
  formStatus.textContent = words[status] || '';
  formStatus.dataset.tone = status && status !== 'sent' ? 'error' : '';
  formStatus.classList.toggle('gb-visually-hidden', status === 'sent');
}

async function refresh(append = false) {
  if (loading) return;
  loading = true;
  const cursor = append ? before : null;
  const previousHeight = thread.scrollHeight, previousTop = thread.scrollTop;
  if (!notes.length) archiveStatus = 'opening';
  renderArchive();
  try {
    base ||= await serviceUrl();
    const data = await requestNotes(base, 'notes' + (cursor ? '?before=' + cursor : ''));
    if (!Array.isArray(data.notes)) throw new Error('unavailable');
    const added = data.notes.filter(note => !cursor || !notes.some(prior => prior.id === note.id));
    notes = cursor ? notes.concat(added) : added;
    before = Number.isSafeInteger(data.before) && data.before > 0 ? data.before : null;
    canWrite = true;
    archiveStatus = notes.length ? '' : 'empty';
  } catch (e) {
    archiveStatus = e.message === 'notOpen' ? 'notOpen' : 'unavailable';
  } finally {
    loading = false;
    renderArchive(true);
    renderForm();
    if (cursor && !archiveStatus) thread.scrollTop = previousTop + thread.scrollHeight - previousHeight;
    else if (!cursor && notes.length) thread.scrollTop = thread.scrollHeight;
  }
}

form.addEventListener('input', () => {
  status = '';
  renderForm();
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending || !canWrite) return;
  const signed = hasSignature();
  const nickname = signed ? nicknameInput.value.trim() : '';
  const message = form.elements.message.value.trim();
  const website = form.elements.website.value;
  if (!message) {
    status = 'required';
    renderForm();
    form.elements.message.focus();
    return;
  }
  if (signed && (!nickname || nickname.length > 32)) {
    status = nickname ? 'signatureTooLong' : 'signatureRequired';
    renderForm();
    nicknameInput.focus();
    return;
  }
  if (message.length > 600) { status = 'tooLong'; renderForm(); return; }
  const draft = JSON.stringify([nickname, message, website]);
  // A retry after a dropped response reuses the same id, so it cannot publish duplicate notes.
  if (pending?.draft !== draft) pending = { draft, id: crypto.randomUUID() };
  sending = true;
  status = '';
  renderForm();
  try {
    const confirmation = await requestNotes(base, 'notes', { method: 'POST', body: { nickname, message, website, submission: pending.id } });
    if (confirmation.status !== 'received') throw new Error('unavailable');
    form.elements.message.value = '';
    received.push({ nickname, message, createdAt: Date.now() });
    renderReceipts();
    thread.scrollTop = thread.scrollHeight;
    pending = null;
    status = 'sent';
  } catch (e) {
    status = ['tooLong', 'required', 'slowDown', 'invalid'].includes(e.message) ? e.message : 'unavailable';
  } finally {
    sending = false;
    renderForm();
  }
});

more.addEventListener('click', () => refresh(Boolean(before)));
document.querySelectorAll('[data-note-lang]').forEach(button => button.addEventListener('click', () => {
  language = button.dataset.noteLang;
  preference('jiake-language', language);
  const url = new URL(location.href);
  url.searchParams.set('lang', language);
  history.replaceState(null, '', url);
  languageView();
}));
themeButton.addEventListener('click', () => {
  const theme = restoreTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  preference('jiake-theme', theme);
  languageView();
});
restoreTheme();
languageView();
refresh();

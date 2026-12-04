import { noteElement, requestNotes, restoreTheme, serviceUrl } from './guestbook-shared.js?v=1';

const $ = selector => document.querySelector(selector);
const login = $('#gb-review-login'), panel = $('#gb-review-panel'), state = $('#gb-review-state');
const list = $('#gb-review-list'), more = $('#gb-review-more'), status = $('#gb-review-status');
const tokenField = $('#gb-review-token');
const words = {
  unauthorized: '审核口令不对，或尚未设置。', unavailable: '暂时连不上留言簿，请再试一次。',
  notOpen: '留言服务还没有接入。', notFound: '这条留言已不存在，请刷新。'
};
let base, token = '', cursor = null, busy = false;

function announce(text, error = false) {
  status.textContent = text;
  status.dataset.tone = error ? 'error' : '';
}

function setBusy(value) {
  busy = value;
  login.querySelector('button').disabled = value;
  state.disabled = value;
  panel.querySelectorAll('button').forEach(button => { button.disabled = value; });
}

function signedIn(value) {
  panel.hidden = !value;
  login.hidden = value;
  if (!value) {
    token = ''; cursor = null;
    list.replaceChildren(); more.hidden = true;
    login.reset();
  }
}

function showError(error) {
  if (error.message === 'unauthorized') signedIn(false);
  announce(words[error.message] || words.unavailable, true);
}

async function readPage(append = false) {
  base ||= await serviceUrl();
  const query = new URLSearchParams({ state: state.value });
  if (append && cursor) query.set('before', cursor);
  const result = await requestNotes(base, 'review?' + query, { token });
  if (!Array.isArray(result.notes)) throw new Error('unavailable');
  signedIn(true);
  if (!append) list.replaceChildren();
  const host = document.createDocumentFragment();
  result.notes.forEach(note => {
    const entry = noteElement(note, 'zh', '路过的朋友');
    const actions = document.createElement('div');
    actions.className = 'gb-review-actions';
    const labels = state.value === 'public' ? [['hide', '撤下']] : state.value === 'hidden'
      ? [['publish', '恢复公开']] : [['publish', '通过并公开'], ['hide', '不公开']];
    for (const [action, text] of labels) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'gb-quiet-button'; button.textContent = text;
      button.addEventListener('click', () => changeNote(note.id, action));
      actions.append(button);
    }
    entry.append(actions); host.append(entry);
  });
  list.append(host);
  cursor = Number.isSafeInteger(result.before) && result.before > 0 ? result.before : null;
  more.hidden = !cursor;
  announce(list.children.length ? '' : '这里暂时没有留言。');
}

async function refresh(append = false) {
  if (busy) return;
  setBusy(true);
  announce('正在查看留言…');
  try { await readPage(append); } catch (error) { showError(error); } finally { setBusy(false); }
}

async function changeNote(id, action) {
  if (busy) return;
  setBusy(true);
  try {
    await requestNotes(base, 'review', { method: 'PATCH', token, body: { id, action } });
    await readPage();
    announce(action === 'publish' ? '便签已公开。' : '便签已撤下。');
  } catch (error) { showError(error); } finally { setBusy(false); }
}

restoreTheme();
login.addEventListener('submit', event => {
  event.preventDefault();
  if (busy) return;
  token = tokenField.value.trim();
  login.reset();
  refresh();
});
state.addEventListener('change', () => refresh());
$('#gb-review-refresh').addEventListener('click', () => refresh());
$('#gb-review-logout').addEventListener('click', () => { signedIn(false); announce('已退出审核。'); tokenField.focus(); });
more.addEventListener('click', () => refresh(true));
$('#gb-review-fields').disabled = false;

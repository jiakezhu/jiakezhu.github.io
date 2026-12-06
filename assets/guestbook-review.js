import { noteElement, requestNotes, restoreTheme, serviceUrl } from './guestbook-shared.js?v=2';

const $ = selector => document.querySelector(selector);
const login = $('#gb-review-login'), panel = $('#gb-review-panel'), state = $('#gb-review-state');
const list = $('#gb-review-list'), more = $('#gb-review-more'), status = $('#gb-review-status');
const tokenField = $('#gb-review-token');
const replyForm = $('#gb-reply-form'), replyField = $('#gb-reply'), replySend = $('#gb-reply-send');
const drafts = new Map();
const words = {
  unauthorized: '审核口令不正确，请从钥匙串复制完整口令。', unavailable: '暂时连不上收件箱，请再试一次。',
  notOpen: '留言服务还没有接入。', notFound: '这条留言已不存在，请刷新。',
  stateChanged: '这条留言的状态已变化。请刷新收件箱，再到对应列表查看。',
  required: '先写一句再发送。', tooLong: '回复最多 600 字。', invalid: '回复内容有误，请检查后重试。'
};
let base, token = '', cursor = null, busy = false, selected = null;

function announce(text, error = false) {
  status.textContent = text;
  status.dataset.tone = error ? 'error' : '';
}

function setBusy(value) {
  busy = value;
  login.querySelector('button').disabled = value;
  state.disabled = value;
  panel.querySelectorAll('button').forEach(button => { button.disabled = value; });
  replyField.disabled = value;
  replySend.disabled = busy || !replyField.value.trim();
}

function updateReplyInput() {
  $('#gb-reply-count').textContent = replyField.value.length + ' / 600';
  replySend.disabled = busy || !replyField.value.trim();
}

function renderReply() {
  replyForm.hidden = !selected;
  list.querySelectorAll('[data-reply-note]').forEach(button => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.replyNote) === selected?.note.id));
  });
  if (!selected) {
    $('#gb-reply-to').textContent = '';
    $('#gb-reply-original').textContent = '';
    replyForm.reset();
    updateReplyInput();
    return;
  }
  const { note, state: targetState } = selected;
  $('#gb-reply-to').textContent = '回复给 ' + (note.nickname || '匿名访客');
  $('#gb-reply-original').textContent = note.message;
  replyField.value = drafts.get(note.id) ?? note.reply?.message ?? '';
  replySend.textContent = targetState === 'pending' ? '通过并回复' : note.reply ? '保存回复' : '发送回复';
  updateReplyInput();
}

function signedIn(value) {
  panel.hidden = !value;
  login.hidden = value;
  if (!value) {
    token = ''; cursor = null;
    selected = null;
    drafts.clear();
    renderReply();
    list.replaceChildren(); more.hidden = true;
    login.reset();
  }
}

function showError(error) {
  if (error.message === 'unauthorized') {
    signedIn(false);
    $('#gb-owner-help').open = true;
  }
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
    const entry = noteElement(note, 'zh', '匿名访客', 'Jiake ZHU · 站主');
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
    if (state.value !== 'hidden') {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'gb-quiet-button';
      button.dataset.replyNote = String(note.id);
      button.setAttribute('aria-controls', replyForm.id);
      button.textContent = note.reply ? '编辑回复' : '回复';
      button.addEventListener('click', () => {
        if (busy) return;
        selected = { note, state: state.value };
        renderReply();
        replyForm.scrollIntoView({ block: 'nearest' });
        replyField.focus({ preventScroll: true });
      });
      actions.prepend(button);
    }
    entry.append(actions); host.append(entry);
  });
  list.append(host);
  if (!append && selected) {
    const current = result.notes.find(note => note.id === selected.note.id);
    selected = current && state.value === selected.state ? { note: current, state: state.value } : null;
  }
  renderReply();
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
    announce(action === 'publish' ? '留言已公开。' : '留言和回复均已撤下。');
  } catch (error) { showError(error); } finally { setBusy(false); }
}

replyField.addEventListener('input', () => {
  if (selected) drafts.set(selected.note.id, replyField.value);
  updateReplyInput();
});
$('#gb-reply-cancel').addEventListener('click', () => {
  const id = selected?.note.id;
  selected = null;
  renderReply();
  if (id) list.querySelector(`[data-reply-note="${id}"]`)?.focus();
});
replyForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !selected) return;
  const { note: { id }, state: targetState } = selected;
  const message = replyField.value.trim();
  if (!message) return announce(words.required, true);
  if (message.length > 600) return announce(words.tooLong, true);
  setBusy(true);
  try {
    await requestNotes(base, 'review', { method: 'PATCH', token, body: { id, state: targetState, action: 'reply', message } });
    drafts.delete(id);
    selected = null;
    renderReply();
    await readPage();
    announce(targetState === 'pending' ? '留言和你的回复已一起公开。' : '你的回复已更新。');
  } catch (error) { showError(error); } finally { setBusy(false); }
});

restoreTheme();
login.addEventListener('submit', event => {
  event.preventDefault();
  if (busy || !base) return;
  token = tokenField.value.trim();
  login.reset();
  refresh();
});
state.addEventListener('change', () => {
  selected = null;
  list.replaceChildren();
  cursor = null;
  more.hidden = true;
  renderReply();
  refresh();
});
$('#gb-review-refresh').addEventListener('click', () => refresh());
$('#gb-review-logout').addEventListener('click', () => { signedIn(false); announce('已退出审核。'); tokenField.focus(); });
more.addEventListener('click', () => refresh(true));
serviceUrl().then(url => {
  if (!url) { announce(words.notOpen); return; }
  base = url;
  $('#gb-review-fields').disabled = false;
}).catch(() => announce(words.unavailable, true));

// Riwayat percakapan dan alur chat
let chats = Store.get('diaxy.chats', []);
let activeId = chats[0]?.id ?? null;
let controller = null;

const current = () => chats.find(chat => chat.id === activeId);
const closeSidebar = () => document.body.classList.remove('open');
const scrollDown = () => { const box = $('#messages'); box.scrollTop = box.scrollHeight; };
const nearBottom = () => { const box = $('#messages'); return box.scrollHeight - box.scrollTop - box.clientHeight < 80; };

function saveChats() {
  if (!Store.set('diaxy.chats', chats)) showError('Riwayat gagal disimpan (penyimpanan penuh atau diblokir).');
}

function setBusy(busy) {
  $('#send').textContent = busy ? '■' : '↑';
  $('#send').ariaLabel = busy ? 'Hentikan' : 'Kirim';
}

function stopReply() {
  controller?.abort();
  controller = null;
  setBusy(false);
}

function renderHeader() {
  $('#title').textContent = current()?.title || 'DIAXY';
  $('#model-name').textContent = settings.model;
}

function renderList() {
  $('#history').replaceChildren(...chats.map(chat => {
    const row = el('div', chat.id === activeId ? 'item active' : 'item');
    const open = el('button', 'name', chat.title);
    const rename = el('button', '', '✎');
    const remove = el('button', '', '✕');
    open.onclick = () => selectChat(chat.id);
    rename.onclick = () => renameChat(chat);
    remove.onclick = () => deleteChat(chat);
    rename.ariaLabel = rename.title = 'Ganti nama';
    remove.ariaLabel = remove.title = 'Hapus percakapan';
    row.append(open, rename, remove);
    return row;
  }));
}

function bubble(message, isLast) {
  const wrap = el('article', `msg ${message.role}`);
  const body = el('div', 'body');
  wrap.append(body);
  if (message.role === 'user') {
    body.textContent = message.content;
    return wrap;
  }
  body.classList.add('md');
  renderMarkdown(body, message.content);
  const actions = el('div', 'actions');
  const copy = el('button', '', 'Copy Response');
  copy.onclick = () => copyText(message.content, copy);
  actions.append(copy);
  if (isLast) {
    const again = el('button', '', 'Regenerate');
    again.onclick = regenerate;
    actions.append(again);
  }
  wrap.append(actions);
  return wrap;
}

function renderMessages(keepScroll = false) {
  const box = $('#messages');
  const top = box.scrollTop;
  const chat = current();
  if (!chat) {
    const empty = el('div', 'empty');
    empty.append(el('h2', '', 'DIAXY'), el('p', '', 'Your AI, Your Space.'), el('p', '', 'Tanya apa saja, atau ketik !INFO'));
    box.replaceChildren(empty);
    return;
  }
  box.replaceChildren(...chat.messages.map((message, i) => bubble(message, i === chat.messages.length - 1)));
  if (!controller && chat.messages.at(-1)?.role === 'user') {
    const retry = el('button', 'retry', 'Coba lagi');
    retry.onclick = () => generate(chat);
    box.append(retry);
  }
  box.scrollTop = keepScroll ? top : box.scrollHeight;
}

function renderAll() {
  renderList();
  renderHeader();
  renderMessages();
}

function showError(message) {
  const box = el('div', 'error', message);
  box.setAttribute('role', 'alert');
  const retry = $('#messages .retry');
  retry ? retry.before(box) : $('#messages').append(box);
  scrollDown();
}

async function generate(chat, previous) {
  if (chat.messages.at(-1).content.trim().toUpperCase() === '!INFO') {
    chat.messages.push({ role: 'assistant', content: INFO_TEXT });
    renderMessages();
    saveChats();
    return;
  }
  const own = (controller = new AbortController());
  const reply = { role: 'assistant', content: '' };
  const context = [
    { role: 'system', content: `${settings.systemPrompt}\n\n${IDENTITY}` },
    ...chat.messages.slice(-30).map(({ role, content }) => ({ role, content })),
  ];
  renderMessages();
  const wrap = el('article', 'msg assistant');
  const body = el('div', 'body md loading', 'DIAXY sedang berpikir…');
  wrap.append(body);
  $('#messages').append(wrap);
  scrollDown();
  setBusy(true);

  let timer = 0;
  let failure = '';
  const paint = () => {
    const stick = nearBottom();
    timer = 0;
    body.classList.remove('loading');
    renderMarkdown(body, reply.content);
    if (stick) scrollDown();
  };
  try {
    await streamChat(context, token => {
      reply.content += token;
      timer ||= setTimeout(paint, 80);
    }, own.signal);
    if (!reply.content) failure = 'AI tidak mengirim jawaban. Coba model lain.';
  } catch (error) {
    if (error.name !== 'AbortError') failure = error.message;
  }
  clearTimeout(timer);

  if (reply.content) chat.messages.push(reply);
  else if (previous) chat.messages.push(previous); // regenerate gagal: jawaban lama tetap ada
  if (controller === own) {
    controller = null;
    setBusy(false);
  }
  if (chat.id === activeId) {
    renderMessages(!nearBottom());
    if (failure) showError(failure);
  }
  saveChats();
}

function send(text) {
  let chat = current();
  if (!chat) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    chat = { id, title: text.slice(0, 40), messages: [] };
    activeId = id;
  }
  chats = [chat, ...chats.filter(item => item !== chat)];
  chat.messages.push({ role: 'user', content: text });
  renderList();
  renderHeader();
  saveChats();
  generate(chat);
}

function regenerate() {
  const chat = current();
  if (controller || chat?.messages.at(-1)?.role !== 'assistant') return;
  generate(chat, chat.messages.pop());
}

function selectChat(id) {
  if (id !== activeId) {
    stopReply();
    activeId = id;
    renderAll();
  }
  closeSidebar();
}

function renameChat(chat) {
  const title = prompt('Nama percakapan:', chat.title)?.trim();
  if (!title) return;
  chat.title = title.slice(0, 80);
  saveChats();
  renderList();
  renderHeader();
}

function deleteChat(chat) {
  if (!confirm(`Hapus "${chat.title}"?`)) return;
  const wasActive = chat.id === activeId;
  chats = chats.filter(item => item !== chat);
  if (wasActive) {
    stopReply();
    activeId = null;
    renderAll();
  } else renderList();
  saveChats();
}

function clearAll() {
  if (!chats.length || !confirm('Hapus semua riwayat percakapan?')) return;
  stopReply();
  chats = [];
  activeId = null;
  renderAll();
  saveChats();
  closeSidebar();
}

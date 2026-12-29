// Markdown, syntax highlighting, dan tombol salin
function copyText(text, button) {
  const label = (button.dataset.label ||= button.textContent);
  const done = () => {
    button.textContent = 'Tersalin ✓';
    setTimeout(() => (button.textContent = label), 1200);
  };
  const fallback = () => {
    const area = el('textarea');
    area.value = text;
    document.body.append(area);
    area.select();
    if (document.execCommand('copy')) done();
    area.remove();
  };
  navigator.clipboard ? navigator.clipboard.writeText(text).then(done, fallback) : fallback();
}

function renderMarkdown(target, text) {
  if (!window.marked || !window.DOMPurify) { target.textContent = text; return; } // CDN gagal dimuat
  target.innerHTML = DOMPurify.sanitize(marked.parse(text, { breaks: true }), {
    FORBID_TAGS: ['img', 'style', 'form', 'input', 'button'],
  });
  target.querySelectorAll('a').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  target.querySelectorAll('pre > code').forEach(code => {
    const lang = code.className.match(/language-(\S+)/)?.[1] || 'text';
    if (window.hljs && hljs.getLanguage(lang)) hljs.highlightElement(code);
    const copy = el('button', '', 'Copy Code');
    copy.type = 'button';
    copy.onclick = () => copyText(code.textContent, copy);
    const head = el('div', 'code-head');
    head.append(el('span', '', lang), copy);
    const box = el('div', 'code');
    const pre = code.parentElement;
    pre.replaceWith(box);
    box.append(head, pre);
  });
}

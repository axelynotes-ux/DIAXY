// Inisialisasi dan event
const input = $('#input');
const grow = () => {
  input.style.height = 'auto';
  input.style.height = `${input.scrollHeight + 2}px`;
};

$('#composer').onsubmit = event => {
  event.preventDefault();
  if (controller) return stopReply();
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  grow();
  send(text);
};
input.oninput = grow;
input.onkeydown = event => {
  // Desktop: Enter mengirim. HP: Enter membuat baris baru.
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || !matchMedia('(pointer: fine)').matches) return;
  event.preventDefault();
  if (!controller) $('#composer').requestSubmit();
};
$('#new').onclick = () => { selectChat(null); input.focus(); };
$('#clear').onclick = clearAll;
$('#open-settings').onclick = () => { closeSidebar(); openSettings(); };
$('#menu').onclick = () => document.body.classList.add('open');
$('#shade').onclick = closeSidebar;

applyTheme();
renderAll();

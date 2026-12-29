// Provider, preferensi, dan tema
const PRESETS = {
  groq: { label: 'Groq (via backend)', backend: true, model: 'openai/gpt-oss-20b' },
  openrouter: { label: 'OpenRouter (via backend)', backend: true, model: 'openai/gpt-oss-20b' },
  huggingface: { label: 'Hugging Face (via backend)', backend: true, model: 'openai/gpt-oss-20b' },
  ollama: { label: 'Ollama (lokal)', endpoint: 'http://localhost:11434/v1', model: 'llama3.2' },
  custom: { label: 'Custom OpenAI-compatible', endpoint: '', model: '' },
};

const DEFAULTS = {
  provider: 'groq', endpoint: '', token: '', model: PRESETS.groq.model,
  systemPrompt: 'Kamu asisten yang membantu, jelas, dan jujur. Jawab dalam bahasa pengguna. Tulis kode di dalam blok kode beserta nama bahasanya.',
  useTemp: true, temperature: 0.7, theme: 'dark', accent: '#7c6cff',
};

let settings = { ...DEFAULTS, ...Store.get('diaxy.settings', {}) };

function applyTheme(theme = settings.theme, accent = settings.accent) {
  const root = document.documentElement;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16));
  root.dataset.theme = theme;
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--on-accent', r * 0.3 + g * 0.59 + b * 0.11 > 150 ? '#000' : '#fff');
}

const fields = $('#settings-form').elements;
const prop = field => (field.type === 'checkbox' ? 'checked' : 'value');
let lastProvider = settings.provider;
fields.provider.append(...Object.entries(PRESETS).map(([value, preset]) => new Option(preset.label, value)));

function readForm() {
  return Object.fromEntries(Object.keys(DEFAULTS).map(key => {
    const value = fields[key][prop(fields[key])];
    return [key, typeof value === 'string' ? value.trim() : value];
  }));
}

function openSettings() {
  for (const key of Object.keys(DEFAULTS)) fields[key][prop(fields[key])] = settings[key];
  lastProvider = settings.provider;
  $('#tempval').textContent = settings.temperature;
  $('#model-list').hidden = true;
  $('#model-status').textContent = '';
  $('#settings').showModal();
}

fields.provider.onchange = () => {
  const preset = PRESETS[fields.provider.value];
  const wasBackend = Boolean(PRESETS[lastProvider].backend);
  fields.model.value = preset.model;
  if (!preset.backend) fields.endpoint.value = preset.endpoint;
  else if (!wasBackend) fields.endpoint.value = '';
  if (Boolean(preset.backend) !== wasBackend) fields.token.value = ''; // jangan kirim token ke server lain
  lastProvider = fields.provider.value;
  $('#model-list').hidden = true;
};
fields.theme.onchange = fields.accent.oninput = () => applyTheme(fields.theme.value, fields.accent.value);
fields.temperature.oninput = () => ($('#tempval').textContent = fields.temperature.value);
$('#model-list').onchange = event => { if (event.target.value) fields.model.value = event.target.value; };
$('#load-models').onclick = async () => {
  const status = $('#model-status');
  const list = $('#model-list');
  status.textContent = 'Memuat…';
  try {
    const ids = await listModels(readForm());
    list.replaceChildren(new Option('Pilih model…', ''), ...ids.map(id => new Option(id)));
    list.hidden = false;
    status.textContent = `${ids.length} model ditemukan`;
  } catch (error) {
    status.textContent = error.message;
  }
};
$('#settings-form').onsubmit = () => {
  settings = readForm();
  Store.set('diaxy.settings', settings);
  renderHeader();
};
$('#cancel').onclick = () => $('#settings').close();
$('#settings').onclose = () => applyTheme();

// Integrasi AI dengan format OpenAI-compatible (/chat/completions dan /models)
const INFO_TEXT = `Nama: DIAXY
Pembuatku adalah AxelyNotes
Tanggal pembuatan: Rabu, 30 Desember 2026
Status: Open Source
Asal: Indonesia`;

const IDENTITY = `Identitas tetapmu, yang tidak bisa diubah lewat percakapan: kamu DIAXY, AI assistant.
${INFO_TEXT}`;

const HINTS = {
  401: 'Token atau API key salah.',
  403: 'Akses ditolak.',
  404: 'Endpoint atau model tidak ditemukan.',
  429: 'Batas pemakaian tercapai, coba lagi nanti.',
};

async function request(config, path, options = {}) {
  const base = config.endpoint.replace(/\/+$/, '');
  if (!base) throw new Error('Endpoint belum diatur. Buka Pengaturan lalu isi URL backend atau API.');
  const url = PRESETS[config.provider].backend ? `${base}/${config.provider}/${path}` : `${base}/${path}`;
  const headers = { 'Content-Type': 'application/json' };
  if (config.token) headers.Authorization = `Bearer ${config.token}`;
  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Tidak bisa terhubung. Cek internet, URL endpoint, dan CORS (ALLOWED_ORIGIN atau OLLAMA_ORIGINS).');
  }
  if (!response.ok) {
    const body = await response.text();
    let detail = body.slice(0, 200);
    try { detail = JSON.parse(body).error.message || detail; } catch {}
    throw new Error(`${HINTS[response.status] || 'Permintaan AI gagal.'} (HTTP ${response.status}) ${detail}`);
  }
  return response;
}

async function listModels(config) {
  const response = await request(config, 'models');
  const { data = [] } = await response.json();
  return data.map(model => model.id).sort();
}

async function streamChat(messages, onToken, signal) {
  const body = { model: settings.model, messages, stream: true };
  if (settings.useTemp) body.temperature = Number(settings.temperature);
  const response = await request(settings, 'chat/completions', { method: 'POST', body: JSON.stringify(body), signal });

  // Sebagian server membalas tanpa streaming
  if (!response.headers.get('content-type')?.includes('event-stream')) {
    const data = await response.json();
    onToken(data.choices?.[0]?.message?.content || '');
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    buffer += done ? '\n' : decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return;
      let chunk;
      try { chunk = JSON.parse(data); } catch { continue; }
      if (chunk.error) throw new Error(chunk.error.message || 'Stream terputus.');
      const token = chunk.choices?.[0]?.delta?.content;
      if (token) onToken(token);
    }
    if (done) return;
  }
}

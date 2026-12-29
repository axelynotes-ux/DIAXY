// Proxy DIAXY untuk Cloudflare Workers. API key hanya ada di server.
const PROVIDERS = {
  groq: ['https://api.groq.com/openai/v1', 'GROQ_API_KEY'],
  openrouter: ['https://openrouter.ai/api/v1', 'OPENROUTER_API_KEY'],
  huggingface: ['https://router.huggingface.co/v1', 'HF_TOKEN'],
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(item => item.trim().replace(/\/+$/, ''));
    const cors = {
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      Vary: 'Origin',
    };
    if (origin && allowed.includes(origin)) cors['Access-Control-Allow-Origin'] = origin;
    const fail = (status, message) => Response.json({ error: { message } }, { status, headers: cors });

    if (!cors['Access-Control-Allow-Origin']) return fail(403, 'Origin tidak diizinkan.');
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!env.ACCESS_TOKEN) return fail(500, 'ACCESS_TOKEN belum diatur di backend.');
    if (request.headers.get('Authorization') !== `Bearer ${env.ACCESS_TOKEN}`) return fail(401, 'Token akses salah.');

    const [, name, ...rest] = new URL(request.url).pathname.split('/');
    const path = rest.join('/');
    const provider = Object.hasOwn(PROVIDERS, name) && PROVIDERS[name];
    const valid = (request.method === 'POST' && path === 'chat/completions') || (request.method === 'GET' && path === 'models');
    if (!provider || !valid) return fail(404, 'Rute tidak dikenal.');

    const [base, keyName] = provider;
    if (!env[keyName]) return fail(500, `${keyName} belum diatur di backend.`);
    const upstream = await fetch(`${base}/${path}`, {
      method: request.method,
      headers: { Authorization: `Bearer ${env[keyName]}`, 'Content-Type': 'application/json' },
      body: request.method === 'POST' ? await request.text() : undefined,
    });
    const headers = new Headers(cors);
    headers.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json');
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};

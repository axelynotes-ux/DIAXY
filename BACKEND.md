# Backend DIAXY (Cloudflare Workers)

1. Buka dash.cloudflare.com, lalu **Workers & Pages** → buat Worker baru (Hello World) → **Deploy**.
2. **Edit code**, ganti isinya dengan `worker.js`, lalu **Deploy**.
3. **Settings → Variables and Secrets**, tambahkan:

| Nama | Tipe | Isi |
|---|---|---|
| `ALLOWED_ORIGIN` | Text | `https://USERNAME.github.io` (tanpa nama repo). Beberapa origin dipisah koma |
| `ACCESS_TOKEN` | Secret | Kata sandi acak yang panjang, buatan sendiri |
| `GROQ_API_KEY` | Secret | Dari console.groq.com |
| `OPENROUTER_API_KEY` | Secret | Opsional |
| `HF_TOKEN` | Secret | Opsional |

4. Di DIAXY → Pengaturan: isi **Endpoint** dengan URL Worker (tanpa `/groq`) dan **Token akses** dengan `ACCESS_TOKEN`.

Jangan bagikan `ACCESS_TOKEN` ke publik: siapa pun yang punya token bisa memakai kuota API kamu.
Untuk layanan publik, tambahkan login dan rate limiting terlebih dahulu.

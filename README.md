# DIAXY
**Your AI, Your Space.** AI assistant open source buatan AxelyNotes, Indonesia.

## Fitur
Chat streaming dengan konteks (30 pesan terakhir), riwayat lokal, rename/hapus, regenerate, stop, Markdown, highlight kode, 4 tema + warna aksen, pilihan provider dan model, perintah `!INFO`.

## Menjalankan
Tidak perlu build. Di folder proyek:

    python3 -m http.server 8000

Buka http://localhost:8000. Library (marked, DOMPurify, highlight.js) dimuat dari CDN, jadi perlu internet.

## Konfigurasi AI
- **Groq / OpenRouter / Hugging Face:** pasang backend, lihat [BACKEND.md](BACKEND.md). Untuk tes lokal, tambahkan `http://localhost:8000` ke `ALLOWED_ORIGIN`.
- **Ollama:** `ollama pull llama3.2`, lalu jalankan dengan `OLLAMA_ORIGINS=http://localhost:8000 ollama serve`. Untuk GitHub Pages, isi origin `https://USERNAME.github.io`. Browser dapat meminta izin akses jaringan lokal.
- **Custom:** base URL OpenAI-compatible yang berakhiran `/v1` dan mengizinkan CORS.

## Deploy ke GitHub Pages
1. Buat repository, unggah semua file ini langsung ke root, tanpa folder.
2. **Settings → Pages → Deploy from a branch → main / (root) → Save**.
3. Buka `https://USERNAME.github.io/NAMA-REPO/`.

## Keamanan
- Jangan pernah menulis API key di kode frontend atau meng-commit-nya.
- Riwayat, token akses, dan preferensi tersimpan di `localStorage` browser tanpa enkripsi.

## Struktur
Semua file ada di root, tanpa folder.
- `style.css`, `themes.css`, `responsive.css`: tampilan
- `ai.js`, `chat.js`, `settings.js`: AI, percakapan, pengaturan
- `markdown.js`, `storage.js`, `app.js`: render jawaban, penyimpanan, event
- `worker.js`, `BACKEND.md`: backend (dipasang di Cloudflare)
- `logo.svg`: logo

## Lisensi
MIT

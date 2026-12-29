// Helper DOM dan penyimpanan lokal
const $ = selector => document.querySelector(selector);
const el = (tag, className = '', text = '') =>
  Object.assign(document.createElement(tag), { className, textContent: text });

const Store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  },
};

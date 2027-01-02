// Remembers choices between visits. Copes with storage being blocked, and with a stored value that is not a number.

export const store = {
  get(key, fallback) {
    try { const saved = localStorage.getItem('soft-' + key), value = +saved; return saved === null || saved === '' || isNaN(value) ? +fallback : value; } catch { return +fallback; }
  },
  read(key) { try { return localStorage.getItem('soft-' + key); } catch { return null; } },
  write(key, text) { try { localStorage.setItem('soft-' + key, text); } catch { } },
  set(key, value) { try { localStorage.setItem('soft-' + key, value); } catch { } }
};

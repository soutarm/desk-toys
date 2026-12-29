// Remembers choices between visits. Copes with storage being blocked, and with a stored value that is not a number.

export const store = {
  get(key, fallback) {
    try { const saved = localStorage.getItem('fidget-' + key), value = +saved; return saved === null || saved === '' || isNaN(value) ? +fallback : value; } catch { return +fallback; }
  },
  set(key, value) { try { localStorage.setItem('fidget-' + key, value); } catch { } }
};

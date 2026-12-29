// Remembers choices between visits. Copes with storage being blocked, and with a stored value that makes no sense.

const read = key => { try { return localStorage.getItem('zen-' + key); } catch { return null; } };
export const store = {
  get(key, fallback) { const saved = read(key), value = +saved; return saved === null || saved === '' || isNaN(value) ? +fallback : value; },
  set(key, value) { try { localStorage.setItem('zen-' + key, value); } catch { } },
  // Lists of lists of numbers, for where the rocks lie
  getPlaces(key, size) {
    try { const saved = JSON.parse(read(key)); return Array.isArray(saved) && saved.every(row => Array.isArray(row) && row.length === size && row.every(Number.isFinite)) ? saved : null; } catch { return null; }
  },
  setPlaces(key, rows) { this.set(key, JSON.stringify(rows)); }
};

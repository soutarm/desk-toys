// Remembers choices between visits. Every call copes with storage being blocked.

export const store = {
  get(key, fallback) { try { return +(localStorage.getItem('tank-' + key) ?? fallback); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('tank-' + key, value); } catch { } }
};

// Notes to ourselves that only need to survive a reload
export const session = {
  get(key) { try { return sessionStorage.getItem('tank-' + key); } catch { } },
  set(key, on) { try { on ? sessionStorage.setItem('tank-' + key, 1) : sessionStorage.removeItem('tank-' + key); } catch { } }
};

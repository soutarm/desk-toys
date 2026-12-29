// Watches for a toy that cannot start. This is a plain script, not a module, so that it still runs when the modules do not.
// The first time, it fetches fresh copies of every file and reloads, in case the browser had kept some old ones.
// If that does not help, it says so on the loading screen, with the reason.
(() => {
  const RETRIED = 'start-retried', note = {
    get() { try { return sessionStorage.getItem(RETRIED); } catch { return 1; } },
    set(on) { try { on ? sessionStorage.setItem(RETRIED, 1) : sessionStorage.removeItem(RETRIED); } catch { } }
  };
  let failed = false;
  async function fail(reason) {
    if (failed || !document.body.classList.contains('loading')) return;
    failed = true;
    if (!note.get()) {
      note.set(true);
      const files = [...document.querySelectorAll('script[src], link[href]')].map(e => e.src || e.href);
      await Promise.allSettled([location.href, ...files].map(file => fetch(file, {cache: 'reload'})));
      return location.reload();
    }
    note.set(false);
    const line = (text, tag = 'p') => Object.assign(document.createElement(tag), {textContent: text});
    const again = line('Try again', 'button'); again.onclick = () => location.reload();
    document.getElementById('loader').replaceChildren(line('This toy could not start.'), line(String(reason).slice(0, 300)), again);
  }
  addEventListener('error', e => fail(e.message || 'Could not load ' + (e.target.src || e.target.href)), true);
  addEventListener('unhandledrejection', e => fail(e.reason?.message || e.reason));
  addEventListener('toy-started', () => note.set(false));
})();

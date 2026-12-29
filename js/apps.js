// The drawers of the desk: the Android app, the iPhone app (not made yet) and installing the site itself.
// Also keeps a copy of everything for when there is no connection. sw.js does that part.
const REPO = 'soutarm/desk-toys', APK = `https://github.com/${REPO}/releases/latest/download/desk-toys.apk`;
const drawers = document.getElementById('apps'), note = document.getElementById('note');
const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inApp = +(navigator.userAgent.match(/DeskToysApp\/(\d+)/)?.[1] || 0);              // which Android app this is running in, if it is
const installed = ['standalone', 'fullscreen'].some(mode => matchMedia(`(display-mode: ${mode})`).matches) || navigator.standalone;

function tell(title, text) { document.getElementById('note-title').textContent = title; document.getElementById('note-text').textContent = text; note.showModal(); }

// The number of the newest Android app. 0 if there is none yet, null if there is no way to know.
async function newestApp() {
  try {
    const reply = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`); if (reply.status === 404) return 0; if (!reply.ok) return null;
    return +(await reply.json()).tag_name.match(/^android-(\d+)$/)?.[1] || 0;
  } catch { return null; }
}

let offer = null;                               // the browser's own way to install, when it has one ready
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { drawers.hidden = true; });

const OPEN = {
  async android() {
    if (await newestApp() === 0) return tell('Nearly there', 'The Android app is not ready to download yet. Install works today, and does almost everything it will.');
    location.href = APK;
  },
  iphone() { tell('Coming later', 'There is no iPhone app yet. ' + (isApple ? 'Until then, tap Share in Safari, then Add to Home Screen.' : 'Until then, open this page in Safari on the iPhone, tap Share, then Add to Home Screen.')); },
  async install() {
    if (offer) { offer.prompt(); await offer.userChoice; offer = null; return; }
    if (isApple) return tell('Install Desk Toys', 'Tap Share, then Add to Home Screen. It opens full screen and works without a connection.');
    tell('Install Desk Toys', 'Open your browser\u2019s menu and choose Install or Add to Home screen. If it is not there, this browser can\u2019t install sites, or Desk Toys is already installed.');
  }
};
drawers.addEventListener('click', e => { const button = e.target.closest('button'); if (button) OPEN[button.dataset.app](); });

if (inApp) newestApp().then(newest => {         // the toys keep themselves up to date. This is only for the app around them.
  if (!(newest > inApp)) return;
  for (const button of [...drawers.children]) if (button.dataset.app !== 'android') button.remove(); else button.lastChild.textContent = 'Update the app';
  drawers.hidden = false;
});
else drawers.hidden = !!installed;

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).catch(() => { });

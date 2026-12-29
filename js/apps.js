// The drawers of the desk: the Android app, the iPhone app (not made yet) and the web app, which is this site, installed.
// Also keeps a copy of everything for when there is no connection. sw.js does that part.
const REPO = 'soutarm/desk-toys', APK = `https://github.com/${REPO}/releases/latest/download/desk-toys.apk`;
const drawers = document.getElementById('apps'), note = document.getElementById('note');
const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inApp = +(navigator.userAgent.match(/DeskToysApp\/(\d+)/)?.[1] || 0);              // which Android app this is running in, if it is
const installed = ['standalone', 'fullscreen'].some(mode => matchMedia(`(display-mode: ${mode})`).matches) || navigator.standalone;

// offerWeb: adds a button that goes on to the web app
function tell(title, text, offerWeb = false) {
  document.getElementById('note-title').textContent = title; document.getElementById('note-text').textContent = text; document.getElementById('note-web').hidden = !offerWeb;
  note.returnValue = ''; note.showModal();
}
note.addEventListener('close', () => { if (note.returnValue === 'web') OPEN.web(); });
if (!matchMedia('(pointer: coarse)').matches) drawers.querySelector('[data-app=web] img').src = 'images/apps/laptop.svg';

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
    if (await newestApp() === 0) return tell('Coming soon', 'The Android app is not ready to download yet. The web app is, and it has all the same toys.', true);
    location.href = APK;
  },
  iphone() { tell('Coming later', 'There is no iPhone app yet. The web app has all the same toys.' + (isApple ? '' : ' To get it, open this page on the iPhone.'), isApple); },
  async web() {
    if (offer) { offer.prompt(); await offer.userChoice; offer = null; return; }
    if (isApple) return tell('Get the web app', 'Tap Share, then Add to Home Screen. Desk Toys then opens like any other app, even without a connection.');
    tell('Get the web app', 'Open your browser\u2019s menu and choose Install or Add to Home screen. If you can\u2019t see either, you may already have it, or this browser can\u2019t do it.');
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

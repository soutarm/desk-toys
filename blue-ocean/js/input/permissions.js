// Inside claude.ai the page has to ask Claude before it can use the sensors or camera. Elsewhere this does nothing.
let host = null;
export const allowed = {motion: null, camera: null};      // null: no need to ask, otherwise what claude.ai says

const refresh = async () => { for (const k in allowed) try { allowed[k] = await host.state(k); } catch { } };
export const permissionsReady = (async () => {
  try { host = window.claude && claude.use ? await claude.use('permissions') : null; } catch { }
  if (host) await refresh();
})();

export const mustAsk = what => !!host && allowed[what] !== 'granted';
export async function askHost(what) {
  try { await host.request([what]); } catch { }
  await refresh();
}
export const notInApp = what => `This view does not share the ${what}. Copy the page's link and paste it into Safari or Chrome's address bar. Tapping the link reopens the Claude app.`;

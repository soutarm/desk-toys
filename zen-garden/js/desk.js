// What has been chosen in Options on the desk, for every toy. Only the desk changes it, so a toy just reads it, and again when it comes back into view.
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
// before there was an Options menu, each toy had a Sound button of its own
const before = () => ['tank', 'lava', 'zen', 'cradle', 'fidget'].some(toy => read(toy + '-sound') === '1');

export const desk = {
  get sound() { const saved = read('desk-sound'); return saved === null ? before() : saved === '1'; },
  get volume() { const saved = read('desk-volume'); return saved === null ? .6 : Math.min(1, Math.max(0, +saved / 100 || 0)); },
  get name() { return (read('desk-name') || '').trim().slice(0, 14); },
  get buzz() { return read('desk-buzz') !== '0'; }
};
export function onDesk(call) {
  addEventListener('storage', e => { if (!e.key || e.key.startsWith('desk-')) call(); });       // changed in another tab
  addEventListener('pageshow', e => { if (e.persisted) call(); });                              // back from the desk, as it was left
}

// The moment a toy is pressed, it is picked up off the desk while its page loads, so nobody has to press twice.
// css/picked.css says what that looks like.
const toys = document.getElementById('toys');
const GIVE_UP = 20000;                          // milliseconds. If the page never comes, the toy goes back so that it can be tried again
let timer;

function putBack() {
  clearTimeout(timer); document.body.classList.remove('leaving');
  for (const toy of toys.querySelectorAll('.picked')) { toy.classList.remove('picked'); toy.querySelector('a').removeAttribute('aria-busy'); }
}
toys.addEventListener('click', e => {
  const link = e.target.closest('a'); if (!link) return;
  if (document.body.classList.contains('leaving')) return e.preventDefault();          // already on the way
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;                        // opening it in another tab
  link.closest('li').classList.add('picked'); link.setAttribute('aria-busy', 'true'); document.body.classList.add('leaving');
  timer = setTimeout(() => { putBack(); dispatchEvent(new Event('put-back')); }, GIVE_UP);
});
toys.addEventListener('contextmenu', e => { if (matchMedia('(pointer:coarse)').matches) e.preventDefault(); });        // a long press by a small hand
addEventListener('pageshow', putBack);          // coming back to the desk finds everything in its place

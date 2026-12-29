// The loading screen. index.html shows it and css/loader.css draws it, so it is there before any script. This fills the bar and takes it away.
const loader = document.getElementById('loader');
let wanted = 0, got = 0;

// Counts a file that has to arrive before the toy can start. Pass the promise for it.
export function track(file) {
  wanted++;
  file.then(() => { got++; loader.querySelector('#loader-bar i').style.transform = `translateX(${(got / wanted - 1) * 80}%)`; }, () => { });
  return file;
}
// The toy is drawn, or cannot be: either way there is something better to look at
export function hideLoader() {
  if (!document.body.classList.contains('loading')) return;
  document.body.classList.remove('loading'); dispatchEvent(new Event('toy-started')); loader.classList.add('done');
  setTimeout(() => loader.remove(), 500);
}

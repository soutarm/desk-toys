// The cloth behind the plane. It is painted for each trip, because the words change.
const WIDTH = 1024, HEIGHT = 128, LONGEST = 790;
export const BANNER_SHAPE = WIDTH / HEIGHT;
let canvas;

// Returns the canvas and how far along it the cloth begins, 0 to 1: short greetings leave the left side empty
export function paintBanner(english) {
  const text = window.deskWords.t(english);
  canvas ||= Object.assign(document.createElement('canvas'), {width: WIDTH, height: HEIGHT});
  const x = canvas.getContext('2d'); x.clearRect(0, 0, WIDTH, HEIGHT);
  const write = size => { x.font = `800 ${size}px ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif`; return x.measureText(text).width; };
  const wide = write(62); if (wide > LONGEST) write(Math.floor(62 * LONGEST / wide));            // smaller letters for a long name
  const right = WIDTH - 90, left = right - Math.min(LONGEST, wide) - 96;
  x.strokeStyle = '#4a5570'; x.lineWidth = 4; x.beginPath(); x.moveTo(right, 20); x.lineTo(1022, 64); x.lineTo(right, 108); x.stroke();     // tow lines
  const flag = new Path2D(); flag.moveTo(right, 14); flag.lineTo(left, 14); flag.lineTo(left + 30, 64); flag.lineTo(left, 114); flag.lineTo(right, 114); flag.closePath();
  x.fillStyle = '#fffaf0'; x.fill(flag);
  x.save(); x.clip(flag);
  x.fillStyle = '#f0382c'; x.fillRect(0, 14, WIDTH, 11); x.fillRect(0, 103, WIDTH, 11);
  x.fillStyle = '#5b86b833'; x.fillRect(0, 84, WIDTH, 19); x.restore();
  x.fillStyle = '#16306e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, (left + 30 + right) / 2, 66, LONGEST);
  return {canvas, from: (left - 6) / WIDTH};
}

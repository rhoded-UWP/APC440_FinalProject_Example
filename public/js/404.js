// 404 page: "404" pills fall into the stage and pile up at the bottom.
//
// How the pile works: the stage is split into thin columns, and each column
// remembers the height of the pile there (the "height map"). A falling pill
// stops where its lowest edge first touches the pile, and then it raises the
// columns it covers. No physics library needed, just a little geometry.

const stage = document.querySelector('#stage');
const pile = document.querySelector('#pile');
const copy = document.querySelector('#lost-copy');
const dropButton = document.querySelector('#drop-button');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const COLUMN = 6;      // width of one height-map column, in pixels
const GRAVITY = 2600;  // pixels per second squared, for the fall time

let tops = [];         // the y value of the pile surface in each column
let width = 0;
let height = 0;
let pillW = 0;
let pillH = 0;

// Clear the stage and size the pills to fit the screen.
function reset() {
  pile.replaceChildren();
  ({ width, height } = stage.getBoundingClientRect());
  pillW = Math.max(80, Math.min(140, width / 11));
  pillH = pillW * 0.3;
  tops = new Array(Math.ceil(width / COLUMN)).fill(height);
}

// The four corners of a pill turned by angle a, measured from its center.
function corners(a) {
  const cos = Math.cos(a), sin = Math.sin(a);
  const hw = pillW / 2, hh = pillH / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) =>
    [x * cos - y * sin, x * sin + y * cos]);
}

// Where a vertical line at dx crosses the turned pill: its top and bottom y.
function slice(pts, dx) {
  let top = Infinity, bottom = -Infinity;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 4];
    if ((dx < x1) === (dx < x2)) continue; // this edge does not cross the line
    const y = y1 + ((dx - x1) / (x2 - x1)) * (y2 - y1);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return [top, bottom];
}

// Find where a pill centered at x with angle a comes to rest.
function restingY(x, a) {
  const pts = corners(a);
  let y = Infinity;
  tops.forEach((surface, i) => {
    const [, bottom] = slice(pts, i * COLUMN + COLUMN / 2 - x);
    if (bottom > -Infinity) y = Math.min(y, surface - bottom);
  });
  return y;
}

// Raise the pile under a pill that just landed.
function addToPile(x, y, a) {
  const pts = corners(a);
  tops.forEach((surface, i) => {
    const [top] = slice(pts, i * COLUMN + COLUMN / 2 - x);
    if (top < Infinity) tops[i] = Math.min(surface, y + top);
  });
}

function dropPill(target = pillW / 2 + Math.random() * (width - pillW)) {
  // Try a few nearby spots and angles, and keep the one that settles lowest.
  // That is how a real pill acts: it slides off a peak and tips into a gap.
  // A few land upside down.
  let best = { x: target, y: -Infinity, a: 0 };
  for (let n = 0; n < 12; n++) {
    const x = Math.min(Math.max(target + (Math.random() - 0.5) * pillW * 1.5,
      pillW / 2), width - pillW / 2);
    let a = (Math.random() - 0.5) * 1.3;
    if (Math.random() < 0.12) a += Math.PI;
    const y = restingY(x, a);
    if (y > best.y) best = { x, y, a };
  }

  // Keep the pile below the text. When it gets too tall, start over.
  const limit = copy.offsetTop + copy.offsetHeight + pillH;
  if (best.y - pillH < limit && pile.childElementCount > 0) {
    reset();
    return dropPill(target);
  }
  addToPile(best.x, best.y, best.a);

  const el = document.createElement('span');
  el.textContent = '404';
  el.style.width = `${pillW}px`;
  el.style.height = `${pillH}px`;
  el.style.fontSize = `${pillH * 0.55}px`;
  // The pile layer sits on the floor of the stage, so y is measured up from
  // the bottom. Then the pile stays on the floor if the stage grows taller.
  const floor = height;
  const place = (x, y, a) =>
    `translate(${x - pillW / 2}px, ${y - floor - pillH / 2}px) rotate(${a}rad)`;
  el.style.transform = place(best.x, best.y, best.a);
  pile.append(el);

  if (reduceMotion) return; // no falling, the pill simply appears

  // Fall time from gravity: distance = 1/2 g t squared. The pill starts
  // above the stage where it was dropped and drifts to its resting spot.
  const { x, y, a } = best;
  const startY = -pillH * 2;
  const seconds = Math.sqrt((2 * (y - startY)) / GRAVITY);
  const spin = (Math.random() - 0.5) * 3;
  el.animate([
    { transform: place(target, startY, a + spin), easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
    { transform: place(x, y, a), offset: 0.8, easing: 'ease-out' },
    { transform: place(x, y - pillH * 0.3, a + spin * 0.03), offset: 0.9, easing: 'ease-in' },
    { transform: place(x, y, a) },
  ], { duration: (seconds * 1000) / 0.8 });
}

// Drop a handful, one after another.
function shower(count) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => dropPill(), reduceMotion ? 0 : i * 110);
  }
}

// A click or tap on the stage drops a pill right where it happened.
stage.addEventListener('click', (event) => {
  if (event.target.closest('a, button')) return;
  dropPill(event.clientX - stage.getBoundingClientRect().left);
});

dropButton.addEventListener('click', () => shower(6));

// Start over when the window width changes, so the pile fits again.
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (stage.getBoundingClientRect().width !== width) start();
  }, 200);
});

// Enough pills to cover the floor about one deep: fewer on a phone.
function start() {
  reset();
  shower(Math.round((width / pillW) * 1.2));
}

start();

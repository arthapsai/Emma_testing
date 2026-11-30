const canvas = document.querySelector('[data-node-id="4606:19623"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const layer = id => canvas.querySelector(`[data-node-id="4606:${id}"]`);
const fallingLeaf = layer('19675');
const driedLeaves = layer('19674');
const pattern = layer('19626');
const hills = layer('19635');
const logo = layer('19676');
const logoImage = logo.querySelector('#written-logo');
const logoStrokes = [...logo.querySelectorAll('[data-write]')].map(stroke => ({
  stroke,
  range: stroke.dataset.write.split(' ').map(Number),
}));
const people = [
  {element: layer('19668'), distance: 255},
  {element: layer('19669'), distance: 300},
];
const trays = [
  {element: layer('19640'), focusY: 1810, range: 153},
  {element: layer('19639'), focusY: 2020, range: 165},
  {element: layer('19638'), focusY: 2450, range: 180},
];
let canvasScale = 1;
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);

function paintHarvesting() {
  for (const {element, distance} of people) {
    const top = element.offsetTop * canvasScale - scrollY;
    const height = element.offsetHeight * canvasScale;
    const progress = clamp((innerHeight - top) / (innerHeight + height));
    const offset = distance * Math.sin(progress * Math.PI) * (1 - 2 * progress);
    // Keep the cutout close to the seam as it leaves the scene.
    const drift = offset >= 0 ? offset * 2 : offset * 0.65;
    element.style.setProperty('--drift', reducedMotion.matches ? '0px' : `${drift}px`);
  }
  const focusY = (scrollY + innerHeight * 0.49) / canvasScale;
  for (const {element, focusY: trayY, range} of trays) {
    const proximity = 1 - clamp(Math.abs(focusY - trayY) / range);
    const highlight = reducedMotion.matches ? 0 : ease(proximity);
    const growth = 0.075 * highlight;
    element.style.transform = `translate(${-element.offsetWidth * growth}px, ${-78 * highlight}px) scale(${1 + growth})`;
  }
}

function paintPattern() {
  const progress = ease(clamp(scrollY / Math.max(1, 1350 * canvasScale)));
  hills.style.setProperty('--hill-drift', reducedMotion.matches ? '0px' : `${100 * progress}px`);
  const top = pattern.offsetTop * canvasScale - scrollY;
  const distance = Math.max(1, Math.min(innerHeight * 0.74, pattern.offsetHeight * canvasScale));
  const reveal = reducedMotion.matches ? 1 : ease(clamp((innerHeight - top) / distance));
  pattern.style.setProperty('--pattern-flow', 0.29 + reveal * 0.71);
}

function paintFallingLeaf() {
  const startX = fallingLeaf.offsetLeft + fallingLeaf.offsetWidth / 2;
  const startY = fallingLeaf.offsetTop + fallingLeaf.offsetHeight / 2;
  const endX = driedLeaves.offsetLeft + driedLeaves.offsetWidth * 0.497;
  const endY = driedLeaves.offsetTop + driedLeaves.offsetHeight * 0.62;

  const viewportStart = startY * canvasScale - innerHeight * 0.68;
  const viewportEnd = endY * canvasScale - innerHeight * 0.48;
  const travel = Math.max(1, viewportEnd - viewportStart);
  const scrollProgress = (scrollY - viewportStart) / travel;
  const progress = reducedMotion.matches ? 1 : clamp(scrollProgress);

  // Swing through the air, then reduce the sway as the leaf meets the pile.
  const flutter = Math.sin(Math.PI * progress) * (1 - progress * 0.5);
  const sway = Math.sin(progress * Math.PI * 7) * flutter;
  const x = (endX - startX) * progress + 235 * sway;
  const y = (endY - startY) * progress;
  const angle = 24 * progress + 39 * sway;
  const size = 1 - 0.52 * progress;
  fallingLeaf.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${size})`;
}

function paintLogo() {
  const top = logo.offsetTop * canvasScale - scrollY;
  const progress = reducedMotion.matches ? 1 : clamp((0.94 - top / innerHeight) / 0.48);
  if (progress === 1) {
    logoImage.removeAttribute('mask');
    return;
  }
  for (const {stroke, range: [start, end]} of logoStrokes) {
    const drawn = clamp((progress - start) / (end - start));
    stroke.style.visibility = drawn === 0 ? 'hidden' : 'visible';
    stroke.style.strokeDashoffset = 1 - drawn;
  }
  logoImage.setAttribute('mask', 'url(#logo-writing-mask)');
}

let pending = false;
function paint() {
  pending = false;
  paintHarvesting();
  paintPattern();
  paintFallingLeaf();
  paintLogo();
}

function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(paint);
}

function resize() {
  canvasScale = document.documentElement.clientWidth / 1440;
  canvas.style.setProperty('--canvas-scale', canvasScale);
  schedule();
}

addEventListener('resize', resize);
addEventListener('scroll', schedule, {passive: true});
reducedMotion.addEventListener('change', schedule);
canvas.querySelector('button').addEventListener('click', () => {
  scrollTo({top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
});
resize();

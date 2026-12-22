// Camera stops through the data centre. The aisle runs along -z.
// side = where the content card sits on screen (opposite to where the camera looks).
export const STOPS = [
  { id: "hero", label: "Entrance", side: "bottom", pos: [0, 1.65, 8.6], look: [0, 1.6, 0], phonePos: [0, 1.75, 11.2] },
  { id: "about", label: "About", side: "right", pos: [0.35, 1.62, -1.4], look: [-2.4, 1.45, -5.2] },
  { id: "exp0", label: "Bay 01", side: "left", pos: [-0.35, 1.6, -7.6], look: [2.4, 1.4, -11] },
  { id: "exp1", label: "Bay 02", side: "right", pos: [0.35, 1.6, -12.6], look: [-2.4, 1.4, -16] },
  { id: "exp2", label: "Bay 03", side: "left", pos: [-0.35, 1.6, -17.6], look: [2.4, 1.4, -21] },
  { id: "exp3", label: "Bay 04", side: "right", pos: [0.35, 1.6, -22.6], look: [-2.4, 1.4, -26] },
  { id: "proj0", label: "Screen 01", side: "right", pos: [0.9, 1.7, -35.2], look: [-6, 1.95, -38] },
  { id: "proj1", label: "Screen 02", side: "left", pos: [-0.9, 1.7, -39.2], look: [6, 1.95, -42] },
  { id: "proj2", label: "Screen 03", side: "right", pos: [0.9, 1.7, -43.2], look: [-6, 1.95, -46] },
  { id: "skills", label: "Toolkit", side: "bottom", pos: [0, 1.3, -44.5], look: [0, 3.35, -51] },
  { id: "contact", label: "Contact", side: "left", pos: [-0.6, 1.7, -48], look: [-2.1, 1.95, -56] },
];

// Experience bays: which rack side and z range light up orange for each bay.
export const BAYS = [
  { side: 1, z0: -12.7, z1: -9.3 },
  { side: -1, z0: -17.7, z1: -14.3 },
  { side: 1, z0: -22.7, z1: -19.3 },
  { side: -1, z0: -27.7, z1: -24.3 },
];

export const STOP_VH = 1.5; // scroll length per stop, in viewport heights
export const HOLD = 0.5; // share of each stop where the camera rests

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Scroll position -> camera position along the stops (with a rest at each stop).
export function scrollToParam(scrollY, vh) {
  const f = Math.max(0, scrollY) / (vh * STOP_VH);
  const last = STOPS.length - 1;
  const i = Math.min(last, Math.floor(f));
  if (i >= last) return last;
  const local = f - i;
  return i + ease(clamp((local - HOLD) / (1 - HOLD), 0, 1));
}

export const scrollForStop = (i, vh) => i * STOP_VH * vh;

// Shared between the 3D scene and the HTML overlay.
export const dcStore = { param: 0, alive: false, pointerX: 0, pointerY: 0, vh: 0 };

// A steady viewport height. Phone browsers change innerHeight while the address bar
// slides in and out; using that directly would make the camera jump. We only take a
// new value when the width changes (rotation, window resize), not on bar movement.
let lastW = 0;
export function getVH() {
  if (typeof window === "undefined") return 800;
  const w = window.innerWidth;
  if (!dcStore.vh || w !== lastW) {
    lastW = w;
    dcStore.vh = window.innerHeight;
  }
  return dcStore.vh;
}

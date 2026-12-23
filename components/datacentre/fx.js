"use client";
// Realism layer for the data centre: procedural surface maps (no downloads),
// baked-looking contact shadows, light beams through haze, dust and floor mist.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { dcStore } from "./stops";

/* ================= helpers ================= */

export function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function toTexture(canvas, { srgb = false, repeat, wrap = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// A copy that shares the same pixels but tiles differently.
export function tiled(tex, rx, ry, ox = 0, oy = 0) {
  const t = tex.clone();
  t.repeat.set(rx, ry);
  t.offset.set(ox, oy);
  t.needsUpdate = true;
  return t;
}

// Height canvas (grey) -> tangent-space normal map canvas.
export function heightToNormal(src, strength = 2) {
  const w = src.width;
  const h = src.height;
  const d = src.getContext("2d").getImageData(0, 0, w, h).data;
  const out = makeCanvas(w, h);
  const og = out.getContext("2d");
  const img = og.createImageData(w, h);
  const H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * strength;
      const dy = (H(x, y - 1) - H(x, y + 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = ((dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  og.putImageData(img, 0, 0);
  return out;
}

function blob(g, x, y, r, color) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, color);
  grd.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = grd;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function grain(g, w, h, amount, r, alpha = 0.06) {
  for (let k = 0; k < amount; k++) {
    const v = Math.floor(r() * 255);
    g.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

/* ================= raised floor (60 cm tiles) ================= */

export const TILE = 0.6;
const FLOOR_TEX_M = 4.8; // metres covered by one texture repeat (8 x 8 tiles)

function floorMaps(wear) {
  const S = 1024;
  const px = S / 8;
  const r = rng(77);
  const color = makeCanvas(S, S);
  const rough = makeCanvas(S, S);
  const height = makeCanvas(S, S);
  const gc = color.getContext("2d");
  const gr = rough.getContext("2d");
  const gh = height.getContext("2d");
  gh.fillStyle = "rgb(150,150,150)";
  gh.fillRect(0, 0, S, S);
  for (let ty = 0; ty < 8; ty++) {
    for (let tx = 0; tx < 8; tx++) {
      const x = tx * px;
      const y = ty * px;
      // every tile is a slightly different shade and gloss, like real laid tiles
      const tone = 13 + Math.floor(r() * 6);
      gc.fillStyle = `rgb(${tone - 2},${tone},${tone + 5})`;
      gc.fillRect(x, y, px, px);
      const rv = 105 + Math.floor(r() * 40);
      gr.fillStyle = `rgb(${rv},${rv},${rv})`;
      gr.fillRect(x, y, px, px);
      // bevelled edge
      gh.fillStyle = "rgb(120,120,120)";
      gh.fillRect(x, y, px, 3);
      gh.fillRect(x, y, 3, px);
      gh.fillStyle = "rgb(165,165,165)";
      gh.fillRect(x + 3, y + 3, px - 6, 2);
      gh.fillRect(x + 3, y + 3, 2, px - 6);
    }
  }
  // seams: dark, rough, recessed
  for (let k = 0; k <= 8; k++) {
    const p = k * px;
    gc.fillStyle = "rgba(0,0,0,0.85)";
    gc.fillRect(p - 1, 0, 2, S);
    gc.fillRect(0, p - 1, S, 2);
    gr.fillStyle = "rgb(235,235,235)";
    gr.fillRect(p - 1, 0, 2, S);
    gr.fillRect(0, p - 1, S, 2);
    gh.fillStyle = "rgb(20,20,20)";
    gh.fillRect(p - 1, 0, 2, S);
    gh.fillRect(0, p - 1, S, 2);
  }
  // smudges and shoe scuffs: patches where the shine is dulled or polished
  for (let k = 0; k < 70; k++) {
    const x = r() * S;
    const y = r() * S;
    const rad = 20 + r() * 120;
    blob(gr, x, y, rad, r() < 0.6 ? `rgba(200,200,200,${0.12 + r() * 0.2})` : `rgba(40,40,40,${0.1 + r() * 0.18})`);
    if (r() < 0.4) blob(gc, x, y, rad * 0.8, `rgba(40,44,52,${0.08 + r() * 0.1})`);
  }
  // fine scratches
  gr.lineCap = "round";
  for (let k = 0; k < 260; k++) {
    const x = r() * S;
    const y = r() * S;
    const len = 6 + r() * 40;
    const a = r() * Math.PI;
    gr.strokeStyle = `rgba(230,230,230,${0.15 + r() * 0.35})`;
    gr.lineWidth = 0.6 + r();
    gr.beginPath();
    gr.moveTo(x, y);
    gr.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    gr.stroke();
    gh.strokeStyle = "rgba(110,110,110,0.5)";
    gh.lineWidth = 0.8;
    gh.beginPath();
    gh.moveTo(x, y);
    gh.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    gh.stroke();
  }
  // dust specks
  grain(gc, S, S, 5000, r, 0.05);
  grain(gr, S, S, 9000, r, 0.08);
  const normal = heightToNormal(height, 3);
  if (wear) {
    // real scanned wear (Poly Haven, CC0) laid over the tiles, two repeats per texture
    const gn = normal.getContext("2d");
    for (const [gx, img, alpha, op] of [
      [gr, wear.rough, 0.55, "overlay"],
      [gn, wear.normal, 0.45, "source-over"],
    ]) {
      gx.save();
      gx.globalAlpha = alpha;
      gx.globalCompositeOperation = op;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) gx.drawImage(img, (i * S) / 2, (j * S) / 2, S / 2, S / 2);
      gx.restore();
    }
    // redraw the seams on top so the wear never fills them in
    for (let k = 0; k <= 8; k++) {
      const p = k * px;
      gr.fillStyle = "rgb(235,235,235)";
      gr.fillRect(p - 1, 0, 2, S);
      gr.fillRect(0, p - 1, S, 2);
    }
  }
  return {
    map: toTexture(color, { srgb: true }),
    roughnessMap: toTexture(rough),
    normalMap: toTexture(normal),
  };
}

// Tiles the maps over a floor plane so the seams fall on a 60 cm grid at x = 0 and z = 0.
export function useFloorMaps(width, length, zFar, lite) {
  const sfx = lite ? "-512" : "";
  const [wr, wn] = useTexture([`/textures/floor-wear-rough${sfx}.jpg`, `/textures/floor-wear-normal${sfx}.jpg`]);
  return useMemo(() => {
    const m = floorMaps({ rough: wr.image, normal: wn.image });
    const rx = width / FLOOR_TEX_M;
    const ry = length / FLOOR_TEX_M;
    const ox = -(width / 2) / FLOOR_TEX_M;
    const oy = -zFar / FLOOR_TEX_M;
    for (const t of Object.values(m)) {
      t.repeat.set(rx, ry);
      t.offset.set(ox, oy);
    }
    return m;
  }, [width, length, zFar, wr, wn]);
}

// Perforated airflow tiles in the cold aisle.
export function PerforatedTiles({ zFrom, zTo, xs = [-1.5, 1.5] }) {
  const ref = useRef();
  const tex = useMemo(() => {
    const S = 256;
    const c = makeCanvas(S, S);
    const g = c.getContext("2d");
    g.fillStyle = "#1a1e25";
    g.fillRect(0, 0, S, S);
    g.fillStyle = "#050608";
    const n = 16;
    const step = (S - 30) / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.beginPath();
        g.arc(15 + step * (i + 0.5), 15 + step * (j + 0.5), step * 0.32, 0, Math.PI * 2);
        g.fill();
      }
    g.strokeStyle = "rgba(255,255,255,0.08)";
    g.lineWidth = 3;
    g.strokeRect(2, 2, S - 4, S - 4);
    const r = rng(5);
    grain(g, S, S, 1500, r, 0.06);
    return toTexture(c, { srgb: true, wrap: false });
  }, []);
  const spots = useMemo(() => {
    const list = [];
    let k = 0;
    for (let z = Math.ceil(zFrom / TILE) * TILE; z > zTo; z -= TILE, k++) {
      if (k % 3 === 2) continue; // two vented tiles, then a solid one
      for (const x of xs) list.push([x, z - TILE / 2]);
    }
    return list;
  }, [zFrom, zTo, xs]);
  useMemo(() => {
    if (!ref.current) return;
  }, []);
  return (
    <instancedMesh
      ref={(m) => {
        ref.current = m;
        if (!m) return;
        const o = new THREE.Object3D();
        spots.forEach(([x, z], i) => {
          o.position.set(x, 0.003, z);
          o.rotation.set(-Math.PI / 2, 0, 0);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }}
      args={[undefined, undefined, spots.length]}
      renderOrder={1}
    >
      <planeGeometry args={[TILE - 0.01, TILE - 0.01]} />
      <meshStandardMaterial map={tex} metalness={0.7} roughness={0.55} envMapIntensity={0.5} polygonOffset polygonOffsetFactor={-2} />
    </instancedMesh>
  );
}

/* ================= metal, rack fronts, concrete ================= */

// Brushed steel with dust settling towards the top and the odd fingerprint.
export function useBrushedMetal() {
  return useMemo(() => {
    const S = 256;
    const r = rng(31);
    const rough = makeCanvas(S, S);
    const g = rough.getContext("2d");
    g.fillStyle = "rgb(110,110,110)";
    g.fillRect(0, 0, S, S);
    for (let k = 0; k < 900; k++) {
      const v = 80 + Math.floor(r() * 90);
      g.fillStyle = `rgba(${v},${v},${v},0.35)`;
      g.fillRect(r() * S, 0, 1, S);
    }
    const dust = g.createLinearGradient(0, 0, 0, S * 0.35);
    dust.addColorStop(0, "rgba(220,220,220,0.55)");
    dust.addColorStop(1, "rgba(220,220,220,0)");
    g.fillStyle = dust;
    g.fillRect(0, 0, S, S * 0.35);
    for (let k = 0; k < 8; k++) blob(g, r() * S, S * 0.3 + r() * S * 0.6, 6 + r() * 8, "rgba(210,210,210,0.35)");
    const height = makeCanvas(S, S);
    const gh = height.getContext("2d");
    gh.drawImage(rough, 0, 0);
    return { roughnessMap: toTexture(rough), normalMap: toTexture(heightToNormal(height, 0.6)) };
  }, []);
}

// Surface maps for the rack front: gloss, fingerprints by the handles, dust at the top,
// and a normal map built from the panel layout so vents and drive bays catch light.
export function rackFrontMaps(colorCanvas) {
  const w = colorCanvas.width;
  const h = colorCanvas.height;
  const r = rng(12);
  const rough = makeCanvas(w, h);
  const g = rough.getContext("2d");
  g.fillStyle = "rgb(120,120,120)";
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.35;
  g.drawImage(colorCanvas, 0, 0);
  g.globalAlpha = 1;
  for (let k = 0; k < 40; k++) {
    const left = r() < 0.5;
    blob(g, left ? 19 + r() * 10 : w - 19 - r() * 10, r() * h, 5 + r() * 7, "rgba(40,40,40,0.4)"); // fingerprints on handles
  }
  const dust = g.createLinearGradient(0, 0, 0, h * 0.18);
  dust.addColorStop(0, "rgba(230,230,230,0.5)");
  dust.addColorStop(1, "rgba(230,230,230,0)");
  g.fillStyle = dust;
  g.fillRect(0, 0, w, h * 0.18);
  grain(g, w, h, 3000, r, 0.1);
  const height = makeCanvas(w, h);
  const gh = height.getContext("2d");
  gh.filter = "grayscale(1) contrast(1.6)";
  gh.drawImage(colorCanvas, 0, 0);
  return { roughnessMap: toTexture(rough, { wrap: false }), normalMap: toTexture(heightToNormal(height, 4), { wrap: false }) };
}

// Scanned concrete wall (Poly Haven "Concrete Wall 008", CC0). Phones get the 512 px set.
export function useScannedConcrete(lite) {
  const sfx = lite ? "-512" : "";
  const [map, normalMap, roughnessMap] = useTexture([`/textures/wall-color${sfx}.jpg`, `/textures/wall-normal${sfx}.jpg`, `/textures/wall-rough${sfx}.jpg`]);
  return useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [map, normalMap, roughnessMap]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
    return { map, normalMap, roughnessMap };
  }, [map, normalMap, roughnessMap]);
}

// Sealed concrete made in code (kept as a fallback).
export function useConcrete() {
  return useMemo(() => {
    const S = 512;
    const r = rng(55);
    const c = makeCanvas(S, S);
    const g = c.getContext("2d");
    g.fillStyle = "rgb(22,24,28)";
    g.fillRect(0, 0, S, S);
    for (let k = 0; k < 160; k++) blob(g, r() * S, r() * S, 20 + r() * 90, `rgba(${r() < 0.5 ? "40,42,48" : "8,9,11"},${0.15 + r() * 0.2})`);
    grain(g, S, S, 14000, r, 0.07);
    g.fillStyle = "rgba(0,0,0,0.35)";
    for (let y = 0; y < S; y += S / 4) g.fillRect(0, y, S, 2);
    for (let k = 0; k < 220; k++) {
      g.fillStyle = "rgba(0,0,0,0.6)";
      g.beginPath();
      g.arc(r() * S, r() * S, 0.6 + r() * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    const rough = makeCanvas(S, S);
    const gr = rough.getContext("2d");
    gr.filter = "grayscale(1) invert(1) contrast(0.7) brightness(1.1)";
    gr.drawImage(c, 0, 0);
    const height = makeCanvas(S, S);
    height.getContext("2d").filter = "grayscale(1) contrast(1.4) brightness(4)";
    height.getContext("2d").drawImage(c, 0, 0);
    return {
      map: toTexture(c, { srgb: true }),
      roughnessMap: toTexture(rough),
      normalMap: toTexture(heightToNormal(height, 1.5)),
    };
  }, []);
}

/* ================= soft contact shadows (fake ambient occlusion) ================= */

function useShadowTextures() {
  return useMemo(() => {
    const lin = makeCanvas(256, 8);
    const gl = lin.getContext("2d");
    const grd = gl.createLinearGradient(0, 0, 256, 0);
    grd.addColorStop(0, "rgba(0,0,0,0.92)");
    grd.addColorStop(0.25, "rgba(0,0,0,0.45)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    gl.fillStyle = grd;
    gl.fillRect(0, 0, 256, 8);
    const rad = makeCanvas(256, 256);
    const gr = rad.getContext("2d");
    const rg = gr.createRadialGradient(128, 128, 10, 128, 128, 128);
    rg.addColorStop(0, "rgba(0,0,0,0.85)");
    rg.addColorStop(0.55, "rgba(0,0,0,0.45)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    gr.fillStyle = rg;
    gr.fillRect(0, 0, 256, 256);
    return { lin: toTexture(lin, { wrap: false }), rad: toTexture(rad, { wrap: false }) };
  }, []);
}

// edge: [x, z] where the dark side touches, dir: unit vector pointing away from the object, length along it
function EdgeShadow({ tex, x, z, nx, nz, length, depth = 0.5, y = 0.004 }) {
  const yaw = Math.atan2(-nz, nx);
  return (
    <mesh position={[x + nx * depth * 0.5, y, z + nz * depth * 0.5]} rotation={[-Math.PI / 2, 0, yaw]} renderOrder={2}>
      <planeGeometry args={[depth, length]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export function ContactShadows({ aisleHalf, aisleZ0, aisleZ1, roomHalf, roomZ0, roomZ1, desks }) {
  const t = useShadowTextures();
  const aLen = aisleZ0 - aisleZ1;
  const aMid = (aisleZ0 + aisleZ1) / 2;
  const rLen = roomZ0 - roomZ1;
  const rMid = (roomZ0 + roomZ1) / 2;
  return (
    <group>
      {/* rack bases */}
      <EdgeShadow tex={t.lin} x={aisleHalf} z={aMid} nx={-1} nz={0} length={aLen} depth={0.55} />
      <EdgeShadow tex={t.lin} x={-aisleHalf} z={aMid} nx={1} nz={0} length={aLen} depth={0.55} />
      {/* control room walls */}
      <EdgeShadow tex={t.lin} x={roomHalf - 0.08} z={rMid} nx={-1} nz={0} length={rLen} depth={0.8} />
      <EdgeShadow tex={t.lin} x={-roomHalf + 0.08} z={rMid} nx={1} nz={0} length={rLen} depth={0.8} />
      <EdgeShadow tex={t.lin} x={0} z={roomZ1 + 0.1} nx={0} nz={1} length={roomHalf * 2} depth={0.8} />
      <EdgeShadow tex={t.lin} x={0} z={roomZ0 - 0.08} nx={0} nz={-1} length={roomHalf * 2} depth={0.7} />
      {/* desks */}
      {desks.map(([x, z, yaw]) => (
        <mesh key={`${x}${z}`} position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, yaw]} renderOrder={2}>
          <planeGeometry args={[2.3, 1.3]} />
          <meshBasicMaterial map={t.rad} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ================= light beams through haze ================= */

const beamVert = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying float vY; varying float vD;
  void main() {
    vY = uv.y;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalMatrix * normal;
    vV = -mv.xyz; // normalised per pixel, safely, in the fragment shader
    vD = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const beamFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; uniform float uTime;
  varying vec3 vN; varying vec3 vV; varying float vY; varying float vD;
  // normalize() of a zero vector is NaN; that happens when the camera passes through a
  // beam, and bloom then spreads the NaN over the whole frame (a one-frame black flash).
  vec3 safeNorm(vec3 v) { return v * inversesqrt(max(dot(v, v), 1e-8)); }
  void main() {
    // soft edges: strongest where you look through the middle of the shaft
    float facing = pow(clamp(abs(dot(safeNorm(vN), safeNorm(vV))), 0.0, 1.0), 3.0);
    float fall = pow(clamp(vY, 0.0, 1.0), 2.2);
    float flicker = 0.92 + 0.08 * sin(uTime * 0.7 + vY * 3.0);
    // fade out when the camera walks through a beam, so it never turns into a flat sheet
    float near = smoothstep(0.8, 3.5, vD);
    float a = clamp(facing * fall * uOpacity * flicker * near, 0.0, 1.0);
    if (!(a == a)) a = 0.0; // last guard: never let a NaN reach the screen
    gl_FragColor = vec4(uColor * a, 1.0);
  }`;

function beamMaterial(color, opacity) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 } },
    vertexShader: beamVert,
    fragmentShader: beamFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function poolTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext("2d");
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,255,255,1)");
  rg.addColorStop(0.4, "rgba(255,255,255,0.35)");
  rg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  return toTexture(c, { wrap: false });
}

// spots: [{ p: [x, yTop, z], h, w, len }] where w x len is the light fitting size
export function LightBeams({ spots, color = "#bcd2ff", opacity = 0.035, window: win }) {
  const mat = useMemo(() => beamMaterial(color, opacity), [color, opacity]);
  const winMat = useMemo(() => beamMaterial("#ff9a5a", 0.1), []);
  const pool = useMemo(poolTexture, []);
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.5, 1.6, 1, 24, 1, true);
    g.translate(0, -0.5, 0); // top at the fitting
    return g;
  }, []);
  const winGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(2.2, 3.6, 1, 24, 1, true);
    return g;
  }, []);
  const winQuat = useMemo(() => {
    if (!win) return null;
    const dir = new THREE.Vector3(...win.dir).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }, [win]);
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime;
    // the sunset shaft grows stronger as you walk towards the window
    winMat.uniforms.uOpacity.value = 0.04 + 0.08 * THREE.MathUtils.smoothstep(dcStore.param, 8, 10);
  });
  return (
    <group>
      {spots.map((s, i) => (
        <group key={i} position={s.p}>
          <mesh geometry={geo} material={mat} scale={[s.w, s.h, s.len]} renderOrder={3} />
          <mesh position={[0, -s.p[1] + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
            <planeGeometry args={[s.w * 3.2, s.len * 2.2]} />
            <meshBasicMaterial map={pool} color={new THREE.Color(color).multiplyScalar(0.08)} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {win && <mesh geometry={winGeo} material={winMat} position={win.center} quaternion={winQuat} scale={[1, win.length, 1]} renderOrder={3} />}
    </group>
  );
}

/* ================= floating dust ================= */

const dustVert = /* glsl */ `
  uniform float uTime; uniform vec3 uCam; uniform vec3 uBox; uniform float uSize; uniform float uDpr;
  attribute float aSeed;
  varying float vA;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.11 + aSeed * 6.0) * 0.35;
    p.z += cos(uTime * 0.09 + aSeed * 4.0) * 0.35;
    p.y += uTime * 0.018 * (0.4 + aSeed);
    // the dust volume follows the camera so there is always some in view
    p.xz = mod(p.xz - uCam.xz + uBox.xz * 0.5, uBox.xz) - uBox.xz * 0.5 + uCam.xz;
    p.y = mod(p.y, uBox.y) + 0.05;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float d = -mv.z;
    gl_PointSize = uSize * uDpr * (0.6 + aSeed) / max(d, 0.1);
    float tw = sin(uTime * (0.4 + aSeed) + aSeed * 20.0);
    vA = smoothstep(0.4, 1.4, d) * (1.0 - smoothstep(5.0, 10.0, d)) * (0.35 + 0.65 * tw * tw);
    gl_Position = projectionMatrix * mv;
  }`;
const dustFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vA * uOpacity;
    gl_FragColor = vec4(uColor * a, 1.0);
  }`;

export function Dust({ count = 900 }) {
  const { geo, mat } = useMemo(() => {
    const box = new THREE.Vector3(9, 3.4, 14);
    const r = rng(101);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = r() * box.x;
      pos[i * 3 + 1] = r() * box.y;
      pos[i * 3 + 2] = r() * box.z;
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCam: { value: new THREE.Vector3() },
        uBox: { value: box },
        uSize: { value: 6.5 },
        uDpr: { value: 1 },
        uColor: { value: new THREE.Color("#dfe8ff") },
        uOpacity: { value: 0.4 },
      },
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, [count]);
  const warm = useMemo(() => new THREE.Color("#ffc59a"), []);
  const cool = useMemo(() => new THREE.Color("#dfe8ff"), []);
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime;
    mat.uniforms.uCam.value.copy(s.camera.position);
    mat.uniforms.uDpr.value = s.gl.getPixelRatio();
    // near the sunset window the dust catches warm light
    mat.uniforms.uColor.value.copy(cool).lerp(warm, THREE.MathUtils.smoothstep(dcStore.param, 8.5, 10));
  });
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={4} />;
}

/* ================= cold floor mist ================= */

const mistVert = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const mistFrag = /* glsl */ `
  uniform float uTime; uniform float uOpacity; uniform vec3 uCam; uniform float uSeed; uniform int uOct;
  varying vec3 vW;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 4; i++) { if (i >= uOct) break; v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 p = vW.xz * 0.42 + vec2(uSeed * 7.0, uTime * 0.05 + uSeed * 3.0);
    float n = fbm(p + vec2(fbm(p * 0.7 + uTime * 0.03), 0.0));
    float m = smoothstep(0.38, 0.85, n);
    float d = distance(vW.xz, uCam.xz);
    float fade = smoothstep(0.6, 2.8, d) * (1.0 - smoothstep(12.0, 22.0, d));
    // cold blue in the aisle, warm near the sunset window
    vec3 cold = vec3(0.55, 0.66, 0.85);
    vec3 warmC = vec3(1.0, 0.62, 0.42);
    vec3 col = mix(cold, warmC, smoothstep(-48.0, -55.0, vW.z));
    gl_FragColor = vec4(col, m * fade * uOpacity);
  }`;

export function FloorMist({ layers = 3, width, length, zCenter }) {
  const mats = useMemo(
    () =>
      Array.from({ length: layers }, (_, i) =>
        new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: [0.1, 0.06][i] ?? 0.03 },
            uCam: { value: new THREE.Vector3() },
            uSeed: { value: i * 1.7 },
            uOct: { value: 3 },
          },
          vertexShader: mistVert,
          fragmentShader: mistFrag,
          transparent: true,
          depthWrite: false,
        })
      ),
    [layers]
  );
  useFrame((s) => {
    for (const m of mats) {
      m.uniforms.uTime.value = s.clock.elapsedTime;
      m.uniforms.uCam.value.copy(s.camera.position);
    }
  });
  return (
    <group>
      {mats.map((m, i) => (
        <mesh key={i} material={m} position={[0, [0.06, 0.24, 0.46][i] ?? 0.6, zCenter]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
          <planeGeometry args={[width, length]} />
        </mesh>
      ))}
    </group>
  );
}

/* ================= dirty glass ================= */

// Roughness map for glass: mostly clean, with fingerprints, palm smears,
// a cleaner's wipe arcs and dust, so the reflections break up like real glass.
// base: how glossy the clean glass is (0-255, lower = sharper reflections)
export function useGlassSmudges(base = 18) {
  return useMemo(() => {
    const S = 512;
    const r = rng(404);
    const c = makeCanvas(S, S);
    const g = c.getContext("2d");
    g.fillStyle = `rgb(${base},${base},${base})`;
    g.fillRect(0, 0, S, S);
    // wipe arcs
    g.lineCap = "round";
    for (let k = 0; k < 18; k++) {
      g.strokeStyle = `rgba(120,120,120,${0.05 + r() * 0.08})`;
      g.lineWidth = 10 + r() * 30;
      g.beginPath();
      const cx = r() * S;
      const cy = r() * S;
      const rad = 80 + r() * 200;
      const a0 = r() * Math.PI * 2;
      g.arc(cx, cy, rad, a0, a0 + 0.6 + r());
      g.stroke();
    }
    // fingerprints and palm smears, mostly at hand height
    for (let k = 0; k < 26; k++) {
      const x = r() * S;
      const y = S * (0.35 + r() * 0.35);
      blob(g, x, y, 6 + r() * 14, `rgba(170,170,170,${0.25 + r() * 0.3})`);
    }
    for (let k = 0; k < 5; k++) blob(g, r() * S, S * (0.4 + r() * 0.3), 30 + r() * 40, "rgba(140,140,140,0.18)");
    grain(g, S, S, 2500, r, 0.12);
    return toTexture(c);
  }, [base]);
}

export function preloadTextures() {
  for (const n of ["wall-color", "wall-normal", "wall-rough", "floor-wear-rough", "floor-wear-normal"]) useTexture.preload(`/textures/${n}.jpg`);
}

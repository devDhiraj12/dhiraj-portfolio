"use client";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial, PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, Noise } from "@react-three/postprocessing";
import * as THREE from "three";
import { STOPS, BAYS, scrollToParam, dcStore, getVH } from "./stops";
import { profile } from "@/data/profile";
import { makeCanvas, toTexture, tiled, useGlassSmudges, rackFrontMaps, useBrushedMetal, useScannedConcrete, useFloorMaps, PerforatedTiles, ContactShadows, LightBeams, Dust, FloorMist } from "./fx";

/* ================= layout constants ================= */

const AISLE_HALF = 1.85; // rack fronts sit at x = +-1.85
const RACK_D = 1.1; // rack depth (along x)
const RACK_W = 0.66; // rack width (along z)
const RACK_H = 2.25;
const AISLE_Z0 = -1.6;
const AISLE_Z1 = -29.4;
const AISLE_CEIL = 3.2;
const ROOM_Z0 = -30.5;
const ROOM_Z1 = -55.5;
const ROOM_HALF = 6.2;
const ROOM_CEIL = 3.7;
const ACCENT = new THREE.Color("#ff6a2b");

/* ================= canvas textures ================= */

function fontFamily(varName, fallback) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v || fallback;
}

// Draws a canvas texture now, and again once the web fonts are ready.
function useCanvasTexture(w, h, draw, deps = []) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const paint = () => {
      const c = tex.image;
      const g = c.getContext("2d");
      g.clearRect(0, 0, w, h);
      draw(g, w, h);
      tex.needsUpdate = true;
    };
    paint();
    document.fonts?.ready.then(paint);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return tex;
}

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawRackFront(g, w, h) {
  g.fillStyle = "#101216";
  g.fillRect(0, 0, w, h);
  const r = rng(7);
  const u = h / 44;
  let y = u;
  while (y < h - u * 2) {
    const units = [1, 1, 2, 2, 2, 4][Math.floor(r() * 6)];
    const hh = units * u - 3;
    if (r() < 0.16) {
      // blank panel
      g.fillStyle = "#0c0d10";
      g.fillRect(14, y, w - 28, hh);
    } else {
      const grd = g.createLinearGradient(0, y, 0, y + hh);
      grd.addColorStop(0, "#2a2f37");
      grd.addColorStop(1, "#1b1f25");
      g.fillStyle = grd;
      g.fillRect(14, y, w - 28, hh);
      // vents
      g.fillStyle = "rgba(0,0,0,0.55)";
      for (let vx = 40; vx < w * 0.55; vx += 7) for (let vy = y + 5; vy < y + hh - 4; vy += 6) g.fillRect(vx, vy, 3, 3);
      // drive bays
      if (units >= 2) {
        g.fillStyle = "#14171c";
        for (let dx = w * 0.6; dx < w - 40; dx += 22) g.fillRect(dx, y + 4, 18, hh - 8);
      }
      // handles
      g.fillStyle = "#3a404a";
      g.fillRect(16, y + 3, 6, hh - 6);
      g.fillRect(w - 22, y + 3, 6, hh - 6);
    }
    y += units * u;
  }
  // rails
  g.fillStyle = "#07080a";
  g.fillRect(0, 0, 12, h);
  g.fillRect(w - 12, 0, 12, h);
}

/* ================= racks with live LEDs ================= */

function Racks({ lite }) {
  // rack front: painted once, plus gloss and bump maps made from the same layout
  const front = useMemo(() => {
    const c = makeCanvas(256, 640);
    const g = c.getContext("2d");
    drawRackFront(g, 256, 640);
    // grime gathers at the bottom of each cabinet
    const grime = g.createLinearGradient(0, 640 * 0.86, 0, 640);
    grime.addColorStop(0, "rgba(0,0,0,0)");
    grime.addColorStop(1, "rgba(0,0,0,0.6)");
    g.fillStyle = grime;
    g.fillRect(0, 640 * 0.86, 256, 640 * 0.14);
    return { map: toTexture(c, { srgb: true, wrap: false }), ...rackFrontMaps(c) };
  }, []);
  const metal = useBrushedMetal();
  const bodies = useRef();
  const fronts = useRef();
  const leds = useRef();

  const racks = useMemo(() => {
    const list = [];
    for (const side of [-1, 1]) {
      for (let z = AISLE_Z0; z > AISLE_Z1; z -= RACK_W + 0.02) list.push({ side, z: z - RACK_W / 2 });
    }
    return list;
  }, []);

  const ledData = useMemo(() => {
    const r = rng(42);
    const per = lite ? 6 : 14;
    const list = [];
    racks.forEach((rk, ri) => {
      for (let k = 0; k < per; k++) {
        const kind = r();
        list.push({
          rack: ri,
          side: rk.side,
          z: rk.z + (r() - 0.5) * RACK_W * 0.75,
          y: 0.18 + r() * (RACK_H - 0.4),
          base: kind < 0.62 ? new THREE.Color(0.2, 1.6, 0.6) : kind < 0.92 ? new THREE.Color(0.3, 0.8, 2.2) : new THREE.Color(2.2, 1.1, 0.2),
          rate: 0.6 + r() * 5,
          phase: r() * 10,
          blinky: r() < 0.55,
          bootDelay: r() * 0.6,
        });
      }
    });
    return list;
  }, [racks, lite]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    racks.forEach((rk, i) => {
      const xBody = rk.side * (AISLE_HALF + RACK_D / 2);
      m.compose(new THREE.Vector3(xBody, RACK_H / 2, rk.z), q.identity(), sc.set(RACK_D, RACK_H, RACK_W));
      bodies.current.setMatrixAt(i, m);
      // front panel faces the aisle
      const qf = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rk.side === -1 ? Math.PI / 2 : -Math.PI / 2);
      m.compose(new THREE.Vector3(rk.side * (AISLE_HALF - 0.003), RACK_H / 2, rk.z), qf, sc.set(RACK_W - 0.04, RACK_H - 0.06, 1));
      fronts.current.setMatrixAt(i, m);
    });
    bodies.current.instanceMatrix.needsUpdate = true;
    fronts.current.instanceMatrix.needsUpdate = true;
    const c = new THREE.Color(0, 0, 0);
    ledData.forEach((l, i) => {
      m.compose(new THREE.Vector3(l.side * (AISLE_HALF - 0.012), l.y, l.z), q.identity(), sc.set(1, 1, 1));
      leds.current.setMatrixAt(i, m);
      leds.current.setColorAt(i, c);
    });
    leds.current.instanceMatrix.needsUpdate = true;
    leds.current.instanceColor.needsUpdate = true;
    leds.current.material.needsUpdate = true;
  }, [racks, ledData]);

  const tmp = useMemo(() => new THREE.Color(), []);
  const last = useRef(0);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (t - last.current < 0.08) return; // LEDs update ~12 times a second, like real ones
    last.current = t;
    const camZ = state.camera.position.z;
    const p = dcStore.param;
    // racks power on in a wave a few metres ahead of the camera
    const bootFront = camZ - 4.5 - Math.min(1, p) * 3;
    // active experience bay glows orange
    const bayIdx = Math.round(p) - 2;
    const bayW = 1 - Math.min(1, Math.abs(p - Math.round(p)) * 4);
    const bay = bayIdx >= 0 && bayIdx < 4 ? BAYS[bayIdx] : null;
    ledData.forEach((l, i) => {
      const on = THREE.MathUtils.clamp((l.z - bootFront) * 0.9 - l.bootDelay, 0, 1);
      let v = on;
      if (on > 0 && on < 1) v = Math.random() < 0.5 ? on : 0.1; // flicker while booting
      if (l.blinky) v *= Math.sin(t * l.rate + l.phase) > -0.2 ? 1 : 0.08;
      tmp.copy(l.base).multiplyScalar(v);
      if (bay && l.side === bay.side && l.z <= bay.z1 && l.z >= bay.z0) {
        tmp.lerp(ACCENT.clone().multiplyScalar(2.6 * (0.7 + 0.3 * Math.sin(t * 6 + l.phase))), bayW);
      }
      leds.current.setColorAt(i, tmp);
    });
    leds.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, racks.length]}>
        <boxGeometry />
        <meshStandardMaterial color="#1a1d23" metalness={0.8} roughness={0.9} roughnessMap={metal.roughnessMap} normalMap={metal.normalMap} normalScale={[0.4, 0.4]} envMapIntensity={0.8} />
      </instancedMesh>
      <instancedMesh ref={fronts} args={[undefined, undefined, racks.length]}>
        <planeGeometry />
        <meshStandardMaterial map={front.map} roughnessMap={front.roughnessMap} normalMap={front.normalMap} normalScale={[0.6, 0.6]} metalness={0.6} roughness={1} envMapIntensity={0.7} />
      </instancedMesh>
      <instancedMesh ref={leds} args={[undefined, undefined, ledData.length]}>
        <planeGeometry args={[0.022, 0.012]} />
        <meshBasicMaterial toneMapped={false} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

/* ================= building shell ================= */

function Box({ p, s, color = "#0d1015", rough = 0.85, metal = 0.2, emissive, ei = 1, tex }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      {emissive ? (
        <meshBasicMaterial color={new THREE.Color(emissive).multiplyScalar(ei)} toneMapped={false} />
      ) : (
        <meshStandardMaterial color={tex ? "#454a53" : color} roughness={tex ? 1 : rough} metalness={tex ? 0.05 : metal} {...tex} />
      )}
    </mesh>
  );
}

function Shell({ lite }) {
  const concrete = useScannedConcrete(lite);
  // concrete tiled to each wall's size (about 2.5 m per repeat)
  const c = (u, v) => ({
    map: tiled(concrete.map, u / 2.5, v / 2.5),
    roughnessMap: tiled(concrete.roughnessMap, u / 2.5, v / 2.5),
    normalMap: tiled(concrete.normalMap, u / 2.5, v / 2.5),
  });
  const aisleLen = 2.5 - ROOM_Z0;
  const roomLen = ROOM_Z0 - ROOM_Z1;
  const strips = [];
  for (let z = 1; z > AISLE_Z1; z -= 2.6) strips.push(z);
  const roomStrips = [];
  for (let z = ROOM_Z0 - 2; z > ROOM_Z1 + 1; z -= 3) roomStrips.push(z);
  return (
    <group>
      {/* aisle walls behind racks and ceiling */}
      <Box p={[-3.25, AISLE_CEIL / 2, 2.5 - aisleLen / 2]} s={[0.1, AISLE_CEIL, aisleLen]} tex={c(aisleLen, AISLE_CEIL)} />
      <Box p={[3.25, AISLE_CEIL / 2, 2.5 - aisleLen / 2]} s={[0.1, AISLE_CEIL, aisleLen]} tex={c(aisleLen, AISLE_CEIL)} />
      <Box p={[0, AISLE_CEIL + 0.05, 2.5 - aisleLen / 2]} s={[6.6, 0.1, aisleLen]} color="#0a0c10" />
      {/* hot-aisle containment strips above the racks */}
      <Box p={[-AISLE_HALF - 0.55, RACK_H + 0.04, (AISLE_Z0 + AISLE_Z1) / 2]} s={[1.1, 0.05, AISLE_Z0 - AISLE_Z1]} color="#1c2027" metal={0.6} rough={0.4} />
      <Box p={[AISLE_HALF + 0.55, RACK_H + 0.04, (AISLE_Z0 + AISLE_Z1) / 2]} s={[1.1, 0.05, AISLE_Z0 - AISLE_Z1]} color="#1c2027" metal={0.6} rough={0.4} />
      {/* ceiling light strips */}
      {strips.map((z) => (
        <Box key={z} p={[0, AISLE_CEIL - 0.02, z]} s={[0.16, 0.03, 1.7]} emissive="#d8e6ff" ei={2.2} />
      ))}

      {/* entrance wall with door opening */}
      <Box p={[-2.53, AISLE_CEIL / 2, 2.5]} s={[1.44, AISLE_CEIL, 0.12]} tex={c(1.44, AISLE_CEIL)} />
      <Box p={[2.53, AISLE_CEIL / 2, 2.5]} s={[1.44, AISLE_CEIL, 0.12]} tex={c(1.44, AISLE_CEIL)} />
      <Box p={[0, 2.85, 2.5]} s={[3.7, 0.7, 0.12]} tex={c(3.7, 0.7)} />
      <Box p={[0, 2.5, 2.58]} s={[3.7, 0.03, 0.03]} emissive="#ff6a2b" ei={2} />

      {/* wall between aisle and control room */}
      <Box p={[-4.03, ROOM_CEIL / 2, ROOM_Z0]} s={[4.35, ROOM_CEIL, 0.15]} tex={c(4.35, ROOM_CEIL)} />
      <Box p={[4.03, ROOM_CEIL / 2, ROOM_Z0]} s={[4.35, ROOM_CEIL, 0.15]} tex={c(4.35, ROOM_CEIL)} />
      <Box p={[0, (AISLE_CEIL + ROOM_CEIL) / 2, ROOM_Z0]} s={[3.7, ROOM_CEIL - AISLE_CEIL + 0.1, 0.15]} tex={c(3.7, 0.6)} />

      {/* control room */}
      <Box p={[-ROOM_HALF, ROOM_CEIL / 2, (ROOM_Z0 + ROOM_Z1) / 2]} s={[0.15, ROOM_CEIL, roomLen]} tex={c(roomLen, ROOM_CEIL)} />
      <Box p={[ROOM_HALF, ROOM_CEIL / 2, (ROOM_Z0 + ROOM_Z1) / 2]} s={[0.15, ROOM_CEIL, roomLen]} tex={c(roomLen, ROOM_CEIL)} />
      <Box p={[0, ROOM_CEIL + 0.05, (ROOM_Z0 + ROOM_Z1) / 2]} s={[ROOM_HALF * 2, 0.1, roomLen]} color="#0a0c10" />
      {roomStrips.map((z) => (
        <group key={z}>
          <Box p={[-2.2, ROOM_CEIL - 0.02, z]} s={[1.6, 0.03, 0.14]} emissive="#d8e6ff" ei={1.8} />
          <Box p={[2.2, ROOM_CEIL - 0.02, z]} s={[1.6, 0.03, 0.14]} emissive="#d8e6ff" ei={1.8} />
        </group>
      ))}
      {/* vertical accent strips on the room walls */}
      {[-33, -36.5, -40, -44, -47.5, -51].map((z) => (
        <group key={z}>
          <Box p={[-ROOM_HALF + 0.09, 1.8, z]} s={[0.02, 3.2, 0.04]} emissive="#5f86ff" ei={1.2} />
          <Box p={[ROOM_HALF - 0.09, 1.8, z]} s={[0.02, 3.2, 0.04]} emissive="#5f86ff" ei={1.2} />
        </group>
      ))}

      {/* window wall */}
      <Box p={[-4.85, ROOM_CEIL / 2, ROOM_Z1]} s={[2.7, ROOM_CEIL, 0.2]} tex={c(2.7, ROOM_CEIL)} />
      <Box p={[4.85, ROOM_CEIL / 2, ROOM_Z1]} s={[2.7, ROOM_CEIL, 0.2]} tex={c(2.7, ROOM_CEIL)} />
      <Box p={[0, 0.3, ROOM_Z1]} s={[7, 0.6, 0.2]} tex={c(7, 0.6)} />
      <Box p={[0, 3.45, ROOM_Z1]} s={[7, 0.5, 0.2]} tex={c(7, 0.5)} />
      {[-1.75, 0, 1.75].map((x) => (
        <Box key={x} p={[x, 1.9, ROOM_Z1 + 0.02]} s={[0.06, 2.6, 0.08]} color="#050608" metal={0.6} />
      ))}
      <Box p={[0, 1.9, ROOM_Z1 + 0.02]} s={[7, 0.05, 0.08]} color="#050608" metal={0.6} />
    </group>
  );
}

/* ================= entrance doors with the name ================= */

function Doors() {
  const left = useRef();
  const right = useRef();
  const draw = (g, w, h) => {
    const fam = fontFamily("--font-grotesk", "sans-serif");
    const mono = fontFamily("--font-mono", "monospace");
    g.fillStyle = "rgba(255,255,255,0.9)";
    g.textAlign = "center";
    g.font = `600 ${h * 0.12}px ${fam}`;
    g.fillText(profile.name.toUpperCase().split("").join(" "), w / 2, h * 0.47);
    g.font = `500 ${h * 0.045}px ${mono}`;
    g.fillStyle = "rgba(255,150,100,0.95)";
    g.fillText(profile.role.toUpperCase().split("").join(" "), w / 2, h * 0.6);
    g.strokeStyle = "rgba(255,255,255,0.25)";
    g.lineWidth = 2;
    g.strokeRect(w * 0.04, h * 0.3, w * 0.92, h * 0.4);
  };
  const tex = useCanvasTexture(2048, 512, draw);
  const texL = useMemo(() => {
    const t = tex.clone();
    t.repeat.set(0.5, 1);
    t.offset.set(0, 0);
    return t;
  }, [tex]);
  const texR = useMemo(() => {
    const t = tex.clone();
    t.repeat.set(0.5, 1);
    t.offset.set(0.5, 0);
    return t;
  }, [tex]);
  useEffect(() => {
    // clones share the image; refresh them whenever the source repaints
    const id = setInterval(() => {
      texL.needsUpdate = true;
      texR.needsUpdate = true;
    }, 400);
    const stop = setTimeout(() => clearInterval(id), 4000);
    return () => {
      clearInterval(id);
      clearTimeout(stop);
    };
  }, [texL, texR]);

  useFrame(() => {
    const open = THREE.MathUtils.smoothstep(dcStore.param, 0.05, 0.75);
    if (left.current) left.current.position.x = -0.925 - open * 1.75;
    if (right.current) right.current.position.x = 0.925 + open * 1.75;
  });
  const smudge = useGlassSmudges();
  const glass = (
    <meshPhysicalMaterial color="#8fb3ff" transparent opacity={0.14} roughness={1} roughnessMap={smudge} metalness={0.2} clearcoat={1} clearcoatRoughnessMap={smudge} envMapIntensity={1.6} />
  );
  return (
    <group position={[0, 0, 2.62]}>
      {[
        [left, texL],
        [right, texR],
      ].map(([ref, t], i) => (
        <group key={i} ref={ref} position={[i ? 0.925 : -0.925, 1.25, 0]}>
          <mesh>
            <boxGeometry args={[1.84, 2.5, 0.03]} />
            {glass}
          </mesh>
          <mesh position={[0, 0.2, 0.02]}>
            <planeGeometry args={[1.84, 0.46]} />
            <meshBasicMaterial map={t} transparent toneMapped={false} color={new THREE.Color(1.6, 1.6, 1.6)} />
          </mesh>
          <Box p={[i ? 0.9 : -0.9, 0, 0]} s={[0.04, 2.5, 0.05]} color="#2a2f37" metal={0.8} rough={0.3} />
        </group>
      ))}
    </group>
  );
}

/* ================= cable trays with data pulses ================= */

function Trays({ lite }) {
  const pulses = useRef();
  const count = lite ? 24 : 60;
  const data = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: count }, () => ({
      x: r() < 0.5 ? -1.25 : 1.25,
      speed: 3 + r() * 6,
      off: r() * 60,
      orange: r() < 0.35,
    }));
  }, [count]);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    data.forEach((d, i) => pulses.current.setColorAt(i, d.orange ? c.set(3, 1.2, 0.4) : c.set(0.6, 1.4, 3)));
    pulses.current.instanceColor.needsUpdate = true;
    pulses.current.material.needsUpdate = true;
  }, [data]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    data.forEach((d, i) => {
      const z = 2 - ((t * d.speed + d.off) % 58);
      const y = z < ROOM_Z0 ? 3.28 : 2.83;
      m.makeTranslation(d.x, y, z);
      pulses.current.setMatrixAt(i, m);
    });
    pulses.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      {[-1.25, 1.25].map((x) => (
        <group key={x}>
          <Box p={[x, 2.78, 2 - (2 - ROOM_Z0) / 2]} s={[0.42, 0.05, 2 - ROOM_Z0]} color="#2b3038" metal={0.8} rough={0.35} />
          <Box p={[x, 3.23, ROOM_Z0 - (ROOM_Z0 - ROOM_Z1) / 2]} s={[0.42, 0.05, ROOM_Z0 - ROOM_Z1]} color="#2b3038" metal={0.8} rough={0.35} />
          <Box p={[x - 0.08, 2.82, 2 - (2 - ROOM_Z0) / 2]} s={[0.1, 0.05, 2 - ROOM_Z0]} color="#1d3a7a" rough={0.6} />
          <Box p={[x + 0.08, 2.82, 2 - (2 - ROOM_Z0) / 2]} s={[0.1, 0.05, 2 - ROOM_Z0]} color="#7a2e14" rough={0.6} />
        </group>
      ))}
      <instancedMesh ref={pulses} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.025, 10, 10]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/* ================= control room: desks and project screens ================= */

function drawProjectScreen(p, i) {
  return (g, w, h) => {
    const fam = fontFamily("--font-grotesk", "sans-serif");
    const mono = fontFamily("--font-mono", "monospace");
    const inter = fontFamily("--font-inter", "sans-serif");
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0a1020");
    bg.addColorStop(1, "#05070d");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // grid
    g.strokeStyle = "rgba(120,160,255,0.07)";
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    // header
    g.fillStyle = "rgba(255,255,255,0.06)";
    g.fillRect(0, 0, w, 64);
    g.fillStyle = "#ff6a2b";
    g.beginPath();
    g.arc(36, 32, 8, 0, Math.PI * 2);
    g.fill();
    g.font = `500 22px ${mono}`;
    g.fillStyle = "rgba(220,230,255,0.75)";
    g.textAlign = "left";
    g.fillText(`SCREEN 0${i + 1}  ·  ${p.kind.toUpperCase()}  ·  ${p.year}`, 62, 40);
    g.textAlign = "right";
    g.fillStyle = "#5be49b";
    g.fillText("● LIVE", w - 30, 40);
    // title
    g.textAlign = "left";
    g.fillStyle = "#ffffff";
    g.font = `600 ${p.name.length > 18 ? 76 : 96}px ${fam}`;
    g.fillText(p.name, 60, 190);
    // highlights
    g.font = `400 30px ${inter}`;
    p.highlights.forEach((hl, k) => {
      g.fillStyle = "#ff6a2b";
      g.fillRect(60, 262 + k * 58, 14, 3);
      g.fillStyle = "rgba(225,232,255,0.88)";
      g.fillText(hl.length > 52 ? hl.slice(0, 50) + "…" : hl, 92, 272 + k * 58);
    });
    // stack chips
    let x = 60;
    g.font = `500 24px ${mono}`;
    p.stack.forEach((s) => {
      const tw = g.measureText(s).width + 32;
      g.strokeStyle = "rgba(255,255,255,0.25)";
      g.lineWidth = 2;
      g.strokeRect(x, h - 120, tw, 46);
      g.fillStyle = "rgba(225,232,255,0.85)";
      g.fillText(s, x + 16, h - 89);
      x += tw + 14;
    });
    // little live chart
    const r = rng(11 + i);
    g.strokeStyle = "rgba(91,140,255,0.9)";
    g.lineWidth = 3;
    g.beginPath();
    const cx = w * 0.66;
    for (let k = 0; k <= 40; k++) {
      const yy = 200 - k * 2 - r() * 40;
      if (k === 0) g.moveTo(cx + k * 12, yy);
      else g.lineTo(cx + k * 12, yy);
    }
    g.stroke();
  };
}

function ProjectScreen({ p, i, position, rotation }) {
  const tex = useCanvasTexture(1600, 900, drawProjectScreen(p, i), [p.name]);
  return (
    <group position={position} rotation={rotation}>
      <Box p={[0, 0, -0.04]} s={[3.5, 2.05, 0.06]} color="#050608" metal={0.7} rough={0.3} />
      <mesh>
        <planeGeometry args={[3.36, 1.89]} />
        <meshBasicMaterial map={tex} toneMapped={false} color={new THREE.Color(1.25, 1.25, 1.25)} />
      </mesh>
      <pointLight position={[0, 0, 1.2]} color="#7fa2ff" intensity={6} distance={5} />
    </group>
  );
}

function drawMonitor(g, w, h) {
  g.fillStyle = "#060912";
  g.fillRect(0, 0, w, h);
  const r = rng(5);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = `rgba(${80 + r() * 60},${120 + r() * 80},255,0.5)`;
    g.fillRect(14, 16 + k * 22, 40 + r() * 160, 8);
  }
  g.strokeStyle = "rgba(255,120,60,0.9)";
  g.lineWidth = 2;
  g.beginPath();
  for (let k = 0; k <= 20; k++) g.lineTo(130 + k * 6, 110 - r() * 50);
  g.stroke();
}

function ControlRoom({ projects }) {
  const mon = useCanvasTexture(256, 160, drawMonitor);
  const desks = [];
  for (const x of [-3.6, 3.6]) for (const z of [-34, -38, -42, -46, -50]) desks.push([x, z]);
  return (
    <group>
      {desks.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <Box p={[0, 0.74, 0]} s={[1.8, 0.05, 0.8]} color="#1a1e25" metal={0.5} rough={0.4} />
          <Box p={[-0.8, 0.37, 0]} s={[0.05, 0.74, 0.7]} color="#111" />
          <Box p={[0.8, 0.37, 0]} s={[0.05, 0.74, 0.7]} color="#111" />
          {[-0.45, 0.45].map((mx) => (
            <mesh key={mx} position={[mx, 1.05, -0.2]}>
              <planeGeometry args={[0.6, 0.36]} />
              <meshBasicMaterial map={mon} toneMapped={false} color={new THREE.Color(1.1, 1.1, 1.1)} />
            </mesh>
          ))}
        </group>
      ))}
      {projects.map((p, i) => {
        const left = i % 2 === 0;
        const z = [-38, -42, -46][i];
        return <ProjectScreen key={p.name} p={p} i={i} position={[left ? -ROOM_HALF + 0.12 : ROOM_HALF - 0.12, 1.95, z]} rotation={[0, left ? Math.PI / 2 : -Math.PI / 2, 0]} />;
      })}
    </group>
  );
}

/* ================= skills modules on the room ceiling ================= */

function SkillModules() {
  const groups = profile.skills;
  const refs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const near = 1 - Math.min(1, Math.abs(dcStore.param - 9) * 1.5);
    refs.current.forEach((m, i) => {
      if (!m) return;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.7);
      m.color.setRGB(0.4 + (2.4 + pulse) * near, 0.4 + (1 + pulse * 0.4) * near, 0.5 + 0.3 * near);
    });
  });
  return (
    <group>
      {groups.map((g, i) => {
        const x = i % 2 ? 1.25 : -1.25;
        const z = -45.5 - Math.floor(i / 2) * 2.2;
        return (
          <group key={g.group} position={[x, 3.12, z]}>
            <Box p={[0, 0, 0]} s={[0.5, 0.16, 0.9]} color="#1c2027" metal={0.7} rough={0.35} />
            <mesh position={[0, -0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.42, 0.8]} />
              <meshBasicMaterial ref={(el) => (refs.current[i] = el)} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ================= Pune skyline at sunset ================= */

// sky only: deep blue at the top, purple, then a burning orange band at the horizon
function drawSunsetSky(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0a1030");
  sky.addColorStop(0.3, "#2a1f55");
  sky.addColorStop(0.52, "#7a2f5e");
  sky.addColorStop(0.7, "#d9472b");
  sky.addColorStop(0.84, "#ff7a2a");
  sky.addColorStop(1, "#ffb04a");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // long thin clouds lit from below
  const r = rng(9);
  for (let k = 0; k < 14; k++) {
    const y = h * (0.28 + r() * 0.4);
    const x = r() * w;
    const cw = 200 + r() * 520;
    const ch = 6 + r() * 14;
    const grd = g.createLinearGradient(0, y - ch, 0, y + ch);
    grd.addColorStop(0, "rgba(90,40,90,0)");
    grd.addColorStop(0.5, y > h * 0.5 ? "rgba(255,140,90,0.55)" : "rgba(170,90,140,0.45)");
    grd.addColorStop(1, "rgba(60,20,60,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(x, y, cw / 2, ch, 0, 0, Math.PI * 2);
    g.fill();
  }
  // a few early stars
  for (let k = 0; k < 60; k++) {
    g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`;
    g.fillRect(r() * w, r() * h * 0.3, 1.5, 1.5);
  }
}

// hills and city on a transparent canvas, drawn over the sun
function drawSunsetCity(g, w, h) {
  // Sahyadri hills, hazy and purple
  g.fillStyle = "rgba(58,28,52,0.92)";
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.72 - Math.sin(x * 0.005) * 36 - Math.sin(x * 0.019 + 1) * 14);
  g.lineTo(w, h);
  g.fill();
  const r = rng(21);
  for (let layer = 0; layer < 2; layer++) {
    let x = -20;
    while (x < w) {
      const bw = 30 + r() * 80;
      const bh = (layer ? 60 : 30) + r() * (layer ? 220 : 110);
      const top = h - bh;
      g.fillStyle = layer ? "#0c0710" : "#24142a";
      g.fillRect(x, top, bw, bh);
      if (layer) {
        for (let wy = top + 10; wy < h - 6; wy += 14) {
          for (let wx = x + 6; wx < x + bw - 6; wx += 11) {
            if (r() < 0.2) {
              g.fillStyle = r() < 0.75 ? "rgba(255,190,110,0.95)" : "rgba(190,215,255,0.85)";
              g.fillRect(wx, wy, 5, 7);
            }
          }
        }
        if (r() < 0.25) {
          // red aircraft light on tall towers
          g.fillStyle = "#ff3b2b";
          g.fillRect(x + bw / 2 - 2, top - 4, 4, 4);
        }
      }
      x += bw + (layer ? 4 : 10);
    }
  }
}

function drawSun(g, w, h) {
  const c = w / 2;
  const glow = g.createRadialGradient(c, c, 0, c, c, c);
  glow.addColorStop(0, "rgba(255,236,190,1)");
  glow.addColorStop(0.16, "rgba(255,190,110,1)");
  glow.addColorStop(0.2, "rgba(255,130,60,0.55)");
  glow.addColorStop(0.5, "rgba(255,90,40,0.18)");
  glow.addColorStop(1, "rgba(255,70,30,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);
}

// window glass in front of the skyline: faint reflections of the room and smudges
function WindowGlass() {
  // slightly satin glass: a sharp glare would sparkle over the smudges as the camera moves
  const smudge = useGlassSmudges(90);
  return (
    // set back inside the wall, behind the frame bars (same depth as the bars made them shimmer)
    <mesh position={[0, 1.9, ROOM_Z1 - 0.05]} renderOrder={6}>
      <planeGeometry args={[7, 2.6]} />
      <meshPhysicalMaterial color="#9fb0c8" transparent opacity={0.08} roughness={1} roughnessMap={smudge} metalness={0.2} specularIntensity={0.5} envMapIntensity={1.4} depthWrite={false} />
    </mesh>
  );
}

function Skyline() {
  const sky = useCanvasTexture(2048, 760, drawSunsetSky);
  const city = useCanvasTexture(2048, 760, drawSunsetCity);
  const sunTex = useCanvasTexture(512, 512, drawSun);
  const sun = useRef();
  const light = useRef();
  const skyMat = useRef();
  useFrame((state, delta) => {
    // as you arrive at the last stop the sun sinks towards the hills and the sky deepens
    const arrive = THREE.MathUtils.smoothstep(dcStore.param, 8.6, 10);
    const t = state.clock.elapsedTime;
    if (sun.current) {
      const y = THREE.MathUtils.lerp(0.15, -0.38, arrive) + Math.sin(t * 0.3) * 0.01;
      sun.current.position.y = THREE.MathUtils.damp(sun.current.position.y, y, 1.5, Math.min(delta, 0.05));
    }
    if (skyMat.current) {
      const k = THREE.MathUtils.lerp(1.45, 1.2, arrive);
      skyMat.current.color.setRGB(k * 1.05, k * 0.95, k * 0.95);
    }
    if (light.current) light.current.intensity = THREE.MathUtils.lerp(38, 60, arrive);
  });
  return (
    <group position={[0, 1.9, ROOM_Z1 - 0.6]}>
      <mesh>
        <planeGeometry args={[8.2, 3.05]} />
        <meshBasicMaterial ref={skyMat} map={sky} toneMapped={false} />
      </mesh>
      <mesh ref={sun} position={[0.9, 0.15, 0.01]} renderOrder={1}>
        <planeGeometry args={[3.2, 3.2]} />
        <meshBasicMaterial map={sunTex} transparent depthWrite={false} toneMapped={false} color={new THREE.Color(2.2, 1.6, 1.2)} />
      </mesh>
      <mesh position={[0, 0, 0.02]} renderOrder={2}>
        <planeGeometry args={[8.2, 3.05]} />
        <meshBasicMaterial map={city} transparent depthWrite={false} toneMapped={false} color={new THREE.Color(0.8, 0.8, 0.8)} /* below the bloom threshold, so tiny lit windows don't twinkle */ />
      </mesh>
      <pointLight ref={light} position={[0.6, 0, 2.5]} color="#ff7a3a" intensity={45} distance={18} decay={2} />
    </group>
  );
}

/* ================= floor ================= */

const FLOOR_W = 13.2;
const FLOOR_FAR = 9;
const FLOOR_LEN = FLOOR_FAR - ROOM_Z1 + 1;

function Floor({ lite }) {
  // 60 cm raised-floor tiles, scuffed and smudged, so reflections break up like a real floor
  const tex = useFloorMaps(FLOOR_W, FLOOR_LEN, FLOOR_FAR, lite);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, FLOOR_FAR - FLOOR_LEN / 2]}>
        <planeGeometry args={[FLOOR_W, FLOOR_LEN]} />
        {lite ? (
          <meshStandardMaterial map={tex.map} color="#8f98a6" roughnessMap={tex.roughnessMap} normalMap={tex.normalMap} roughness={0.6} metalness={0.55} envMapIntensity={0.9} />
        ) : (
          <MeshReflectorMaterial
            map={tex.map}
            roughnessMap={tex.roughnessMap}
            normalMap={tex.normalMap}
            normalScale={[0.8, 0.8]}
            distortionMap={tex.roughnessMap}
            distortion={0.18}
            resolution={512}
            blur={[300, 90]}
            mixBlur={1.2}
            mixStrength={2}
            mixContrast={1.15}
            roughness={0.6}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            color="#8f98a6"
            metalness={0.5}
            mirror={0.7}
          />
        )}
      </mesh>
      <PerforatedTiles zFrom={-1.2} zTo={AISLE_Z1} />
    </group>
  );
}

/* ================= atmosphere: beams, dust, mist, contact shadows ================= */

const DESKS = [];
for (const x of [-3.6, 3.6]) for (const z of [-34, -38, -42, -46, -50]) DESKS.push([x, z, Math.PI / 2]);

// Haze, dust and shadow decals live on layer 1: the main camera sees them, but the
// floor's reflection camera skips them, which saves rendering them twice.
function Atmosphere({ lite }) {
  const group = useRef();
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.layers.enable(1);
    group.current?.traverse((o) => o.layers.set(1));
  });
  const spots = useMemo(() => {
    const list = [];
    let k = 0;
    for (let z = 1; z > AISLE_Z1; z -= 2.6, k++) {
      if (lite && k % 2) continue;
      list.push({ p: [0, AISLE_CEIL - 0.04, z], w: 0.3, h: AISLE_CEIL - 0.05, len: 1.1 });
    }
    for (let z = ROOM_Z0 - 2; z > ROOM_Z1 + 1; z -= 3)
      for (const x of [-2.2, 2.2]) if (!lite || x < 0) list.push({ p: [x, ROOM_CEIL - 0.04, z], w: 1.0, h: ROOM_CEIL - 0.05, len: 0.3 });
    return list;
  }, [lite]);
  return (
    <group ref={group}>
      <ContactShadows aisleHalf={AISLE_HALF} aisleZ0={AISLE_Z0 + 0.1} aisleZ1={AISLE_Z1} roomHalf={ROOM_HALF} roomZ0={ROOM_Z0} roomZ1={ROOM_Z1} desks={DESKS} />
      <LightBeams spots={spots} window={{ center: [0, 1.15, -52.6], dir: [0, 2.3, -6], length: 6.6 }} />
      <Dust count={lite ? 320 : 950} />
      <FloorMist layers={lite ? 1 : 2} width={12.4} length={FLOOR_LEN - 2} zCenter={FLOOR_FAR - FLOOR_LEN / 2} />
    </group>
  );
}

/* ================= aisle lights ================= */

function Lights() {
  const bay = useRef();
  useFrame(() => {
    const p = dcStore.param;
    const k = Math.round(p) - 2;
    const w = 1 - Math.min(1, Math.abs(p - Math.round(p)) * 3);
    if (bay.current) {
      if (k >= 0 && k < 4) {
        const b = BAYS[k];
        bay.current.position.set(b.side * 1.2, 1.4, (b.z0 + b.z1) / 2);
        bay.current.intensity = 14 * w;
      } else bay.current.intensity = 0;
    }
  });
  return (
    <>
      <ambientLight intensity={0.12} />
      <hemisphereLight args={["#8fa8ff", "#050505", 0.35]} />
      {[0, -7, -14, -21, -28].map((z) => (
        <pointLight key={z} position={[0, 2.95, z]} color="#cfe0ff" intensity={10} distance={10} decay={2} />
      ))}
      {[-35, -42, -49].map((z) => (
        <pointLight key={z} position={[0, 3.3, z]} color="#cfe0ff" intensity={12} distance={12} decay={2} />
      ))}
      <pointLight ref={bay} color="#ff6a2b" intensity={0} distance={6} decay={2} />
      <pointLight position={[0, 2.2, 6]} color="#ffb48a" intensity={4} distance={8} decay={2} />
    </>
  );
}

/* ================= camera rig ================= */

function CameraRig() {
  const { camera, size } = useThree();
  // tall phone screens: the content card sits on the lower half, so the scene is framed in the upper half
  const portrait = size.width / size.height < 0.8;
  const curves = useMemo(
    () => ({
      pos: new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...((portrait && s.phonePos) || s.pos))), false, "centripetal"),
      look: new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.look)), false, "centripetal"),
    }),
    [portrait]
  );
  useEffect(() => {
    const w = size.width;
    const h = size.height;
    const aspect = w / h;
    let fov = 48;
    if (aspect < 0.8) fov = 70; // phone, upright
    else if (aspect < 1.2) fov = 60; // tablet, upright
    else if (w < 900) fov = 56; // phone on its side, small laptop
    camera.fov = fov;
    if (aspect < 0.8) {
      const k = 0.3;
      camera.setViewOffset(w, h * (1 + k), 0, h * k, w, h);
    } else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  const st = useRef({ param: 0, init: false });
  const look = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const s = st.current;
    const target = scrollToParam(window.scrollY, getVH());
    if (!s.init) {
      s.init = true;
      s.param = target;
    }
    // a heavy dolly: eases towards the scroll position, never snaps
    s.param = THREE.MathUtils.damp(s.param, target, 3.2, dt);
    if (Math.abs(s.param - target) < 1e-4) s.param = target;
    dcStore.param = s.param;
    dcStore.alive = true;
    const u = s.param / (STOPS.length - 1);
    curves.pos.getPoint(u, pos);
    curves.look.getPoint(u, look);
    const t = state.clock.elapsedTime;
    // breathing, like a handheld gimbal, plus a little cursor parallax
    pos.x += Math.sin(t * 0.5) * 0.02 + dcStore.pointerX * 0.12;
    pos.y += Math.sin(t * 0.7) * 0.012 + dcStore.pointerY * 0.06;
    look.x += dcStore.pointerX * 0.25;
    look.y += dcStore.pointerY * 0.15;
    camera.position.copy(pos);
    camera.lookAt(look);
  });
  return null;
}

/* ================= scene ================= */

export default function DataCentre({ onReady }) {
  // lite: phones, small tablets and low-core machines get fewer lights, LEDs and no live reflections
  const [lite] = useState(
    () =>
      typeof window !== "undefined" &&
      (Math.min(window.innerWidth, window.innerHeight) < 600 || window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4)
  );
  const dprSteps = useRef(0);
  const [dpr, setDpr] = useState(lite ? 1.25 : 1.5);
  return (
    <Canvas
      camera={{ position: STOPS[0].pos, fov: 48, near: 0.05, far: 80 }}
      dpr={dpr}
      gl={{ antialias: !lite, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
      onCreated={() => setTimeout(() => onReady?.(), 300)}
    >
      {/* Picks a sharpness once and keeps it. Every change resizes the canvas and its effect
          buffers, which shows as a flash, so it may only step down (never back up), at most twice,
          and only when the frame rate is clearly too low. */}
      <PerformanceMonitor
        bounds={() => [32, 75]}
        onDecline={() => {
          if (dprSteps.current >= 2) return;
          dprSteps.current += 1;
          setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)));
        }}
      />
      <color attach="background" args={["#04060a"]} />
      <fog attach="fog" args={["#04060a", 7, lite ? 26 : 34]} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} color="#cfe0ff" position={[0, 4, -10]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 40, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#5f86ff" position={[-5, 2, -20]} rotation={[0, Math.PI / 2, 0]} scale={[20, 2, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ff9a5a" position={[0, 2, -40]} scale={[8, 3, 1]} />
      </Environment>
      <Lights />
      <CameraRig />
      <Suspense fallback={null}>
        <Floor lite={lite} />
        <Shell lite={lite} />
        <Doors />
        <Racks lite={lite} />
        <Trays lite={lite} />
        <ControlRoom projects={profile.projects} />
        <SkillModules />
        <Skyline />
        <WindowGlass />
        <Atmosphere lite={lite} />
      </Suspense>
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={lite ? 0.7 : 1.05} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
        {!lite && <Noise opacity={0.035} />}
        <Vignette offset={0.25} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  );
}
